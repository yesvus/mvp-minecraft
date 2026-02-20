import * as THREE from 'three';
import { ChunkMesher } from './engine/chunkMesher';
import { LOCAL_STORAGE_KEY, loadFromLocalStorage, saveToLocalStorage } from './engine/persistence';
import { PlayerController } from './engine/playerController';
import { raycastVoxel } from './engine/raycast';
import { BLOCK } from './engine/types';
import { VoxelWorld } from './engine/world';
import './styles.css';

const MESSAGE_TIMEOUT_MS = 2400;

function showError(message: string): void {
  const app = document.getElementById('app');
  if (app) {
    app.innerHTML = `<div class="error">${message}</div>`;
  }
}

function main(): void {
  if (!window.WebGL2RenderingContext && !window.WebGLRenderingContext) {
    showError('WebGL is not available in this browser.');
    return;
  }

  const app = document.getElementById('app');
  if (!app) {
    return;
  }

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  app.innerHTML = '';
  app.appendChild(renderer.domElement);

  const hud = document.createElement('div');
  hud.className = 'hud';
  hud.innerHTML = `
    <div class="hud-panel">
      <div><strong>Mode:</strong> Edit SOLID</div>
      <div id="coords">Target: -</div>
      <div class="small">Save key: <code>${LOCAL_STORAGE_KEY}</code></div>
      <div id="msg" aria-live="polite"></div>
    </div>
    <div class="crosshair" aria-hidden="true">+</div>
  `;
  app.appendChild(hud);

  const coordsEl = hud.querySelector('#coords') as HTMLDivElement;
  const messageEl = hud.querySelector('#msg') as HTMLDivElement;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);

  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 250);

  const ambient = new THREE.AmbientLight(0xffffff, 0.55);
  scene.add(ambient);

  const sun = new THREE.DirectionalLight(0xffffff, 0.9);
  sun.position.set(30, 60, 20);
  scene.add(sun);

  let world: VoxelWorld;
  try {
    const loadedWorld = loadFromLocalStorage();
    world = loadedWorld ?? new VoxelWorld();
    if (!loadedWorld) {
      world.fillGround(0);
      saveToLocalStorage(world);
    }
  } catch {
    world = new VoxelWorld();
    world.fillGround(0);
    setTimeout(() => {
      messageEl.textContent = 'Save file invalid; started with a new world.';
    }, 0);
    saveToLocalStorage(world);
  }

  const mesher = new ChunkMesher(world, scene);
  mesher.buildAllChunks();

  const player = new PlayerController(camera, renderer.domElement);

  let messageTimer = 0;
  const setMessage = (message: string): void => {
    messageEl.textContent = message;
    window.clearTimeout(messageTimer);
    messageTimer = window.setTimeout(() => {
      if (messageEl.textContent === message) {
        messageEl.textContent = '';
      }
    }, MESSAGE_TIMEOUT_MS);
  };

  const mutateBlock = (x: number, y: number, z: number, block: number): void => {
    const before = world.get(x, y, z);
    if (before === block) {
      return;
    }
    world.set(x, y, z, block);
    mesher.rebuildChunksAtBlock(x, y, z);
    saveToLocalStorage(world);
  };

  renderer.domElement.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  });

  renderer.domElement.addEventListener('mousedown', (event) => {
    if (!player.isPointerLocked) {
      return;
    }

    if (event.button !== 0 && event.button !== 2) {
      return;
    }

    const direction = new THREE.Vector3();
    camera.getWorldDirection(direction);
    const hit = raycastVoxel(world, camera.position, direction, 8);

    if (!hit.hit) {
      setMessage('No block targeted.');
      return;
    }

    if (event.button === 0) {
      mutateBlock(hit.voxel.x, hit.voxel.y, hit.voxel.z, BLOCK.AIR);
      return;
    }

    const px = hit.voxel.x + hit.normal.x;
    const py = hit.voxel.y + hit.normal.y;
    const pz = hit.voxel.z + hit.normal.z;

    if (!world.inBounds(px, py, pz)) {
      setMessage('Cannot place: out of bounds.');
      return;
    }

    mutateBlock(px, py, pz, BLOCK.SOLID);
  });

  const clock = new THREE.Clock();
  const tick = () => {
    const dt = Math.min(clock.getDelta(), 0.05);
    player.update(dt);

    const direction = new THREE.Vector3();
    camera.getWorldDirection(direction);
    const hit = raycastVoxel(world, camera.position, direction, 8);
    coordsEl.textContent = hit.hit
      ? `Target: ${hit.voxel.x}, ${hit.voxel.y}, ${hit.voxel.z}`
      : 'Target: -';

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  };

  tick();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

main();
