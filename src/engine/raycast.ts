import * as THREE from 'three';
import type { FaceNormal, RaycastResult, VoxelCoord } from './types';
import { VoxelWorld } from './world';

const EPSILON = 1e-6;

function signToNormal(axis: 'x' | 'y' | 'z', sign: number): FaceNormal {
  if (axis === 'x') return { x: sign as -1 | 1, y: 0, z: 0 };
  if (axis === 'y') return { x: 0, y: sign as -1 | 1, z: 0 };
  return { x: 0, y: 0, z: sign as -1 | 1 };
}

export function raycastVoxel(
  world: VoxelWorld,
  origin: THREE.Vector3,
  direction: THREE.Vector3,
  maxDistance = 8
): RaycastResult {
  const dir = direction.clone().normalize();

  let vx = Math.floor(origin.x);
  let vy = Math.floor(origin.y);
  let vz = Math.floor(origin.z);

  const stepX = Math.sign(dir.x);
  const stepY = Math.sign(dir.y);
  const stepZ = Math.sign(dir.z);

  const nextBoundaryX = vx + (stepX > 0 ? 1 : 0);
  const nextBoundaryY = vy + (stepY > 0 ? 1 : 0);
  const nextBoundaryZ = vz + (stepZ > 0 ? 1 : 0);

  let tMaxX =
    Math.abs(dir.x) < EPSILON ? Number.POSITIVE_INFINITY : (nextBoundaryX - origin.x) / dir.x;
  let tMaxY =
    Math.abs(dir.y) < EPSILON ? Number.POSITIVE_INFINITY : (nextBoundaryY - origin.y) / dir.y;
  let tMaxZ =
    Math.abs(dir.z) < EPSILON ? Number.POSITIVE_INFINITY : (nextBoundaryZ - origin.z) / dir.z;

  const tDeltaX = Math.abs(dir.x) < EPSILON ? Number.POSITIVE_INFINITY : Math.abs(1 / dir.x);
  const tDeltaY = Math.abs(dir.y) < EPSILON ? Number.POSITIVE_INFINITY : Math.abs(1 / dir.y);
  const tDeltaZ = Math.abs(dir.z) < EPSILON ? Number.POSITIVE_INFINITY : Math.abs(1 / dir.z);

  let distance = 0;
  let lastNormal: FaceNormal = { x: 0, y: 0, z: 0 };

  // 3D DDA voxel traversal: step through one grid boundary at a time.
  while (distance <= maxDistance) {
    if (world.inBounds(vx, vy, vz) && world.get(vx, vy, vz) !== 0) {
      const voxel: VoxelCoord = { x: vx, y: vy, z: vz };
      return { hit: true, voxel, normal: lastNormal, distance };
    }

    if (tMaxX < tMaxY && tMaxX < tMaxZ) {
      vx += stepX;
      distance = tMaxX;
      tMaxX += tDeltaX;
      lastNormal = signToNormal('x', -stepX);
    } else if (tMaxY < tMaxZ) {
      vy += stepY;
      distance = tMaxY;
      tMaxY += tDeltaY;
      lastNormal = signToNormal('y', -stepY);
    } else {
      vz += stepZ;
      distance = tMaxZ;
      tMaxZ += tDeltaZ;
      lastNormal = signToNormal('z', -stepZ);
    }

    if (!world.inBounds(vx, vy, vz) && distance > maxDistance) {
      break;
    }
  }

  return { hit: false };
}
