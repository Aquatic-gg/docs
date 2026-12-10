// Fails the build when an internal link outside the Markdown content points nowhere. starlight-links-validator only
// reads Markdown, so the hrefs written in .astro components (landing page, header, switcher, sidebar, footer,
// breadcrumb, 404) are checked here, on the built HTML: the whole landing page, and on every other page everything
// outside `.sl-markdown-content`. A link is fine when it reaches a page, a file of dist/ or a redirect source of
// public/_redirects; a `#fragment` must exist as an id on the target page.
// `node scripts/check-links.mjs [--dist <dir>] [--redirects <file>]`, also imported by the tests.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const htmlFiles = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'pagefind' ? [] : htmlFiles(file);
    return entry.name.endsWith('.html') ? [file] : [];
  });

// The HTML without the element that opens at `start`, found by counting <div> tags (Starlight wraps the content in a div).
function withoutContent(html) {
  const start = html.search(/<div class="sl-markdown-content[ "]/);
  if (start < 0) return html;
  let depth = 0;
  for (const tag of html.slice(start).matchAll(/<(\/?)div\b[^>]*>/g)) {
    depth += tag[1] ? -1 : 1;
    if (depth === 0) return html.slice(0, start) + html.slice(start + tag.index + tag[0].length);
  }
  return html;
}

const decode = (value) => value.replace(/&amp;/g, '&').replace(/&#38;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

export function redirectSources(file) {
  if (!fs.existsSync(file)) return new Set();
  return new Set(
    fs
      .readFileSync(file, 'utf8')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#'))
      .map((line) => line.split(/\s+/)[0]),
  );
}

export function checkLinks(dist, redirects = new Set()) {
  const errors = [];
  const cache = new Map();
  const read = (file) => {
    if (!cache.has(file)) cache.set(file, fs.readFileSync(file, 'utf8'));
    return cache.get(file);
  };
  const isFile = (file) => fs.existsSync(file) && fs.statSync(file).isFile();
  const strip = (p) => (p.length > 1 ? p.replace(/\/$/, '') : p);

  // The built file a URL path serves, or null.
  const pageOf = (urlPath) => {
    const target = path.join(dist, decodeURIComponent(urlPath));
    return [path.join(target, 'index.html'), `${target}.html`, target].find(isFile) ?? null;
  };

  for (const file of htmlFiles(dist)) {
    const rel = path.relative(dist, file).split(path.sep).join('/');
    const pageUrl = '/' + rel.replace(/(^|\/)index\.html$/, '$1');
    const html = read(file);
    // The landing page and the 404 page are built from components, not Markdown, so their whole body is checked.
    const scope = pageUrl === '/' || rel === '404.html' ? html : withoutContent(html);
    const seen = new Set();
    for (const tag of scope.matchAll(/<a\s[^>]*?\bhref=(?:"([^"]*)"|'([^']*)')/g)) {
      const href = decode(tag[1] ?? tag[2]).trim();
      if (!href || seen.has(href) || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href)) continue;
      seen.add(href);
      let url;
      try {
        url = new URL(href, `http://site${pageUrl}`);
      } catch {
        errors.push(`${rel}: ${href} is not a valid URL`);
        continue;
      }
      const fail = (why) => errors.push(`${rel}: ${href} ${why}`);
      const target = pageOf(url.pathname);
      if (!target) {
        if (!redirects.has(url.pathname) && !redirects.has(strip(url.pathname)) && !redirects.has(strip(url.pathname) + '/')) {
          fail(`-> ${url.pathname} is not a page, a file or a redirect source`);
        }
        continue;
      }
      const fragment = decodeURIComponent(url.hash.slice(1));
      if (fragment && target.endsWith('.html') && !new RegExp(`(?:^|\\s)(?:id|name)=["']${fragment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`).test(read(target))) {
        fail(`-> ${url.pathname} has no #${fragment}`);
      }
    }
  }
  return errors;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (name, fallback) => (process.argv.includes(name) ? path.resolve(process.argv[process.argv.indexOf(name) + 1]) : fallback);
  const dist = arg('--dist', path.join(rootDir, 'dist'));
  const errors = checkLinks(dist, redirectSources(arg('--redirects', path.join(rootDir, 'public/_redirects'))));
  if (errors.length) {
    console.error(`check-links: ${errors.length} broken link(s) outside the Markdown content\n${errors.map((e) => `  - ${e}`).join('\n')}`);
    process.exit(1);
  }
  console.log(`check-links: ${htmlFiles(dist).length} pages, landing page and page chrome link only to existing pages`);
}
