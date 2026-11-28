import * as THREE from 'three';

const MAX_RINGS = 640;
const RADIAL_SEGS = 20;
const VERT_STRIDE = RADIAL_SEGS + 1;

const VEIN_RADIAL = 8;
const VEIN_STRIDE = VEIN_RADIAL + 1;

export class ContinuousSerpentBody {
  constructor(materials, customization) {
    this.group = new THREE.Group();
    this.materials = materials;
    this.customization = customization;
    this.activeRings = 36;

    const totalVerts = (MAX_RINGS + 1) * VERT_STRIDE;
    this.positions = new Float32Array(totalVerts * 3);
    this.normals = new Float32Array(totalVerts * 3);
    this.uvs = new Float32Array(totalVerts * 2);

    this.posAttr = new THREE.BufferAttribute(this.positions, 3);
    this.posAttr.setUsage(THREE.DynamicDrawUsage);
    this.normAttr = new THREE.BufferAttribute(this.normals, 3);
    this.normAttr.setUsage(THREE.DynamicDrawUsage);
    this.uvAttr = new THREE.BufferAttribute(this.uvs, 2);
    this.uvAttr.setUsage(THREE.DynamicDrawUsage);

    // Pre-build static index buffers split cleanly between dorsal/flank skin and ventral belly scutes
    const dorsalIndices = [];
    const bellyIndices = [];

    for (let zi = 0; zi < MAX_RINGS; zi++) {
      for (let ui = 0; ui < RADIAL_SEGS; ui++) {
        const a = zi * VERT_STRIDE + ui;
        const b = a + VERT_STRIDE;
        const c = a + 1;
        const d = b + 1;
        // Belly spans bottom ~40% of circumference (ui 11..18 -> theta ~198..342 deg)
        const target = ui >= 11 && ui <= 18 ? bellyIndices : dorsalIndices;
        target.push(a, b, c, b, d, c);
      }
    }

    this.dorsalGeo = new THREE.BufferGeometry();
    this.dorsalGeo.setAttribute('position', this.posAttr);
    this.dorsalGeo.setAttribute('normal', this.normAttr);
    this.dorsalGeo.setAttribute('uv', this.uvAttr);
    this.dorsalGeo.setIndex(dorsalIndices);

    this.bellyGeo = new THREE.BufferGeometry();
    this.bellyGeo.setAttribute('position', this.posAttr);
    this.bellyGeo.setAttribute('normal', this.normAttr);
    this.bellyGeo.setAttribute('uv', this.uvAttr);
    this.bellyGeo.setIndex(bellyIndices);

    this.dorsalMesh = new THREE.Mesh(this.dorsalGeo, this.materials.dorsalSkin);
    this.dorsalMesh.castShadow = true;
    this.dorsalMesh.frustumCulled = false;
    this.dorsalMesh.renderOrder = 2;

    this.bellyMesh = new THREE.Mesh(this.bellyGeo, this.materials.bellyScutes);
    this.bellyMesh.castShadow = true;
    this.bellyMesh.frustumCulled = false;
    this.bellyMesh.renderOrder = 2;

    // Continuous internal glowing energy vein core running inside the translucent crystalline body
    const veinVerts = (MAX_RINGS + 1) * VEIN_STRIDE;
    this.veinPositions = new Float32Array(veinVerts * 3);
    this.veinPosAttr = new THREE.BufferAttribute(this.veinPositions, 3);
    this.veinPosAttr.setUsage(THREE.DynamicDrawUsage);

    const veinIndices = [];
    for (let zi = 0; zi < MAX_RINGS; zi++) {
      for (let ui = 0; ui < VEIN_RADIAL; ui++) {
        const a = zi * VEIN_STRIDE + ui;
        const b = a + VEIN_STRIDE;
        const c = a + 1;
        const d = b + 1;
        veinIndices.push(a, b, c, b, d, c);
      }
    }
    this.veinGeo = new THREE.BufferGeometry();
    this.veinGeo.setAttribute('position', this.veinPosAttr);
    this.veinGeo.setIndex(veinIndices);

    const safeSphere = new THREE.Sphere(new THREE.Vector3(), 60);
    this.dorsalGeo.boundingSphere = safeSphere.clone();
    this.bellyGeo.boundingSphere = safeSphere.clone();
    this.veinGeo.boundingSphere = safeSphere.clone();

    this.veinMesh = new THREE.Mesh(this.veinGeo, this.materials.innerVeins);
    this.veinMesh.frustumCulled = false;
    this.veinMesh.renderOrder = 1;

    this.group.add(this.veinMesh, this.bellyMesh, this.dorsalMesh);

    // Scratch vectors (zero per-frame allocations)
    this._center = new THREE.Vector3();
    this._tan = new THREE.Vector3();
    this._right = new THREE.Vector3();
  }

