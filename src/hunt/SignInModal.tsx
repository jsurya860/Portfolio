import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Mail, Shuffle, ShieldCheck, UserRound, X } from 'lucide-react';
import { AUTO_NAME, BOARD_EVENT, NICKNAME_RULE, saveNickname, sendCode, suggestNickname, verifyCode, type Player } from '../lib/huntApi';
import { isGuest, startGuest } from '../lib/guest';
import { track } from '../lib/analytics';
import './map/map.css';

/*
 * Sign-in for Bug Hunt, QA Daily and the mock exams (one account for all). Three steps:
 *   1. email  → we email a one-time code (OTP), no link
 *   2. code   → typed here; this browser then stays signed in
 *   3. name   → only for a new player, who still has the automatic tester_ name
 * Returning players skip step 3 and go straight into the hunt they picked.
 * Or they skip all of it and continue as a guest.
 */

const TITLES = {
  hunt: 'Verify your email to start hunting',
  daily: 'Verify your email to start your streak',
  exam: 'Verify your email to save your progress',
};

export default function SignInModal({ player, onClose, onSignedIn, onGuest, allowGuest = true, purpose = 'hunt' }: {
  player: Player | null;
  onClose: () => void;
  /** Where the player is signing in from, for the wording. */
  purpose?: 'hunt' | 'daily' | 'exam';
  /** After choosing to continue as a guest. */
  onGuest?: () => void;
  /** False where an account is really needed. */
  allowGuest?: boolean;
  /** Re-read the player after verifying or naming. */
  onSignedIn: () => void;
}) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [nick, setNick] = useState('');
  // A ready-made name: Tab (or just pressing the button) takes it, so nobody has to type.
  const [idea, setIdea] = useState(suggestNickname);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const card = useRef<HTMLDivElement>(null);

  const step: 'email' | 'code' | 'name' = player ? 'name' : sent ? 'code' : 'email';

  useEffect(() => {
    setError('');
    card.current?.querySelector<HTMLInputElement>('input')?.focus();
  }, [step]);

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    setBusy(true);
    setError('');
    const res = await sendCode(email);
    setBusy(false);
    if (res.ok) {
      setSent(true);
      track('hunt_signin', { step: 'code_sent' });
    } else setError(res.error ?? 'Something went wrong.');
  };

  const check = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await verifyCode(email, code);
    setBusy(false);
    if (res.ok) {
      track('hunt_signin', { step: 'verified' });
      onSignedIn();
    } else setError(res.error ?? 'Something went wrong.');
  };

  const name = async (e: FormEvent) => {
    e.preventDefault();
    if (!player) return;
    const wanted = nick.trim() || idea;
    if (AUTO_NAME.test(wanted)) {
      setError('Pick a name of your own.');
      return;
    }
    setBusy(true);
    setError('');
    const res = await saveNickname(player.userId, wanted);
    setBusy(false);
    if (res.ok) {
      track('hunt_signin', { step: 'named', suggested: wanted === idea });
      window.dispatchEvent(new Event(BOARD_EVENT));
      onSignedIn();
    } else {
      setError(res.error ?? 'Something went wrong.');
      // The suggestion was taken: offer another one.
      if (!nick.trim()) setIdea(suggestNickname());
    }
  };

  const offerGuest = allowGuest && !player && !isGuest();
  const guest = () => {
    track('guest_start', { from: purpose });
    startGuest();
    onGuest?.();
  };

  // Closing is allowed, but the hunt only starts once the player has a name.
  const kicker = step === 'name' ? 'Almost there' : 'One-time check';
  const title = step === 'name' ? 'Pick the name shown on Top Testers' : TITLES[purpose];

  return (
    <div className="hb-modal" role="dialog" aria-modal="true" aria-labelledby="hb-modal-title" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className="hb-modal__card" ref={card}>
        <button type="button" className="hb-modal__close" onClick={onClose} aria-label="Close"><X className="w-4 h-4" /></button>
        <p className="hm-panel__kicker">{kicker}</p>
        <h2 id="hb-modal-title" className="hm-panel__title">{title}</h2>

        {step === 'email' && (
          <form className="hb-signin" onSubmit={send}>
            <p className="hb-player__text">
              Enter your email once. We email you a one-time code. After that this browser remembers you. The same account keeps your mock exam results, QA Daily streak and Bug Hunt points, and only you can see your progress. Your email is never shown.
            </p>
            <label className="hb-field">
              <span>Email</span>
              <input type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <button type="submit" className="btn btn--primary btn--sm" disabled={busy}>
              <ShieldCheck className="w-4 h-4" aria-hidden="true" /> {busy ? 'Sending…' : 'Send code'}
            </button>
            {error && <p className="hb-error" role="alert">{error}</p>}
          </form>
        )}

        {step === 'code' && (
          <div className="hb-signin">
            <p className="hb-player__text">
              <Mail className="w-4 h-4" aria-hidden="true" /> We sent a code to <strong>{email}</strong>. Type it here. It can take a minute to arrive; check spam too.
            </p>
            <form className="hb-form" onSubmit={check}>
              <label className="sr-only" htmlFor="hb-code">6-digit code</label>
              <input id="hb-code" inputMode="numeric" autoComplete="one-time-code" maxLength={10} placeholder="123456" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
              <button type="submit" className="btn btn--primary btn--sm" disabled={busy || code.length < 6}>{busy ? 'Checking…' : 'Verify'}</button>
            </form>
            {error && <p className="hb-error" role="alert">{error}</p>}
            <div className="hb-links">
              <button type="button" className="hb-link" disabled={busy} onClick={() => send()}>Send a new code</button>
              <button type="button" className="hb-link" onClick={() => { setSent(false); setCode(''); }}>Use another email</button>
            </div>
          </div>
        )}

        {offerGuest && (
          <div className="hb-or">
            <button type="button" className="btn btn--ghost btn--sm" onClick={guest}>
              <UserRound className="w-4 h-4" aria-hidden="true" /> Continue as guest
            </button>
            <p className="muted small">
              No email needed. Your progress stays in this browser only{purpose === 'hunt' && ', and you’re not on Top Testers'}. You can verify your email later and keep it.
            </p>
          </div>
        )}

        {step === 'name' && (
          <form className="hb-signin" onSubmit={name}>
            <p className="hb-player__text">Your email is verified. This is the only name other players see.</p>
            <label className="hb-field" htmlFor="hb-nick">
              <span>Nickname</span>
            </label>
            <div className="hb-nick">
              <input
                id="hb-nick"
                maxLength={20}
                pattern={NICKNAME_RULE.source.slice(1, -1)}
                placeholder={idea}
                value={nick}
                onChange={(e) => setNick(e.target.value)}
                onKeyDown={(e) => {
                  // Tab on an empty field takes the suggestion instead of leaving.
                  if (e.key === 'Tab' && !e.shiftKey && !nick) {
                    e.preventDefault();
                    setNick(idea);
                  }
                }}
                aria-describedby="hb-nick-hint"
                autoComplete="off"
                spellCheck={false}
              />
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => { const next = suggestNickname(); setIdea(next); setNick(next); }} aria-label="Suggest another nickname" title="Suggest another">
                <Shuffle className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <p id="hb-nick-hint" className="muted small">
              {nick ? '3 to 20 letters, digits or _. You can change it later.' : <>Press <kbd>Tab</kbd> to use <strong>{idea}</strong>, or type your own.</>}
            </p>
            <button type="submit" className="btn btn--primary btn--sm" disabled={busy || (!!nick.trim() && !NICKNAME_RULE.test(nick.trim()))}>
              {busy ? 'Saving…' : nick.trim() ? (purpose === 'hunt' ? 'Start hunting' : 'Save nickname') : `Start as ${idea}`}
            </button>
            {error && <p className="hb-error" role="alert">{error}</p>}
          </form>
        )}
      </div>
    </div>
  );
}

