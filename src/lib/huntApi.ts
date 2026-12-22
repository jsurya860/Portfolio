import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import type { Difficulty, WorldId } from '../hunt/types';

/*
 * Bug Hunt online: email code (OTP) sign-in, a nickname, and the Top Tester board.
 *
 * Everything here fails quietly: when Supabase can't be reached, or the
 * leaderboard tables haven't been created yet, the game keeps working with
 * the progress saved in this browser.
 */

export interface Player {
  userId: string;
  email: string;
  nickname: string | null;
  /** True when the profile couldn't be read (network or a sign-in race): the nickname is unknown, not missing. */
  unread?: boolean;
}

export interface BoardRow {
  place: number;
  nickname: string;
  score: number;
  levels: number;
  bugs: number;
  perfect: number;
  is_me: boolean;
}

export type Period = 'all' | 'week';

export const NICKNAME_RULE = /^[A-Za-z0-9_]{3,20}$/;

/**
 * Players verify their email once before hunting; after that the session keeps
 * them signed in and every finished hunt goes to the leaderboard automatically.
 * Build with VITE_HUNT_REQUIRE_SIGNIN=false to let people play without
 * signing in (e.g. before the Supabase auth settings are done).
 */
export const REQUIRE_SIGN_IN = import.meta.env.VITE_HUNT_REQUIRE_SIGNIN !== 'false';

/** Fired after a result is accepted, so the leaderboard can refresh. */
export const BOARD_EVENT = 'bug-hunt:board';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The player's nickname row. Retries a failed read, so a brief hiccup never looks like "no nickname yet". */
async function readNickname(userId: string): Promise<{ ok: true; nickname: string | null } | { ok: false }> {
  for (let i = 0; i < 3; i++) {
    try {
      const { data, error } = await supabase.from('hunt_players').select('nickname').eq('user_id', userId).maybeSingle();
      if (!error) return { ok: true, nickname: data?.nickname ?? null };
    } catch {
      /* retry */
    }
    await wait(400 * (i + 1));
  }
  return { ok: false };
}

async function profile(session: Session | null): Promise<Player | null> {
  if (!session?.user) return null;
  const base = { userId: session.user.id, email: session.user.email ?? '' };
  const row = await readNickname(session.user.id);
  return row.ok ? { ...base, nickname: row.nickname } : { ...base, nickname: null, unread: true };
}

/**
 * True only for the portfolio admin. The check runs in the database
 * (is_portfolio_admin() compares the signed-in user's email), so no email is
 * shipped in the page. It only unlocks the "Show bugs" helper; the bug list
 * itself is in the page bundle anyway, so this is a convenience, not a secret.
 */
export async function isHuntAdmin(): Promise<boolean> {
  try {
    const { data: s } = await supabase.auth.getSession();
    if (!s.session) return false;
    const { data, error } = await supabase.rpc('is_portfolio_admin');
    return !error && data === true;
  } catch {
    return false;
  }
}

export async function getPlayer(): Promise<Player | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return await profile(data.session);
  } catch {
    return null;
  }
}

/** Calls back with the player now and after every sign-in or sign-out. Returns an unsubscribe function. */
export function watchPlayer(cb: (p: Player | null) => void): () => void {
  let alive = true;
  getPlayer().then((p) => alive && cb(p));
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
      // Supabase asks not to await other calls inside this callback.
      window.setTimeout(() => profile(session).then((p) => alive && cb(p)).catch(() => alive && cb(null)), 0);
    }
  });
  return () => {
    alive = false;
    data.subscription.unsubscribe();
  };
}

/**
 * Emails a one-time sign-in code (no link). The hunt-otp Edge Function makes
 * the code with Supabase Auth and sends it through EmailJS; the player types
 * it into the sign-in modal and verifyCode() signs them in.
 */
