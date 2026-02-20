import * as THREE from 'three';
import { ChunkMesher } from './engine/chunkMesher';
import { PlayerController } from './engine/playerController';
import { VoxelWorld } from './engine/world';
import './styles.css';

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

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);

  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 250);

  const ambient = new THREE.AmbientLight(0xffffff, 0.55);
  scene.add(ambient);

  const sun = new THREE.DirectionalLight(0xffffff, 0.9);
  sun.position.set(30, 60, 20);
  scene.add(sun);

  const world = new VoxelWorld();
  world.fillGround(0);

  const mesher = new ChunkMesher(world, scene);
  mesher.buildAllChunks();

  const player = new PlayerController(camera, renderer.domElement);

  const clock = new THREE.Clock();
  const tick = () => {
    const dt = Math.min(clock.getDelta(), 0.05);
    player.update(dt);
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
