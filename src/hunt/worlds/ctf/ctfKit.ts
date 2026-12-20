/* Small helpers for the CTF world: encodings, a fake JWT and SHA-256. Pure functions only. */

export const b64 = (s: string) => btoa(s);

export function unb64(s: string): string | null {
  let t = s.trim().replace(/-/g, '+').replace(/_/g, '/');
  while (t.length % 4) t += '=';
  try {
    return atob(t);
  } catch {
    return null;
  }
}

export const b64url = (s: string) => b64(s).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

export const rot13 = (s: string) =>
  s.replace(/[a-z]/gi, (c) => {
    const base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
  });

export const toHex = (s: string) => Array.from(s, (c) => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');

export function fromHex(h: string): string | null {
  const t = h.replace(/\s+/g, '');
  if (!t || t.length % 2 || !/^[0-9a-f]+$/i.test(t)) return null;
  let out = '';
  for (let i = 0; i < t.length; i += 2) out += String.fromCharCode(parseInt(t.slice(i, i + 2), 16));
  return out;
}

export function xor(data: string, key: string): string {
  let out = '';
  for (let i = 0; i < data.length; i++) out += String.fromCharCode(data.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  return out;
}

export function makeJwt(payload: Record<string, unknown>, sig = 'q9Zt1mWl3cXvB8rKp0dYhN4sF6eJ2aUo'): string {
  return `${b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${b64url(JSON.stringify(payload))}.${sig}`;
}

export function readJwt(token: string): { header: Record<string, unknown>; payload: Record<string, unknown>; sig: string } | null {
  const parts = token.trim().split('.');
  if (parts.length !== 3) return null;
  try {
    const h = unb64(parts[0]);
    const p = unb64(parts[1]);
    if (h === null || p === null) return null;
    return { header: JSON.parse(h), payload: JSON.parse(p), sig: parts[2] };
  } catch {
    return null;
  }
}

export async function sha256(s: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Resolve a POSIX-style path against a working directory. */
export function resolvePath(cwd: string, p: string, home = '/home/owl'): string {
  let path = p.startsWith('~') ? home + p.slice(1) : p;
  if (!path.startsWith('/')) path = `${cwd}/${path}`;
  const out: string[] = [];
  for (const seg of path.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') out.pop();
    else out.push(seg);
  }
  return `/${out.join('/')}`;
}
