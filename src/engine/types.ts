export const BLOCK = {
  AIR: 0,
  SOLID: 1
} as const;

export type BlockType = (typeof BLOCK)[keyof typeof BLOCK];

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
