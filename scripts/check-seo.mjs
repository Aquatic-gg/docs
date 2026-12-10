// Fails when the built site (dist/) would unfurl badly or point search engines at the wrong host:
// every indexable page needs a title, a description (legacy pages are exempt, they are not being developed), og:image
// and a canonical/og:url on the production domain; the sitemap, robots.txt
// and the headers file must agree with it. Run after `npm run build`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://docs.aquatic.gg';
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const errors = [];

const htmlFiles = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === 'pagefind' ? [] : htmlFiles(p);
    return e.name.endsWith('.html') ? [p] : [];
  });

const meta = (html, attr, key) =>
  new RegExp(`<meta [^>]*${attr}="${key}"[^>]*content="([^"]*)"`).exec(html)?.[1] ??
  new RegExp(`<meta [^>]*content="([^"]*)"[^>]*${attr}="${key}"`).exec(html)?.[1];

const pages = htmlFiles(dist);
const noindexed = new Set();
for (const file of pages) {
  const rel = path.relative(dist, file).split(path.sep).join('/');
  const html = fs.readFileSync(file, 'utf8');
  const need = (ok, what) => ok || errors.push(`${rel}: ${what}`);
  need(/<title>[^<]+<\/title>/.test(html), 'no <title>');
  if (/<meta name="robots" content="noindex/.test(html)) {
    // not indexed, so nothing to unfurl (404, icon review page, plugins without docs yet); the sitemap must not list it
    noindexed.add('/' + rel.replace(/(^|\/)?index\.html$/, '$1'));
    continue;
  }
  if (!/(^|\/)legacy(-[^/]+)?\//.test(rel)) {
    need(Boolean(meta(html, 'name', 'description')?.trim()), 'no meta description');
    need(Boolean(meta(html, 'property', 'og:description')?.trim()), 'no og:description');
  }
  need(meta(html, 'property', 'og:image')?.startsWith(SITE + '/'), `og:image is not on ${SITE}`);
  need(meta(html, 'name', 'twitter:image')?.startsWith(SITE + '/'), `twitter:image is not on ${SITE}`);
  need(/<link rel="canonical" href="([^"]*)"/.exec(html)?.[1]?.startsWith(SITE + '/'), `canonical is not on ${SITE}`);
  need(meta(html, 'property', 'og:url')?.startsWith(SITE + '/'), `og:url is not on ${SITE}`);
}

const locs = [...fs.readFileSync(path.join(dist, 'sitemap-0.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (locs.length === 0) errors.push('sitemap-0.xml has no <loc>');
for (const loc of locs) {
  if (!loc.startsWith(SITE + '/')) errors.push(`sitemap <loc> is not on ${SITE}: ${loc}`);
  else if (noindexed.has(loc.slice(SITE.length))) errors.push(`sitemap lists a noindex page: ${loc}`);
}

const robots = fs.readFileSync(path.join(dist, 'robots.txt'), 'utf8');
if (!/^User-agent:/im.test(robots)) errors.push('robots.txt has no User-agent group');
if (!robots.includes(`Sitemap: ${SITE}/sitemap-index.xml`)) errors.push('robots.txt has no Sitemap line for the production domain');

const headers = fs.readFileSync(path.join(dist, '_headers'), 'utf8');
if (!/^\/_astro\/\*\s*\n\s+Cache-Control:.*max-age=31536000.*immutable/m.test(headers)) errors.push('_headers: /_astro/* is not immutable for a year');
if (!/^https:\/\/:project\.pages\.dev\/\*\s*\n\s+X-Robots-Tag:\s*noindex/m.test(headers)) errors.push('_headers: pages.dev is not noindex');

if (errors.length) {
  console.error(`check-seo: ${errors.length} problem(s)\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  process.exit(1);
}
console.log(`check-seo: ${pages.length} pages, ${locs.length} sitemap URLs, robots and headers OK`);
