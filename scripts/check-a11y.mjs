// Lighthouse accessibility audit of a few built pages in both colour schemes; fails below the floor (95).
// `node scripts/check-a11y.mjs [--dist <dir>] [--floor 95] [--pages /,/waves/]`
// Serves dist on a local port, runs the pinned Lighthouse through npx (headless Chrome: CHROME_PATH or the one
// chrome-launcher finds) and prints one line per page and theme. A page below the floor lists its failing audits.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const LIGHTHOUSE = 'lighthouse@13.8.0';
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// The landing page, a content page, a plugin page, a long legacy page, the 404 page (as a file: Lighthouse refuses a 404 status) and the component demo.
export const defaultPages = ['/', '/getting-started/installation/', '/plugins/crates/', '/plugins/crates/legacy/basic/commands/', '/design-demo/', '/404.html'];
// preferredColorScheme: 0 = dark, 1 = light (Chrome's blink setting; the theme switch follows prefers-color-scheme).
const themes = [
  ['dark', 0],
  ['light', 1],
];

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };

function serve(dist) {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = path.join(dist, url);
    if (!file.startsWith(dist)) return res.writeHead(403).end();
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (fs.existsSync(file) && fs.statSync(file).isFile()) {
      res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
      return fs.createReadStream(file).pipe(res);
    }
    res.writeHead(404, { 'content-type': 'text/html' });
    const missing = path.join(dist, '404.html');
    if (fs.existsSync(missing)) fs.createReadStream(missing).pipe(res);
    else res.end('Not found');
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

// Asynchronous on purpose: a blocking spawn would freeze the event loop that serves the page to Chrome.
async function audit(url, scheme) {
  const out = path.join(os.tmpdir(), `aq-lh-${process.pid}-${scheme}.json`);
  const args = ['--yes', LIGHTHOUSE, url, '--only-categories=accessibility', '--output=json', `--output-path=${out}`, '--quiet', `--chrome-flags=--headless=new --no-sandbox --blink-settings=preferredColorScheme=${scheme}`];
  const child = spawn('npx', args, { shell: process.platform === 'win32', stdio: ['ignore', 'pipe', 'pipe'] });
  let log = '';
  child.stdout.on('data', (d) => (log += d));
  child.stderr.on('data', (d) => (log += d));
  const code = await new Promise((resolve) => child.on('close', resolve));
  if (code !== 0 || !fs.existsSync(out)) throw new Error(`lighthouse failed for ${url}: ${log.slice(-400)}`);
  const report = JSON.parse(fs.readFileSync(out, 'utf8'));
  fs.rmSync(out, { force: true });
  const failed = Object.values(report.audits)
    .filter((a) => a.score === 0 && a.scoreDisplayMode === 'binary')
    .map((a) => `${a.id}: ${a.details?.items?.slice(0, 3).map((i) => i.node?.snippet ?? '').join(' ') ?? ''}`.trim());
  return { score: Math.round(report.categories.accessibility.score * 100), failed };
}

export async function main(argv) {
  const opt = (name, fallback) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : fallback);
  const dist = path.resolve(opt('--dist', path.join(rootDir, 'dist')));
  const floor = Number(opt('--floor', '95'));
  const pages = opt('--pages', defaultPages.join(',')).split(',');
  const server = await serve(dist);
  const base = `http://127.0.0.1:${server.address().port}`;
  const below = [];
  try {
    for (const page of pages) {
      for (const [name, scheme] of themes) {
        const { score, failed } = await audit(base + page, scheme);
        console.log(`a11y ${String(score).padStart(3)}  ${name.padEnd(5)} ${page}`);
        if (score < floor) below.push(`${page} (${name}) scored ${score}, floor ${floor}${failed.length ? `; failing: ${failed.join('; ')}` : ''}`);
      }
    }
  } finally {
    server.close();
  }
  if (below.length) {
    console.error(`check-a11y: ${below.length} page(s) below ${floor}\n${below.map((b) => `  - ${b}`).join('\n')}`);
    return 1;
  }
  console.log(`check-a11y: ${pages.length} pages, dark and light, all at ${floor} or above`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(await main(process.argv.slice(2)));
}
