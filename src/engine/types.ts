export const BLOCK = {
  AIR: 0,
  SOLID: 1,
  DIRT: 1,
  STONE: 2,
  WOOD: 3
} as const;

export type BlockType = (typeof BLOCK)[keyof typeof BLOCK];

export const PLACEABLE_BLOCKS: BlockType[] = [BLOCK.DIRT, BLOCK.STONE, BLOCK.WOOD];

export const BLOCK_META: Record<BlockType, { label: string; color: [number, number, number] }> = {
  [BLOCK.AIR]: { label: 'AIR', color: [0, 0, 0] },
  [BLOCK.DIRT]: { label: 'DIRT', color: [0.42, 0.28, 0.17] },
  [BLOCK.STONE]: { label: 'STONE', color: [0.55, 0.57, 0.6] },
  [BLOCK.WOOD]: { label: 'WOOD', color: [0.58, 0.41, 0.2] }
};

export function isBlockType(value: number): value is BlockType {
  return value === BLOCK.AIR || value === BLOCK.DIRT || value === BLOCK.STONE || value === BLOCK.WOOD;
}

export type WorldSize = {
  x: number;
  y: number;
  z: number;
};

export type VoxelCoord = {
  x: number;
  y: number;
  z: number;
};

export type FaceNormal = {
  x: -1 | 0 | 1;
  y: -1 | 0 | 1;
  z: -1 | 0 | 1;
};

export type RaycastHit = {
  hit: true;
  voxel: VoxelCoord;
  normal: FaceNormal;
  distance: number;
};

export type RaycastMiss = {
  hit: false;
};

export type RaycastResult = RaycastHit | RaycastMiss;
