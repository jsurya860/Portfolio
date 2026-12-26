// Emails the site owner when the QA Daily calendar is running low.
// Run once a day by .github/workflows/daily-reminder.yml. The email uses the
// contact form's EmailJS template, so it arrives where contact messages do.
//
//   node scripts/daily-reminder.mjs          send only on a reminder day
//   node scripts/daily-reminder.mjs --test   send now, to check the setup
//   add --dry-run to print the email instead of sending it

const REMIND_AT = [14, 7, 3, 1, 0]; // scheduled days left after today
const TIME_ZONE = 'Asia/Kathmandu';

const test = process.argv.includes('--test');
const dryRun = process.argv.includes('--dry-run');

function env(name) {
  const value = process.env[name];
  if (!value) {
    console.error(`::error::The ${name} repository secret is not set.`);
    process.exit(1);
  }
  return value;
}

const url = env('SUPABASE_URL');
const key = env('SUPABASE_ANON_KEY');
// en-CA formats dates as YYYY-MM-DD.
const today = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(new Date());

const res = await fetch(`${url}/rest/v1/daily_schedule?select=day&day=gte.${today}&order=day.asc`, {
  headers: { apikey: key, Authorization: `Bearer ${key}` },
});
if (!res.ok) {
  console.error(`::error::Couldn't read the calendar (${res.status}).`);
  process.exit(1);
}
const days = (await res.json()).map((r) => r.day);
const left = days.filter((d) => d > today).length;
console.log(`${left} scheduled days left after ${today}.`);

// An empty calendar means it was cleared or ran out earlier: the last reminder already went out.
const due = REMIND_AT.includes(left) && days.length > 0;
if (!due && !test) {
  console.log('No reminder due today.');
  process.exit(0);
}

const last = days.at(-1);
const count = left === 0 ? 'no scheduled questions left after today' : left === 1 ? '1 scheduled question left after today' : `${left} scheduled questions left after today`;
const message = [
  test ? '[Test] QA Daily reminder' : 'QA Daily reminder: add more questions',
  `Your calendar has ${count}.${last ? ` The last one is on ${last}.` : ''}`,
  'To keep the daily question and your LinkedIn posts going without repeats:\n1. Open https://joshisurya.com.np/?admin=true and go to Daily Questions.\n2. Add new questions with "New question".\n3. Click "Fill calendar" to schedule them.',
].join('\n\n');

if (dryRun) {
  console.log(message);
  process.exit(0);
}

const sent = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    service_id: env('EMAILJS_SERVICE_ID'),
    template_id: env('EMAILJS_TEMPLATE_ID'),
    user_id: env('EMAILJS_PUBLIC_KEY'),
    accessToken: env('EMAILJS_PRIVATE_KEY'),
    template_params: { from_name: 'QA Daily reminder', from_email: 'noreply@joshisurya.com.np', to_name: 'Surya', message },
  }),
});
if (!sent.ok) {
  console.error(`::error::EmailJS ${sent.status}: ${(await sent.text()).slice(0, 200)}`);
  process.exit(1);
}
console.log('Reminder sent.');
