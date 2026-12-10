import assert from 'node:assert/strict';
import test from 'node:test';
import { checkLinks, redirectSources } from './check-links.mjs';
import { page, tree } from './lib/tree.mjs';

const link = (href) => `<a href="${href}">x</a>`;
const site = (landing, extra = {}) => tree({ 'index.html': page({ body: landing }), 'waves/index.html': page({ title: 'Waves', body: '<h2 id="events">Events</h2>' }), ...extra });

test('a landing href to an existing page passes', () => {
  assert.deepEqual(checkLinks(site(link('/waves/'))), []);
});

test('a broken landing href fails and names the file and the URL', () => {
  const errors = checkLinks(site(link('/wavez/')));
  assert.equal(errors.length, 1);
  assert.match(errors[0], /^index\.html: \/wavez\/ -> \/wavez\/ is not a page, a file or a redirect source$/);
});

test('a redirect source counts as a target', () => {
  const dist = site(link('/old-page/'));
  assert.deepEqual(checkLinks(dist, new Set(['/old-page/'])), []);
  assert.equal(checkLinks(dist, new Set()).length, 1);
});

test('a fragment must exist on the target page', () => {
  assert.deepEqual(checkLinks(site(link('/waves/#events'))), []);
  assert.match(checkLinks(site(link('/waves/#missing')))[0], /has no #missing/);
});

test('external and mailto links are not checked, a same-page anchor must exist', () => {
  assert.deepEqual(checkLinks(site(link('https://example.com/x') + link('mailto:a@b.c') + '<h2 id="top">Top</h2>' + link('#top'))), []);
  assert.match(checkLinks(site(link('#gone')))[0], /has no #gone/);
});

test('chrome of a content page is checked, the Markdown content is left to the Starlight validator', () => {
  const content = (body) => page({ body: `<a href="/nowhere/">chrome</a><div class="sl-markdown-content">${body}</div>` });
  const errors = checkLinks(tree({ 'index.html': page(), 'a/index.html': content(link('/also-nowhere/')) }));
  assert.equal(errors.length, 1);
  assert.match(errors[0], /^a\/index\.html: \/nowhere\//);
});

test('the whole 404 page is checked, its plugin grid sits inside the content wrapper', () => {
  const notFound = (href) => page({ body: `<div class="sl-markdown-content">${link(href)}</div>` });
  assert.deepEqual(checkLinks(tree({ 'index.html': page(), '404.html': notFound('/') })), []);
  const errors = checkLinks(tree({ 'index.html': page(), '404.html': notFound('/plugins/cratez/') }));
  assert.equal(errors.length, 1);
  assert.match(errors[0], /^404\.html: \/plugins\/cratez\//);
});

test('a data-id attribute does not satisfy a fragment', () => {
  const dist = tree({ 'index.html': page({ body: link('/w/#x') }), 'w/index.html': page({ body: '<p data-id="x">no anchor</p>' }) });
  assert.match(checkLinks(dist)[0], /has no #x/);
});

test('redirectSources reads the first column and skips comments', () => {
  const root = tree({ '_redirects': '# comment\n/a/ /b/ 301\n\n/c /d 301\n' });
  assert.deepEqual([...redirectSources(`${root}/_redirects`)], ['/a/', '/c']);
});
