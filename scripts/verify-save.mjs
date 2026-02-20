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

const volume = x * y * z;
let blocksCount = 0;

if (parsed.version === 1) {
  if (!Array.isArray(parsed.solids)) {
    throw new Error('Invalid v1 save: solids must be an array.');
  }

  blocksCount = parsed.solids.length;
  if (blocksCount === 0) {
    throw new Error('Expected at least one solid block.');
  }
  if (blocksCount > volume) {
    throw new Error('Solids count exceeds world volume.');
  }

  for (const idx of parsed.solids) {
    if (!Number.isInteger(idx) || idx < 0 || idx >= volume) {
      throw new Error(`Out-of-range solid index: ${idx}`);
    }
  }
} else if (parsed.version === 2) {
  if (!Array.isArray(parsed.blocks)) {
    throw new Error('Invalid v2 save: blocks must be an array.');
  }

  blocksCount = parsed.blocks.length;
  if (blocksCount === 0) {
    throw new Error('Expected at least one non-air block.');
  }
  if (blocksCount > volume) {
    throw new Error('Block count exceeds world volume.');
  }

  for (const packed of parsed.blocks) {
    if (!Number.isInteger(packed) || packed < 0) {
      throw new Error(`Invalid packed block value: ${packed}`);
    }

    const idx = packed >> 4;
    const blockType = packed & 0b1111;
    if (idx < 0 || idx >= volume) {
      throw new Error(`Out-of-range packed index: ${idx}`);
    }
    if (blockType < 1 || blockType > 3) {
      throw new Error(`Invalid packed block type: ${blockType}`);
    }
  }
} else {
  throw new Error(`Unsupported version: ${parsed.version}`);
}

console.log(`OK: v${parsed.version} dims=${x}x${y}x${z}, blocks=${blocksCount}`);
