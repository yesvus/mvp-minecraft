#!/usr/bin/env node
import fs from 'node:fs';

const filePath = process.argv[2];
if (!filePath) {
  console.error('Usage: node scripts/verify-save.mjs <path-to-save.json>');
  process.exit(1);
}

const raw = fs.readFileSync(filePath, 'utf8');
const parsed = JSON.parse(raw);

if (!Array.isArray(parsed.dims) || parsed.dims.length !== 3) {
  throw new Error('Invalid dims: expected [x,y,z].');
}

const [x, y, z] = parsed.dims;
if (![x, y, z].every((v) => Number.isInteger(v) && v > 0)) {
  throw new Error('Invalid dims values.');
}

if (!Array.isArray(parsed.solids)) {
  throw new Error('Invalid solids array.');
}

const volume = x * y * z;
const solidsCount = parsed.solids.length;
if (solidsCount === 0) {
  throw new Error('Expected at least one solid block.');
}
if (solidsCount > volume) {
  throw new Error('Solids count exceeds world volume.');
}

for (const idx of parsed.solids) {
  if (!Number.isInteger(idx) || idx < 0 || idx >= volume) {
    throw new Error(`Out-of-range solid index: ${idx}`);
  }
}

console.log(`OK: dims=${x}x${y}x${z}, solids=${solidsCount}`);
