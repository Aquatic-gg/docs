// Plugin icons: scripts/icons/<slug>.txt (a 20 x 17 pixel drawing) -> public/icons/<slug>.svg (24 x 21, outlined)
// and the review page public/icons/review.html. `node scripts/build-icons.mjs --check` fails when the committed files are stale.
// The brand mark is written flat, without the frame: scripts/icons/aquatic.txt -> public/aquatic.svg (44 x 56),
// aquatic-small.txt -> public/favicon.svg (16 x 16), aquatic-wordmark.txt -> public/aquatic-wordmark.svg (203 x 56).
// How to draw an icon: see "Plugin icons" in README.md.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { plugins } from '../src/data/plugins.mjs';
import { reviewPage } from './icons/review-page.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const sourceDir = path.join(root, 'scripts/icons');
const outDir = path.join(root, 'public/icons');
const W = 20;
const H = 17;
const BRAND = [
  { slug: 'aquatic', w: 44, h: 56, out: 'aquatic.svg' },
  { slug: 'aquatic-small', w: 16, h: 16, out: 'favicon.svg' },
  { slug: 'aquatic-wordmark', w: 203, h: 56, out: 'aquatic-wordmark.svg' },
];
const OUT = 2; // 1 px black outline + 1 px white outline around the drawing
const palette = JSON.parse(fs.readFileSync(path.join(sourceDir, 'palette.json'), 'utf8'));
const BLACK = '#000000';
const WHITE = '#FFFFFF';

function readGrid(slug, w = W, h = H) {
  const lines = fs
    .readFileSync(path.join(sourceDir, slug + '.txt'), 'utf8')
    .split(/\r?\n/)
    .filter((line) => line !== '' && !line.startsWith(';'));
  if (lines.length !== h) throw new Error(`${slug}.txt: ${lines.length} rows, expected ${h}`);
  lines.forEach((line, y) => {
    if (line.length !== w) throw new Error(`${slug}.txt row ${y + 1}: ${line.length} columns, expected ${w}: "${line}"`);
    for (const ch of line) if (ch !== '.' && !(ch in palette)) throw new Error(`${slug}.txt row ${y + 1}: unknown colour "${ch}"`);
  });
  return lines;
}

// The canvas is 24 x 21: the drawing sits at (2, 2); the outline is derived from its silhouette, so every icon follows one rule.
function paint(lines) {
  const cw = W + 2 * OUT;
  const ch = H + 2 * OUT;
  const px = Array.from({ length: ch }, () => Array(cw).fill(null));
  lines.forEach((line, y) => [...line].forEach((c, x) => { if (c !== '.') px[y + OUT][x + OUT] = palette[c]; }));
  const grow = (from, color) => {
    const next = px.map((row) => row.slice());
    for (let y = 0; y < ch; y++)
      for (let x = 0; x < cw; x++)
        if (px[y][x] === null && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => from(px[y + dy]?.[x + dx])))
          next[y][x] = color;
    return next;
  };
  const withBlack = grow((v) => v !== null && v !== undefined, BLACK);
  px.forEach((row, y) => row.forEach((_, x) => (px[y][x] = withBlack[y][x])));
  const withWhite = grow((v) => v !== null && v !== undefined, WHITE);
  return { px: withWhite, cw, ch };
}

// The drawing as it is, no frame.
function flat(lines) {
  return { px: lines.map((line) => [...line].map((c) => (c === '.' ? null : palette[c]))), cw: lines[0].length, ch: lines.length };
}

// One path per colour, one horizontal run per sub-path.
function toSvg({ px, cw, ch }) {
  const paths = new Map();
  px.forEach((row, y) => {
    for (let x = 0; x < cw; ) {
      const color = row[x];
      if (color === null) { x++; continue; }
      let end = x;
      while (end < cw && row[end] === color) end++;
      paths.set(color, (paths.get(color) ?? '') + `M${x} ${y}h${end - x}v1h-${end - x}z`);
      x = end;
    }
  });
  const body = [...paths].map(([color, d]) => `<path fill="${color}" d="${d}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cw} ${ch}" width="${cw}" height="${ch}" shape-rendering="crispEdges">${body}</svg>\n`;
}

// Every plugin points at the icon generated from its slug, so the grid, the switcher and the page title never miss one.
for (const plugin of plugins) {
  if (plugin.icon !== `/icons/${plugin.slug}.svg`) {
    throw new Error(`src/data/plugins.mjs: ${plugin.name} needs icon: '/icons/${plugin.slug}.svg' (found ${plugin.icon})`);
  }
}

const outputs = new Map();
for (const plugin of plugins) outputs.set(`icons/${plugin.slug}.svg`, toSvg(paint(readGrid(plugin.slug))));
outputs.set('icons/review.html', reviewPage(plugins));
for (const mark of BRAND) outputs.set(mark.out, toSvg(flat(readGrid(mark.slug, mark.w, mark.h))));

const check = process.argv.includes('--check');
let stale = 0;
for (const [file, content] of outputs) {
  const target = path.join(root, 'public', file);
  // A Windows checkout may hold CRLF; compare the content, not the line endings.
  const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8').replace(/\r\n/g, '\n') : null;
  if (current === content) continue;
  if (check) { console.error(`stale: public/${file}`); stale++; continue; }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
}
// An SVG left behind by a removed or renamed plugin would ship unused.
for (const file of fs.existsSync(outDir) ? fs.readdirSync(outDir) : []) {
  if (outputs.has(`icons/${file}`)) continue;
  if (check) { console.error(`orphan: public/icons/${file}`); stale++; } else { fs.rmSync(path.join(outDir, file)); }
}
if (stale) { console.error('Run `npm run icons` and commit the result.'); process.exit(1); }
console.log(check ? `icons up to date (${plugins.length})` : `icons written (${plugins.length})`);
