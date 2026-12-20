import type { BugDef, Difficulty } from '../../types';

/*
 * Bugs planted in Lumen Bank (./World.tsx), a fictional internet bank.
 * Spots in the world use the same ids. Every bug is only switched on in its own level.
 */
export const SECURITY_BUGS: BugDef[] = [
  // ── Easy ──
  {
    id: 'login-enum',
    level: 'easy',
    kind: 'repro',
    severity: 'medium',
    title: 'Login errors reveal which usernames exist',
    hint: 'Sign in with a username that surely doesn’t exist, then with a real one and a wrong password. Compare the messages.',
    explanation:
      'An unknown username says "No account found…" while a known one says "Incorrect password for…". An attacker can use the difference to build a list of real customers, then target only those with password guessing or phishing.',
    lesson: 'Failed logins must give one generic message ("Username or password is incorrect") whatever went wrong. Always compare error messages across cases.',
    tag: 'OWASP A07:2021 Auth Failures · CWE-204',
  },
  {
    id: 'secret-exposed',
    level: 'easy',
    kind: 'visible',
    severity: 'high',
    title: 'Live payment API key printed in the page footer',
    hint: 'Read the small print at the very bottom of the page.',
    explanation:
      'A debug line left in the footer prints the production payment-gateway key. Anyone who opens the page can copy it and call the payment API as the bank.',
    lesson: 'Look for leftovers of development: debug strips, comments, console output, config in JS bundles. Secrets never belong in anything the browser receives.',
    tag: 'OWASP A05:2021 Misconfiguration · CWE-200',
  },
  {
    id: 'pwd-in-url',
    level: 'easy',
    kind: 'repro',
    severity: 'high',
    title: 'Password is sent in the URL after sign-in',
    hint: 'Sign in, then read the address bar and the login request in the Network tab.',
    explanation:
      'The login form uses GET, so the username and password end up in the query string. URLs are kept in browser history, server and proxy logs, and the Referer header, so the password leaks to all of them.',
    lesson: 'Credentials, tokens and personal data must travel in a POST body or header, never in the URL. Check the address bar and the request line after every form submit.',
    tag: 'OWASP A04:2021 Insecure Design · CWE-598',
  },
  {
    id: 'stack-trace',
    level: 'easy',
    kind: 'repro',
    severity: 'medium',
    title: 'Bad transfer amount shows a full stack trace',
    hint: 'On the transfer page, type letters instead of a number in the amount.',
    explanation:
      'The server crashes on a non-numeric amount and the page shows the raw exception: class names, file paths, line numbers and even the database host. That is a map of the system for an attacker.',
    lesson: 'Feed every field unexpected input (letters, symbols, very long text). Errors shown to users should be short and friendly; details belong in server logs only.',
    tag: 'OWASP A05:2021 Misconfiguration · CWE-209',
  },

  // ── Intermediate ──
  {
    id: 'idor-statement',
    level: 'intermediate',
    kind: 'repro',
    severity: 'critical',
    title: 'Any customer’s statement opens by changing accountId',
    hint: 'Open Statements and look at the address. What happens with the account number next to yours?',
    explanation:
      'The statement API only checks that you are signed in, not that the account is yours. Changing accountId in the URL or the request shows another customer’s name, balance and transactions.',
    lesson: 'Whenever an ID appears in a URL or request, swap it for someone else’s. The server must check ownership on every request (Insecure Direct Object Reference).',
    tag: 'OWASP A01:2021 Broken Access Control · CWE-639',
  },
  {
    id: 'xss-remarks',
    level: 'intermediate',
    kind: 'repro',
    severity: 'high',
    title: 'Transfer remarks run as HTML/script (stored XSS)',
    hint: 'Remarks are shown back on your dashboard and to the receiver. Try a remark containing HTML with an event handler.',
    explanation:
      'Remarks are saved as typed and later written into the page as HTML. A payload like <img src=x onerror=alert(1)> runs in the browser of everyone who views the transaction, including the receiver, and could steal their session.',
    lesson: 'Put HTML/script payloads in every free-text field that is shown again later. Output must be encoded for the place it is written to.',
    tag: 'OWASP A03:2021 Injection · CWE-79',
  },
  {
    id: 'otp-no-limit',
    level: 'intermediate',
    kind: 'repro',
    severity: 'high',
    title: 'Transfer OTP can be guessed: no attempt limit',
    hint: 'Start a transfer and enter a wrong code. Then another. And another. Does anything ever stop you?',
    explanation:
      'The 4-digit OTP allows unlimited wrong attempts and never expires the transfer. With only 10,000 possible codes, a script can try them all in minutes and approve a transfer without the victim’s phone.',
    lesson: 'Test every code or PIN check for lockout: count the attempts allowed, and check that the limit can’t be reset by resending the request.',
    tag: 'OWASP A07:2021 Auth Failures · CWE-307',
  },
  {
    id: 'cookie-flags',
    level: 'intermediate',
    kind: 'repro',
    severity: 'medium',
    title: 'Session cookie lacks HttpOnly and Secure flags',
    hint: 'Sign in and open Tester tools → Storage. Read the flags on the session cookie.',
    explanation:
      'lb_session has no HttpOnly flag, so any script on the page (for example an XSS payload) can read it from document.cookie, and no Secure flag, so it can be sent over plain HTTP. SameSite=None also allows cross-site requests to carry it.',
    lesson: 'Inspect every session cookie’s flags: HttpOnly, Secure and SameSite should be set. It is quick to check and often missed.',
    tag: 'OWASP A05:2021 Misconfiguration · CWE-1004, CWE-614',
  },

  // ── Hard ──
  {
    id: 'role-cookie',
    level: 'hard',
    kind: 'repro',
    severity: 'critical',
    title: 'Changing the lb_role cookie to admin opens the admin console',
    hint: 'Look at every cookie the bank sets. Is any of them about who you are allowed to be?',
    explanation:
      'The server reads the user’s role from a plain cookie that the browser controls. Editing lb_role to "admin" gives any customer the staff console with every customer’s balance.',
    lesson: 'Never trust anything the client can edit (cookies, hidden fields, local storage) for authorisation. Try changing them and see if the server notices.',
    tag: 'OWASP A01:2021 Broken Access Control · CWE-565',
  },
  {
    id: 'negative-transfer',
    level: 'hard',
    kind: 'repro',
    severity: 'critical',
    title: 'A negative transfer amount increases your balance',
    hint: 'The form refuses negative amounts. Does the server? Try Edit & resend on the transfer request.',
    explanation:
      'Only the browser checks that the amount is above zero. Sending amount: -5000 straight to the API is accepted, the "debit" of a negative number adds money to your account, and it is taken from the receiver.',
    lesson: 'Client-side validation is for convenience, not security. Replay requests with the checks bypassed: negative, zero, huge and decimal values.',
    tag: 'OWASP A04:2021 Insecure Design · CWE-20',
  },
  {
    id: 'fee-tamper',
    level: 'hard',
    kind: 'repro',
    severity: 'high',
    title: 'The transfer fee is taken from the request, so it can be set to 0',
    hint: 'Read the body of the transfer request in the Network tab. Is there anything in it the server should work out itself?',
    explanation:
      'The browser sends "fee": 25 and the server charges whatever it receives. Resending with a fee of 0 (or a negative fee) skips the charge, and the bank loses money on every transfer.',
    lesson: 'Prices, fees, discounts and totals must be calculated on the server. Look for them in request bodies and tamper with them.',
    tag: 'OWASP A04:2021 Insecure Design · CWE-602',
  },
  {
    id: 'data-leak-response',
    level: 'hard',
    kind: 'repro',
    severity: 'high',
    title: 'Profile API returns the full card number and password hash',
    hint: 'The profile page masks your card. Does the API response behind it do the same?',
    explanation:
      'GET /api/me sends the full card number, CVV, password hash and security answer to the browser, and the page just hides them. Anyone with DevTools, a proxy or an XSS payload can read them.',
    lesson: 'Compare what the API returns with what the UI shows. Hiding data in the UI is not protecting it; the API must only send what is needed.',
    tag: 'OWASP API3:2023 Excessive Data Exposure · CWE-213',
  },

  // ── Super hard ──
  {
    id: 'jwt-none',
    level: 'super',
    kind: 'repro',
    severity: 'critical',
    title: 'Session token with alg "none" is accepted without a signature',
    hint: 'Decode the session token in Storage. What does the header say about how it is signed, and what if it said it isn’t?',
    explanation:
      'The server trusts the token’s own header. With "alg": "none" it skips the signature check, so anyone can edit the payload (role, user) and become another customer or an admin.',
    lesson: 'For JWT-style tokens test: alg none, removed signature, edited payload with the old signature, and expired tokens. The server must pin the algorithm.',
    tag: 'OWASP A02:2021 Cryptographic Failures · CWE-347',
  },
  {
    id: 'reset-token-predictable',
    level: 'super',
    kind: 'repro',
    severity: 'critical',
    title: 'Password reset token is just the username in base64',
    hint: 'Ask for a reset link for your own account and study the token. Could you make one for another customer?',
    explanation:
      'The reset token is base64("sita"). It is not random and never stored, so anyone can build a valid link for any username (base64("bikash")) and take over that account.',
    lesson: 'Reset tokens must be long, random, single-use and expire quickly. Decode every token you see (base64, hex, JWT) and look for patterns.',
    tag: 'OWASP A07:2021 Auth Failures · CWE-640',
  },
  {
    id: 'session-not-invalidated',
    level: 'super',
    kind: 'repro',
    severity: 'high',
    title: 'Old session token still works after signing out',
    hint: 'Sign out, then resend one of the requests you made while signed in.',
    explanation:
      'Sign out only deletes the cookie in the browser. The server never ends the session, so a stolen or copied token keeps working until it is guessed to expire, which it never does here.',
    lesson: 'After logout, replay an old request with the old token. It must get 401. The same goes for password change and session timeout.',
    tag: 'OWASP A07:2021 Auth Failures · CWE-613',
  },
  {
    id: 'open-redirect',
    level: 'super',
    kind: 'repro',
    severity: 'medium',
    title: 'Login redirects to any external site through ?next=',
    hint: 'The login page remembers where to send you afterwards. Where is that kept, and does it have to be on lumenbank.example?',
    explanation:
      'After sign-in the app follows the next parameter wherever it points. A phishing link like lumenbank.example/login?next=https://… shows the real bank, then hands the victim to a fake page that asks for their card.',
    lesson: 'Test every redirect parameter (next, returnUrl, redirect) with an external URL, //host and encoded variants. Only relative paths or an allow-list should be accepted.',
    tag: 'OWASP A01:2021 Broken Access Control · CWE-601',
  },
];

export const SECURITY_META: {
  product: string;
  tagline: string;
  blurb: string;
  accent: string;
  startUrl: string;
  briefing: Record<Difficulty, string>;
} = {
  product: 'Lumen Bank internet banking',
  tagline: 'Pen-test a bank with built-in DevTools',
  blurb:
    'Lumen Bank is about to launch internet banking. Sign in, move money, and use the built-in Network and Storage tools to edit requests and cookies the way a real security tester would.',
  accent: '#E0A33A',
  startUrl: 'lumenbank.example/login',
  briefing: {
    easy:
      'Lumen Bank goes live on Monday and wants a first security pass. Sign in with the tester account, read every message and look closely at what the page and the address bar give away.',
    intermediate:
      'The basics are covered; now use technique. Change IDs, feed free-text fields things they don’t expect, and check how codes and cookies are protected. Open Tester tools.',
    hard:
      'Find out what the server really checks. Edit & resend requests, edit cookies, and compare what the API returns with what the screen shows.',
    super:
      'An attacker chains small weaknesses. Study the session token, the password reset flow, what happens after sign-out, and where the login page sends you next.',
  },
};
