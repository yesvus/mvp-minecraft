import { BLOCK, type BlockType, type VoxelCoord, type WorldSize } from './types';

export const WORLD_SIZE: WorldSize = {
  x: 64,
  y: 32,
  z: 64
};

export class VoxelWorld {
  readonly size: WorldSize;
  readonly data: Uint8Array;

  constructor(size: WorldSize = WORLD_SIZE) {
    this.size = size;
    this.data = new Uint8Array(size.x * size.y * size.z);
  }

  index(x: number, y: number, z: number): number {
    return x + this.size.x * (z + this.size.z * y);
  }

  inBounds(x: number, y: number, z: number): boolean {
    return x >= 0 && y >= 0 && z >= 0 && x < this.size.x && y < this.size.y && z < this.size.z;
  }

  get(x: number, y: number, z: number): BlockType {
    if (!this.inBounds(x, y, z)) {
      return BLOCK.AIR;
    }
    return this.data[this.index(x, y, z)] as BlockType;
  }

  set(x: number, y: number, z: number, block: BlockType): boolean {
    if (!this.inBounds(x, y, z)) {
      return false;
    }
    this.data[this.index(x, y, z)] = block;
    return true;
  }

  fillGround(yLevel = 0): void {
    for (let x = 0; x < this.size.x; x += 1) {
      for (let z = 0; z < this.size.z; z += 1) {
        this.set(x, yLevel, z, BLOCK.SOLID);
      }
    }
  }

  forEachSolid(callback: (voxel: VoxelCoord) => void): void {
    for (let y = 0; y < this.size.y; y += 1) {
      for (let z = 0; z < this.size.z; z += 1) {
        for (let x = 0; x < this.size.x; x += 1) {
          if (this.get(x, y, z) === BLOCK.SOLID) {
            callback({ x, y, z });
          }
        }
      }
    }
  }
}
