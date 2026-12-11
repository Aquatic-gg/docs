// Page dates for check-seo. Starlight takes every page's last-updated date from git history; a shallow clone gives all
// pages the HEAD commit's date, and a folder without git gives none.
import { execFileSync } from 'node:child_process';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

export const isIsoDate = (value) => typeof value === 'string' && ISO_DATE.test(value) && !Number.isNaN(Date.parse(value));

// Throws when the folder is not a git checkout (or git is missing).
export const readShallow = (repoRoot) =>
  execFileSync('git', ['rev-parse', '--is-shallow-repository'], { cwd: repoRoot, encoding: 'utf8' }).trim() === 'true';

export function dateProblems({ datedArticles, shallow, gitError }) {
  const problems = [];
  if (datedArticles === 0) problems.push('no TechArticle JSON-LD has dateModified (Starlight lastUpdated is off)');
  if (gitError) problems.push(`cannot read the git history (${gitError})`);
  else if (shallow) problems.push('the checkout is shallow: page dates come from one commit (CI needs fetch-depth 0)');
  return problems;
}
