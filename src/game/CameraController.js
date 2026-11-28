import * as THREE from 'three';

export class CameraController {
  constructor(camera) {
    this.camera = camera;
    this.mode = 'follow'; // 'menu' | 'follow' | 'overview'
    this.zoom = 1.0; // adjustable 0.7..1.45
    this.baseHeight = 20.5;
    this.baseOffsetZ = 14.5;
    this.lookAhead = 2.4;
    this.shakeTime = 0;
    this.shakeStrength = 0;
    this.targetPos = new THREE.Vector3(0, 20.5, 14.5);
    this.targetLook = new THREE.Vector3(0, 0, 0);
    this.currentLook = new THREE.Vector3(0, 0, 0);
    this.menuAngle = 0;
  }

  setZoom(zoom) {
    this.zoom = THREE.MathUtils.clamp(zoom, 0.72, 1.45);
  }

  triggerShake(strength = 0.45, duration = 0.25) {
    this.shakeStrength = Math.max(this.shakeStrength, strength);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  update(dt, snakeHeadPos, snakeForward, isGameplay) {
    if (!isGameplay) {
      this.menuAngle += dt * 0.24;
      const radius = 12.6;
      const cx = snakeHeadPos.x + Math.cos(this.menuAngle) * radius * 0.72;
      const cz = snakeHeadPos.z + Math.sin(this.menuAngle) * radius * 0.72;
      this.targetPos.set(cx, 5.4 + Math.sin(this.menuAngle * 0.6) * 0.8, cz);
      // Frame the snake & center orb slightly right of the left menu panel
      this.targetLook.set(
        snakeHeadPos.x * 0.65 - 1.4,
        0.75,
        snakeHeadPos.z * 0.65
      );
      this.camera.position.lerp(this.targetPos, 1 - Math.exp(-3.5 * dt));
      this.currentLook.lerp(this.targetLook, 1 - Math.exp(-4.5 * dt));
      this.camera.lookAt(this.currentLook);
      return;
    }

    const zScale = this.zoom;
    const aheadX = snakeForward ? snakeForward.x * this.lookAhead : 0;
    const aheadZ = snakeForward ? snakeForward.z * this.lookAhead : 0;

    // Gentle follow camera with subtle motion that keeps grid controls intuitive
    const followX = snakeHeadPos.x * 0.62 + aheadX * 0.45;
    const followZ = snakeHeadPos.z * 0.58 + this.baseOffsetZ * zScale + aheadZ * 0.25;
    const followY = this.baseHeight * zScale;

    this.targetPos.set(followX, followY, followZ);
    this.targetLook.set(
      snakeHeadPos.x * 0.74 + aheadX * 0.6,
      0.35,
      snakeHeadPos.z * 0.74 + aheadZ * 0.45
    );

    const posAlpha = 1 - Math.exp(-5.5 * dt);
    const lookAlpha = 1 - Math.exp(-7.5 * dt);
    this.camera.position.lerp(this.targetPos, posAlpha);
    this.currentLook.lerp(this.targetLook, lookAlpha);

    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      const decay = Math.max(0, this.shakeTime / 0.28);
      const mag = this.shakeStrength * decay;
      this.camera.position.x += (Math.random() - 0.5) * mag;
      this.camera.position.y += (Math.random() - 0.5) * mag * 0.7;
      this.camera.position.z += (Math.random() - 0.5) * mag;
      if (this.shakeTime <= 0) {
        this.shakeStrength = 0;
      }
    }

    this.camera.lookAt(this.currentLook);
  }
}
