import * as THREE from 'three';
import { DEFAULT_PROPORTIONS } from '../entities/snakes/BaseSerpent.js';

/**
 * Generates a natural coiled/S-curved preview path parameterized by segment count
 * so preview models accurately display Short, Medium, and Long body lengths.
 */
export class PreviewSnakeAdapter {
  constructor(initialLength = 8) {
    this.spacingRatio = 0.94;
    this.customization = {
      skinId: 'neon',
      eyeStyle: 'twin_core',
      tailStyle: 'auto',
      segmentScale: 1.0,
      glowIntensity: 1.0,
      proportions: { ...DEFAULT_PROPORTIONS }
    };
    this._endTangent = new THREE.Vector3();
    this.setLengthPreset(initialLength);
  }

  setLengthPreset(cellCount) {
    const n = Math.max(4, Math.min(20, Math.round(cellCount)));
    this.cells = new Array(n).fill(null).map(() => ({ x: 0, z: 0 }));

    // Build graceful serpentine S/U coil scaled naturally to cellCount
    const pts = [];
    const span = (n - 0.5) * this.spacingRatio;
    const steps = 16;
    const loops = n >= 12 ? 1.55 : n >= 7 ? 1.15 : 0.78;
    const radX = 0.75 + n * 0.095;
    const radZ = 0.85 + n * 0.11;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const angle = t * Math.PI * loops;
      // Gentle neck lead-in for first 20% so skulls/hoods arch cleanly before S-coiling
      const coilEase = Math.min(1, Math.max(0, (t - 0.08) / 0.32));
      const smoothCoil = coilEase * coilEase * (3 - 2 * coilEase);
      const x = Math.sin(angle * 1.1) * radX * smoothCoil + (0.18 - t * 0.28);
      const z = (0.5 - t) * (radZ * 1.6) + Math.cos(angle) * 0.22 * radZ * smoothCoil;
      pts.push(new THREE.Vector3(x, 0, z));
    }

    this.curve = new THREE.CatmullRomCurve3(pts);
    this.maxSpan = Math.max(3.4, span * 1.35);
  }

  evaluateSpline(s, outPos, outTan) {
    const rawU = -s / this.maxSpan;
    const u = Math.min(1, Math.max(0, rawU));
    this.curve.getPointAt(u, outPos);
    this.curve.getTangentAt(u, this._endTangent);
    if (rawU > 1) {
      const overshoot = (rawU - 1) * this.maxSpan;
      outPos.addScaledVector(this._endTangent, overshoot);
    }
    outTan.copy(this._endTangent).negate();
    outTan.y = 0;
    if (outTan.lengthSq() > 0.0001) outTan.normalize();
    else outTan.set(0, 0, 1);
  }
}

/**
 * Creates a standardized 3-point lit neon grid scene for creature previews.
 */
export function createPreviewScene(envTex) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x040b18);
  if (envTex) scene.environment = envTex;

  const grid = new THREE.GridHelper(16, 16, 0x00f0ff, 0x0a3b5c);
  grid.position.y = 0;
  grid.material.transparent = true;
  grid.material.opacity = 0.4;
  scene.add(grid);

  // Clean 3-point illumination highlighting scales, armor ridges & silhouette
  const hemi = new THREE.HemisphereLight(0x88e8ff, 0x060d1c, 1.05);
  const key = new THREE.DirectionalLight(0xeefaff, 1.65);
  key.position.set(4.5, 8.0, 5.5);
  const fill = new THREE.DirectionalLight(0x2890ff, 0.72);
  fill.position.set(-5.0, 3.5, 3.0);
  const rim = new THREE.DirectionalLight(0x9d4edd, 0.95);
  rim.position.set(-4.0, 5.0, -5.5);
  scene.add(hemi, key, fill, rim);

  return scene;
}

const _bounds = new THREE.Box3();
const _size = new THREE.Vector3();
const _center = new THREE.Vector3();
const _headBox = new THREE.Box3();
const _headCenter = new THREE.Vector3();
const _headSize = new THREE.Vector3();

/**
 * Automatically frames camera around the entire visible creature (or head/tail target)
 * using real world bounding boxes so neither head nor tail is ever cropped.
 */
export function positionPreviewCamera({
  camera,
  creature,
  focus = 'full',
  yaw = -0.5,
  pitch = 0.44,
  zoom = 1.0
}) {
  const safeZoom = THREE.MathUtils.clamp(zoom, 0.55, 2.6);
  const vFovRad = THREE.MathUtils.degToRad(camera.fov);
  const tanHalfV = Math.tan(vFovRad * 0.5);
  const tanHalfH = tanHalfV * camera.aspect;

  let targetX = 0;
  let targetY = 0.25;
  let targetZ = 0;
  let dist = 5.0;

  creature.computeActiveBounds(_bounds);
  _bounds.getCenter(_center);
  _bounds.getSize(_size);

  if (focus === 'head') {
    _headBox.setFromObject(creature.headGroup);
    _headBox.getCenter(_headCenter);
    _headBox.getSize(_headSize);
    targetX = _headCenter.x;
    targetY = _headCenter.y;
    targetZ = _headCenter.z;
    const radius = Math.max(0.55, _headSize.length() * 0.52);
    const fitV = radius / tanHalfV;
    const fitH = radius / tanHalfH;
    dist = Math.max(fitV, fitH) * 1.45 / safeZoom;
  } else if (focus === 'tail') {
    const tp = creature.tailWorldPos;
    targetX = tp.x;
    targetY = tp.y + 0.08;
    targetZ = tp.z;
    // Also fold slight center blend so long tails + tip stay centered
    if (creature.tailAssembly && creature.tailAssembly.group.visible) {
      _headBox.setFromObject(creature.tailAssembly.group);
      _headBox.getCenter(_headCenter);
      _headBox.getSize(_headSize);
      targetX = (tp.x + _headCenter.x) * 0.5;
      targetY = (tp.y + _headCenter.y) * 0.5 + 0.04;
      targetZ = (tp.z + _headCenter.z) * 0.5;
      const tailRad = Math.max(0.75, _headSize.length() * 0.55);
      dist = Math.max(tailRad / tanHalfV, tailRad / tanHalfH) * 1.48 / safeZoom;
    } else {
      dist = 2.25 / safeZoom;
    }
  } else {
    targetX = _center.x;
    targetY = _center.y;
    targetZ = _center.z;

    const halfW = Math.hypot(_size.x, _size.z) * 0.5;
    const halfH = Math.max(_size.y * 0.5, Math.min(_size.x, _size.z) * 0.42);
    const sphereR = _size.length() * 0.5;
    const fitH = halfW / tanHalfH;
    const fitV = halfH / tanHalfV;
    const fitR = sphereR / Math.min(tanHalfV, tanHalfH);
    dist = Math.max(fitH, fitV, fitR * 0.78, 3.2) * 1.18 / safeZoom;
  }

  const cx = targetX + Math.sin(yaw) * Math.cos(pitch) * dist;
  const cy = targetY + Math.sin(pitch) * dist;
  const cz = targetZ + Math.cos(yaw) * Math.cos(pitch) * dist;
  camera.position.set(cx, cy, cz);
  camera.lookAt(targetX, targetY, targetZ);
}
