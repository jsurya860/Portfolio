import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Code2, Cookie, Globe, RotateCw, TerminalSquare } from 'lucide-react';
import type { WorldApi } from '../../types';
import { CTF_BUGS } from './bugs';
import { b64, fromHex, makeJwt, readJwt, resolvePath, rot13, sha256, toHex, unb64, xor, b64url } from './ctfKit';
import './ctf.css';

/*
 * Operation Night Owl: a capture-the-flag ops console.
 * Left: the target site (lalpatey.np) in a mini browser with View source and Storage.
 * Right/below: the player's own terminal with a small fake file system.
 * Only the current level's flags are planted: has(id) decides.
 */

const F = (id: string) => CTF_BUGS.find((b) => b.id === id)!.flag!;
const HOST = 'https://lalpatey.np';
const HOME = '/home/owl';
const XOR_KEY = 'nightowl';
const STAFF_USER = 'bthapa';
// The puzzle's wordlist. The staff account uses one of these words (it is meant to be cracked),
// so the answer is picked from the list instead of being written out as a credential.
const WORDLIST = ['123456', 'namaste', 'nepal123', 'kathmandu', 'letmein', 'himalaya1', 'everest', 'qwerty', 'dashain2023', 'pokhara', 'iloveyou', 'admin', 'sagarmatha2024', 'lalpatey', 'tihar2024', 'momo4life', 'welcome1'];
const STAFF_WORD = WORDLIST[12];
// Other leaked users have random values that are never in the wordlist, so their hashes can't be cracked.
const OTHER_USERS = ['rshrestha', 'amagar', 'sgurung'];
const randomWord = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(36)).join('');
const SPLIT_A = F('i-split-flag').slice(0, 15);
const SPLIT_B = F('i-split-flag').slice(15);
const FRAG = F('s-fragments');
const FRAGS = [FRAG.slice(0, 9), FRAG.slice(9, 17), FRAG.slice(17, 24), b64(FRAG.slice(24))];

interface Page {
  status: number;
  type: 'html' | 'text' | 'json' | 'js';
  source: string;
  headers?: Record<string, string>;
  body?: ReactNode;
}

type Line = { kind: 'in' | 'out' | 'err' | 'ok'; text: string };

