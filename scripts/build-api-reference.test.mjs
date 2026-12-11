import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { buildApiReference, modulesHoldingHiddenNames, compareVersions, jarFetcher, jarPath, newestVersion, validateManifest } from './build-api-reference.mjs';
import { announcedRelease } from './check-release-announced.mjs';
import { makeZip } from './lib/zip-fixture.mjs';
import { tree } from './lib/tree.mjs';
import { unzipTo } from './lib/unzip.mjs';

const project = (extra = {}) => ({
  id: 'waves',
  name: 'Waves',
  registry: 'https://maven.example/Aquatic-gg/Waves',
  group: 'gg.aquatic.waves',
  modules: ['core', 'text'],
  versions: ['0.1.0'],
  ...extra,
});
const javadoc = (module, version) => makeZip({ 'index.html': `<html>${module} ${version}</html>`, [`${module}/package-list`]: 'x', 'scripts/main.js': 'x' });
const read = (dist, rel) => fs.readFileSync(path.join(dist, rel), 'utf8');
const shipping = (versions, { missing = [] } = {}) => async (p, module, version) => {
  if (missing.includes(`${module}@${version}`)) throw new Error('HTTP 404 from https://maven.example/x');
  assert.ok(versions.includes(version));
  return javadoc(module, version);
};

test('a jar is unpacked to /api/<project>/<module>/<version>/ and latest points at the newest release', async () => {
  const dist = tree({ 'index.html': 'x', '_redirects': '/old /new 301\n' });
  const manifest = { projects: [project({ versions: ['0.9.0', '0.10.0'] })] };
  const result = await buildApiReference({ manifest, dist, fetchJar: shipping(['0.9.0', '0.10.0']) });
  assert.equal(result.jars, 4);
  assert.equal(read(dist, 'api/waves/core/0.10.0/index.html'), '<html>core 0.10.0</html>');
  assert.equal(read(dist, 'api/waves/text/0.9.0/index.html'), '<html>text 0.9.0</html>');
  assert.match(read(dist, 'api/waves/core/latest/index.html'), /rel="canonical" href="https:\/\/docs\.aquatic\.gg\/api\/waves\/core\/0\.10\.0\/"/);
  assert.match(read(dist, 'api/waves/core/latest/index.html'), /noindex/);
  assert.match(read(dist, '_redirects'), /^\/old \/new 301\n[\s\S]*\/api\/waves\/:module\/latest\/\* \/api\/waves\/:module\/0\.10\.0\/:splat 302\n$/);
});

test('a second run replaces the redirect block instead of stacking another', async () => {
  const dist = tree({ 'index.html': 'x', '_redirects': '/old /new 301\n' });
  const manifest = { projects: [project({ modules: ['core'] })] };
  for (let run = 0; run < 2; run++) await buildApiReference({ manifest, dist, fetchJar: shipping(['0.1.0']) });
  assert.equal(read(dist, '_redirects').match(/latest\/\*/g).length, 1);
  assert.match(read(dist, '_redirects'), /^\/old \/new 301\n/);
});

test('a project without a listed version is skipped and the build passes', async () => {
  const dist = tree({ 'index.html': 'x' });
  const logged = [];
  const result = await buildApiReference({ manifest: { projects: [project({ versions: [] })] }, dist, fetchJar: () => assert.fail('nothing to fetch'), log: (l) => logged.push(l) });
  assert.equal(result.jars, 0);
  assert.equal(fs.existsSync(path.join(dist, 'api')), false);
  assert.match(logged[0], /waves: no release listed, skipped/);
});

test('a missing jar fails the build and names project, module and version', async () => {
  const dist = tree({ 'index.html': 'x' });
  const manifest = { projects: [project()] };
  await assert.rejects(
    buildApiReference({ manifest, dist, fetchJar: shipping(['0.1.0'], { missing: ['text@0.1.0'] }) }),
    (error) => /1 of 2 jar\(s\) could not be published/.test(error.message) && /- waves text 0\.1\.0: HTTP 404/.test(error.message) && !/waves core/.test(error.message),
  );
});

test('an unreadable jar fails the build and names project, module and version', async () => {
  const dist = tree({ 'index.html': 'x' });
  const fetchJar = async (p, module) => (module === 'core' ? Buffer.from('this is not a zip file at all, just text') : javadoc(module, '0.1.0'));
  await assert.rejects(buildApiReference({ manifest: { projects: [project()] }, dist, fetchJar }), /- waves core 0\.1\.0: not a zip file/);
});

test('a jar without index.html is not a javadoc jar', async () => {
  const dist = tree({ 'index.html': 'x' });
  const fetchJar = async () => makeZip({ 'META-INF/MANIFEST.MF': 'x' });
  await assert.rejects(buildApiReference({ manifest: { projects: [project({ modules: ['core'] })] }, dist, fetchJar }), /- waves core 0\.1\.0: the jar has no index\.html/);
});

