// Fails the build when the repository or the built site (dist/) names a plugin that is not public yet.
// The repository is public, so the deny-list holds SHA-256 hashes of lowercase names, never the names: a word is
// hashed before it is compared. A name is found inside longer words too. Words are runs of letters and digits, and
// two words separated by one space, hyphen or underscore are joined too, so "Foo Bar", "foo-bar" and "FooBar" all
// hash like "foobar".
// Add a name:  node scripts/check-hidden.mjs --hash <name>   and paste the printed line into HIDDEN.
// This is a safety net, not a secret: a short word list can be guessed from its hashes. It keeps names out of
// grep, of the search index and of a careless commit; git history still holds what was committed before.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const sha = (word) => crypto.createHash('sha256').update(word).digest('hex');
// A name is looked up as a substring of a word, so only names of this length can be matched.
const MIN_NAME = 5;
const MAX_NAME = 16;

if (process.argv[2] === '--hash') {
  const word = (process.argv[3] ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!word) throw new Error('usage: node scripts/check-hidden.mjs --hash <name>');
  if (word.length < MIN_NAME || word.length > MAX_NAME) throw new Error(`a name must be ${MIN_NAME}-${MAX_NAME} characters, got ${word.length}`);
  console.log(`  '${sha(word)}',`);
  process.exit(0);
}

const HIDDEN = new Set([
  'cc2c4b5372ec508d2c3ab9ed79dadc5ae5360564910343bd6730009fe45fe255',
  'abe0ba24dae6eb854ba26a5f2f34497e2be2df3daaa9acbc4e6d3cf6f05065d7',
  '6a7242adb67fbfb3ac823f32d1c1985a1ddbb79ee60e9caa99bdb2a43d8088a6',
  '0fc6b7ed42fa6613f57448bc9d190c4cc2df3920e02901c9014bc13b63d16137',
  '3ed44f748267c943f30094dfc155047ac9970b8342f4646c7794461abadfb257',
  'ce0b1747d3bd597e35661300850023e3e3b4e385f5aabfed038816ec9f78d630',
  'f649ee2eba9adbee735198698c8a74abf8ffd4c28e6837fcbce86b146cc769b7',
  '5f9fa8a919d2dd90f6f947858236d9d05d8d0bc2a14ef30405d58bc0b292050b',
  '329a6f2e5a84f4f60b0cac9d88ffbaaa7806a7f20a35daf0211dddf5e7bee1a5',
  'fd9dcbb16e262e678b7c92e73fa2f4fb40086b7e160ad6287b3133badf08a025',
  '02b6ba3765f2ae11771cddbc2d51a800bec3b61b09e3be89b2dd9cdb477c38da',
  '0e184d4ac3a3464a3cb53068ded8cdf1ead610b91dfb3064e475a1759ad0ddc7',
  'e5e72beb4e3c6926d3dc9e3e2ef7833ba50cd919c2460a782b244fd071e920de',
  'e245d5a39adf150ac5d234ec1299a6c9003e0f5532039b8f606d648662a99ea7',
  'ad64c2ca15d6ddcf2933272236bd5ce475c374e9d622817909dad0127339979a',
  'd392b04f522b7082cfec3f6722689dab96f042fe7432ca8dfacbe29941631ecd',
]);

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skipDirs = new Set(['.git', 'node_modules', 'dist', '.astro', '.wrangler']);
const binary = /\.(png|ico|jpe?g|gif|webp|woff2?|ttf|otf|mp4|webm|wasm|pdf)$/i;
const errors = [];

// Index in the text of the first word (or two words joined by a space, hyphen or underscore) that holds a name
// of the deny-list anywhere inside it, so a name with a prefix or suffix is caught too; -1 when none does.
// The names are 5 to 16 letters long; every substring of that length is hashed (repeated words only once).
const memo = new Map();
function holdsName(word) {
  let found = memo.get(word);
  if (found === undefined) {
    found = false;
    for (let length = MIN_NAME; length <= MAX_NAME && !found; length++) {
      for (let start = 0; start + length <= word.length && !found; start++) found = HIDDEN.has(sha(word.slice(start, start + length)));
    }
    memo.set(word, found);
  }
  return found;
}

function firstName(text) {
  const words = [...text.toLowerCase().matchAll(/[a-z0-9]+/g)];
  for (let i = 0; i < words.length; i++) {
    const { 0: word, index } = words[i];
    if (holdsName(word)) return index;
    const next = words[i + 1];
    if (next !== undefined && next.index === index + word.length + 1 && /[ _-]/.test(text[next.index - 1]) && holdsName(word + next[0])) return index;
  }
  return -1;
}

function check(label, text) {
  const at = firstName(text);
  if (at < 0) return;
  const line = text.includes('\n') ? ':' + text.slice(0, at).split('\n').length : '';
  errors.push(`${label}${line}: holds a name that is not public`);
}

function walk(dir, visit) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (dir === root && skipDirs.has(entry.name)) continue;
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file, visit);
    else visit(file);
  }
}

let scanned = 0;
walk(root, (file) => {
  const rel = path.relative(root, file).split(path.sep).join('/');
  check(`${rel} (path)`, rel);
  if (binary.test(rel)) return;
  scanned++;
  check(rel, fs.readFileSync(file, 'utf8'));
});

const dist = path.join(root, 'dist');
let built = 0;
if (fs.existsSync(dist)) {
  walk(dist, (file) => {
    const rel = 'dist/' + path.relative(dist, file).split(path.sep).join('/');
    check(`${rel} (path)`, rel);
    if (binary.test(rel)) return;
    built++;
    const bytes = fs.readFileSync(file);
    // The search index files are gzip; their words are what a visitor can search for.
    let text;
    try {
      text = rel.startsWith('dist/pagefind/') ? zlib.gunzipSync(bytes).toString('latin1') : bytes.toString('utf8');
    } catch {
      text = bytes.toString('latin1');
    }
    check(rel, text);
  });
}

if (errors.length) {
  console.error(`check-hidden: ${errors.length} problem(s)\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  process.exit(1);
}
console.log(`check-hidden: ${scanned} repository files and ${built} built files name no hidden plugin`);
