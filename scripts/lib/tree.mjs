// Test helper: writes a { 'relative/path': content } map into a fresh temporary directory.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export function tree(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aq-docs-test-'));
  for (const [rel, content] of Object.entries(files)) {
    const file = path.join(root, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  }
  return root;
}

export const page = ({ title = 'Page', body = '' } = {}) =>
  `<!doctype html><html><head><title>${title}</title></head><body><nav aria-label="Main"></nav><main><h1>${title}</h1>${body}</main></body></html>`;