export default function CtfWorld({ has, setUrl, log }: WorldApi) {
  const [path, setPath] = useState('/');
  const [address, setAddress] = useState(`${HOST}/`);
  const [tab, setTab] = useState<'page' | 'source' | 'storage'>('page');
  const [cookies, setCookies] = useState<Record<string, string>>(() => {
    const c: Record<string, string> = { sessionid: '8f3a91c2e7' };
    if (has('e-cookie')) c.promo_code = F('e-cookie');
    if (has('i-cookie-admin')) c.isAdmin = 'false';
    if (has('s-expired-token')) c.vault_token = makeJwt({ sub: 'night-owl-implant', scope: 'vault:read', exp: 1704067200 });
    return c;
  });
  const local = useMemo(() => {
    const l: Record<string, string> = { theme: 'light', last_visit: '2026-12-19' };
    if (has('i-split-flag')) l.debug_tail = SPLIT_B;
    return l;
  }, [has]);
  const [staffOk, setStaffOk] = useState(false);
  const [loginMsg, setLoginMsg] = useState('');
  const [hashes, setHashes] = useState<Record<string, string>>({});

  // Password hashes for the leaked dump are computed once (SHA-256, unsalted on purpose).
  useEffect(() => {
    if (!has('s-chain-login')) return;
    let live = true;
    Promise.all([[STAFF_USER, STAFF_WORD] as [string, string], ...OTHER_USERS.map((u) => [u, randomWord()] as [string, string])].map(async ([u, w]) => [u, await sha256(w)] as const)).then((rows) => {
      if (live) setHashes(Object.fromEntries(rows));
    });
    return () => { live = false; };
  }, [has]);

  // ── The target site ──
  const route = (p: string, jar: Record<string, string> = cookies): Page => {
    const [pathname, query = ''] = p.split('?');
    const q = new URLSearchParams(query);
    const nav = '<nav><a href="/">Home</a> <a href="/about">About</a> <a href="/blog">Blog</a> <a href="/track">Track</a>' + (has('h-jwt-payload') || has('s-chain-login') ? ' <a href="/login">Partner login</a>' : '') + '</nav>';
    const html = (title: string, inner: string, extraHead = '') =>
      `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <title>${title} · Lalpatey Logistics</title>\n  <link rel="stylesheet" href="/static/site.css">${extraHead}\n</head>\n<body>\n  ${nav}\n${inner}\n</body>\n</html>`;

    switch (pathname) {
      case '/':
      case '/index.html': {
        const voucher = has('e-base64-voucher') ? b64(F('e-base64-voucher')) : null;
        const inner = [
          '  <header class="hero">',
          '    <h1>Moving Nepal since 1998</h1>',
          '    <p>Same-day cargo between Kathmandu, Pokhara and Biratnagar.</p>',
          '  </header>',
          has('e-source-comment') ? `  <!-- TODO (Ramesh): remove before launch -> ${F('e-source-comment')} -->` : '  <!-- hero image swapped 2026-11 -->',
          voucher ? `  <p class="voucher">Festival voucher: <code>${voucher}</code></p>` : '',
          has('h-traversal') ? '  <a href="/download?file=manifest.pdf">Download this week’s cargo manifest</a>' : '',
          has('i-js-endpoint') ? '  <script src="/static/app.js"></script>' : '  <script src="/static/main.min.js"></script>',
        ].filter(Boolean).join('\n');
        return {
          status: 200,
          type: 'html',
          source: html('Home', inner),
          headers: has('i-split-flag') ? { 'X-Debug-Part': SPLIT_A } : undefined,
          body: (
            <>
              <section className="ll-hero">
                <p className="ll-kicker">Lalpatey Logistics</p>
                <h1>Moving Nepal since 1998</h1>
                <p>Same-day cargo between Kathmandu, Pokhara and Biratnagar.</p>
                <button type="button" className="ll-btn" onClick={() => go('/track')}>Track a shipment</button>
              </section>
              <section className="ll-cards">
                {['Express cargo', 'Cold chain', 'Customs clearing'].map((s) => <div key={s} className="ll-card"><strong>{s}</strong><span>From Rs 450 / kg</span></div>)}
              </section>
              {voucher && <p className="ll-voucher">Festival voucher: <code>{voucher}</code></p>}
              {has('h-traversal') && <p><a className="ll-link" onClick={() => go('/download?file=manifest.pdf')}>Download this week’s cargo manifest</a></p>}
            </>
          ),
        };
      }
      case '/about':
        return {
          status: 200,
          type: 'html',
          source: html('About', '  <h1>About us</h1>\n  <p>Founded in Teku in 1998. 140 staff, 38 trucks.</p>\n  <p>Our staff portal is run by our IT lead, Bikash Thapa.</p>'),
          body: (
            <section className="ll-page">
              <h1>About us</h1>
              <p>Founded in Teku in 1998. Today 140 staff and 38 trucks move cargo across seven provinces.</p>
              <p>Our staff portal is run by our IT lead, <strong>Bikash Thapa</strong>. Questions? Ask the help desk.</p>
            </section>
          ),
        };
      case '/blog':
        return {
          status: 200,
          type: 'html',
          source: html('Blog', '  <article><h2>Welcome to our new hires!</h2><p>Your portal username is your first initial plus your surname, all lowercase (e.g. Ram Shrestha → rshrestha).</p></article>'),
          body: (
            <section className="ll-page">
              <h1>Blog</h1>
              <article className="ll-post">
                <h2>Welcome to our new hires!</h2>
                <p className="ll-muted">Posted by HR · 2 December 2026</p>
                <p>Your portal username is your first initial plus your surname, all lowercase (e.g. Ram Shrestha → rshrestha). Pick a password you’ll remember!</p>
              </article>
            </section>
          ),
        };
      case '/track':
        return {
          status: 200,
          type: 'html',
          source: html('Track', '  <form><input name="awb" placeholder="Airway bill number"></form>'),
          body: (
            <section className="ll-page">
              <h1>Track a shipment</h1>
              <input className="ll-input" placeholder="Airway bill number" aria-label="Airway bill number" />
              <p className="ll-muted">Tracking is being upgraded. Please call 01-5550123.</p>
            </section>
          ),
        };
      case '/robots.txt':
        return {
          status: 200,
          type: 'text',
          source: `User-agent: *\nDisallow: /cgi-bin/\n${has('e-robots') ? 'Disallow: /staff-only-2026/\n' : ''}Sitemap: ${HOST}/sitemap.xml`,
        };
      case '/staff-only-2026':
      case '/staff-only-2026/':
        if (!has('e-robots')) break;
        return {
          status: 200,
          type: 'html',
          source: html('Staff', `  <h1>Staff noticeboard</h1>\n  <p>${F('e-robots')}</p>`),
          body: <section className="ll-page"><h1>Staff noticeboard</h1><p>Dashain bonus list goes out Friday.</p><p className="ll-flag">{F('e-robots')}</p></section>,
        };
      case '/admin': {
        const ok = has('i-cookie-admin') && jar.isAdmin === 'true';
        if (!ok) {
          return {
            status: 403,
            type: 'html',
            source: html('Forbidden', '  <h1>403 · Admins only</h1>'),
            body: <section className="ll-page"><h1>403 · Admins only</h1><p>You are not an administrator.</p></section>,
          };
        }
        return {
          status: 200,
          type: 'html',
          source: html('Admin', `  <h1>Admin console</h1>\n  <p>${F('i-cookie-admin')}</p>`),
          body: <section className="ll-page"><h1>Admin console</h1><p>Welcome back, administrator.</p><p className="ll-flag">{F('i-cookie-admin')}</p></section>,
        };
      }
      case '/static/app.js':
        if (!has('i-js-endpoint')) break;
        return {
          status: 200,
          type: 'js',
          source: [
            '// Lalpatey web app v2.3.1',
            "const API = '/api';",
            'async function track(awb) {',
            "  return fetch(`${API}/track?awb=${encodeURIComponent(awb)}`);",
            '}',
            '// TODO(ramesh): remove the export before go-live, it has no auth',
            "// fetch('/api/internal/export?debug=1')",
            "document.querySelector('form')?.addEventListener('submit', (e) => { e.preventDefault(); });",
          ].join('\n'),
        };
      case '/static/main.min.js':
        return { status: 200, type: 'js', source: '!function(){"use strict";var t=document.querySelector("form");t&&t.addEventListener("submit",function(e){e.preventDefault()})}();' };
      case '/api/internal/export':
        if (!has('i-js-endpoint')) break;
        return {
          status: 200,
          type: 'json',
          source: JSON.stringify(q.get('debug') === '1' ? { rows: 1204, debug: F('i-js-endpoint') } : { rows: 1204 }, null, 2),
        };
      case '/login':
        if (!has('h-jwt-payload') && !has('s-chain-login')) break;
        return {
          status: 200,
          type: 'html',
          source: html('Login', '  <form method="post"><input name="username"><input name="password" type="password"></form>'),
          body: <LoginPage onLogin={login} message={loginMsg} demo={has('h-jwt-payload')} staffOk={staffOk} />,
        };
      case '/download': {
        if (!has('h-traversal')) break;
        const file = q.get('file') ?? '';
        if (!file) return { status: 400, type: 'text', source: 'Missing ?file=' };
        const full = resolvePath('/srv/www/files', decodeURIComponent(file));
        if (full === '/srv/www/files/manifest.pdf') return { status: 200, type: 'text', source: '%PDF-1.4\nCargo manifest · week 51\nKTM→PKR 14 pallets\nKTM→BRT 9 pallets\n%%EOF' };
        if (full === '/srv/flag.txt') return { status: 200, type: 'text', source: F('h-traversal') };
        if (full === '/etc/passwd') return { status: 200, type: 'text', source: 'root:x:0:0:root:/root:/bin/bash\nwww-data:x:33:33::/var/www:/usr/sbin/nologin' };
        return { status: 404, type: 'text', source: `Error: ENOENT: no such file or directory, open '${full}'` };
      }
      case '/api/vault/flag': {
        if (!has('s-expired-token')) break;
        const t = readJwt(jar.vault_token ?? '');
        if (!t) return { status: 401, type: 'json', source: JSON.stringify({ error: 'missing or malformed vault_token cookie' }, null, 2) };
        const exp = Number(t.payload.exp);
        if (!exp || exp * 1000 < Date.now()) return { status: 401, type: 'json', source: JSON.stringify({ error: 'vault_token expired', exp, now: Math.floor(Date.now() / 1000) }, null, 2) };
        return { status: 200, type: 'json', source: JSON.stringify({ vault: 'open', flag: F('s-expired-token') }, null, 2) };
      }
    }
    return {
      status: 404,
      type: 'html',
      source: html('Not found', `  <h1>404</h1>\n  <p>${pathname} was not found on this server.</p>`),
      body: <section className="ll-page"><h1>404</h1><p><code>{pathname}</code> was not found on this server.</p></section>,
    };
  };

  function login(u: string, p: string) {
    if (has('h-jwt-payload') && u === 'demo' && p === 'demo123') {
      setCookies((c) => ({ ...c, token: makeJwt({ sub: 'demo', role: 'partner', note: F('h-jwt-payload'), iat: 1765843200 }) }));
      setLoginMsg('Signed in as demo (partner). Your session token is stored in a cookie.');
      return;
    }
    if (has('s-chain-login') && u === STAFF_USER && p === STAFF_WORD) {
      setStaffOk(true);
      setLoginMsg('');
      return;
    }
    setLoginMsg('Invalid username or password.');
  }

  const page = route(path);

  function go(p: string) {
    const clean = p.startsWith('/') ? p : `/${p}`;
    setPath(clean);
    setAddress(`${HOST}${clean}`);
    setUrl(`${HOST}${clean}`);
    setTab('page');
  }

  const submitAddress = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    let a = address.trim().replace(/^https?:\/\/lalpatey\.np/i, '');
    if (!a.startsWith('/')) a = `/${a}`;
    go(a);
  };

  // ── Terminal ──
  const files = useMemo(() => {
    const fs: Record<string, string> = {
      [`${HOME}/README.txt`]: 'Night Owl console. Type `help` for commands.\nTarget: https://lalpatey.np (use curl or the browser on the left).',
      [`${HOME}/briefing.txt`]: has('s-xor')
        ? 'HQ briefing\n-----------\nAll our files are XOR-protected. The key is the name of this operation:\nlowercase, one word, no spaces.'
        : 'HQ briefing\n-----------\nStay quiet. Leave no logs. Report flags to HQ.',
      '/etc/hostname': 'nightowl',
      '/etc/motd': has('s-fragments') ? `Welcome to nightowl.\n[frag 4/4] ${FRAGS[3]}` : 'Welcome to nightowl.',
      '/var/log/syslog': 'Dec 19 22:01:13 nightowl sshd[812]: session opened for owl',
      '/tmp/.keep': '',
    };
    if (has('i-rot13')) fs[`${HOME}/intercepts/radio-0413.txt`] = `[23:14] lalpatey ops → driver 7\n${rot13('Cargo moves at dawn. Code word follows.')}\n${rot13(F('i-rot13'))}`;
    if (has('h-layered')) fs[`${HOME}/loot/blob.txt`] = toHex(b64(rot13(F('h-layered'))));
    if (has('h-exif')) fs[`${HOME}/loot/warehouse.jpg`] = '\u0000JFIF-binary';
    if (has('s-chain-login')) {
      const rows = [[STAFF_USER, hashes[STAFF_USER]], ...OTHER_USERS.map((u) => [u, hashes[u]])];
      fs[`${HOME}/loot/users_dump.sql`] = ['-- dump of lalpatey_portal.users (leaked 2026-11)', ...rows.map(([u, h], i) => `INSERT INTO users VALUES (${i + 1}, '${u}', '${h ?? 'computing…'}');`)].join('\n');
      fs[`${HOME}/mini.txt`] = WORDLIST.join('\n');
    }
    if (has('s-xor')) fs[`${HOME}/loot/vault.enc`] = toHex(xor(F('s-xor'), XOR_KEY));
    if (has('s-fragments')) {
      fs['/var/log/implant.log'] = `22:40 beacon ok\n22:41 [frag 1/4] ${FRAGS[0]}\n22:43 beacon ok`;
      fs[`${HOME}/.cache/.f2`] = `[frag 2/4] ${FRAGS[1]}`;
      fs['/tmp/.x'] = `[frag 3/4] ${FRAGS[2]}`;
    }
    return fs;
  }, [has, hashes]);

  const dirs = useMemo(() => {
    const d = new Set<string>(['/']);
    Object.keys(files).forEach((f) => {
      const parts = f.split('/').slice(1, -1);
      parts.forEach((_, i) => d.add(`/${parts.slice(0, i + 1).join('/')}`));
    });
    return d;
  }, [files]);

  const [cwd, setCwd] = useState(HOME);
  const [lines, setLines] = useState<Line[]>([
    { kind: 'ok', text: 'NIGHT OWL OPS CONSOLE v4.2 · secure channel established' },
    { kind: 'out', text: 'Type `help` to list commands. Target: lalpatey.np' },
  ]);
  const [cmd, setCmd] = useState('');
  const [hist, setHist] = useState<string[]>([]);
  const [hIdx, setHIdx] = useState(-1);
  const [busy, setBusy] = useState(false);
  const termEnd = useRef<HTMLDivElement>(null);
  const termIn = useRef<HTMLInputElement>(null);

  useEffect(() => {
    termEnd.current?.scrollIntoView({ block: 'nearest' });
  }, [lines]);

  const short = (p: string) => (p.startsWith(HOME) ? `~${p.slice(HOME.length)}` : p);

  /** Run one command. stdin is the output of the previous command in a pipe. */
  const run = async (raw: string, stdin: string | null): Promise<{ out: string; err?: boolean }> => {
    const args = raw.trim().match(/"[^"]*"|'[^']*'|\S+/g)?.map((a) => a.replace(/^["']|["']$/g, '')) ?? [];
    const [name, ...rest] = args;
    const readFile = (p: string) => files[resolvePath(cwd, p)];
    const data = (i = 0) => {
      const a = rest.filter((x) => !x.startsWith('-'))[i];
      if (a !== undefined) return readFile(a) ?? a;
      return stdin ?? '';
    };
    switch (name) {
      case undefined: return { out: '' };
      case 'help':
        return {
          out: [
            'Files:    ls [-a] [dir] · cd <dir> · pwd · cat <file> · grep -r <text> <dir> · strings <file> · exiftool <file>',
            'Decode:   base64 [-d] <text|file> · rot13 <text|file> · hex [-d] <text|file> · xor <key> <hexfile>',
            'Tokens:   jwt decode <token> · jwt edit <token> key=value … · date +%s',
            'Crack:    sha256 <text> · crack <hash> --wordlist mini.txt',
            'Web:      curl [-I] [-b "name=value"] <path>   e.g. curl /robots.txt',
            'Other:    whoami · echo · history · clear · pipes: cat f | hex -d | base64 -d',
          ].join('\n'),
        };
      case 'whoami': return { out: 'owl' };
      case 'pwd': return { out: cwd };
      case 'echo': return { out: rest.join(' ') };
      case 'clear': setLines([]); return { out: '' };
      case 'history': return { out: hist.map((h, i) => `${String(i + 1).padStart(3)}  ${h}`).join('\n') };
      case 'date': return { out: rest[0] === '+%s' ? String(Math.floor(Date.now() / 1000)) : new Date().toString() };
      case 'ls': {
        const all = rest.includes('-a');
        const target = resolvePath(cwd, rest.find((r) => !r.startsWith('-')) ?? '.');
        if (!dirs.has(target)) return { out: `ls: cannot access '${target}': No such file or directory`, err: true };
        const prefix = target === '/' ? '/' : `${target}/`;
        const names = new Set<string>();
        [...Object.keys(files), ...dirs].forEach((p) => {
          if (p.startsWith(prefix) && p !== target) {
            const n = p.slice(prefix.length).split('/')[0];
            if (n) names.add(dirs.has(prefix + n) ? `${n}/` : n);
          }
        });
        const list = [...names].filter((n) => all || !n.startsWith('.')).sort();
        return { out: (all ? ['./', '../', ...list] : list).join('  ') };
      }
      case 'cd': {
        const target = resolvePath(cwd, rest[0] ?? HOME);
        if (!dirs.has(target)) return { out: `cd: ${rest[0]}: No such file or directory`, err: true };
        setCwd(target);
        return { out: '' };
      }
      case 'cat': {
        if (!rest[0]) return { out: stdin ?? '' };
        const f = readFile(rest[0]);
        if (f === undefined) return { out: `cat: ${rest[0]}: No such file or directory`, err: true };
        if (f.startsWith('\u0000')) return { out: `cat: ${rest[0]}: binary file (try strings or exiftool)`, err: true };
        return { out: f };
      }
      case 'strings': {
        const f = readFile(rest[0] ?? '');
        if (f === undefined) return { out: `strings: ${rest[0] ?? ''}: No such file`, err: true };
        return { out: f.startsWith('\u0000') ? 'JFIF\nExif\nCanon\nAdobe Photoshop 25.1\n(metadata present: use exiftool for a readable view)' : f };
      }
      case 'exiftool': {
        const p = resolvePath(cwd, rest[0] ?? '');
        if (!files[p]) return { out: `Error: File not found - ${rest[0] ?? ''}`, err: true };
        if (!p.endsWith('.jpg')) return { out: 'Error: Unknown file type', err: true };
        return {
          out: [
            'File Name        : warehouse.jpg',
            'Camera Model     : Canon EOS 2000D',
            'Date/Time Taken  : 2026:11:28 06:12:44',
            'GPS Position     : 27 deg 42\' 3.6" N, 85 deg 18\' 2.4" E',
            'Artist           : Lalpatey Logistics Marketing',
            `User Comment     : ${F('h-exif')}`,
            'Image Size       : 4000x3000',
          ].join('\n'),
        };
      }
      case 'grep': {
        const recursive = rest.includes('-r');
        const [pattern, where = '.'] = rest.filter((r) => !r.startsWith('-'));
        if (!pattern) return { out: 'usage: grep [-r] <pattern> <file|dir>', err: true };
        if (!recursive && stdin !== null && rest.filter((r) => !r.startsWith('-')).length === 1) {
          return { out: stdin.split('\n').filter((l) => l.includes(pattern)).join('\n') };
        }
        const root = resolvePath(cwd, where);
        const hits: string[] = [];
        Object.entries(files).forEach(([p, text]) => {
          const inScope = recursive ? p === root || p.startsWith(root === '/' ? '/' : `${root}/`) : p === root;
          if (!inScope || text.startsWith('\u0000')) return;
          text.split('\n').forEach((l) => { if (l.includes(pattern)) hits.push(`${p}: ${l}`); });
        });
        return { out: hits.join('\n') || '(no matches)' };
      }
      case 'base64': {
        const decode = rest.includes('-d') || rest.includes('--decode');
        const input = data().trim();
        if (!decode) return { out: b64(input) };
        const d = unb64(input);
        return d === null ? { out: 'base64: invalid input', err: true } : { out: d };
      }
      case 'rot13': return { out: rot13(data()) };
      case 'hex': {
        const input = data();
        if (!rest.includes('-d')) return { out: toHex(input) };
        const d = fromHex(input);
        return d === null ? { out: 'hex: invalid hex input', err: true } : { out: d };
      }
      case 'xor': {
        const key = rest[0];
        const src = rest[1] !== undefined ? readFile(rest[1]) ?? rest[1] : stdin;
        if (!key || !src) return { out: 'usage: xor <key> <hexfile>', err: true };
        const bytes = fromHex(src);
        if (bytes === null) return { out: 'xor: input must be hex', err: true };
        const outText = xor(bytes, key);
        const printable = /^[\x20-\x7e]*$/.test(outText);
        return { out: printable ? outText : `${toHex(outText)}\n(output is not readable text: wrong key?)` };
      }
      case 'jwt': {
        const sub = rest[0];
        const token = (rest[1] ?? stdin ?? '').trim();
        const t = readJwt(token);
        if (!t) return { out: 'jwt: not a valid token (expected header.payload.signature)', err: true };
        if (sub === 'decode') {
          const exp = Number(t.payload.exp);
          return {
            out: `HEADER\n${JSON.stringify(t.header, null, 2)}\nPAYLOAD\n${JSON.stringify(t.payload, null, 2)}${exp ? `\n(exp = ${new Date(exp * 1000).toUTCString()})` : ''}\nSIGNATURE\n${t.sig}`,
          };
        }
        if (sub === 'edit') {
          const payload = { ...t.payload };
          rest.slice(2).forEach((kv) => {
            const [k, ...v] = kv.split('=');
            const val = v.join('=');
            payload[k] = /^-?\d+$/.test(val) ? Number(val) : val;
          });
          const parts = token.split('.');
          return { out: `${parts[0]}.${b64url(JSON.stringify(payload))}.${parts[2]}\n(signature unchanged)` };
        }
        return { out: 'usage: jwt decode <token> | jwt edit <token> key=value', err: true };
      }
      case 'sha256': return { out: await sha256(data()) };
      case 'crack': {
        const hash = rest[0];
        const wl = rest[rest.indexOf('--wordlist') + 1];
        if (!hash || !rest.includes('--wordlist') || !wl) return { out: 'usage: crack <hash> --wordlist mini.txt', err: true };
        const list = readFile(wl);
        if (list === undefined) return { out: `crack: wordlist ${wl} not found`, err: true };
        const words = list.split('\n').filter(Boolean);
        for (const w of words) {
          if ((await sha256(w)) === hash.toLowerCase()) return { out: `[+] ${words.indexOf(w) + 1}/${words.length} tried\n[+] FOUND: ${hash.slice(0, 12)}… = ${w}` };
        }
        return { out: `[-] ${words.length}/${words.length} tried. Not in wordlist.`, err: true };
      }
      case 'curl': {
        const headOnly = rest.includes('-I');
        const extra: Record<string, string> = {};
        const bi = rest.indexOf('-b');
        if (bi >= 0 && rest[bi + 1]) rest[bi + 1].split(';').forEach((kv) => { const [k, ...v] = kv.trim().split('='); if (k) extra[k] = v.join('='); });
        const target = rest.find((r, i) => !r.startsWith('-') && (bi < 0 || i !== bi + 1));
        if (!target) return { out: 'usage: curl [-I] [-b "name=value"] <path>', err: true };
        const p = target.replace(/^https?:\/\/lalpatey\.np/i, '') || '/';
        const res = route(p.startsWith('/') ? p : `/${p}`, { ...cookies, ...extra });
        const type = { html: 'text/html', text: 'text/plain', json: 'application/json', js: 'application/javascript' }[res.type];
        const head = [`HTTP/1.1 ${res.status} ${res.status === 200 ? 'OK' : res.status === 404 ? 'Not Found' : res.status === 401 ? 'Unauthorized' : res.status === 403 ? 'Forbidden' : 'Bad Request'}`, `Content-Type: ${type}; charset=utf-8`, 'Server: nginx/1.24.0', ...Object.entries(res.headers ?? {}).map(([k, v]) => `${k}: ${v}`)].join('\n');
        return { out: headOnly ? head : res.source, err: res.status >= 400 };
      }
      default:
        return { out: `${name}: command not found (type help)`, err: true };
    }
  };

  const submitCmd = async () => {
    const text = cmd;
    setCmd('');
    setHIdx(-1);
    if (!text.trim()) return;
    setHist((h) => [...h, text]);
    setLines((ls) => [...ls, { kind: 'in', text: `${short(cwd)} $ ${text}` }]);
    log(`Ran \`${text.slice(0, 70)}\` in the terminal`);
    setBusy(true);
    let stdin: string | null = null;
    let res: { out: string; err?: boolean } = { out: '' };
    for (const part of text.split('|')) {
      res = await run(part, stdin);
      if (res.err) break;
      stdin = res.out;
    }
    setBusy(false);
    if (text.trim() !== 'clear' && res.out) setLines((ls) => [...ls, { kind: res.err ? 'err' : 'out', text: res.out }]);
  };

  const onTermKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !busy) {
      e.preventDefault();
      void submitCmd();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!hist.length) return;
      const i = hIdx < 0 ? hist.length - 1 : Math.max(0, hIdx - 1);
      setHIdx(i);
      setCmd(hist[i]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (hIdx < 0) return;
      const i = hIdx + 1;
      if (i >= hist.length) { setHIdx(-1); setCmd(''); } else { setHIdx(i); setCmd(hist[i]); }
    }
  };

  return (
    <div className="w-ctf">
      <div className="w-ctf__top">
        <span className="w-ctf__op">◉ OPERATION NIGHT OWL</span>
        <span className="w-ctf__status">TARGET: lalpatey.np · LINK SECURE</span>
      </div>
      <div className="w-ctf__grid">
        {/* Mini browser */}
        <section className="cb" aria-label="Target browser">
          <div className="cb__bar">
            <button type="button" className="cb__icon" onClick={() => go(path)} aria-label="Reload page"><RotateCw size={14} /></button>
            <Globe size={14} className="cb__globe" aria-hidden="true" />
            <input className="cb__addr" value={address} onChange={(e) => setAddress(e.target.value)} onKeyDown={submitAddress} aria-label="Target address bar" spellCheck={false} />
          </div>
          <div className="cb__tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'page'} className={tab === 'page' ? 'is-on' : ''} onClick={() => setTab('page')}><Globe size={13} /> Page</button>
            <button type="button" role="tab" aria-selected={tab === 'source'} className={tab === 'source' ? 'is-on' : ''} onClick={() => setTab('source')}><Code2 size={13} /> View source</button>
            <button type="button" role="tab" aria-selected={tab === 'storage'} className={tab === 'storage' ? 'is-on' : ''} onClick={() => setTab('storage')}><Cookie size={13} /> Storage</button>
            <span className={`cb__status ${page.status >= 400 ? 'is-bad' : ''}`}>{page.status}</span>
          </div>
          <div className="cb__view">
            {tab === 'page' && (
              page.body ? (
                <div className="ll">
                  <div className="ll-nav">
                    <strong onClick={() => go('/')}>🚚 Lalpatey</strong>
                    <span onClick={() => go('/about')}>About</span>
                    <span onClick={() => go('/blog')}>Blog</span>
                    <span onClick={() => go('/track')}>Track</span>
                    {(has('h-jwt-payload') || has('s-chain-login')) && <span onClick={() => go('/login')}>Partner login</span>}
                  </div>
                  {page.body}
                  <footer className="ll-foot">© 2026 Lalpatey Logistics Pvt. Ltd. · Teku, Kathmandu</footer>
                </div>
              ) : (
                <pre className="cb__raw">{page.source}</pre>
              )
            )}
            {tab === 'source' && <pre className="cb__source">{page.source.split('\n').map((l, i) => <div key={i}><span>{i + 1}</span>{l || ' '}</div>)}</pre>}
            {tab === 'storage' && (
              <div className="cb__storage">
                <p className="cb__h">Cookies · lalpatey.np</p>
                {Object.entries(cookies).map(([k, v]) => (
                  <label key={k} className="cb__kv">
                    <span>{k}</span>
                    <input value={v} onChange={(e) => setCookies((c) => ({ ...c, [k]: e.target.value }))} aria-label={`Cookie ${k}`} spellCheck={false} />
                  </label>
                ))}
                <p className="cb__h">Local storage</p>
                {Object.entries(local).map(([k, v]) => (
                  <div key={k} className="cb__kv"><span>{k}</span><code>{v}</code></div>
                ))}
                <p className="cb__note">Cookie edits apply to the next page load and to curl.</p>
              </div>
            )}
          </div>
        </section>

        {/* Terminal */}
        <section className="ct" aria-label="Terminal" onClick={() => termIn.current?.focus()}>
          <div className="ct__bar"><TerminalSquare size={14} aria-hidden="true" /> owl@nightowl: {short(cwd)}</div>
          <div className="ct__screen">
            {lines.map((l, i) => <pre key={i} className={`ct__l ct__l--${l.kind}`}>{l.text}</pre>)}
            <div className="ct__prompt">
              <span>{short(cwd)} $</span>
              <input
                ref={termIn}
                value={cmd}
                onChange={(e) => setCmd(e.target.value)}
                onKeyDown={onTermKey}
                aria-label="Terminal command"
                spellCheck={false}
                autoComplete="off"
                disabled={busy}
              />
            </div>
            <div ref={termEnd} />
          </div>
        </section>
      </div>
    </div>
  );
}

function LoginPage({ onLogin, message, demo, staffOk }: { onLogin: (u: string, p: string) => void; message: string; demo: boolean; staffOk: boolean }) {
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  if (staffOk) {
    return (
      <section className="ll-page">
        <h1>Staff portal</h1>
        <p>Welcome back, Bikash. 3 pending approvals.</p>
        <p className="ll-flag">{F('s-chain-login')}</p>
      </section>
    );
  }
  return (
    <section className="ll-page">
      <h1>Partner login</h1>
      <form className="ll-login" onSubmit={(e) => { e.preventDefault(); onLogin(u.trim(), p); }}>
        <input className="ll-input" placeholder="Username" aria-label="Username" value={u} onChange={(e) => setU(e.target.value)} />
        <input className="ll-input" type="password" placeholder="Password" aria-label="Password" value={p} onChange={(e) => setP(e.target.value)} />
        <button type="submit" className="ll-btn">Sign in</button>
      </form>
      {demo && <p className="ll-muted">Partner demo account: <code>demo</code> / <code>demo123</code></p>}
      {message && <p className="ll-msg">{message}</p>}
    </section>
  );
}
