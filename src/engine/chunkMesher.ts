import * as THREE from 'three';
import { BLOCK, BLOCK_META } from './types';
import { VoxelWorld } from './world';

export const CHUNK_SIZE = 16;

const FACES = [
  {
    normal: new THREE.Vector3(1, 0, 0),
    corners: [
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
      [1, 0, 1]
    ],
    shade: 1.0
  },
  {
    normal: new THREE.Vector3(-1, 0, 0),
    corners: [
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0],
      [0, 0, 0]
    ],
    shade: 0.72
  },
  {
    normal: new THREE.Vector3(0, 1, 0),
    corners: [
      [0, 1, 1],
      [1, 1, 1],
      [1, 1, 0],
      [0, 1, 0]
    ],
    shade: 0.94
  },
  {
    normal: new THREE.Vector3(0, -1, 0),
    corners: [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
      [0, 0, 1]
    ],
    shade: 0.57
  },
  {
    normal: new THREE.Vector3(0, 0, 1),
    corners: [
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
      [0, 0, 1]
    ],
    shade: 0.83
  },
  {
    normal: new THREE.Vector3(0, 0, -1),
    corners: [
      [0, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
      [1, 0, 0]
    ],
    shade: 0.68
  }
] as const;

export class ChunkMesher {
  world: VoxelWorld;
  readonly scene: THREE.Scene;
  readonly chunks = new Map<string, THREE.Mesh>();
  readonly material: THREE.MeshLambertMaterial;

  constructor(world: VoxelWorld, scene: THREE.Scene) {
    this.world = world;
    this.scene = scene;
    this.material = new THREE.MeshLambertMaterial({
      vertexColors: true
    });
  }

  key(cx: number, cy: number, cz: number): string {
    return `${cx}:${cy}:${cz}`;
  }

  buildAllChunks(): void {
    const xChunks = Math.ceil(this.world.size.x / CHUNK_SIZE);
    const yChunks = Math.ceil(this.world.size.y / CHUNK_SIZE);
    const zChunks = Math.ceil(this.world.size.z / CHUNK_SIZE);

    for (let cy = 0; cy < yChunks; cy += 1) {
      for (let cz = 0; cz < zChunks; cz += 1) {
        for (let cx = 0; cx < xChunks; cx += 1) {
          this.rebuildChunk(cx, cy, cz);
        }
      }
    }
  }

  rebuildChunk(cx: number, cy: number, cz: number): void {
    const xChunks = Math.ceil(this.world.size.x / CHUNK_SIZE);
    const yChunks = Math.ceil(this.world.size.y / CHUNK_SIZE);
    const zChunks = Math.ceil(this.world.size.z / CHUNK_SIZE);
    if (cx < 0 || cy < 0 || cz < 0 || cx >= xChunks || cy >= yChunks || cz >= zChunks) {
      return;
    }

    const key = this.key(cx, cy, cz);
    const old = this.chunks.get(key);
    if (old) {
      old.geometry.dispose();
      this.scene.remove(old);
      this.chunks.delete(key);
    }

    const x0 = cx * CHUNK_SIZE;
    const y0 = cy * CHUNK_SIZE;
    const z0 = cz * CHUNK_SIZE;
    const x1 = Math.min(x0 + CHUNK_SIZE, this.world.size.x);
    const y1 = Math.min(y0 + CHUNK_SIZE, this.world.size.y);
    const z1 = Math.min(z0 + CHUNK_SIZE, this.world.size.z);

    const positions: number[] = [];
    const normals: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    // Face culling: only generate faces whose adjacent voxel is AIR.
    for (let y = y0; y < y1; y += 1) {
      for (let z = z0; z < z1; z += 1) {
        for (let x = x0; x < x1; x += 1) {
          const block = this.world.get(x, y, z);
          if (block === BLOCK.AIR) {
            continue;
          }

          const [baseR, baseG, baseB] = BLOCK_META[block].color;

          for (const face of FACES) {
            const nx = x + face.normal.x;
            const ny = y + face.normal.y;
            const nz = z + face.normal.z;
            if (this.world.get(nx, ny, nz) !== BLOCK.AIR) {
              continue;
            }

            const vertexStart = positions.length / 3;
            for (const [ox, oy, oz] of face.corners) {
              positions.push(x + ox, y + oy, z + oz);
              normals.push(face.normal.x, face.normal.y, face.normal.z);
              colors.push(baseR * face.shade, baseG * face.shade, baseB * face.shade);
            }

            indices.push(
              vertexStart,
              vertexStart + 1,
              vertexStart + 2,
              vertexStart,
              vertexStart + 2,
              vertexStart + 3
            );
          }
        }
      }
    }

    if (indices.length === 0) {
      return;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);

    const mesh = new THREE.Mesh(geometry, this.material);
    mesh.frustumCulled = true;
    this.scene.add(mesh);
    this.chunks.set(key, mesh);
  }

  rebuildChunksAtBlock(x: number, y: number, z: number): void {
    const cx = Math.floor(x / CHUNK_SIZE);
    const cy = Math.floor(y / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);

    this.rebuildChunk(cx, cy, cz);

    const localX = x % CHUNK_SIZE;
    const localY = y % CHUNK_SIZE;
    const localZ = z % CHUNK_SIZE;

    if (localX === 0) this.rebuildChunk(cx - 1, cy, cz);
    if (localX === CHUNK_SIZE - 1) this.rebuildChunk(cx + 1, cy, cz);
    if (localY === 0) this.rebuildChunk(cx, cy - 1, cz);
    if (localY === CHUNK_SIZE - 1) this.rebuildChunk(cx, cy + 1, cz);
    if (localZ === 0) this.rebuildChunk(cx, cy, cz - 1);
    if (localZ === CHUNK_SIZE - 1) this.rebuildChunk(cx, cy, cz + 1);
  }

  clear(): void {
    for (const mesh of this.chunks.values()) {
      mesh.geometry.dispose();
      this.scene.remove(mesh);
    }
    this.chunks.clear();
  }

  replaceWorld(world: VoxelWorld): void {
    this.clear();
    this.world = world;
    this.buildAllChunks();
  }
}
