// Fails when the built site (dist/) would unfurl badly or point search engines at the wrong host:
// every indexable page needs a title, a description (legacy pages are exempt, they are not being developed), og:image
// and a canonical/og:url on the production domain; the structured data (JSON-LD) must parse and appear once per type
// (home: Organization + WebSite with its search action; every other page: BreadcrumbList + TechArticle); the sitemap,
// robots.txt and the headers file must agree with it. Run after `npm run build`.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://docs.aquatic.gg';
const repoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(repoRoot, 'dist');
const errors = [];
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
let datedArticles = 0;

const htmlFiles = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === 'pagefind' ? [] : htmlFiles(p);
    return e.name.endsWith('.html') ? [p] : [];
  });

const meta = (html, attr, key) =>
  new RegExp(`<meta [^>]*${attr}="${key}"[^>]*content="([^"]*)"`).exec(html)?.[1] ??
  new RegExp(`<meta [^>]*content="([^"]*)"[^>]*${attr}="${key}"`).exec(html)?.[1];

// Every JSON-LD node of the page (a script may hold a single node or an @graph), or the parse error.
function jsonLdNodes(html) {
  const nodes = [];
  for (const [, body] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let data;
    try {
      data = JSON.parse(body);
    } catch (e) {
      return { error: `JSON-LD does not parse (${e.message})` };
    }
    if (data['@context'] !== 'https://schema.org') return { error: 'JSON-LD @context is not https://schema.org' };
    nodes.push(...(data['@graph'] ?? [data]));
  }
  return { nodes };
}

function checkJsonLd(rel, html, need) {
  const { nodes, error } = jsonLdNodes(html);
  if (!need(!error, error)) return;
  const count = (type) => nodes.filter((n) => n['@type'] === type).length;
  const wanted = rel === 'index.html' ? ['Organization', 'WebSite'] : ['BreadcrumbList', 'TechArticle'];
  for (const type of ['Organization', 'WebSite', 'BreadcrumbList', 'TechArticle']) {
    need(count(type) === (wanted.includes(type) ? 1 : 0), `${count(type)}x ${type} JSON-LD, expected ${wanted.includes(type) ? 1 : 0}`);
  }
  if (rel === 'index.html') {
    const action = nodes.find((n) => n['@type'] === 'WebSite')?.potentialAction;
    need(
      action?.['@type'] === 'SearchAction' &&
        action.target?.urlTemplate === `${SITE}/?q={search_term_string}` &&
        action['query-input'] === 'required name=search_term_string',
      'the WebSite has no SearchAction for /?q={search_term_string}',
    );
    need(nodes.find((n) => n['@type'] === 'WebSite')?.publisher?.['@id'] === nodes.find((n) => n['@type'] === 'Organization')?.['@id'], 'the WebSite publisher is not the Organization');
  } else {
    const article = nodes.find((n) => n['@type'] === 'TechArticle');
    if (article?.dateModified !== undefined) {
      datedArticles++;
      need(
        ISO_DATE.test(article.dateModified) && !Number.isNaN(Date.parse(article.dateModified)),
        `TechArticle dateModified is not an ISO 8601 date: ${article.dateModified}`,
      );
    }
    const items = nodes.find((n) => n['@type'] === 'BreadcrumbList')?.itemListElement ?? [];
    need(items.every((item, i) => item.position === i + 1 && item.name && item.item?.startsWith(SITE + '/')), 'BreadcrumbList items are not numbered or not on the site');
    const canonical = /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1];
    need(items.at(-1)?.item === canonical, 'the last BreadcrumbList item is not the canonical URL');
  }
}

const pages = htmlFiles(dist);
const noindexed = new Set();
for (const file of pages) {
  const rel = path.relative(dist, file).split(path.sep).join('/');
  const html = fs.readFileSync(file, 'utf8');
  const need = (ok, what) => ok || (errors.push(`${rel}: ${what}`), false);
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
  checkJsonLd(rel, html, need);
}

// Starlight takes every page's last-updated date from git history; a shallow clone gives all pages the HEAD commit's date.
if (datedArticles === 0) errors.push('no TechArticle JSON-LD has dateModified (Starlight lastUpdated is off)');
let shallow = false;
try {
  shallow = execFileSync('git', ['rev-parse', '--is-shallow-repository'], { cwd: repoRoot, encoding: 'utf8' }).trim() === 'true';
} catch (e) {
  errors.push(`cannot read the git history (${e.message.split('\n')[0]})`);
}
if (shallow) errors.push('the checkout is shallow: page dates come from one commit (CI needs fetch-depth 0)');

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
