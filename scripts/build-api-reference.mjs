// Publishes the generated API reference under /api/<project>/<module>/<version>/ in dist/. The reference is committed
// nowhere: every module publishes a Dokka javadoc jar with its release (`<module>-<version>-javadoc.jar`, GitHub Packages
// Maven registry), and this script downloads the jars the manifest src/data/api-reference.json lists, unpacks them,
// adds the `latest` alias and appends its redirect rule to dist/_redirects. A jar that is missing or unreadable fails the
// build and names the project, module and version. A project without versions is skipped, so the build passes until the
// first release is listed.
//
// Runs after `npm run build` and the checks that read dist/ (check-seo, check-a11y): the unpacked Dokka pages are not Docs
// pages and are outside what those checks mean. The hidden-plugin guard (check-hidden.mjs) runs over the result.
//
// `node scripts/build-api-reference.mjs [--dist <dir>] [--manifest <file>] [--source <dir>]`
//   --source <dir>  read the jars from a local directory in the Maven layout instead of the registry (testing).
// The registry token comes from PACKAGES_READ_TOKEN (read:packages) and is never printed.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipTo } from './lib/unzip.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://docs.aquatic.gg';
// Cloudflare Pages: 20,000 files per deployment.
export const MAX_FILES = 20000;
// A javadoc jar of one module is a few MiB; a download beyond this is not one.
export const MAX_JAR_BYTES = 100 * 1024 * 1024;

const ID = /^[a-z0-9][a-z0-9-]*$/;
const VERSION = /^\d+\.\d+\.\d+(-[0-9A-Za-z][0-9A-Za-z.]*)?$/;

