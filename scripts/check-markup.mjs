// Structural checks on the built HTML that no browser audit pins down: the plugin switcher is in the page once (its
// list grows with every plugin, so a second copy doubles that cost), a page has one h1 and no skipped heading levels,
// every <nav> has a name and no two navs of a page share one, and ids are unique.
// `node scripts/check-markup.mjs [--dist <dir>]`, also imported by the tests.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Files that are not docs pages: the generated icon review sheet. Legacy pages keep the headings they were imported with.
const notPages = /^icons\//;
const legacy = /(^|\/)legacy(-[^/]+)?(\/|$)/;

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const htmlFiles = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'pagefind' ? [] : htmlFiles(file);
    return entry.name.endsWith('.html') ? [file] : [];
  });

const attr = (tag, name) => new RegExp(String.raw`\s${name}=(?:"([^"]*)"|'([^']*)')`).exec(tag)?.slice(1).find((v) => v !== undefined);

export function checkMarkup(dist) {
  const errors = [];
  for (const file of htmlFiles(dist)) {
    const rel = path.relative(dist, file).split(path.sep).join('/');
    if (notPages.test(rel)) continue;
    const html = fs.readFileSync(file, 'utf8').replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '');
    const problem = (what) => errors.push(`${rel}: ${what}`);

    const switchers = (html.match(/<aq-plugin-switcher[\s>]/g) ?? []).length;
    if (switchers > 1) problem(`the plugin switcher is in the page ${switchers} times, once is enough`);

    const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
    const h1 = levels.filter((level) => level === 1).length;
    if (h1 !== 1) problem(`${h1} <h1> elements, expected one`);
    levels.forEach((level, i) => {
      if (i > 0 && !legacy.test(rel) && level > levels[i - 1] + 1) problem(`heading level jumps from h${levels[i - 1]} to h${level}`);
    });

    const ids = new Map();
    for (const tag of html.matchAll(/<[a-z][^>]*\sid=(?:"([^"]*)"|'([^']*)')[^>]*>/gi)) {
      const id = tag[1] ?? tag[2];
      ids.set(id, (ids.get(id) ?? 0) + 1);
    }
    for (const [id, count] of ids) if (count > 1) problem(`id "${id}" is used ${count} times`);

    const names = new Map();
    for (const tag of html.matchAll(/<nav\b[^>]*>/g)) {
      const label = attr(tag[0], 'aria-label');
      const by = attr(tag[0], 'aria-labelledby');
      if (!label && !by) problem(`a <nav> has no aria-label or aria-labelledby: ${tag[0].slice(0, 80)}`);
      if (label) names.set(label, (names.get(label) ?? 0) + 1);
    }
    for (const [name, count] of names) if (count > 1) problem(`${count} navs are named "${name}"`);
  }
  return errors;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const at = process.argv.indexOf('--dist');
  const dist = at > 0 ? path.resolve(process.argv[at + 1]) : path.join(rootDir, 'dist');
  const errors = checkMarkup(dist);
  if (errors.length) {
    console.error(`check-markup: ${errors.length} problem(s)\n${errors.map((e) => `  - ${e}`).join('\n')}`);
    process.exit(1);
  }
  console.log(`check-markup: ${htmlFiles(dist).filter((f) => !notPages.test(path.relative(dist, f).split(path.sep).join('/'))).length} pages, one switcher, one h1, heading levels, nav names and ids OK`);
}