  /**
   * Computes realistic serpent longitudinal width/height profile:
   * - Neck t=0 fits seamlessly inside rear occipital skull (-0.68)
   * - Slight cervical muscular flare t=0.05..0.14 (neck wider than mid-body)
   * - Strong muscular torso t=0.15..0.55
   * - Graceful organic taper to sharp pointed tail tip at t=1.0
   */
  getProfile(t, bodyStyle, snakeLen, time, eatPulse) {
    let baseR;
    if (t < 0.08) {
      // Smooth blend from skull socket (0.48) into muscular neck bulge (0.56)
      const k = t / 0.08;
      baseR = 0.48 + Math.sin(k * Math.PI * 0.5) * 0.08;
    } else if (t < 0.24) {
      // Neck transitions smoothly into main torso (0.56 -> 0.50)
      const k = (t - 0.08) / 0.16;
      baseR = 0.56 - k * 0.06;
    } else if (t < 0.58) {
      // Muscular mid-body with very gentle taper (0.50 -> 0.41)
      const k = (t - 0.24) / 0.34;
      baseR = 0.50 - k * 0.09;
    } else {
      // Smooth long serpentine taper to pointed tail tip (0.41 -> 0.016)
      const k = Math.min(1, Math.max(0, (t - 0.58) / 0.42));
      baseR = Math.max(0.016, 0.41 * Math.pow(Math.max(0, 1 - k), 1.38));
    }

    // Subtle muscular contraction + digestion wave when eating
    const muscleWave = 1 + 0.045 * Math.sin(t * snakeLen * 2.1 - time * 7.2) * (1 - t * 0.6);
    const eatWavePos = 1 - eatPulse;
    const digestionBulge =
      eatPulse > 0
        ? Math.exp(-Math.pow((t - eatWavePos) / 0.12, 2)) * 0.22 * (1 - t * 0.5)
        : 0;

    const r = baseR * (muscleWave + digestionBulge);
    let rx = r;
    let ry = r * 0.78;

    if (bodyStyle === 'hex') {
      // Armored keeled silhouette: slightly taller dorsal ridge
      ry *= 1.1;
    } else if (bodyStyle === 'scale') {
      // Dragon-serpent subtle dorsal rib modulation along spine
      const spineRib = 1 + 0.09 * Math.max(0, Math.sin(t * snakeLen * 4.5));
      ry *= spineRib;
    }

    return { rx, ry };
  }

