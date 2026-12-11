import assert from 'node:assert/strict';
import test from 'node:test';
import { checkContent, MAX_IMAGE_BYTES, MAX_SVG_BYTES } from './check-content.mjs';
import { tree } from './lib/tree.mjs';

const doc = (front) => `---\n${front}\n---\n\nBody\n`;

test('a page with title and description passes', () => {
  const root = tree({ 'src/content/docs/a.mdx': doc('title: A\ndescription: About A') });
  assert.deepEqual(checkContent(root), []);
});

test('a missing description names the file', () => {
  const root = tree({ 'src/content/docs/plugins/a.mdx': doc('title: A') });
  assert.deepEqual(checkContent(root), ['src/content/docs/plugins/a.mdx: the frontmatter has no description']);
});

test('an empty title and a page without frontmatter both fail', () => {
  const root = tree({ 'src/content/docs/a.md': doc('title: ""\ndescription: x'), 'src/content/docs/b.md': 'no frontmatter' });
  assert.deepEqual(checkContent(root).sort(), ['src/content/docs/a.md: the frontmatter has no title', 'src/content/docs/b.md: no frontmatter']);
});

test('a folded description counts, a legacy page needs none', () => {
  const root = tree({
    'src/content/docs/a.mdx': doc('title: A\ndescription: >\n  folded text'),
    'src/content/docs/plugins/crates/legacy/b.mdx': doc('title: B'),
  });
  assert.deepEqual(checkContent(root), []);
});

test('an image over the limit fails, one at the limit does not; SVG has its own limit', () => {
  const root = tree({
    'public/ok.png': Buffer.alloc(MAX_IMAGE_BYTES),
    'public/big.png': Buffer.alloc(MAX_IMAGE_BYTES + 1),
    'src/assets/ok.svg': Buffer.alloc(MAX_SVG_BYTES),
    'src/assets/big.svg': Buffer.alloc(MAX_SVG_BYTES + 1),
  });
  const errors = checkContent(root);
  assert.equal(errors.length, 2);
  assert.match(errors.join('\n'), /public\/big\.png: 250 KB is over the 250 KB image limit|public\/big\.png: \d+ KB is over the 250 KB/);
  assert.match(errors.join('\n'), /src\/assets\/big\.svg: \d+ KB is over the 100 KB/);
});

test('two headings that read alike fail; the same words in different levels count, code fences do not', () => {
  const root = tree({
    'src/content/docs/a.mdx': doc('title: A\ndescription: x') + '\n## Freeze\n\n### freeze\n\n## Backups\n\n### Backup\n\n```yaml\n# freeze\n## freeze\n```\n',
    'src/content/docs/b.mdx': doc('title: B\ndescription: x') + '\n## Freeze\n\n### freeze keys\n\n#### freeze\n',
    'src/content/docs/plugins/crates/legacy/c.mdx': doc('title: C') + '\n## Freeze\n\n### freeze\n',
  });
  assert.deepEqual(checkContent(root).sort(), [
    'src/content/docs/a.mdx: the headings "Backups" and "Backup" read alike in "On this page"; give one a name of its own',
    'src/content/docs/a.mdx: the headings "Freeze" and "freeze" read alike in "On this page"; give one a name of its own',
  ]);
});

test('the index of a group must carry an order below the pages beside it; Status and Class are no plurals', () => {
  const root = tree({
    'src/content/docs/a/index.md': doc('title: A\ndescription: x'),
    'src/content/docs/a/one.md': doc('title: One\ndescription: x\nsidebar:\n  order: 2'),
    'src/content/docs/b/index.md': doc('title: B\ndescription: x\nsidebar:\n  order: 2'),
    'src/content/docs/b/one.md': doc('title: One\ndescription: x\nsidebar:\n  order: 2'),
    'src/content/docs/c/index.md': doc('title: C\ndescription: x\nsidebar:\n  label: Overview\n  order: 1'),
    'src/content/docs/c/one.md': doc('title: One\ndescription: x\nsidebar:\n  order: 2') + '\n## Status\n\n## Statu\n\n## Class\n\n## Clas\n',
    'src/content/docs/d/index.md': doc('title: D\ndescription: x'),
  });
  assert.deepEqual(checkContent(root).sort(), [
    'src/content/docs/a/index: no sidebar.order; the index of a group needs an order below its other pages (Starlight sorts a page without one last)',
    'src/content/docs/b/index: sidebar.order 2 is not below every page beside it; the index leads its group',
  ]);
});
