import fs from 'node:fs';
import path from 'node:path';

// A page with a `status` other than `available` is a plugin whose docs are not written yet: it is `noindex`
// and stays out of the sitemap. The route middleware and the sitemap filter both decide through this.
export const isNoindexStatus = (status) => Boolean(status) && status !== 'available';

const statusOf = (file) => /^status:\s*["']?(\w+)["']?\s*$/m.exec(/^---\r?\n([\s\S]*?)\r?\n---/.exec(fs.readFileSync(file, 'utf8'))?.[1] ?? '')?.[1];

// URL paths (with the trailing slash the built site uses) of every docs page that is noindex.
export function noindexPaths(docsRoot) {
  const found = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(file);
      else if (/\.mdx?$/.test(entry.name) && isNoindexStatus(statusOf(file))) {
        const rel = path.relative(docsRoot, file).split(path.sep).join('/').replace(/\.mdx?$/, '').replace(/(^|\/)index$/, '');
        found.push('/' + (rel ? rel + '/' : ''));
      }
    }
  };
  walk(docsRoot);
  return found;
}
