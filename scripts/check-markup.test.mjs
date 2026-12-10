import assert from 'node:assert/strict';
import test from 'node:test';
import { checkMarkup } from './check-markup.mjs';
import { page, tree } from './lib/tree.mjs';

const one = (html, name = 'index.html') => checkMarkup(tree({ [name]: html }));

test('a well-formed page passes', () => {
  assert.deepEqual(one(page({ body: '<h2 id="a">A</h2><h3 id="b">B</h3><aq-plugin-switcher></aq-plugin-switcher>' })), []);
});

test('a second plugin switcher fails', () => {
  const [error] = one(page({ body: '<aq-plugin-switcher></aq-plugin-switcher><aq-plugin-switcher></aq-plugin-switcher>' }));
  assert.match(error, /^index\.html: the plugin switcher is in the page 2 times/);
});

test('a skipped heading level fails, except on a legacy page', () => {
  assert.match(one(page({ body: '<h3>Jump</h3>' }))[0], /heading level jumps from h1 to h3/);
  assert.deepEqual(one(page({ body: '<h3>Jump</h3>' }), 'plugins/crates/legacy/a/index.html'), []);
});

test('no h1 and two h1 fail', () => {
  assert.match(one('<html><body><h2>x</h2></body></html>')[0], /0 <h1>/);
  assert.match(one(page({ body: '<h1>again</h1>' }))[0], /2 <h1>/);
});

test('a nameless nav and two navs with the same name fail', () => {
  assert.match(one(page({ body: '<nav></nav>' }))[0], /a <nav> has no aria-label/);
  assert.match(one(page({ body: '<nav aria-label="Main"></nav>' }))[0], /2 navs are named "Main"/);
});

test('a duplicate id fails', () => {
  assert.match(one(page({ body: '<h2 id="x">a</h2><h2 id="x">b</h2>' }))[0], /id "x" is used 2 times/);
});

test('scripts and the icon sheet are not judged', () => {
  const dist = tree({ 'index.html': page({ body: '<script>const s = "<h1><h1>";</script>' }), 'icons/index.html': '<html></html>' });
  assert.deepEqual(checkMarkup(dist), []);
});