export function readManifest(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

/** Throws one error listing every problem of the manifest. */
export function validateManifest(manifest) {
  const problems = [];
  const seen = new Set();
  for (const project of manifest.projects ?? []) {
    const at = `project ${project.id ?? '?'}`;
    if (!ID.test(project.id ?? '')) problems.push(`${at}: id must match ${ID}`);
    if (seen.has(project.id)) problems.push(`${at}: listed twice`);
    seen.add(project.id);
    if (!/^https:\/\/\S+$/.test(project.registry ?? '')) problems.push(`${at}: registry must be an https URL`);
    if (!/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)*$/.test(project.group ?? '')) problems.push(`${at}: group must be a Maven group`);
    if (!project.name) problems.push(`${at}: name is missing`);
    if (!Array.isArray(project.modules) || project.modules.length === 0) problems.push(`${at}: modules is empty`);
    for (const module of project.modules ?? []) if (!ID.test(module)) problems.push(`${at}: module "${module}" must match ${ID}`);
    if (new Set(project.modules).size !== (project.modules ?? []).length) problems.push(`${at}: a module is listed twice`);
    for (const version of project.versions ?? []) if (!VERSION.test(version) || /snapshot/i.test(version)) problems.push(`${at}: version "${version}" must be a release such as 0.1.0 (no SNAPSHOT)`);
    if (new Set(project.versions).size !== (project.versions ?? []).length) problems.push(`${at}: a version is listed twice`);
  }
  if (problems.length) throw new Error(`api-reference manifest is invalid:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
}

// 0.10.0 above 0.9.0, a release above its own pre-releases.
export function compareVersions(a, b) {
  const [aNumbers, aPre = ''] = a.split(/-(.*)/s);
  const [bNumbers, bPre = ''] = b.split(/-(.*)/s);
  const left = aNumbers.split('.').map(Number);
  const right = bNumbers.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (left[i] !== right[i]) return left[i] - right[i];
  if (aPre === bPre) return 0;
  if (!aPre) return 1;
  if (!bPre) return -1;
  // SemVer: dot-separated identifiers, numeric ones by value and below alphanumeric ones, a shorter list below a longer.
  const left2 = aPre.split('.');
  const right2 = bPre.split('.');
  for (let i = 0; i < Math.min(left2.length, right2.length); i++) {
    const x = left2[i];
    const y = right2[i];
    if (x === y) continue;
    const xNumeric = /^\d+$/.test(x);
    const yNumeric = /^\d+$/.test(y);
    if (xNumeric && yNumeric) return Number(x) - Number(y);
    if (xNumeric) return -1;
    if (yNumeric) return 1;
    return x < y ? -1 : 1;
  }
  return left2.length - right2.length;
}

export const newestVersion = (versions) => [...versions].sort(compareVersions).at(-1) ?? null;

/** Path of a javadoc jar under the registry (Maven layout). */
export const jarPath = (project, module, version) => `${project.group.replace(/\./g, '/')}/${module}/${version}/${module}-${version}-javadoc.jar`;

const limited = (bytes) => {
  if (bytes.length > MAX_JAR_BYTES) throw new Error(`the jar is ${bytes.length} bytes, over the ${MAX_JAR_BYTES} byte limit`);
  return bytes;
};

/** Fetches a jar from the registry, or from a local directory when `source` is set. Throws with the reason. */
export function jarFetcher({ source = null, token = '', fetchImpl = fetch, attempts = 3, delayMs = 500 } = {}) {
  return async (project, module, version) => {
    const rel = jarPath(project, module, version);
    if (source) {
      const file = path.join(source, rel);
      if (!fs.existsSync(file)) throw new Error(`not found in ${source}`);
      return limited(fs.readFileSync(file));
    }
    if (!token) throw new Error('PACKAGES_READ_TOKEN is not set');
    const url = `${project.registry.replace(/\/$/, '')}/${rel}`;
    const headers = { Authorization: `Basic ${Buffer.from(`x-access-token:${token}`).toString('base64')}` };
    let failure = '';
    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        const response = await fetchImpl(url, { headers });
        if (response.ok) {
          if (Number(response.headers?.get?.('content-length') ?? 0) > MAX_JAR_BYTES) throw new Error(`the download is over ${MAX_JAR_BYTES} bytes (${url})`);
          return limited(Buffer.from(await response.arrayBuffer()));
        }
        failure = `HTTP ${response.status} from ${url}`;
        if (response.status < 500) break;
      } catch (error) {
        failure = `${error.message} (${url})`;
      }
      if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
    }
    throw new Error(failure);
  };
}

const countFiles = (dir) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).reduce((sum, entry) => sum + (entry.isDirectory() ? countFiles(path.join(dir, entry.name)) : 1), 0)
    : 0;

function latestStub(project, module, newest) {
  const target = `${SITE}/api/${project.id}/${module}/${newest}/`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${project.name} ${module} ${newest} API reference</title>
<meta name="robots" content="noindex"><link rel="canonical" href="${target}"><meta http-equiv="refresh" content="0; url=../${newest}/">
</head><body><p><a href="../${newest}/">${project.name} ${module} ${newest}: API reference</a></p></body></html>
`;
}

async function pool(items, size, work) {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(size, queue.length) }, async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) await work(item);
  }));
}

/**
 * Downloads and unpacks every listed jar into `<dist>/api/<project>/<module>/<version>/` and adds `latest`.
 * Throws one error naming each project, module and version that failed; nothing is deployed from a failed build.
 */