export async function sendCode(email: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const { error } = await supabase.functions.invoke('hunt-otp', { body: { email: email.trim() } });
    if (!error) return { ok: true };
    const res = (error as { context?: Response }).context;
    if (res && typeof res.json === 'function') {
      const body = await res.json().catch(() => null);
      if (body?.error) return { ok: false, error: body.error };
      // Answers from Supabase itself, not from the function: say what's wrong so it can be fixed.
      console.warn('hunt-otp:', res.status, body);
      if (res.status === 404) return { ok: false, error: 'Sign-in isn’t set up yet (the hunt-otp function wasn’t found).' };
      if (res.status === 401) return { ok: false, error: 'Sign-in isn’t set up yet (turn off “Verify JWT” for hunt-otp).' };
      return { ok: false, error: `Sign-in isn’t available right now (error ${res.status}). Try again later.` };
    }
    console.warn('hunt-otp:', error);
    return { ok: false, error: 'Sign-in isn’t available right now. Try again later.' };
  } catch {
    return { ok: false, error: 'Can’t reach the server. Check your connection and try again.' };
  }
}

/** Signs in with the code from the email, without leaving the page. */
export async function verifyCode(email: string, code: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
    if (error) return { ok: false, error: /expired|invalid/i.test(error.message) ? 'That code is wrong or has expired. Send a new one.' : friendly(error.message) };
    return { ok: true };
  } catch {
    return { ok: false, error: 'Can’t reach the server.' };
  }
}

/**
 * Makes sure a verified player has a board profile. The database creates it on
 * verification; this covers accounts made before that (and a taken nickname).
 */
export async function ensureProfile(player: Player, wanted?: string): Promise<Player> {
  // Never touch a profile we couldn't read: it may well have a nickname already.
  if (player.nickname || player.unread) return player;
  const base = (wanted && NICKNAME_RULE.test(wanted) ? wanted : `tester_${player.userId.replace(/-/g, '').slice(0, 6)}`).slice(0, 20);
  for (const name of [base, `${base.slice(0, 15)}_${Math.floor(Math.random() * 9000 + 1000)}`]) {
    // Insert only: an existing row (and the name the player picked) is never overwritten.
    const { error } = await supabase.from('hunt_players').insert({ user_id: player.userId, nickname: name });
    if (!error) return { ...player, nickname: name };
    const row = await readNickname(player.userId);
    if (row.ok && row.nickname) return { ...player, nickname: row.nickname };
    if (error.code !== '23505') break;
  }
  return player;
}

/**
 * True while the player still has the automatic name the database gave them on
 * verification (tester_ + 6 hex, maybe with _NNNN): they haven't picked one yet.
 */
export function needsNickname(player: Player | null): boolean {
  if (!player || player.unread) return false;
  return !player.nickname || AUTO_NAME.test(player.nickname);
}

/** The automatic name the database gives a new player. */
export const AUTO_NAME = /^tester_[0-9a-f]{6}(_\d{4})?$/;

const NICK_A = ['swift', 'sharp', 'keen', 'brave', 'quiet', 'clever', 'steady', 'bold', 'eagle', 'lucky', 'nimble', 'curious', 'calm', 'bright'];
const NICK_B = ['tester', 'hunter', 'debugger', 'sherpa', 'yeti', 'tracker', 'scout', 'finder', 'climber', 'sleuth', 'checker', 'explorer'];

/** A ready-made nickname for a new player, e.g. keen_sherpa_42. */
export function suggestNickname(): string {
  const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
  return `${pick(NICK_A)}_${pick(NICK_B)}_${Math.floor(Math.random() * 90 + 10)}`.slice(0, 20);
}

