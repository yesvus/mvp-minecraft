import { BLOCK, isBlockType } from './types';
import { VoxelWorld } from './world';

export const SAVE_VERSION = 2;
export const LOCAL_STORAGE_KEY = 'minecraft-mvp-world';

type LegacyWorldSaveV1 = {
  version: 1;
  dims: [number, number, number];
  solids: number[];
};

type WorldSaveV2 = {
  version: 2;
  dims: [number, number, number];
  blocks: number[];
};

export type WorldSave = WorldSaveV2 | LegacyWorldSaveV1;

function assertDims(dims: unknown): [number, number, number] {
  if (!Array.isArray(dims) || dims.length !== 3) {
    throw new Error('Invalid save: dims must be [x,y,z].');
  }

  const [x, y, z] = dims;
  if (![x, y, z].every((v) => Number.isInteger(v) && v > 0)) {
    throw new Error('Invalid save: dims must be positive integers.');
  }

  return [x, y, z] as [number, number, number];
}

export function serializeWorld(world: VoxelWorld): WorldSaveV2 {
  const blocks: number[] = [];
  for (let i = 0; i < world.data.length; i += 1) {
    const block = world.data[i];
    if (block !== BLOCK.AIR) {
      blocks.push((i << 4) | block);
    }
  }

  return {
    version: SAVE_VERSION,
    dims: [world.size.x, world.size.y, world.size.z],
    blocks
  };
}

export function deserializeWorld(payload: WorldSave): VoxelWorld {
  const [x, y, z] = assertDims(payload.dims);
  const world = new VoxelWorld({ x, y, z });

  if (payload.version === 1) {
    if (!Array.isArray(payload.solids)) {
      throw new Error('Invalid save: solids must be an array.');
    }

    for (const idx of payload.solids) {
      if (!Number.isInteger(idx) || idx < 0 || idx >= world.data.length) {
        throw new Error(`Invalid save: solid index out of range (${idx}).`);
      }
      world.data[idx] = BLOCK.SOLID;
    }

    return world;
  }

  const v2Payload = payload as WorldSaveV2;
  if (!Array.isArray(v2Payload.blocks)) {
    throw new Error('Invalid save: blocks must be an array.');
  }

  for (const packed of v2Payload.blocks) {
    if (!Number.isInteger(packed) || packed < 0) {
      throw new Error(`Invalid save: packed block must be a positive integer (${packed}).`);
    }

    const block = packed & 0b1111;
    const idx = packed >> 4;
    if (!isBlockType(block) || block === BLOCK.AIR) {
      throw new Error(`Invalid save: unknown block type (${block}).`);
    }
    if (idx < 0 || idx >= world.data.length) {
      throw new Error(`Invalid save: packed block index out of range (${idx}).`);
    }

    world.data[idx] = block;
  }

  return world;
}

export function saveToLocalStorage(world: VoxelWorld): void {
  const payload = serializeWorld(world);
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(payload));
}

export function loadFromLocalStorage(): VoxelWorld | null {
  const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  const parsed = JSON.parse(raw) as WorldSave;
  return deserializeWorld(parsed);
}
