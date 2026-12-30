// Sends QA Daily LinkedIn posts to Buffer, which publishes them at the time set
// in the admin calendar. Run by .github/workflows/linkedin-buffer.yml.
//
// Only posts due within the next 24 hours are sent, so the calendar can be
// changed until then. A post is never sent twice: Buffer is asked first whether
// it already has the question. Days marked as posted are skipped.
//
// It imports the site's TypeScript, so bundle it first:
//   npx esbuild scripts/linkedin-buffer.mjs --bundle --platform=node --format=esm --outfile=tmp.mjs
//   node tmp.mjs            add --dry-run to print the posts instead of sending them

import { mergeBank } from '../src/daily/bank.ts';
import { fullPost } from '../src/daily/linkedin.ts';

const HOURS_AHEAD = 24; // GitHub skips many hourly runs: gaps of 11 hours are normal. Same as BUFFER_HOURS in src/daily/schedule.ts
const MINUTES_NEEDED = 2; // Buffer needs a time that is still ahead
const UTC_OFFSET = '+05:45'; // Nepal: calendar times are the admin's local time
const TIME_ZONE = 'Asia/Kathmandu';

const dryRun = process.argv.includes('--dry-run');
const { SUPABASE_URL, SUPABASE_ANON_KEY, BUFFER_API_KEY, BUFFER_CHANNEL_ID } = process.env;
const BUFFER_URL = process.env.BUFFER_API_URL || 'https://api.buffer.com';

function fail(message) {
  console.error(`::error::${message}`);
  process.exit(1);
}

async function table(path) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
  });
  if (!res.ok) fail(`Couldn't read the calendar (${res.status}). Have all the daily_schedule migrations been run?`);
  return res.json();
}

async function buffer(query, variables) {
  const res = await fetch(BUFFER_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${BUFFER_API_KEY}` },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json().catch(() => null);
  const error = body?.errors?.[0];
  if (res.status === 401 || error?.extensions?.code === 'UNAUTHORIZED') fail('Buffer refused the API key. Create a new one and update the BUFFER_API_KEY secret.');
  if (!res.ok || error || !body?.data) fail(`Buffer ${res.status}: ${error?.message ?? 'unexpected answer'}`);
  return body.data;
}

/** The connected LinkedIn channel: the personal profile unless BUFFER_CHANNEL_ID says otherwise. */
async function findChannel() {
  const { account } = await buffer('query { account { organizations { id } } }');
  const found = [];
  for (const { id: organizationId } of account.organizations) {
    const { channels } = await buffer(
      'query Channels($input: ChannelsInput!) { channels(input: $input) { id service type isDisconnected isLocked } }',
      { input: { organizationId } },
    );
    for (const c of channels) if (String(c.service).toLowerCase() === 'linkedin') found.push({ ...c, organizationId });
  }
  const profiles = found.filter((c) => c.type === 'profile');
  const matches = BUFFER_CHANNEL_ID ? found.filter((c) => c.id === BUFFER_CHANNEL_ID) : profiles.length ? profiles : found;
  if (matches.length === 0) fail('No LinkedIn channel found in Buffer. Connect your LinkedIn profile there.');
  if (matches.length > 1) fail('Buffer has more than one LinkedIn channel. Set the BUFFER_CHANNEL_ID secret to the one to use.');
  if (matches[0].isDisconnected || matches[0].isLocked) fail('Buffer has lost access to LinkedIn. Open Buffer and reconnect your profile.');
  return matches[0];
}

if (!BUFFER_API_KEY && !dryRun) {
  console.log('::notice::BUFFER_API_KEY is not set, so LinkedIn posts are not sent to Buffer.');
  process.exit(0);
}
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) fail('The Supabase secrets are not set.');

const now = Date.now();
const nepalDay = (time) => new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(new Date(time));
const DAY = 86_400_000;
const rows = await table(
  `daily_schedule?select=day,question_id,post_time,posted_at,caption&day=gte.${nepalDay(now - DAY)}&day=lte.${nepalDay(now + DAY)}&order=day.asc`,
);
const dueAt = (r) => new Date(`${r.day}T${r.post_time.slice(0, 8)}${UTC_OFFSET}`);
const due = rows.filter((r) => {
  const wait = dueAt(r).getTime() - now;
  return !r.posted_at && wait >= MINUTES_NEEDED * 60_000 && wait <= HOURS_AHEAD * 3_600_000;
});
// A green tick alone would look as if the post went out, so say when it was missed.
for (const r of rows) {
  const wait = dueAt(r).getTime() - now;
  if (!r.posted_at && r.day === nepalDay(now) && wait < MINUTES_NEEDED * 60_000) {
    console.log(`::warning::Today's post (${r.question_id}) was set for ${r.post_time.slice(0, 5)}, which has passed or is under ${MINUTES_NEEDED} minutes away. If it isn't in Buffer yet, choose a later time in the admin and run this again.`);
  }
}
if (due.length === 0) {
  console.log(`::notice::Nothing to send: no unposted day is due between ${MINUTES_NEEDED} minutes and ${HOURS_AHEAD} hours from now.`);
  process.exit(0);
}

const bank = new Map(mergeBank(await table('qa_questions?select=*&order=created_at.asc,id.asc')).map((q) => [q.id, q]));
const posts = [];
for (const r of due) {
  const question = bank.get(r.question_id);
  if (!question) {
    console.log(`::warning::${r.day}: ${r.question_id} is hidden or deleted, so nothing was sent.`);
    continue;
  }
  const yesterday = rows.find((x) => x.day === nepalDay(new Date(`${r.day}T12:00:00${UTC_OFFSET}`).getTime() - DAY));
  posts.push({ row: r, question, text: fullPost(question, r.day, r.caption, yesterday && bank.get(yesterday.question_id)) });
}

if (dryRun) {
  for (const p of posts) console.log(`--- ${p.row.day} at ${dueAt(p.row).toISOString()}\n${p.text}`);
  process.exit(0);
}
if (posts.length === 0) process.exit(0);

const channel = await findChannel();
// Latest first: everything still waiting, then the most recently published.
const existing = await buffer(
  `query Posts($input: PostsInput!) { posts(first: 50, input: $input) { edges { node { text dueAt } } } }`,
  { input: { organizationId: channel.organizationId, filter: { channelIds: [channel.id] }, sort: [{ field: 'dueAt', direction: 'desc' }] } },
);
const sent = existing.posts.edges.map((e) => e.node);

for (const { row, question, text } of posts) {
  const at = dueAt(row);
  if (sent.some((p) => p.text?.includes(question.question) || (p.dueAt && new Date(p.dueAt).getTime() === at.getTime()))) {
    console.log(`${row.day}: ${row.question_id} is already in Buffer.`);
    continue;
  }
  const { createPost } = await buffer(
    `mutation CreatePost($input: CreatePostInput!) {
      createPost(input: $input) {
        ... on PostActionSuccess { post { id } }
        ... on MutationError { message }
      }
    }`,
    { input: { channelId: channel.id, text, schedulingType: 'automatic', mode: 'customScheduled', dueAt: at.toISOString() } },
  );
  if (!createPost?.post?.id) fail(`Buffer didn't accept ${row.day}: ${createPost?.message ?? 'no reason given'}`);
  console.log(`${row.day}: ${row.question_id} sent to Buffer for ${at.toISOString()}.`);
}
