// Step of the `api-release` dispatch: tells whether the announced release is listed in src/data/api-reference.json.
// RELEASED and REPOSITORY come from the dispatch payload (written by whoever can dispatch), so they are matched against
// strict patterns before they reach a log line, and the version is looked up in the project the payload names.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const manifestFile = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/data/api-reference.json');

/** Returns `{ listed, project, version }` or throws when the payload is not a repository name and a release. */
export function announcedRelease({ repository, version, manifest }) {
  if (!/^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)?$/.test(repository ?? '')) throw new Error('the dispatch payload has no valid repository');
  if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z][0-9A-Za-z.]*)?$/.test(version ?? '')) throw new Error('the dispatch payload has no valid release version');
  const name = repository.split('/').at(-1).toLowerCase();
  const project = manifest.projects.find((p) => p.id === name);
  return { project: project?.id ?? null, version, listed: Boolean(project?.versions.includes(version)) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
    const result = announcedRelease({ repository: process.env.REPOSITORY, version: process.env.RELEASED, manifest });
    if (!result.project) console.log('::warning::The announced repository has no project in src/data/api-reference.json.');
    else if (!result.listed) console.log(`::warning::${result.project} ${result.version} is not listed in src/data/api-reference.json, so its reference is not built. Add the version to the manifest.`);
    else console.log(`${result.project} ${result.version} is listed in the manifest.`);
  } catch (error) {
    console.log(`::warning::${error.message}`);
  }
}
