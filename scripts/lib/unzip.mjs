// Minimal zip reader for the API reference build: no dependency, deflate and stored entries, the central directory is
// the source of truth. Anything unusual (zip64, encryption, a path that leaves the target, a file over the limit) throws,
// so a damaged or hostile jar fails the build instead of being half unpacked.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const EOCD = 0x06054b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;
// Cloudflare Pages refuses a single file over 25 MiB; an entry that large is not documentation.
export const MAX_ENTRY_BYTES = 25 * 1024 * 1024;
// A jar is checked as a whole before anything is written, so a bomb of many small files fails early.
export const MAX_TOTAL_BYTES = 400 * 1024 * 1024;
export const MAX_ENTRIES = 20000;

/** Entries of a zip held in memory: `{ name, method, compressedSize, size, offset }`, directories left out. */
export function listEntries(buffer) {
  let eocd = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 22 - 0xffff); i--) {
    if (buffer.readUInt32LE(i) === EOCD) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('not a zip file (no end of central directory)');
  const count = buffer.readUInt16LE(eocd + 10);
  let at = buffer.readUInt32LE(eocd + 16);
  if (count === 0xffff || at === 0xffffffff) throw new Error('zip64 archives are not supported');
  const entries = [];
  for (let i = 0; i < count; i++) {
    if (at + 46 > buffer.length || buffer.readUInt32LE(at) !== CENTRAL) throw new Error('damaged central directory');
    const flags = buffer.readUInt16LE(at + 8);
    const nameLength = buffer.readUInt16LE(at + 28);
    const extraLength = buffer.readUInt16LE(at + 30);
    const commentLength = buffer.readUInt16LE(at + 32);
    const name = buffer.toString('utf8', at + 46, at + 46 + nameLength);
    if (flags & 1) throw new Error(`${name}: encrypted entries are not supported`);
    if (!name.endsWith('/')) {
      entries.push({
        name,
        method: buffer.readUInt16LE(at + 10),
        compressedSize: buffer.readUInt32LE(at + 20),
        size: buffer.readUInt32LE(at + 24),
        offset: buffer.readUInt32LE(at + 42),
      });
    }
    at += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

function readEntry(buffer, entry) {
  const at = entry.offset;
  if (at + 30 > buffer.length || buffer.readUInt32LE(at) !== LOCAL) throw new Error(`${entry.name}: damaged local header`);
  const start = at + 30 + buffer.readUInt16LE(at + 26) + buffer.readUInt16LE(at + 28);
  const raw = buffer.subarray(start, start + entry.compressedSize);
  if (raw.length !== entry.compressedSize) throw new Error(`${entry.name}: truncated entry`);
  if (entry.size > MAX_ENTRY_BYTES) throw new Error(`${entry.name}: ${entry.size} bytes is over the ${MAX_ENTRY_BYTES} byte file limit`);
  let data;
  if (entry.method === 0) data = raw;
  else if (entry.method === 8) data = zlib.inflateRawSync(raw, { maxOutputLength: MAX_ENTRY_BYTES });
  else throw new Error(`${entry.name}: compression method ${entry.method} is not supported`);
  if (data.length !== entry.size) throw new Error(`${entry.name}: size does not match the central directory`);
  return data;
}

/** Writes every entry of the zip under `target`; returns the relative paths written. */
export function unzipTo(buffer, target) {
  const root = path.resolve(target);
  const written = [];
  const entries = listEntries(buffer);
  const total = entries.reduce((sum, entry) => sum + entry.size, 0);
  if (entries.length > MAX_ENTRIES) throw new Error(`${entries.length} entries is over the ${MAX_ENTRIES} file limit`);
  if (total > MAX_TOTAL_BYTES) throw new Error(`${total} bytes unpacked is over the ${MAX_TOTAL_BYTES} byte limit`);
  for (const entry of entries) {
    const rel = entry.name.replace(/\\/g, '/');
    const file = path.resolve(root, rel);
    if (rel.startsWith('/') || path.relative(root, file).startsWith('..') || path.isAbsolute(path.relative(root, file))) {
      throw new Error(`${entry.name}: the path leaves the target directory`);
    }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, readEntry(buffer, entry));
    written.push(rel);
  }
  return written;
}