test('every failing jar is listed, not only the first', async () => {
  const dist = tree({ 'index.html': 'x' });
  const fetchJar = async () => {
    throw new Error('HTTP 401');
  };
  await assert.rejects(buildApiReference({ manifest: { projects: [project()] }, dist, fetchJar }), (e) => /waves core 0\.1\.0: HTTP 401/.test(e.message) && /waves text 0\.1\.0: HTTP 401/.test(e.message));
});

test('a build over the Cloudflare Pages file limit fails', async () => {
  const dist = tree({ 'index.html': 'x' });
  const many = makeZip(Object.fromEntries(Array.from({ length: 30 }, (_, i) => [i === 0 ? 'index.html' : `p${i}.html`, 'x'])));
  await assert.rejects(buildApiReference({ manifest: { projects: [project({ modules: ['core'] })] }, dist, fetchJar: async () => many, maxFiles: 20 }), /holds \d+ files, Cloudflare Pages accepts 20 per/);
});

test('a second build replaces the project tree instead of merging into it', async () => {
  const dist = tree({ 'index.html': 'x', 'api/waves/core/0.0.1/stale.html': 'old', 'api/index.html': 'page' });
  await buildApiReference({ manifest: { projects: [project({ modules: ['core'] })] }, dist, fetchJar: shipping(['0.1.0']) });
  assert.equal(fs.existsSync(path.join(dist, 'api/waves/core/0.0.1/stale.html')), false);
  assert.equal(read(dist, 'api/index.html'), 'page');
});

test('the manifest rejects snapshots, bad ids and duplicates, all in one message', () => {
  assert.throws(
    () => validateManifest({ projects: [project({ id: 'Waves', versions: ['0.1.0-SNAPSHOT', '0.1.0', '0.1.0'], modules: ['core', 'core', '../x'] })] }),
    (e) => /id must match/.test(e.message) && /0\.1\.0-SNAPSHOT/.test(e.message) && /version is listed twice/.test(e.message) && /module "\.\.\/x"/.test(e.message) && /module is listed twice/.test(e.message),
  );
  assert.doesNotThrow(() => validateManifest({ projects: [project({ versions: ['0.1.0', '0.2.0-rc.1'] })] }));
});

test('the shipped manifest is valid', async () => {
  const { readManifest } = await import('./build-api-reference.mjs');
  validateManifest(readManifest(new URL('../src/data/api-reference.json', import.meta.url)));
});

test('versions sort numerically and a release beats its pre-release', () => {
  assert.ok(compareVersions('0.10.0', '0.9.0') > 0);
  assert.ok(compareVersions('1.0.0', '1.0.0-rc.1') > 0);
  assert.equal(newestVersion(['0.2.0', '0.10.0', '0.9.1']), '0.10.0');
  assert.equal(newestVersion([]), null);
});

test('pre-release identifiers sort like SemVer: rc.10 above rc.2, a number below a word', () => {
  assert.ok(compareVersions('0.2.0-rc.10', '0.2.0-rc.2') > 0);
  assert.equal(newestVersion(['0.2.0-rc.2', '0.2.0-rc.10', '0.2.0-beta.1']), '0.2.0-rc.10');
  assert.ok(compareVersions('1.0.0-1', '1.0.0-alpha') < 0);
  assert.ok(compareVersions('1.0.0-rc', '1.0.0-rc.1') < 0);
});

test('the registry URL follows the Maven layout and the token is sent as Basic auth, never in the URL', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return { ok: true, status: 200, arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer };
  };
  const bytes = await jarFetcher({ token: 's3cret', fetchImpl })(project(), 'core', '0.1.0');
  assert.deepEqual([...bytes], [1, 2, 3]);
  assert.equal(calls[0].url, 'https://maven.example/Aquatic-gg/Waves/gg/aquatic/waves/core/0.1.0/core-0.1.0-javadoc.jar');
  assert.equal(calls[0].init.headers.Authorization, `Basic ${Buffer.from('x-access-token:s3cret').toString('base64')}`);
  assert.ok(!calls[0].url.includes('s3cret'));
});

test('a missing token fails without a request and without the token in the message', async () => {
  const fetchImpl = async () => assert.fail('no request without a token');
  await assert.rejects(jarFetcher({ token: '', fetchImpl })(project(), 'core', '0.1.0'), /PACKAGES_READ_TOKEN is not set/);
});

