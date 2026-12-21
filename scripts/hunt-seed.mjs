/*
 * Bug Hunt: keeps the server's list of bugs in step with the game.
 *
 *   node scripts/hunt-seed.mjs          prints the hunt_levels seed rows (SQL)
 *   node scripts/hunt-seed.mjs --check  fails if a migration's seed differs from the bug files
 *
 * The leaderboard only accepts bug ids listed in hunt_levels, so after adding,
 * removing or moving a bug, add a migration with the new seed and run --check.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const WORLDS = { ui: 'src/hunt/worlds/ui/bugs.ts', functional: 'src/hunt/worlds/functional/bugs.ts', ctf: 'src/hunt/worlds/ctf/bugs.ts' };
const POINTS = { easy: 10, intermediate: 15, hard: 20, super: 30 };

function bugsFromCode() {
  const rows = [];
  for (const [world, file] of Object.entries(WORLDS)) {
    const src = readFileSync(join(ROOT, file), 'utf8');
    const re = /id: '([^']+)',\s*\n\s*level: '([^']+)'/g;
    let m;
    while ((m = re.exec(src))) rows.push(`${world}|${m[2]}|${m[1]}`);
  }
  return rows.sort();
}

function bugsFromMigrations() {
  const dir = join(ROOT, 'supabase/migrations');
  const rows = new Set();
  for (const f of readdirSync(dir).sort()) {
    const sql = readFileSync(join(dir, f), 'utf8');
    if (!sql.includes('hunt_levels')) continue;
    if (/delete from (public\.)?hunt_levels/i.test(sql)) rows.clear();
    const re = /\('(\w+)', '(\w+)', '([^']+)', \d+\)/g;
    let m;
    while ((m = re.exec(sql))) rows.add(`${m[1]}|${m[2]}|${m[3]}`);
  }
  return [...rows].sort();
}

const code = bugsFromCode();
if (process.argv.includes('--check')) {
  const db = bugsFromMigrations();
  const missing = code.filter((r) => !db.includes(r));
  const extra = db.filter((r) => !code.includes(r));
  if (missing.length || extra.length) {
    console.error('Bug Hunt seed is out of step with the bug files.');
    if (missing.length) console.error('  In the game, not in hunt_levels:', missing.join(', '));
    if (extra.length) console.error('  In hunt_levels, not in the game:', extra.join(', '));
    process.exit(1);
  }
  console.log(`Bug Hunt seed matches the game: ${code.length} bugs.`);
} else {
  console.log(code.map((r) => { const [w, l, id] = r.split('|'); return `  ('${w}', '${l}', '${id}', ${POINTS[l]})`; }).join(',\n') + ';');
}
