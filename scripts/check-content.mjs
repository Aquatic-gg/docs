// Source checks that need no build: every docs page has a title and a description (legacy pages are exempt from the
// description, they are not being developed), no two headings of a page read alike in "On this page" (the TOC lists h2 and
// h3), and no image in the repository is oversized.
// `node scripts/check-content.mjs [--root <dir>]`, also imported by the tests.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Bytes. A raster picture over the limit is a screenshot or an export nobody optimised; SVG gets less room because it is text.
export const MAX_IMAGE_BYTES = 250 * 1024;
export const MAX_SVG_BYTES = 100 * 1024;

const isLegacy = (rel) => /(^|\/)legacy(-[^/]+)?(\/|$)/.test(rel);
const frontmatter = (text) => /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? null;
// Top-level key with a non-empty scalar; a block scalar (`>`, `|`) counts when an indented line follows.
const hasValue = (block, key) => {
  const match = new RegExp(`^${key}:[ \\t]*(.*)$`, 'm').exec(block);
  if (!match) return false;
  const value = match[1].trim().replace(/^(["'])(.*)\1$/, '$2').trim();
  if (/^[>|][+-]?$/.test(value)) return new RegExp(`^${key}:.*\\r?\\n[ \\t]+\\S`, 'm').test(block);
  return value !== '';
};

// The words of a heading as the reader meets them: case, punctuation and a plural s do not make two headings different.
const headingKey = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/s\b/g, '');

// The h2 and h3 headings of a page (the TOC levels), outside fenced code, as plain text.
export function tocHeadings(markdown) {
  const headings = [];
  let fence = null;
  for (const line of markdown.replace(/^---\r?\n[\s\S]*?\r?\n---/, '').split(/\r?\n/)) {
    const mark = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (mark) fence = fence === null ? mark[0] : mark[0] === fence ? null : fence;
    if (fence !== null) continue;
    const text = /^#{2,3}\s+(.+?)\s*#*\s*$/.exec(line)?.[1];
    if (text) headings.push(text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*_]/g, '').trim());
  }
  return headings;
}

function walk(dir, skip = new Set(['node_modules', 'dist', '.git', '.astro'])) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return skip.has(entry.name) ? [] : walk(file, skip);
    return [file];
  });
}

export function checkContent(root) {
  const errors = [];
  const docs = path.join(root, 'src/content/docs');
  for (const file of walk(docs).filter((f) => /\.mdx?$/.test(f))) {
    const rel = path.relative(docs, file).split(path.sep).join('/');
    const where = `src/content/docs/${rel}`;
    const block = frontmatter(fs.readFileSync(file, 'utf8'));
    if (block === null) {
      errors.push(`${where}: no frontmatter`);
      continue;
    }
    if (!hasValue(block, 'title')) errors.push(`${where}: the frontmatter has no title`);
    if (!hasValue(block, 'description') && !isLegacy(rel)) errors.push(`${where}: the frontmatter has no description`);
    if (isLegacy(rel)) continue;
    const seen = new Map();
    for (const heading of tocHeadings(fs.readFileSync(file, 'utf8'))) {
      const key = headingKey(heading);
      if (seen.has(key)) errors.push(`${where}: the headings "${seen.get(key)}" and "${heading}" read alike in "On this page"; give one a name of its own`);
      else seen.set(key, heading);
    }
  }
  for (const file of [...walk(path.join(root, 'public')), ...walk(path.join(root, 'src'))]) {
    const ext = path.extname(file).toLowerCase();
    const limit = ext === '.svg' ? MAX_SVG_BYTES : /^\.(png|jpe?g|gif|webp|avif)$/.test(ext) ? MAX_IMAGE_BYTES : null;
    if (limit === null) continue;
    const size = fs.statSync(file).size;
    if (size > limit) {
      const rel = path.relative(root, file).split(path.sep).join('/');
      errors.push(`${rel}: ${Math.round(size / 1024)} KB is over the ${Math.round(limit / 1024)} KB image limit`);
    }
  }
  return errors;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rootArg = process.argv.indexOf('--root');
  const root = rootArg > 0 ? path.resolve(process.argv[rootArg + 1]) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const errors = checkContent(root);
  if (errors.length) {
    console.error(`check-content: ${errors.length} problem(s)\n${errors.map((e) => `  - ${e}`).join('\n')}`);
    process.exit(1);
  }
  console.log('check-content: every page has a title and description, no two headings that read alike, no oversized image');
}