test('an HTTP 404 is not retried, a 503 is retried and then reported', async () => {
  let calls = 0;
  const status = (code) => async () => {
    calls++;
    return { ok: false, status: code };
  };
  await assert.rejects(jarFetcher({ token: 't', fetchImpl: status(404), delayMs: 1 })(project(), 'core', '0.1.0'), /HTTP 404/);
  assert.equal(calls, 1);
  calls = 0;
  await assert.rejects(jarFetcher({ token: 't', fetchImpl: status(503), delayMs: 1 })(project(), 'core', '0.1.0'), /HTTP 503/);
  assert.equal(calls, 3);
});

test('a local source reads the jar from the Maven layout', async () => {
  const source = tree({ [jarPath(project(), 'core', '0.1.0')]: 'jar bytes' });
  assert.equal((await jarFetcher({ source })(project(), 'core', '0.1.0')).toString(), 'jar bytes');
  await assert.rejects(jarFetcher({ source })(project(), 'text', '0.1.0'), /not found in/);
});

test('unzip refuses a path that leaves the target', () => {
  const target = tree({ 'keep': 'x' });
  assert.throws(() => unzipTo(makeZip({ '../evil.txt': 'x' }), path.join(target, 'out')), /leaves the target directory/);
  assert.throws(() => unzipTo(makeZip({ 'a/../../evil.txt': 'x' }), path.join(target, 'out')), /leaves the target directory/);
  assert.equal(fs.existsSync(path.join(target, 'evil.txt')), false);
});

test('unzip reads stored and deflated entries', () => {
  for (const stored of [true, false]) {
    const target = tree({});
    unzipTo(makeZip({ 'a/b.txt': 'hello', 'c.txt': 'x'.repeat(5000) }, { stored }), target);
    assert.equal(read(target, 'a/b.txt'), 'hello');
    assert.equal(read(target, 'c.txt').length, 5000);
  }
});

test('unzip refuses a jar with more files than a deployment may hold, before writing any', () => {
  const files = Object.fromEntries(Array.from({ length: 20001 }, (_, i) => [`f${i}.txt`, 'x']));
  const target = tree({});
  assert.throws(() => unzipTo(makeZip(files, { stored: true }), path.join(target, 'out')), /over the 20000 file limit/);
  assert.equal(fs.existsSync(path.join(target, 'out')), false);
});

test('unzip fails on a truncated archive', () => {
  const zip = makeZip({ 'a.txt': 'hello' });
  assert.throws(() => unzipTo(zip.subarray(0, zip.length - 30), tree({})), /not a zip file|damaged/);
});

test('a failed hidden-name check is summarised per module', () => {
  const output = [
    'check-hidden: 3 problem(s)',
    '  - dist/api/waves/core/0.1.0/core/a/index.html:5: holds a name that is not public',
    '  - dist/api/waves/core/0.1.0/index.html:9: holds a name that is not public',
    '  - dist/api/waves/text/0.1.0/x.html: holds a name that is not public',
    '  - dist/pagefind/x.pf_meta: holds a name that is not public',
  ].join('\n');
  assert.deepEqual(modulesHoldingHiddenNames(output), ['waves/core (2 file(s))', 'waves/text (1 file(s))']);
});

test('a download announced over the size limit is refused and the reason names the URL', async () => {
  const project = { group: 'gg.aquatic.waves', registry: 'https://maven.example/waves' };
  const fetchImpl = async () => ({ ok: true, status: 200, headers: new Headers({ 'content-length': String(200 * 1024 * 1024) }), arrayBuffer: async () => new ArrayBuffer(0) });
  const fetchJar = jarFetcher({ token: 't', fetchImpl, attempts: 1 });
  await assert.rejects(fetchJar(project, 'text', '0.1.0'), /over 104857600 bytes \(https:\/\/maven\.example\/waves\/gg\/aquatic\/waves\/text\/0\.1\.0\/text-0\.1\.0-javadoc\.jar\)/);
});

test('an announced release is matched against its own project; a hostile payload is rejected', () => {
  const manifest = { projects: [{ id: 'waves', versions: ['0.1.0'] }, { id: 'crates', versions: [] }] };
  assert.deepEqual(announcedRelease({ repository: 'Aquatic-gg/Waves', version: '0.1.0', manifest }), { project: 'waves', version: '0.1.0', listed: true });
  assert.equal(announcedRelease({ repository: 'Aquatic-gg/Crates', version: '0.1.0', manifest }).listed, false);
  assert.equal(announcedRelease({ repository: 'Other', version: '0.1.0', manifest }).project, null);
  assert.throws(() => announcedRelease({ repository: 'Waves', version: '0.1.0\n::error::x', manifest }), /valid release version/);
  assert.throws(() => announcedRelease({ repository: 'Waves\n::set-output', version: '0.1.0', manifest }), /valid repository/);
});
