import { BLOCK } from './types';
import { VoxelWorld } from './world';

export const SAVE_VERSION = 1;
export const LOCAL_STORAGE_KEY = 'minecraft-mvp-world';

export type WorldSave = {
  version: number;
  dims: [number, number, number];
  solids: number[];
};

export function serializeWorld(world: VoxelWorld): WorldSave {
  const solids: number[] = [];
  for (let i = 0; i < world.data.length; i += 1) {
    if (world.data[i] === BLOCK.SOLID) {
      solids.push(i);
    }
  }

  return {
    version: SAVE_VERSION,
    dims: [world.size.x, world.size.y, world.size.z],
    solids
  };
}

export function deserializeWorld(payload: WorldSave): VoxelWorld {
  if (payload.version !== SAVE_VERSION) {
    throw new Error(`Unsupported save version: ${payload.version}`);
  }

  if (!Array.isArray(payload.dims) || payload.dims.length !== 3) {
    throw new Error('Invalid save: dims must be [x,y,z].');
  }

  const [x, y, z] = payload.dims;
  if (![x, y, z].every((v) => Number.isInteger(v) && v > 0)) {
    throw new Error('Invalid save: dims must be positive integers.');
  }

  if (!Array.isArray(payload.solids)) {
    throw new Error('Invalid save: solids must be an array.');
  }

  const world = new VoxelWorld({ x, y, z });
  for (const idx of payload.solids) {
    if (!Number.isInteger(idx) || idx < 0 || idx >= world.data.length) {
      throw new Error(`Invalid save: solid index out of range (${idx}).`);
    }
    world.data[idx] = BLOCK.SOLID;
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