export async function saveNickname(userId: string, nickname: string): Promise<{ ok: boolean; error?: string }> {
  const name = nickname.trim();
  if (!NICKNAME_RULE.test(name)) return { ok: false, error: '3 to 20 letters, digits or _.' };
  try {
    const { error } = await supabase.from('hunt_players').upsert({ user_id: userId, nickname: name });
    if (error) {
      if (error.code === '23505') return { ok: false, error: 'That nickname is taken.' };
      return { ok: false, error: friendly(error.message) };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Can’t reach the server.' };
  }
}

export async function signOut(): Promise<void> {
  try {
    await supabase.auth.signOut();
  } catch {
    /* offline: the local session is cleared anyway */
  }
}

export type SubmitOutcome =
  | { status: 'saved'; best: boolean; score: number; place: number | null }
  | { status: 'signed-out' | 'no-nickname' | 'offline' }
  | { status: 'rejected'; message: string };

export async function submitResult(run: {
  world: WorldId;
  level: Difficulty;
  bugIds: string[];
  score: number;
  seconds: number;
}): Promise<SubmitOutcome> {
  const player = await getPlayer();
  if (!player) return { status: 'signed-out' };
  if (!player.nickname) return { status: 'no-nickname' };
  try {
    const { data, error } = await supabase.rpc('submit_hunt_result', {
      p_world: run.world,
      p_level: run.level,
      p_bug_ids: run.bugIds,
      p_score: run.score,
      p_seconds: run.seconds,
    });
    if (error) {
      if (error.code === 'P0001') return { status: 'no-nickname' };
      if (error.code === '22023') return { status: 'rejected', message: error.message };
      return { status: 'offline' };
    }
    const res = data as { best: boolean; score: number };
    const mine = await myPlace();
    window.dispatchEvent(new Event(BOARD_EVENT));
    return { status: 'saved', best: res.best, score: res.score, place: mine?.place ?? null };
  } catch {
    return { status: 'offline' };
  }
}

export async function fetchLeaderboard(period: Period, limit = 20): Promise<BoardRow[] | null> {
  try {
    const { data, error } = await supabase.rpc('hunt_leaderboard', { p_limit: limit, p_period: period });
    if (error) return null;
    return (data as BoardRow[]).map((r) => ({ ...r, place: Number(r.place), score: Number(r.score), levels: Number(r.levels), bugs: Number(r.bugs), perfect: Number(r.perfect) }));
  } catch {
    return null;
  }
}

export async function myPlace(period: Period = 'all'): Promise<{ place: number; score: number } | null> {
  try {
    const { data, error } = await supabase.rpc('hunt_my_rank', { p_period: period });
    if (error || !Array.isArray(data) || !data.length) return null;
    return { place: Number(data[0].place), score: Number(data[0].score) };
  } catch {
    return null;
  }
}

export interface MyResult { world: WorldId; level: Difficulty; found: string[]; total: number; score: number; seconds: number }

/** The player's saved bests from the database, or null when it can't be reached. */
export async function fetchMyResults(userId: string): Promise<MyResult[] | null> {
  try {
    const { data, error } = await supabase.from('hunt_results').select('world, level, found, total, score, seconds').eq('user_id', userId);
    if (error || !data) return null;
    return data as MyResult[];
  } catch {
    return null;
  }
}

// ── Report history: confirmed reports of planted bugs, once per bug ──

export interface HuntReport {
  world: WorldId;
  level: Difficulty;
  bug_id: string;
  title: string;
  severity: string | null;
  steps: string;
  expected: string;
  actual: string;
  flag: string;
  bonus: number;
  created_at: string;
}

/** Saves a confirmed report. A bug already in the history is left as it was. */
export async function saveHuntReport(r: Omit<HuntReport, 'created_at'>): Promise<boolean> {
  const player = await getPlayer();
  if (!player) return false;
  try {
    const { error } = await supabase.from('hunt_reports').upsert(
      {
        world: r.world,
        level: r.level,
        bug_id: r.bug_id,
        title: r.title.trim().slice(0, 120),
        severity: r.severity || null,
        steps: r.steps.slice(0, 2000),
        expected: r.expected.slice(0, 1000),
        actual: r.actual.slice(0, 1000),
        flag: r.flag.slice(0, 200),
        bonus: Math.max(0, Math.min(5, r.bonus)),
      },
      { onConflict: 'user_id,world,level,bug_id', ignoreDuplicates: true },
    );
    return !error;
  } catch {
    return false;
  }
}

/** The signed-in player's report history (optionally one level), newest first; null when offline. */
export async function fetchHuntReports(world?: WorldId, level?: Difficulty): Promise<HuntReport[] | null> {
  const player = await getPlayer();
  if (!player) return [];
  try {
    let q = supabase
      .from('hunt_reports')
      .select('world, level, bug_id, title, severity, steps, expected, actual, flag, bonus, created_at')
      .eq('user_id', player.userId);
    if (world) q = q.eq('world', world);
    if (level) q = q.eq('level', level);
    const { data, error } = await q.order('created_at', { ascending: false }).limit(500);
    if (error || !data) return null;
    return data as HuntReport[];
  } catch {
    return null;
  }
}

// ── Findings: real bugs players report outside the planted ones ──

export type FindingWorld = WorldId | 'site';
export type FindingKind = 'functional' | 'non_functional';
export type FindingStatus = 'open' | 'accepted' | 'fixed' | 'wont_fix' | 'duplicate';

export interface FindingInput {
  world: FindingWorld;
  level?: Difficulty | null;
  kind: FindingKind;
  severity?: string | null;
  title: string;
  steps: string;
  expected: string;
  actual: string;
  target?: string;
}

export interface Finding extends Required<Omit<FindingInput, 'level' | 'severity'>> {
  id: string;
  level: Difficulty | null;
  severity: string | null;
  status: FindingStatus;
  admin_note: string;
  points: number;
  created_at: string;
  reviewed_at: string | null;
  /** Only in the admin backlog. */
  nickname?: string;
}

/** Points the admin usually gives an accepted finding. */
export const FINDING_POINTS = 15;

const cut = (v: string | undefined, n: number) => (v ?? '').trim().slice(0, n);

export async function sendFinding(f: FindingInput): Promise<{ ok: true } | { ok: false; error: string }> {
  const player = await getPlayer();
  if (!player) return { ok: false, error: 'Sign in to send a finding.' };
  try {
    const { error } = await supabase.from('hunt_findings').insert({
      world: f.world,
      level: f.level ?? null,
      kind: f.kind,
      severity: f.severity || null,
      title: cut(f.title, 120),
      steps: cut(f.steps, 2000),
      expected: cut(f.expected, 1000),
      actual: cut(f.actual, 1000),
      target: cut(f.target, 200),
    });
    if (error) {
      if (/finding_limit/.test(error.message)) return { ok: false, error: 'You’ve sent 20 findings today. Try again tomorrow.' };
      if (error.code === '23514') return { ok: false, error: 'Give the finding a title of 3 to 120 characters.' };
      return { ok: false, error: 'Couldn’t send it. Check your connection and try again.' };
    }
    window.dispatchEvent(new Event(FINDINGS_EVENT));
    return { ok: true };
  } catch {
    return { ok: false, error: 'Couldn’t send it. Check your connection and try again.' };
  }
}

export const FINDINGS_EVENT = 'bug-hunt:findings';

/** The signed-in player's own findings, newest first; null when offline. */
export async function fetchMyFindings(): Promise<Finding[] | null> {
  const player = await getPlayer();
  if (!player) return [];
  try {
    const { data, error } = await supabase
      .from('hunt_findings')
      .select('id, world, level, kind, severity, title, steps, expected, actual, target, status, admin_note, points, created_at, reviewed_at')
      .eq('user_id', player.userId)
      .order('created_at', { ascending: false })
      .limit(200);
    if (error || !data) return null;
    return data as Finding[];
  } catch {
    return null;
  }
}

/** Admin only: every finding with the sender's nickname. */
export async function fetchBacklog(): Promise<Finding[] | null> {
  try {
    const { data, error } = await supabase.rpc('hunt_findings_backlog');
    if (error || !Array.isArray(data)) return null;
    return data as Finding[];
  } catch {
    return null;
  }
}

/** Admin only: move a finding through the backlog. */
export async function reviewFinding(id: string, patch: { status: FindingStatus; points: number; admin_note: string }): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('hunt_findings')
      .update({ status: patch.status, points: Math.max(0, Math.min(100, Math.round(patch.points))), admin_note: cut(patch.admin_note, 1000) })
      .eq('id', id);
    if (error) return false;
    window.dispatchEvent(new Event(FINDINGS_EVENT));
    window.dispatchEvent(new Event(BOARD_EVENT));
    return true;
  } catch {
    return false;
  }
}

function friendly(message: string): string {
  if (/rate limit|too many/i.test(message)) return 'Too many emails sent. Wait a minute and try again.';
  if (/signups? not allowed|disabled/i.test(message)) return 'Sign-in isn’t open yet. Try again later.';
  if (/invalid.*email/i.test(message)) return 'That email address doesn’t look right.';
  return message;
}
