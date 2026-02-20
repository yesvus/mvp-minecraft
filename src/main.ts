import * as THREE from 'three';
import {
  LOCAL_STORAGE_KEY,
  deserializeWorld,
  loadFromLocalStorage,
  saveToLocalStorage,
  serializeWorld,
  type WorldSave
} from './engine/persistence';
import { ChunkMesher } from './engine/chunkMesher';
import { PlayerController } from './engine/playerController';
import { raycastVoxel } from './engine/raycast';
import { BLOCK, BLOCK_META, PLACEABLE_BLOCKS } from './engine/types';
import type { BlockType } from './engine/types';
import { VoxelWorld } from './engine/world';
import './styles.css';

const MESSAGE_TIMEOUT_MS = 2400;

function showError(message: string): void {
  const app = document.getElementById('app');
  if (app) {
    app.innerHTML = `<div class="error">${message}</div>`;
  }
}

function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function loadWorldFromSave(save: WorldSave): VoxelWorld {
  return deserializeWorld(save);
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
    <div class="dev-window">
      <button id="dev-toggle" class="dev-toggle" type="button" aria-expanded="false">Show Dev</button>
      <div id="hud-panel" class="hud-panel is-collapsed">
        <div><strong>Mode:</strong> Edit</div>
        <div id="selected">Selected: -</div>
        <div id="coords">Target: -</div>
        <div id="player">Player: -</div>
        <div class="small">Save key: <code>${LOCAL_STORAGE_KEY}</code></div>
        <div class="small">Controls: Click lock, WASD move, Space/Shift up/down, LMB remove, RMB place, scroll change block</div>
        <label class="small" for="sensitivity-input">Mouse sensitivity</label>
        <input id="sensitivity-input" type="range" min="0.001" max="0.006" step="0.0002" value="0.0022" />
        <div class="actions">
          <button id="export-btn" type="button">Export JSON</button>
          <button id="import-btn" type="button">Import JSON</button>
          <input id="import-file" type="file" accept="application/json" hidden />
        </div>
        <div id="msg" aria-live="polite"></div>
      </div>
    </div>
    <div class="selected-block-bar" aria-live="polite">
      <div id="selected-preview" class="selected-block-preview" aria-hidden="true"></div>
      <div id="selected-name">-</div>
    </div>
    <div class="crosshair" aria-hidden="true">+</div>
  `;
  app.appendChild(hud);

  const selectedEl = hud.querySelector('#selected') as HTMLDivElement;
  const hudPanelEl = hud.querySelector('#hud-panel') as HTMLDivElement;
  const devToggleEl = hud.querySelector('#dev-toggle') as HTMLButtonElement;
  const selectedPreviewEl = hud.querySelector('#selected-preview') as HTMLDivElement;
  const selectedNameEl = hud.querySelector('#selected-name') as HTMLDivElement;
  const coordsEl = hud.querySelector('#coords') as HTMLDivElement;
  const playerEl = hud.querySelector('#player') as HTMLDivElement;
  const messageEl = hud.querySelector('#msg') as HTMLDivElement;
  const exportBtn = hud.querySelector('#export-btn') as HTMLButtonElement;
  const importBtn = hud.querySelector('#import-btn') as HTMLButtonElement;
  const importFile = hud.querySelector('#import-file') as HTMLInputElement;
  const sensitivityInput = hud.querySelector('#sensitivity-input') as HTMLInputElement;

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
  devToggleEl.addEventListener('click', () => {
    const isCollapsed = hudPanelEl.classList.toggle('is-collapsed');
    devToggleEl.textContent = isCollapsed ? 'Show Dev' : 'Hide Dev';
    devToggleEl.setAttribute('aria-expanded', String(!isCollapsed));
  });

  sensitivityInput.addEventListener('input', () => {
    player.sensitivity = Number(sensitivityInput.value);
  });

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

  let selectedBlockIndex = 0;
  const getSelectedBlock = (): BlockType => PLACEABLE_BLOCKS[selectedBlockIndex];
  const updateSelectedLabel = (): void => {
    const selectedBlock = getSelectedBlock();
    const [r, g, b] = BLOCK_META[selectedBlock].color;
    const rgb = `rgb(${Math.floor(r * 255)}, ${Math.floor(g * 255)}, ${Math.floor(b * 255)})`;
    const label = BLOCK_META[selectedBlock].label;
    selectedEl.textContent = `Selected: ${label}`;
    selectedEl.style.color = rgb;
    selectedNameEl.textContent = label;
    selectedPreviewEl.style.background = rgb;
  };
  updateSelectedLabel();

  const mutateBlock = (x: number, y: number, z: number, block: BlockType): void => {
    const before = world.get(x, y, z);
    if (before === block) {
      return;
    }
    world.set(x, y, z, block);
    mesher.rebuildChunksAtBlock(x, y, z);
    saveToLocalStorage(world);
  };

  exportBtn.addEventListener('click', () => {
    const save = serializeWorld(world);
    downloadJson('minecraft-mvp-world.json', save);
    setMessage('World exported to JSON file.');
  });

  importBtn.addEventListener('click', () => {
    importFile.click();
  });

  importFile.addEventListener('change', async () => {
    const file = importFile.files?.[0];
    if (!file) {
      return;
    }

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as WorldSave;
      const loaded = loadWorldFromSave(parsed);
      world = loaded;
      mesher.replaceWorld(world);
      saveToLocalStorage(world);
      setMessage('World imported successfully.');
    } catch {
      setMessage('Import failed: invalid JSON save file.');
    } finally {
      importFile.value = '';
    }
  });

  renderer.domElement.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  });

  renderer.domElement.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      const direction = Math.sign(event.deltaY);
      if (direction === 0) {
        return;
      }
      const count = PLACEABLE_BLOCKS.length;
      selectedBlockIndex = (selectedBlockIndex + direction + count) % count;
      updateSelectedLabel();
    },
    { passive: false }
  );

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

    const playerVoxelX = Math.floor(camera.position.x);
    const playerVoxelY = Math.floor(camera.position.y);
    const playerVoxelZ = Math.floor(camera.position.z);
    if (px === playerVoxelX && py === playerVoxelY && pz === playerVoxelZ) {
      setMessage('Cannot place inside player position.');
      return;
    }

    mutateBlock(px, py, pz, getSelectedBlock());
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
    playerEl.textContent = `Player: ${camera.position.x.toFixed(1)}, ${camera.position.y.toFixed(
      1
    )}, ${camera.position.z.toFixed(1)}`;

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
