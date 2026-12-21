// Bug Hunt sign-in code, sent with EmailJS instead of Supabase's link email.
//
// POST { email } from the site:
//   1. rate-limits by email and IP (hunt_otp_allow in the database)
//   2. asks Supabase Auth for a one-time code for that email (creating the
//      account on first use). Supabase itself sends no email here.
//   3. sends the code with the EmailJS REST API, using a private key that
//      never reaches the browser.
// The browser then calls supabase.auth.verifyOtp({ email, token, type: 'email' }).
//
// Secrets (supabase secrets set ...): EMAILJS_SERVICE_ID, EMAILJS_OTP_TEMPLATE_ID,
// EMAILJS_PUBLIC_KEY, EMAILJS_PRIVATE_KEY, HUNT_ALLOWED_ORIGINS (comma-separated).
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
// Deploy: supabase functions deploy hunt-otp --no-verify-jwt

import { createClient } from 'npm:@supabase/supabase-js@2';

const ORIGINS = (Deno.env.get('HUNT_ALLOWED_ORIGINS') ?? 'https://joshisurya.com.np,http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function headers(origin: string): Record<string, string> {
  return {
    // Echo the caller so the browser can read our error messages; the origin
    // check below is what actually refuses other sites.
    'Access-Control-Allow-Origin': origin || ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
    'Content-Type': 'application/json',
  };
}

function reply(body: unknown, status: number, origin: string): Response {
  return new Response(JSON.stringify(body), { status, headers: headers(origin) });
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin') ?? '';
  if (req.method === 'OPTIONS') return new Response('ok', { headers: headers(origin) });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed.' }, 405, origin);
  if (!ORIGINS.includes(origin)) return reply({ error: 'Not allowed from this site.' }, 403, origin);

  const body = await req.json().catch(() => ({}));
  const email = String(body?.email ?? '').trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return reply({ error: 'That email address doesn’t look right.' }, 400, origin);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
  const { data: allowed, error: limitError } = await admin.rpc('hunt_otp_allow', { p_email: email, p_ip: ip });
  if (limitError) return reply({ error: 'Sign-in isn’t ready yet. Try again later.' }, 500, origin);
  if (!allowed) return reply({ error: 'Too many codes asked for. Wait a minute and try again.' }, 429, origin);

  // A code for an existing account, or create the account first.
  let link = await admin.auth.admin.generateLink({ type: 'magiclink', email });
  if (link.error) {
    await admin.auth.admin.createUser({ email });
    link = await admin.auth.admin.generateLink({ type: 'magiclink', email });
  }
  const code = link.data?.properties?.email_otp;
  if (link.error || !code) return reply({ error: 'Couldn’t make a code. Try again.' }, 500, origin);

  const sent = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: Deno.env.get('EMAILJS_SERVICE_ID'),
      template_id: Deno.env.get('EMAILJS_OTP_TEMPLATE_ID'),
      user_id: Deno.env.get('EMAILJS_PUBLIC_KEY'),
      accessToken: Deno.env.get('EMAILJS_PRIVATE_KEY'),
      // The EmailJS template's "To Email" field is {{email}} ({{to_email}} also works).
      template_params: { email, to_email: email, code },
    }),
  });
  if (!sent.ok) {
    // EmailJS explains what's wrong in plain text, e.g. "The template ID is invalid"
    // or "API calls are disabled for non-browser applications". It holds no secrets.
    const why = (await sent.text().catch(() => '')).slice(0, 200);
    console.error('EmailJS', sent.status, why);
    return reply({ error: `Couldn’t send the email (EmailJS ${sent.status}: ${why || 'no details'}).` }, 502, origin);
  }

  return reply({ ok: true }, 200, origin);
});