  update(snake, stepProgress, time, spacingRatio) {
    const segCount = snake.cells.length;
    const baseScale = snake.customization.segmentScale || 1.0;
    const bodyStyle = snake.customization.bodyStyle || 'pill';
    const tailStyle = snake.customization.tailStyle || 'fin';

    // Number of longitudinal rings scales smoothly with snake length
    const targetRings = Math.min(MAX_RINGS, Math.max(28, (segCount - 1) * 7));
    this.activeRings = targetRings;

    // Start right inside the rear occipital skull socket behind head center
    const sNeck = stepProgress - 0.34;
    const sSpan = Math.max(1.5, (segCount - 0.65) * spacingRatio);

    for (let zi = 0; zi <= targetRings; zi++) {
      const t = zi / targetRings;
      const s = sNeck - t * sSpan;
      snake.evaluateSpline(s, this._center, this._tan);

      // Right-handed lateral axis: R = (T.z, 0, -T.x)
      this._right.set(this._tan.z, 0, -this._tan.x);

      // Natural traveling S-shaped serpentine lateral undulation:
      // 0 at neck (t=0) so head-to-neck seal stays locked, ramps smoothly along torso, subtle tail whip
      const neckLock = Math.min(1, t / 0.14);
      const tailWhip = 1 + t * 0.45;
      const lateralWave =
        Math.sin(t * segCount * 1.45 - time * 7.2) *
        0.16 *
        baseScale *
        neckLock *
        neckLock *
        tailWhip;

      // Smooth vertical neck-to-body-to-floor blend (locks cleanly to skull height at t=0)
      const { rx, ry } = this.getProfile(t, bodyStyle, segCount, time, snake.eatPulse);
      const scaledRx = rx * baseScale;
      const scaledRy = ry * baseScale;
      const neckY = 0.36 + Math.sin(time * 4.2) * 0.035;
      const bodyY = 0.08 + scaledRy * 0.68 + Math.sin(time * 4.2 - t * segCount * 0.5) * 0.025;
      const neckBlend = Math.min(1, t / 0.16);
      const floorHover = neckY + (bodyY - neckY) * neckBlend;

      const cx = this._center.x + this._right.x * lateralWave;
      const cy = floorHover;
      const cz = this._center.z + this._right.z * lateralWave;

      // World-proportional UV V coordinate so scales never stretch as snake grows
      const uvV = t * segCount * 0.92;

      for (let ui = 0; ui <= RADIAL_SEGS; ui++) {
        const u = ui / RADIAL_SEGS;
        const theta = u * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        // Muscular anatomical cross-section:
        // - Flat muscular ventral belly (sinT < 0)
        // - Slight lower flank fullness
        // - Subtle dorsal spinal ridge on top (sinT > 0.6)
        let localX = cosT * scaledRx * (1 + 0.09 * Math.max(0, -sinT));
        let localY;
        if (sinT >= 0) {
          const ridgeBoost = bodyStyle === 'hex' ? 0.18 : 0.09;
          localY = sinT * scaledRy * (1 + ridgeBoost * Math.pow(sinT, 4));
        } else {
          localY = sinT * scaledRy * 0.56;
        }

        // Tail cyber-rattle / dorsal blade subtlety on final 14%
        if (tailStyle === 'blade' && t > 0.84 && sinT > 0.72) {
          localY += (1 - Math.abs(t - 0.91) / 0.08) * 0.14 * baseScale;
        } else if (tailStyle === 'fork' && t > 0.88 && Math.abs(cosT) > 0.75) {
          localX *= 1.32;
        }

        const vIdx = zi * VERT_STRIDE + ui;
        this.positions[vIdx * 3] = cx + this._right.x * localX;
        this.positions[vIdx * 3 + 1] = cy + localY;
        this.positions[vIdx * 3 + 2] = cz + this._right.z * localX;

        this.uvs[vIdx * 2] = u;
        this.uvs[vIdx * 2 + 1] = uvV;
      }

      // Internal glowing energy vein spine (slender core inside translucent body)
      const veinRx = scaledRx * 0.42;
      const veinRy = scaledRy * 0.38;
      const veinPulse = 1 + 0.18 * Math.sin(time * 9.0 - t * segCount * 1.8);
      for (let vi = 0; vi <= VEIN_RADIAL; vi++) {
        const theta = (vi / VEIN_RADIAL) * Math.PI * 2;
        const vx = Math.cos(theta) * veinRx * veinPulse;
        const vy = Math.sin(theta) * veinRy * veinPulse;
        const idx = zi * VEIN_STRIDE + vi;
        this.veinPositions[idx * 3] = cx + this._right.x * vx;
        this.veinPositions[idx * 3 + 1] = cy + 0.02 + vy;
        this.veinPositions[idx * 3 + 2] = cz + this._right.z * vx;
      }
    }

    // Fast analytical outward normals across active rings only
    for (let zi = 0; zi <= targetRings; zi++) {
      const zPrev = Math.max(0, zi - 1);
      const zNext = Math.min(targetRings, zi + 1);
      for (let ui = 0; ui <= RADIAL_SEGS; ui++) {
        const uPrev = ui === 0 ? RADIAL_SEGS - 1 : ui - 1;
        const uNext = ui === RADIAL_SEGS ? 1 : ui + 1;

        const zp = (zPrev * VERT_STRIDE + ui) * 3;
        const zn = (zNext * VERT_STRIDE + ui) * 3;
        const up = (zi * VERT_STRIDE + uPrev) * 3;
        const un = (zi * VERT_STRIDE + uNext) * 3;

        const dzx = this.positions[zn] - this.positions[zp];
        const dzy = this.positions[zn + 1] - this.positions[zp + 1];
        const dzz = this.positions[zn + 2] - this.positions[zp + 2];

        const dux = this.positions[un] - this.positions[up];
        const duy = this.positions[un + 1] - this.positions[up + 1];
        const duz = this.positions[un + 2] - this.positions[up + 2];

        // Outward normal = cross(dP/dz, dP/du)
        let nx = dzy * duz - dzz * duy;
        let ny = dzz * dux - dzx * duz;
        let nz = dzx * duy - dzy * dux;
        const len = Math.hypot(nx, ny, nz) || 1;
        nx /= len;
        ny /= len;
        nz /= len;

        const vIdx = (zi * VERT_STRIDE + ui) * 3;
        this.normals[vIdx] = nx;
        this.normals[vIdx + 1] = ny;
        this.normals[vIdx + 2] = nz;
      }
    }

    // Upload only the active slice of vertices + set draw ranges
    const activeVertFloats = (targetRings + 1) * VERT_STRIDE * 3;
    this.posAttr.updateRanges = [{ start: 0, count: activeVertFloats }];
    this.posAttr.needsUpdate = true;
    this.normAttr.updateRanges = [{ start: 0, count: activeVertFloats }];
    this.normAttr.needsUpdate = true;
    this.uvAttr.updateRanges = [{ start: 0, count: (targetRings + 1) * VERT_STRIDE * 2 }];
    this.uvAttr.needsUpdate = true;

    this.veinPosAttr.updateRanges = [{ start: 0, count: (targetRings + 1) * VEIN_STRIDE * 3 }];
    this.veinPosAttr.needsUpdate = true;

    // 12 dorsal quads + 8 belly quads per longitudinal ring
    this.dorsalGeo.setDrawRange(0, targetRings * 12 * 6);
    this.bellyGeo.setDrawRange(0, targetRings * 8 * 6);
    this.veinGeo.setDrawRange(0, targetRings * VEIN_RADIAL * 6);
  }

  dispose() {
    this.dorsalGeo.dispose();
    this.bellyGeo.dispose();
    this.veinGeo.dispose();
  }
}
