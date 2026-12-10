// Fails the build when a URL of the former Docusaurus site has no redirect,
// or a redirect points at a page that is not in the built site.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const errors = [];

const legacy = fs
  .readFileSync(path.join(root, 'scripts/legacy-urls.txt'), 'utf8')
  .split('\n')
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith('#'));

const rules = new Map();
const lines = fs.readFileSync(path.join(root, 'public/_redirects'), 'utf8').split('\n');
lines.forEach((raw, i) => {
  const line = raw.trim();
  if (!line || line.startsWith('#')) return;
  const [from, to, status] = line.split(/\s+/);
  if (!from?.startsWith('/') || !to || !/^30[1278]$/.test(status ?? '')) {
    errors.push(`public/_redirects:${i + 1}: expected "/from /to 301", got "${line}"`);
    return;
  }
  if (rules.has(from)) errors.push(`public/_redirects:${i + 1}: duplicate rule for ${from}`);
  rules.set(from, to);
});

const strip = (p) => (p.length > 1 ? p.replace(/\/$/, '') : p);

for (const url of legacy) {
  for (const variant of new Set([strip(url), strip(url) + '/'])) {
    if (!rules.has(variant)) errors.push(`legacy URL without redirect: ${variant}`);
  }
}

for (const [from, to] of rules) {
  if (/^https?:\/\//.test(to)) continue;
  if (from !== '/') {
    const src = path.join(dist, strip(from));
    if ([path.join(src, 'index.html'), `${src}.html`].some((c) => fs.existsSync(c) && fs.statSync(c).isFile())) {
      errors.push(`redirect ${from} hides an existing page`);
    }
  }
  if (strip(to) === strip(from)) errors.push(`redirect loop: ${from}`);
  const [target] = to.split('#');
  const page = path.join(dist, target, target.endsWith('/') ? 'index.html' : '');
  const candidates = target === '/' ? [path.join(dist, 'index.html')] : [page, path.join(dist, target, 'index.html'), `${path.join(dist, target)}.html`];
  if (!candidates.some((c) => fs.existsSync(c) && fs.statSync(c).isFile())) {
    errors.push(`redirect ${from} -> ${to}: target page is not in dist/`);
  }
  if (rules.has(strip(to)) || rules.has(strip(to) + '/')) errors.push(`redirect chain: ${from} -> ${to} is itself redirected`);
}

if (errors.length) {
  console.error(`check-redirects: ${errors.length} problem(s)\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  process.exit(1);
}
console.log(`check-redirects: ${legacy.length} legacy URLs, ${rules.size} rules, all targets exist`);
