import * as THREE from 'three';

type InputState = {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
};

export class PlayerController {
  readonly camera: THREE.PerspectiveCamera;
  readonly dom: HTMLElement;
  readonly input: InputState;

  yaw = -Math.PI / 2;
  pitch = 0;
  sensitivity = 0.0022;
  moveSpeed = 10;
  isPointerLocked = false;

  constructor(camera: THREE.PerspectiveCamera, dom: HTMLElement) {
    this.camera = camera;
    this.dom = dom;
    this.input = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      up: false,
      down: false
    };

    this.camera.position.set(8, 6, 8);
    this.updateCameraRotation();

    document.addEventListener('pointerlockchange', () => {
      this.isPointerLocked = document.pointerLockElement === this.dom;
    });

    this.dom.addEventListener('click', () => {
      void this.dom.requestPointerLock();
    });

    window.addEventListener('keydown', (event) => this.onKey(event.code, true));
    window.addEventListener('keyup', (event) => this.onKey(event.code, false));
    window.addEventListener('mousemove', (event) => this.onMouseMove(event));
  }

  onKey(code: string, down: boolean): void {
    if (code === 'KeyW') this.input.forward = down;
    if (code === 'KeyS') this.input.backward = down;
    if (code === 'KeyA') this.input.left = down;
    if (code === 'KeyD') this.input.right = down;
    if (code === 'Space') this.input.up = down;
    if (code === 'ShiftLeft' || code === 'ShiftRight') this.input.down = down;
  }

  onMouseMove(event: MouseEvent): void {
    if (!this.isPointerLocked) {
      return;
    }

    this.yaw -= event.movementX * this.sensitivity;
    this.pitch -= event.movementY * this.sensitivity;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -Math.PI / 2 + 0.001, Math.PI / 2 - 0.001);
    this.updateCameraRotation();
  }

  updateCameraRotation(): void {
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
  }

  update(dt: number): void {
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() > 0) {
      forward.normalize();
    }

    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    const velocity = new THREE.Vector3();

    if (this.input.forward) velocity.add(forward);
    if (this.input.backward) velocity.sub(forward);
    if (this.input.right) velocity.add(right);
    if (this.input.left) velocity.sub(right);
    if (this.input.up) velocity.y += 1;
    if (this.input.down) velocity.y -= 1;

    if (velocity.lengthSq() > 0) {
      velocity.normalize().multiplyScalar(this.moveSpeed * dt);
      this.camera.position.add(velocity);
    }
  }
}
