// Layout check of the built site in headless Chrome: at five widths and in both colour schemes no table, code block or
// image of a page is painted under the sidebar or "On this page", leaves the content column or widens the page, the TOC
// stays inside the viewport and lists no duplicate-looking entries, and a table's "Description" column keeps its share.
// `node scripts/check-layout.mjs [--dist <dir>] [--pages /waves/,/plugins/currencies/] [--widths 360,768] [--shots <dir>]`
// Without --pages every page of dist is checked except the API reference (javadoc, not this site's layout). --shots writes a
// full-width screenshot of every page and combination instead of leaving the folder out. Needs Chrome (CHROME_PATH or the
// installed "chrome" channel), like check-a11y.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { serve } from './lib/serve.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const defaultWidths = [360, 768, 1280, 1820, 1920];
export const schemes = ['dark', 'light'];
// The share of a table the last column ("Description") keeps from this width up. A phone scrolls the table sideways instead.
export const SHORT_HEIGHT = 520;
export const DESCRIPTION_SHARE = 0.4;
export const DESCRIPTION_FROM_WIDTH = 1280;
// A table that has to scroll sideways inside its box does not owe the share: its columns are already at their content width.

export function pagesOf(dist) {
  const found = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(file);
      else if (entry.name === 'index.html') found.push('/' + path.relative(dist, path.dirname(file)).split(path.sep).join('/'));
    }
  };
  walk(dist);
  return found
    .map((page) => (page === '/.' || page === '/' ? '/' : page + '/'))
    .filter((page) => !page.startsWith('/api/') && page !== '/design-demo/')
    .sort();
}

// Runs in the page. Returns the problems found at the current width.
function inspect({ descriptionShare, descriptionFrom }) {
  const problems = [];
  const rect = (el) => el.getBoundingClientRect();
  const shown = (el) => el && getComputedStyle(el).display !== 'none' && rect(el).width > 0;
  const round = (n) => Math.round(n);
  const label = (el) => {
    const text = (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40);
    return `${el.tagName.toLowerCase()}${text ? ` "${text}"` : ''}`;
  };

  // What a viewer sees of an element: its box cut by every ancestor that clips or scrolls its overflow.
  const visible = (el) => {
    let box = rect(el);
    for (let parent = el.parentElement; parent && parent !== document.documentElement; parent = parent.parentElement) {
      const style = getComputedStyle(parent);
      if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
      const clip = rect(parent);
      box = {
        left: Math.max(box.left, clip.left),
        right: Math.min(box.right, clip.right),
        top: Math.max(box.top, clip.top),
        bottom: Math.min(box.bottom, clip.bottom),
      };
    }
    return { left: box.left, right: box.right, top: box.top, bottom: box.bottom };
  };
  const overlaps = (a, b) => a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5;

  const doc = document.documentElement;
  if (doc.scrollWidth > doc.clientWidth + 1) problems.push(`the page scrolls sideways (${doc.scrollWidth} px in ${doc.clientWidth} px)`);

  const column = document.querySelector('.sl-markdown-content');
  const colBox = column ? rect(column) : null;
  const sidebar = document.querySelector('.sidebar-pane');
  const toc = document.querySelector('.right-sidebar');
  const barred = [['the sidebar', sidebar], ['"On this page"', toc]].filter(([, el]) => shown(el)).map(([name, el]) => [name, rect(el)]);

  // Beside the article the menu stands in the water: its column ends where the sea floor starts (--aq-sea-end in water.css).
  const menu = document.querySelector('nav.sidebar');
  const seabed = document.querySelector('.aq-seabed');
  if (shown(menu) && shown(seabed) && rect(menu).height > 0 && rect(menu).bottom > rect(seabed).top + 1) {
    problems.push(`the sidebar's column runs ${round(rect(menu).bottom - rect(seabed).top)} px into the sea floor`);
  }

  const blocks = column ? [...column.querySelectorAll('table, pre, img, svg, iframe, video')].filter((el) => !el.closest('svg') || el.tagName === 'svg') : [];
  for (const block of blocks) {
    if (!shown(block)) continue;
    const seen = visible(block);
    for (const [name, box] of barred) {
      if (overlaps(seen, box)) problems.push(`${label(block)} is painted under ${name} (${round(seen.left)}-${round(seen.right)} px against ${round(box.left)}-${round(box.right)} px)`);
    }
    if (colBox && seen.right > colBox.right + 1) problems.push(`${label(block)} leaves the content column on the right (${round(seen.right)} px, column ends at ${round(colBox.right)} px)`);
    if (seen.right > doc.clientWidth + 1) problems.push(`${label(block)} reaches past the window (${round(seen.right)} px of ${doc.clientWidth} px)`);
  }

  // A table that is wider than its box must scroll in a box of its own that a keyboard can reach.
  for (const table of column?.querySelectorAll('table') ?? []) {
    const box = table.parentElement;
    if (box && box.scrollWidth > box.clientWidth + 1) {
      const style = getComputedStyle(box);
      if (!['auto', 'scroll'].includes(style.overflowX)) problems.push(`${label(table)} is wider than its column and nothing scrolls it`);
      else if (box.tabIndex < 0) problems.push(`${label(table)} scrolls in a box a keyboard cannot reach`);
    }
    const heads = [...table.querySelectorAll('thead th')];
    if (doc.clientWidth >= descriptionFrom && heads.length >= 3 && /^description$/i.test(heads.at(-1).textContent.trim())) {
      const inBox = table.parentElement.scrollWidth <= table.parentElement.clientWidth + 1;
      const share = rect(heads.at(-1)).width / rect(table).width;
      if (inBox && share < descriptionShare) problems.push(`${label(table)}: the Description column keeps ${round(share * 100)} % of the table (under ${round(descriptionShare * 100)} %)`);
    }
  }

  if (shown(toc)) {
    const tocBox = rect(toc);
    if (tocBox.bottom > innerHeight + 1) problems.push(`"On this page" is taller than the window (${round(tocBox.bottom)} px of ${innerHeight} px)`);
    if (toc.scrollHeight > toc.clientHeight + 1 && !['auto', 'scroll'].includes(getComputedStyle(toc).overflowY)) problems.push('"On this page" overflows its box and does not scroll');
    for (const link of toc.querySelectorAll('starlight-toc a')) {
      const box = rect(link);
      if (box.right > tocBox.right + 1 || box.left < tocBox.left - 1) problems.push(`the entry "${link.textContent.trim()}" leaves the "On this page" column`);
    }
  }

  // Duplicate-looking entries: the same words in a different case or with a plural. Imported legacy pages keep their original
  // headings (check-content skips them too); the mobile list repeats the side list, so one of them is enough.
  if (!location.pathname.includes('/legacy/')) {
    const key = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/s\b/g, '');
    const seenKeys = new Map();
    for (const link of document.querySelectorAll('starlight-toc a')) {
      const text = link.textContent.trim();
      if (seenKeys.has(key(text))) problems.push(`the TOC lists "${seenKeys.get(key(text))}" and "${text}" (the same name)`);
      else seenKeys.set(key(text), text);
    }
  }
  return problems;
}

