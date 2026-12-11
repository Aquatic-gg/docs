import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { dateProblems, isIsoDate, readShallow } from './lib/history.mjs';

const git = (cwd, ...args) =>
  execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', ...args], {
    cwd,
    encoding: 'utf8',
  });

// A two-commit repository, and a shallow clone of it through file:// (a plain path ignores --depth).
function repos() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'check-seo-'));
  const source = path.join(root, 'source');
  fs.mkdirSync(source);
  git(source, 'init', '-q');
  fs.writeFileSync(path.join(source, 'a.md'), 'a');
  git(source, 'add', '.');
  git(source, 'commit', '-q', '-m', 'first');
  fs.writeFileSync(path.join(source, 'b.md'), 'b');
  git(source, 'add', '.');
  git(source, 'commit', '-q', '-m', 'second');
  const shallow = path.join(root, 'shallow');
  git(root, 'clone', '-q', '--depth', '1', pathToFileURL(source).href, shallow);
  return { root, source, shallow };
}

test('dateModified must be an ISO 8601 date-time', () => {
  assert.equal(isIsoDate('2026-12-10T22:16:22.000Z'), true);
  assert.equal(isIsoDate('2026-12-10T22:16:22+01:00'), true);
  assert.equal(isIsoDate('yesterday'), false);
  assert.equal(isIsoDate('2026-12-10'), false);
  assert.equal(isIsoDate(undefined), false);
});

test('a checkout with dated articles and complete history has no date problem', () => {
  assert.deepEqual(dateProblems({ datedArticles: 67, shallow: false }), []);
});

test('no dated article, a shallow checkout and unreadable git each fail', () => {
  assert.deepEqual(dateProblems({ datedArticles: 0, shallow: false }), [
    'no TechArticle JSON-LD has dateModified (Starlight lastUpdated is off)',
  ]);
  assert.deepEqual(dateProblems({ datedArticles: 3, shallow: true }), [
    'the checkout is shallow: page dates come from one commit (CI needs fetch-depth 0)',
  ]);
  assert.deepEqual(dateProblems({ datedArticles: 3, shallow: false, gitError: 'not a git repository' }), [
    'cannot read the git history (not a git repository)',
  ]);
});

test('readShallow tells a full clone from a shallow one and fails outside git', () => {
  const { root, source, shallow } = repos();
  try {
    assert.equal(readShallow(source), false);
    assert.equal(readShallow(shallow), true);
    const plain = path.join(root, 'plain');
    fs.mkdirSync(plain);
    assert.throws(() => readShallow(plain));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
