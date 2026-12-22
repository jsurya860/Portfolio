/**
 * Runs after `vite build`. For every public route in src/content/pages.json it
 * writes a static HTML file (dist/<route>.html, served by Vercel's cleanUrls)
 * with the right <title>, description, canonical and Open Graph tags plus
 * readable content inside #root, so search engines and link previews get real
 * HTML. React replaces that content when the app starts.
 *
 * Also writes sitemap.xml.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const { site, pages } = JSON.parse(readFileSync(join(root, 'src/content/pages.json'), 'utf8'));
const template = readFileSync(join(dist, 'index.html'), 'utf8');
const today = new Date().toISOString().slice(0, 10);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Same list as the site's menus (src/content/hub.json).
const HUB = [['/', 'Portfolio'], ...JSON.parse(readFileSync(join(root, 'src/content/hub.json'), 'utf8')).map((a) => [a.to, a.name])];

const shellStyle = 'max-width:760px;margin:0 auto;padding:96px 24px;color:#d4d4d8;font-family:system-ui,sans-serif;line-height:1.6;background:#050506';
const nav = `<nav aria-label="Site">${HUB.map(([href, label]) => `<a href="${href}" style="color:#4ade80;margin-right:16px">${esc(label)}</a>`).join('')}</nav>`;

function staticBody({ heading, description, extra = '' }) {
  return `<div style="${shellStyle}">${nav}<h1 style="color:#f5f5f7;font-size:2.2rem;line-height:1.15;margin:32px 0 16px">${esc(heading)}</h1><p>${esc(description)}</p>${extra}</div>`;
}

function replaceOnce(html, pattern, replacement, label) {
  if (!pattern.test(html)) throw new Error(`postbuild: could not find ${label} in dist/index.html`);
  return html.replace(pattern, replacement);
}

function render({ path, title, description }, body) {
  const url = site.url + (path === '/' ? '/' : path);
  let html = template;
  html = replaceOnce(html, /<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`, '<title>');
  html = replaceOnce(html, /(<meta name="description" content=")[^"]*(")/, `$1${esc(description)}$2`, 'meta description');
  html = replaceOnce(html, /(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`, 'canonical');
  html = replaceOnce(html, /(<meta property="og:title" content=")[^"]*(")/, `$1${esc(title)}$2`, 'og:title');
  html = replaceOnce(html, /(<meta property="og:description" content=")[^"]*(")/, `$1${esc(description)}$2`, 'og:description');
  html = replaceOnce(html, /(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`, 'og:url');
  html = replaceOnce(html, /(<meta name="twitter:title" content=")[^"]*(")/, `$1${esc(title)}$2`, 'twitter:title');
  html = replaceOnce(html, /(<meta name="twitter:description" content=")[^"]*(")/, `$1${esc(description)}$2`, 'twitter:description');
  html = replaceOnce(html, /<div id="root"><\/div>/, `<div id="root">${body}</div>`, '#root');
  return html;
}

function write(path, html) {
  const file = path === '/' ? join(dist, 'index.html') : join(dist, `${path.slice(1)}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

const urls = [];

for (const p of pages) {
  let extra = '';
  if (p.path === '/tools') {
    extra = `<ul>${pages
      .filter((x) => x.path.startsWith('/tools/'))
      .map((x) => `<li><a href="${x.path}" style="color:#4ade80">${esc(x.heading)}</a> — ${esc(x.description)}</li>`)
      .join('')}</ul>`;
  }
  write(p.path, render(p, staticBody({ heading: p.heading ?? p.title, description: p.description, extra })));
  urls.push({
    loc: p.path,
    priority: p.path === '/' ? '1.0' : p.path === '/daily' ? '0.9' : '0.7',
    changefreq: p.path === '/daily' ? 'daily' : 'weekly',
  });
}

writeFileSync(
  join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${site.url}${u.loc}</loc><lastmod>${today}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`)
    .join('\n')}\n</urlset>\n`,
);

console.log(`postbuild: wrote ${urls.length} pages and sitemap.xml`);