export async function buildApiReference({ manifest, dist, fetchJar, concurrency = 6, maxFiles = MAX_FILES, log = () => {} }) {
  validateManifest(manifest);
  const jobs = [];
  const failures = [];
  const unpacked = [];
  for (const project of manifest.projects) {
    if (!project.versions?.length) {
      log(`api-reference: ${project.id}: no release listed, skipped`);
      continue;
    }
    fs.rmSync(path.join(dist, 'api', project.id), { recursive: true, force: true });
    for (const version of project.versions) for (const module of project.modules) jobs.push({ project, module, version });
  }
  await pool(jobs, concurrency, async ({ project, module, version }) => {
    const label = `${project.id} ${module} ${version}`;
    try {
      const bytes = await fetchJar(project, module, version);
      const target = path.join(dist, 'api', project.id, module, version);
      unzipTo(bytes, target);
      if (!fs.existsSync(path.join(target, 'index.html'))) throw new Error('the jar has no index.html (not a javadoc jar)');
      unpacked.push(label);
    } catch (error) {
      failures.push(`${label}: ${error.message}`);
    }
  });
  if (failures.length) {
    throw new Error(`api-reference: ${failures.length} of ${jobs.length} jar(s) could not be published\n${failures.sort().map((f) => `  - ${f}`).join('\n')}`);
  }

  const rules = [];
  for (const project of manifest.projects.filter((p) => p.versions?.length)) {
    const newest = newestVersion(project.versions);
    for (const module of project.modules) {
      const dir = path.join(dist, 'api', project.id, module, 'latest');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'index.html'), latestStub(project, module, newest));
    }
    rules.push(`/api/${project.id}/:module/latest/* /api/${project.id}/:module/${newest}/:splat 302`);
  }
  if (rules.length) {
    const file = path.join(dist, '_redirects');
    // A second run replaces its own block instead of stacking another.
    const existing = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\n*# API reference: latest[^\n]*\n(\/api\/[^\n]*\n?)*/, '\n').replace(/\s*$/, '\n') : '';
    fs.writeFileSync(file, `${existing}\n# API reference: latest resolves to the newest release (scripts/build-api-reference.mjs)\n${rules.join('\n')}\n`);
  }

  const files = countFiles(dist);
  if (files > maxFiles) throw new Error(`api-reference: dist/ holds ${files} files, Cloudflare Pages accepts ${maxFiles} per deployment; list fewer modules or versions`);
  if (files > maxFiles * 0.8) log(`api-reference: warning, dist/ holds ${files} of ${maxFiles} files Cloudflare Pages accepts`);
  return { jars: unpacked.length, files };
}

// The modules a failed hidden-plugin check points at, as "<project>/<module> (<n> file(s))": the guard lists one line per
// file, and a module's reference is published whole or not at all, so the fix is to take the module out of the manifest.
export function modulesHoldingHiddenNames(output) {
  const counts = new Map();
  for (const match of output.matchAll(/dist\/api\/([^/\s]+)\/([^/\s]+)\//g)) {
    const key = `${match[1]}/${match[2]}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts].map(([module, files]) => `${module} (${files} file(s))`);
}

function runHiddenCheck() {
  try {
    execFileSync(process.execPath, [path.join(rootDir, 'scripts/check-hidden.mjs')], { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (error) {
    const modules = modulesHoldingHiddenNames(String(error.stderr ?? ''));
    throw new Error(`api-reference: the reference holds a name that is not public (scripts/check-hidden.mjs); take these modules out of src/data/api-reference.json: ${modules.join(', ') || 'see the guard output'}`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (name, fallback) => (process.argv.includes(name) ? path.resolve(process.argv[process.argv.indexOf(name) + 1]) : fallback);
  const dist = arg('--dist', path.join(rootDir, 'dist'));
  const manifest = readManifest(arg('--manifest', path.join(rootDir, 'src/data/api-reference.json')));
  try {
    if (!fs.existsSync(dist)) throw new Error(`${dist} does not exist: run npm run build first`);
    const result = await buildApiReference({
      manifest,
      dist,
      fetchJar: jarFetcher({ source: arg('--source', null), token: process.env.PACKAGES_READ_TOKEN ?? '' }),
      log: console.log,
    });
    if (result.jars === 0) {
      console.log('api-reference: no release listed in the manifest, nothing published');
    } else {
      console.log(`api-reference: ${result.jars} jar(s) published, dist/ holds ${result.files} files`);
      // check-hidden.mjs reads the repository's own dist/.
      if (dist === path.join(rootDir, 'dist')) runHiddenCheck();
      else console.log('api-reference: custom --dist, the hidden-plugin check was not run');
    }
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