export async function main(argv) {
  const opt = (name, fallback) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : fallback);
  const dist = path.resolve(opt('--dist', path.join(rootDir, 'dist')));
  const widths = opt('--widths', defaultWidths.join(',')).split(',').map(Number);
  const shots = opt('--shots', null);
  const pages = opt('--pages', null)?.split(',') ?? pagesOf(dist);
  if (shots) fs.mkdirSync(shots, { recursive: true });

  // The five widths, plus a short window at laptop width: "On this page" must scroll in its own box there, not run off the screen.
  const views = [...widths.map((width) => ({ width })), { width: 1280, height: SHORT_HEIGHT }];
  const server = await serve(dist);
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
  const failures = [];
  let checked = 0;
  try {
    for (const scheme of schemes) {
      const context = await browser.newContext({ colorScheme: scheme, viewport: { width: widths[0], height: 1000 } });
      const page = await context.newPage();
      for (const url of pages) {
        for (const { width, height } of views) {
          await page.setViewportSize({ width, height: width < 1000 ? 900 : height ?? 1217 });
          // Reload per width: the page's own scripts (TOC, switcher) lay themselves out for the width they start in.
          await page.goto(base + url, { waitUntil: 'load' });
          await page.evaluate(() => document.fonts.ready);
          const problems = await page.evaluate(inspect, { descriptionShare: DESCRIPTION_SHARE, descriptionFrom: DESCRIPTION_FROM_WIDTH });
          checked += 1;
          for (const problem of problems) failures.push(`${url} at ${width} px${height ? ` × ${height} px` : ''} (${scheme}): ${problem}`);
          if (shots) await page.screenshot({ path: path.join(shots, `${url.replace(/^\/|\/$/g, '').replace(/\//g, '_') || 'home'}-${width}${height ? `x${height}` : ''}-${scheme}.png`) });
        }
      }
      await context.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (failures.length) {
    // A table's problems repeat at every width; the list stays readable when it is capped.
    const shown = failures.slice(0, 60);
    console.error(`check-layout: ${failures.length} problem(s) in ${checked} page views\n${shown.map((f) => `  - ${f}`).join('\n')}${failures.length > shown.length ? `\n  ... and ${failures.length - shown.length} more` : ''}`);
    return 1;
  }
  console.log(`check-layout: ${pages.length} pages at ${widths.join(', ')} px, dark and light, nothing painted under the sidebar or the TOC`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(await main(process.argv.slice(2)));
}
