import * as THREE from 'three';
import { SNAKE_SKINS } from '../../game/SnakeSegment.js';

export const CREATURE_CATALOG = [
  {
    id: 'cobra',
    name: 'Cobra Serpent',
    tag: 'KING HOOD',
    desc: 'Biological cobra skull, expandable ribbed hood growing smoothly from neck, fine overlapping turquoise scales, ventral scutes, and long pointed whip tail.',
    abilityTitle: 'SPECIAL: REFLEX HOOD SURGE',
    abilityDesc: 'Bioluminescent hood accelerates energy recharge (+20%) for frequent tactical activations.',
    art: {
      full: 'assets/creatures/cobra_full.jpg',
      head: 'assets/creatures/cobra_head.jpg',
      body: 'assets/creatures/cobra_body.jpg',
      tail: 'assets/creatures/cobra_tail.jpg'
    },
    details: {
      head: 'Flattened cobra cranium with bright vertical-slit cyan eyes, nasal pits, dual venom fangs, and ribbed anatomical hood.',
      body: 'Slender muscular S-coils fusing iridescent crystalline scales smoothly into broad transverse belly scutes.',
      tail: 'Continuous whip-like rear body segment tapering finely into a sharp luminous point.'
    }
  },
  {
    id: 'viper',
    name: 'Viper Serpent',
    tag: 'HEAVY STRIKER',
    desc: 'Broad triangular skull, curved fangs, thick muscular torso covered in rough keeled diamond scales, dark dorsal patterns, and natural conical tail taper.',
    abilityTitle: 'SPECIAL: VENOM SCORE SURGE',
    abilityDesc: 'Predatory crystalline fangs harvest +15% bonus score from every collected core.',
    art: {
      full: 'assets/creatures/viper_full.jpg',
      head: 'assets/creatures/viper_head.jpg',
      body: 'assets/creatures/viper_body.jpg',
      tail: 'assets/creatures/viper_tail.jpg'
    },
    details: {
      head: 'Wide arrow-shaped viper head featuring deep brow ridges, vertical slit pupils, curved fangs, and forked cyan tongue.',
      body: 'Powerful dense musculature armored in keeled overlapping diamond plates with cyan fracture seams and belly plates.',
      tail: 'Stout muscular tail base tapering smoothly down into a sharp pointed viper tip.'
    }
  },
  {
    id: 'dragon',
    name: 'Dragon Serpent',
    tag: 'APEX MYTHIC',
    desc: 'Eastern dragon skull with swept horns and whiskers, overlapping hexagonal scales, dorsal spines rooted into skin ridge, and bladed fin tail.',
    abilityTitle: 'SPECIAL: CRYSTAL DRAGON ROAR',
    abilityDesc: 'Mythic plasma breath deals +5 extra damage to Bosses and extends Boost/Fire durations by +30%.',
    art: {
      full: 'assets/creatures/dragon_full.jpg',
      head: 'assets/creatures/dragon_head.jpg',
      body: 'assets/creatures/dragon_body.jpg',
      tail: 'assets/creatures/dragon_tail.jpg'
    },
    details: {
      head: 'Armored mythic dragon skull crowned by dual swept crystalline horns, glowing nostrils, fang jaw, and energy whiskers.',
      body: 'Hexagonal armored dorsal scales with glowing energy channels, metallic belly plates, and spinal crystal crests.',
      tail: 'Muscular armored tail with progressively smaller dorsal spines leading into a swept glowing crystal fin blade.'
    }
  },
  {
    id: 'mech',
    name: 'Mech Bot Serpent',
    tag: 'CYBER TITANIUM',
    desc: 'Faceted dark titanium skull with optical visors and antennae, overlapping articulated body armor over glowing energy core, and modular tapered tail.',
    abilityTitle: 'SPECIAL: TITANIUM OVERCLOCK',
    abilityDesc: 'High-capacity core gains +4 extra energy per pickup and extends defensive Shield timers by +1.5s.',
    art: {
      full: 'assets/creatures/mech_full.jpg',
      head: 'assets/creatures/mech_head.jpg',
      body: 'assets/creatures/mech_body.jpg',
      tail: 'assets/creatures/mech_tail.jpg'
    },
    details: {
      head: 'Angular dark titanium skull featuring glowing optic visors, cheek vent LEDs, articulated fang jaw, and neck cabling.',
      body: 'Overlapping gunmetal armor modules with translucent cyan circuit inlays, compact pistons, and flexible ball joints.',
      tail: 'Seamless progressively smaller articulated titanium collars ending in a finned mechanical emitter stinger tip.'
    }
  }
];

export const DEFAULT_PROPORTIONS = {
  headSize: 1.0,       // 0.80 - 1.20
  headWidth: 1.0,      // 0.80 - 1.20
  neckThickness: 1.0,  // 0.80 - 1.20
  bodyThickness: 1.0,  // 0.80 - 1.20
  bodyLength: 1.0,     // 0.80 - 1.50
  tailLength: 1.0,     // 0.80 - 1.30
  cobraHoodSize: 1.0,  // 0.80 - 1.20
  dragonSpikeSize: 1.0 // 0.80 - 1.20
};

export function resolveProportions(customization) {
  const src = (customization && customization.proportions) || {};
  const clamp = (v, min, max, fallback = 1.0) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  };
  return {
    headSize: clamp(src.headSize, 0.8, 1.2),
    headWidth: clamp(src.headWidth, 0.8, 1.2),
    neckThickness: clamp(src.neckThickness, 0.8, 1.2),
    bodyThickness: clamp(src.bodyThickness, 0.8, 1.2),
    bodyLength: clamp(src.bodyLength, 0.8, 1.5),
    tailLength: clamp(src.tailLength, 0.8, 1.3),
    cobraHoodSize: clamp(src.cobraHoodSize, 0.8, 1.2),
    dragonSpikeSize: clamp(src.dragonSpikeSize, 0.8, 1.2)
  };
}

/**
 * Shared spline-lofted deformable organic body builder + anatomical skull/jaw helpers.
 * High radial resolution (28) ensures smooth Cobra hood lobes, muscular contours, and continuous Dragon/Viper tails.
 */
export const MAX_ORGANIC_RINGS = 720;
export const ORGANIC_RADIAL = 28;
export const ORGANIC_STRIDE = ORGANIC_RADIAL + 1;

export class BaseSerpent {
  constructor(typeId) {
    this.typeId = typeId;
    this.group = new THREE.Group();
    this.disposables = [];
    this.textures = [];
    this.headGroup = new THREE.Group();
    this.jawGroup = null;
    this.group.add(this.headGroup);
    this.actionPulse = 0;
    this.tailWorldPos = new THREE.Vector3();
    this.tailAssembly = null;
    this._activeVertCount = 0;

    this._center = new THREE.Vector3();
    this._tan = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._lookTarget = new THREE.Vector3();
    this._socketWorld = new THREE.Vector3();
    this._headRight = new THREE.Vector3();
    this._headUp = new THREE.Vector3();
    this._headFwd = new THREE.Vector3();
    this._penultPos = new THREE.Vector3();
    this._tailDir = new THREE.Vector3();
    this._tmpPt = new THREE.Vector3();
    this._tmpBox = new THREE.Box3();
    this._crossOut = { lx: 0, ly: 0, lz: 0 };
  }

  track(res) {
    this.disposables.push(res);
    return res;
  }

  trackTex(tex) {
    this.textures.push(tex);
    return tex;
  }

  getSkinPalette(customization) {
    return SNAKE_SKINS[customization.skinId] || SNAKE_SKINS.neon;
  }

  getProportions(customization = this.customization) {
    return resolveProportions(customization);
  }

  triggerAction() {
    this.actionPulse = 1.0;
  }

  createOrganicBuffers(dorsalMat, bellyMat, veinMat) {
    const totalVerts = (MAX_ORGANIC_RINGS + 1) * ORGANIC_STRIDE;
    const positions = new Float32Array(totalVerts * 3);
    const normals = new Float32Array(totalVerts * 3);
    const uvs = new Float32Array(totalVerts * 2);

    const posAttr = new THREE.BufferAttribute(positions, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    const normAttr = new THREE.BufferAttribute(normals, 3);
    normAttr.setUsage(THREE.DynamicDrawUsage);
    const uvAttr = new THREE.BufferAttribute(uvs, 2);
    uvAttr.setUsage(THREE.DynamicDrawUsage);

    const dorsalIndices = [];
    const bellyIndices = [];
    // ORGANIC_RADIAL = 28: ui=21 is bottom center (-Y = 270deg); ui 18..23 wraps 6 symmetric underside belly strips
    for (let zi = 0; zi < MAX_ORGANIC_RINGS; zi++) {
      for (let ui = 0; ui < ORGANIC_RADIAL; ui++) {
        const a = zi * ORGANIC_STRIDE + ui;
        const b = a + ORGANIC_STRIDE;
        const c = a + 1;
        const d = b + 1;
        const target = ui >= 18 && ui <= 23 ? bellyIndices : dorsalIndices;
        target.push(a, b, c, b, d, c);
      }
    }

    const dorsalGeo = this.track(new THREE.BufferGeometry());
    dorsalGeo.setAttribute('position', posAttr);
    dorsalGeo.setAttribute('normal', normAttr);
    dorsalGeo.setAttribute('uv', uvAttr);
    dorsalGeo.setIndex(dorsalIndices);

    const bellyGeo = this.track(new THREE.BufferGeometry());
    bellyGeo.setAttribute('position', posAttr);
    bellyGeo.setAttribute('normal', normAttr);
    bellyGeo.setAttribute('uv', uvAttr);
    bellyGeo.setIndex(bellyIndices);

    const veinRadial = 8;
    const veinStride = veinRadial + 1;
    const veinPositions = new Float32Array((MAX_ORGANIC_RINGS + 1) * veinStride * 3);
    const veinPosAttr = new THREE.BufferAttribute(veinPositions, 3);
    veinPosAttr.setUsage(THREE.DynamicDrawUsage);
    const veinIndices = [];
    for (let zi = 0; zi < MAX_ORGANIC_RINGS; zi++) {
      for (let ui = 0; ui < veinRadial; ui++) {
        const a = zi * veinStride + ui;
        const b = a + veinStride;
        const c = a + 1;
        const d = b + 1;
        veinIndices.push(a, b, c, b, d, c);
      }
    }
    const veinGeo = this.track(new THREE.BufferGeometry());
    veinGeo.setAttribute('position', veinPosAttr);
    veinGeo.setIndex(veinIndices);

    const safeSphere = new THREE.Sphere(new THREE.Vector3(), 60);
    dorsalGeo.boundingSphere = safeSphere.clone();
    bellyGeo.boundingSphere = safeSphere.clone();
    veinGeo.boundingSphere = safeSphere.clone();

    const dorsalMesh = new THREE.Mesh(dorsalGeo, dorsalMat);
    dorsalMesh.castShadow = true;
    dorsalMesh.frustumCulled = false;
    dorsalMesh.renderOrder = 2;

    const bellyMesh = new THREE.Mesh(bellyGeo, bellyMat);
    bellyMesh.castShadow = true;
    bellyMesh.frustumCulled = false;
    bellyMesh.renderOrder = 2;

    const veinMesh = new THREE.Mesh(veinGeo, veinMat);
    veinMesh.frustumCulled = false;
    veinMesh.renderOrder = 1;

    this.group.add(veinMesh, bellyMesh, dorsalMesh);

    return {
      positions,
      normals,
      uvs,
      posAttr,
      normAttr,
      uvAttr,
      dorsalGeo,
      bellyGeo,
      veinGeo,
      veinPositions,
      veinPosAttr,
      veinRadial,
      veinStride,
      dorsalMesh,
      bellyMesh,
      veinMesh
    };
  }

  /**
   * Builds an anatomical sculpted reptile lower jawbone (U-arched mandible with chin symphysis
   * and interior oral floor) instead of a simple hanging cone.
   */
  createAnatomicalJawGeometry({ length = 0.72, rearHalfW = 0.24, thickness = 0.058, tipHalfW = 0.085 }) {
    const zSteps = 16;
    const uSteps = 16;
    const pos = [];
    const uvs = [];
    const idx = [];

    for (let zi = 0; zi <= zSteps; zi++) {
      const t = zi / zSteps;
      const z = t * length;
      const hw = THREE.MathUtils.lerp(rearHalfW, tipHalfW, Math.pow(t, 1.35));
      const hThick = thickness * (1 - t * 0.42);
      const scoopDepth = Math.sin(t * Math.PI) * thickness * 0.45;

      for (let ui = 0; ui <= uSteps; ui++) {
        const u = ui / uSteps;
        const theta = u * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        let x = cosT * hw;
        // Concave upper buccal gum trough + convex rounded ventral chin
        let y = sinT >= 0 ? -scoopDepth * (1 - cosT * cosT * 0.8) + sinT * hThick * 0.35 : sinT * hThick;
        if (t > 0.92) {
          const cap = Math.sqrt(Math.max(0, (1 - t) / 0.08));
          x *= 0.3 + 0.7 * cap;
          y *= 0.35 + 0.65 * cap;
        }
        pos.push(x, y, z);
        uvs.push(u, t);
      }
    }

    for (let zi = 0; zi < zSteps; zi++) {
      for (let ui = 0; ui < uSteps; ui++) {
        const a = zi * (uSteps + 1) + ui;
        const b = a + uSteps + 1;
        const c = a + 1;
        const d = b + 1;
        idx.push(a, c, b, c, d, b);
      }
    }

    const geo = this.track(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Unified seam-free Catmull-Rom lofting engine for Cobra, Viper, and Dragon:
   * - Ring 0 locks strictly into headGroup's rear cervical collar in world space
   * - Smooth cross-section hook supports anatomical Cobra hood lobes & Dragon tail fin directly inside one continuous mesh
   * - Floor clearance guard ensures no ring or tail ever dips below y = 0.025
   */
  loftOrganicBody({
    snake,
    stepProgress,
    time,
    eatPulse,
    baseScale,
    props,
    headSocketLocal,
    headSocketRx,
    headSocketRy,
    neckBlendT = 0.14,
    baseNeckArcY = 0.045,
    neckLift = 0.0,
    neckArcSpan = 0,
    uvFreq = 2.2,
    sSpan,
    sStartOffset = 0.16,
    bellyFlatness = 0.56,
    dorsalKeel = 0.06,
    veinRatio = 0.3,
    getProfile,
    getLateralWave,
    shapeCrossSection,
    onRing
  }) {
    const total = snake.cells.length;
    const lengthFactor = props.bodyLength * Math.max(0.9, 0.65 + props.tailLength * 0.35);
    const activeRings = Math.min(
      MAX_ORGANIC_RINGS,
      Math.max(64, Math.round((total - 1) * 11 * lengthFactor))
    );

    this.headGroup.updateMatrixWorld(true);
    this._socketWorld.copy(headSocketLocal).applyMatrix4(this.headGroup.matrixWorld);
    this._headRight.set(1, 0, 0).transformDirection(this.headGroup.matrixWorld).normalize();
    this._headUp.set(0, 1, 0).transformDirection(this.headGroup.matrixWorld).normalize();
    this._headFwd.set(0, 0, 1).transformDirection(this.headGroup.matrixWorld).normalize();

    const sNeck = stepProgress - sStartOffset * props.headSize;

    for (let zi = 0; zi <= activeRings; zi++) {
      const t = zi / activeRings;
      const distBehind = t * sSpan;
      const s = sNeck - distBehind;
      snake.evaluateSpline(s, this._center, this._tan);
      this._right.set(this._tan.z, 0, -this._tan.x);
      if (this._right.lengthSq() > 0.0001) this._right.normalize();
      else this._right.set(1, 0, 0);

      const { rx, ry } = getProfile(t, distBehind);
      const sockBlend = t < neckBlendT ? Math.pow(Math.max(0, 1 - t / neckBlendT), 1.65) : 0;
      const sx = THREE.MathUtils.lerp(rx * baseScale, headSocketRx, sockBlend);
      const sy = THREE.MathUtils.lerp(ry * baseScale, headSocketRy, sockBlend);

      const wave = getLateralWave(t, distBehind);
      const arcLimit = neckArcSpan > 0 ? neckArcSpan : Math.max(0.45, neckBlendT * sSpan * 1.45);
      const arcU = Math.max(0, 1 - distBehind / arcLimit);
      const neckArc = neckLift > 0 ? arcU * arcU * (3 - 2 * arcU) * neckLift : 0;
      const splineY = Math.max(0.03 + sy * bellyFlatness, baseNeckArcY + sy * bellyFlatness + neckArc);
      const splineX = this._center.x + this._right.x * wave;
      const splineZ = this._center.z + this._right.z * wave;

      const posBlend = t < neckBlendT ? Math.pow(Math.max(0, 1 - t / neckBlendT), 1.55) : 0;
      const cx = THREE.MathUtils.lerp(splineX, this._socketWorld.x, posBlend);
      const cy = Math.max(0.03 + sy * bellyFlatness * 0.85, THREE.MathUtils.lerp(splineY, this._socketWorld.y, posBlend));
      const cz = THREE.MathUtils.lerp(splineZ, this._socketWorld.z, posBlend);

      const axRightX = THREE.MathUtils.lerp(this._right.x, this._headRight.x, posBlend);
      const axRightY = THREE.MathUtils.lerp(0, this._headRight.y, posBlend);
      const axRightZ = THREE.MathUtils.lerp(this._right.z, this._headRight.z, posBlend);
      const rLen = Math.hypot(axRightX, axRightY, axRightZ) || 1;
      const rxU = axRightX / rLen;
      const ryU = axRightY / rLen;
      const rzU = axRightZ / rLen;

      const axUpX = THREE.MathUtils.lerp(0, this._headUp.x, posBlend);
      const axUpY = THREE.MathUtils.lerp(1, this._headUp.y, posBlend);
      const axUpZ = THREE.MathUtils.lerp(0, this._headUp.z, posBlend);
      const uLen = Math.hypot(axUpX, axUpY, axUpZ) || 1;
      const uxU = axUpX / uLen;
      const uyU = axUpY / uLen;
      const uzU = axUpZ / uLen;

      const axFwdX = THREE.MathUtils.lerp(this._tan.x, this._headFwd.x, posBlend);
      const axFwdY = THREE.MathUtils.lerp(0, this._headFwd.y, posBlend);
      const axFwdZ = THREE.MathUtils.lerp(this._tan.z, this._headFwd.z, posBlend);
      const fLen = Math.hypot(axFwdX, axFwdY, axFwdZ) || 1;
      const fxU = axFwdX / fLen;
      const fyU = axFwdY / fLen;
      const fzU = axFwdZ / fLen;

      const uvV = (distBehind / Math.max(0.5, sSpan)) * total * uvFreq * props.bodyLength;

      for (let ui = 0; ui <= ORGANIC_RADIAL; ui++) {
        const u = ui / ORGANIC_RADIAL;
        const theta = u * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        let lx;
        let ly;
        let lz = 0;

        if (shapeCrossSection) {
          shapeCrossSection({
            t,
            distBehind,
            u,
            theta,
            cosT,
            sinT,
            sx,
            sy,
            bellyFlatness,
            dorsalKeel,
            out: this._crossOut
          });
          lx = this._crossOut.lx;
          ly = this._crossOut.ly;
          lz = this._crossOut.lz;
        } else {
          const ventralSpread = sinT < 0 ? 1.0 + 0.14 * Math.pow(-sinT, 1.4) : 1.0 - 0.08 * sinT * sinT;
          const keelFactor =
            dorsalKeel > 0 && sinT > 0 ? 1.0 + dorsalKeel * Math.pow(sinT, 3.5) : 1.0;
          lx = cosT * sx * ventralSpread;
          ly = sinT >= 0 ? sinT * sy * keelFactor : sinT * sy * bellyFlatness;
        }

        const idx = zi * ORGANIC_STRIDE + ui;
        this.buffers.positions[idx * 3] = cx + rxU * lx + uxU * ly + fxU * lz;
        this.buffers.positions[idx * 3 + 1] = Math.max(0.015, cy + ryU * lx + uyU * ly + fyU * lz);
        this.buffers.positions[idx * 3 + 2] = cz + rzU * lx + uzU * ly + fzU * lz;
        this.buffers.uvs[idx * 2] = u;
        this.buffers.uvs[idx * 2 + 1] = uvV;
      }

      const vRx = sx * veinRatio;
      const vRy = sy * veinRatio;
      for (let vi = 0; vi <= this.buffers.veinRadial; vi++) {
        const th = (vi / this.buffers.veinRadial) * Math.PI * 2;
        const vCos = Math.cos(th);
        const vSin = Math.sin(th);
        const idx = zi * this.buffers.veinStride + vi;
        this.buffers.veinPositions[idx * 3] = cx + rxU * vCos * vRx + uxU * vSin * vRy;
        this.buffers.veinPositions[idx * 3 + 1] = Math.max(0.02, cy + ryU * vCos * vRx + uyU * vSin * vRy);
        this.buffers.veinPositions[idx * 3 + 2] = cz + rzU * vCos * vRx + uzU * vSin * vRy;
      }

      if (onRing) {
        onRing({ zi, activeRings, t, distBehind, cx, cy, cz, sx, sy, tan: this._tan, right: this._right });
      }

      if (zi === activeRings - 3) {
        this._penultPos.set(cx, cy, cz);
      }
      if (zi === activeRings) {
        this.tailWorldPos.set(cx, cy, cz);
      }
    }

    this.updateOrganicNormals(this.buffers, activeRings);
    return activeRings;
  }

  updateOrganicNormals(buf, activeRings) {
    const { positions, normals } = buf;
    for (let zi = 0; zi <= activeRings; zi++) {
      const zPrev = Math.max(0, zi - 1);
      const zNext = Math.min(activeRings, zi + 1);
      for (let ui = 0; ui <= ORGANIC_RADIAL; ui++) {
        const uPrev = ui === 0 ? ORGANIC_RADIAL - 1 : ui - 1;
        const uNext = ui === ORGANIC_RADIAL ? 1 : ui + 1;

        const zp = (zPrev * ORGANIC_STRIDE + ui) * 3;
        const zn = (zNext * ORGANIC_STRIDE + ui) * 3;
        const up = (zi * ORGANIC_STRIDE + uPrev) * 3;
        const un = (zi * ORGANIC_STRIDE + uNext) * 3;

        const dzx = positions[zn] - positions[zp];
        const dzy = positions[zn + 1] - positions[zp + 1];
        const dzz = positions[zn + 2] - positions[zp + 2];

        const dux = positions[un] - positions[up];
        const duy = positions[un + 1] - positions[up + 1];
        const duz = positions[un + 2] - positions[up + 2];

        let nx = dzy * duz - dzz * duy;
        let ny = dzz * dux - dzx * duz;
        let nz = dzx * duy - dzy * dux;
        const len = Math.hypot(nx, ny, nz) || 1;
        nx /= len;
        ny /= len;
        nz /= len;

        const vIdx = (zi * ORGANIC_STRIDE + ui) * 3;
        normals[vIdx] = nx;
        normals[vIdx + 1] = ny;
        normals[vIdx + 2] = nz;
      }
    }

    const vertCount = (activeRings + 1) * ORGANIC_STRIDE;
    this._activeVertCount = vertCount;
    buf.posAttr.updateRanges = [{ start: 0, count: vertCount * 3 }];
    buf.posAttr.needsUpdate = true;
    buf.normAttr.updateRanges = [{ start: 0, count: vertCount * 3 }];
    buf.normAttr.needsUpdate = true;
    buf.uvAttr.updateRanges = [{ start: 0, count: vertCount * 2 }];
    buf.uvAttr.needsUpdate = true;

    const veinVerts = (activeRings + 1) * buf.veinStride;
    buf.veinPosAttr.updateRanges = [{ start: 0, count: veinVerts * 3 }];
    buf.veinPosAttr.needsUpdate = true;

    buf.dorsalGeo.setDrawRange(0, activeRings * 22 * 6);
    buf.bellyGeo.setDrawRange(0, activeRings * 6 * 6);
    buf.veinGeo.setDrawRange(0, activeRings * buf.veinRadial * 6);
  }

  buildEyes(eyeStyle, eyeMat, pupilMat, coords) {
    if (eyeStyle === 'visor') {
      const visor = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(coords.visorW || 0.34, 0.044, 0.14)),
        eyeMat
      );
      visor.position.set(0, coords.y, coords.z + 0.06);
      this.headGroup.add(visor);
      return;
    }

    if (eyeStyle === 'quad_sensor') {
      const pts = [
        [-coords.x, coords.y, coords.z],
        [coords.x, coords.y, coords.z],
        [-coords.x * 1.12, coords.y - 0.02, coords.z - 0.12],
        [coords.x * 1.12, coords.y - 0.02, coords.z - 0.12]
      ];
      const geo = this.track(new THREE.SphereGeometry(coords.r * 0.7 || 0.04, 10, 10));
      for (const [ex, ey, ez] of pts) {
        const e = new THREE.Mesh(geo, eyeMat);
        e.position.set(ex, ey, ez);
        this.headGroup.add(e);
      }
      return;
    }

    const r = coords.r || 0.052;
    const eyeGeo = this.track(new THREE.SphereGeometry(r, 14, 12));
    const pupilGeo = this.track(new THREE.BoxGeometry(r * 0.36, r * 1.28, r * 0.5));
    for (const side of [-1, 1]) {
      const socket = new THREE.Group();
      socket.position.set(side * coords.x, coords.y, coords.z);
      socket.rotation.y = side * (coords.yaw || 0.38);
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.scale.set(0.48, 0.78, 1.18);
      socket.add(eye);

      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.position.set(side * r * 0.38, 0, r * 0.24);
      socket.add(pupil);
      this.headGroup.add(socket);
    }
  }

  addNostrils(x, y, z, color = 0x020912, r = 0.016) {
    const nGeo = this.track(new THREE.SphereGeometry(r, 6, 6));
    const nMat = this.track(new THREE.MeshBasicMaterial({ color }));
    for (const side of [-1, 1]) {
      const n = new THREE.Mesh(nGeo, nMat);
      n.scale.set(0.65, 0.7, 1.35);
      n.position.set(side * x, y, z);
      this.headGroup.add(n);
    }
  }

  makeBellyScutes(palette, rows = 14, ridgeAlpha = 0.24) {
    const [darkCol, midCol, lightCol, glowCol] = palette;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');

    const bc = document.createElement('canvas');
    bc.width = 256;
    bc.height = 256;
    const bctx = bc.getContext('2d');

    ctx.fillStyle = darkCol;
    ctx.fillRect(0, 0, 256, 256);
    bctx.fillStyle = '#141414';
    bctx.fillRect(0, 0, 256, 256);

    const sh = 256 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * sh;
      const g = ctx.createLinearGradient(0, y, 0, y + sh);
      g.addColorStop(0, midCol);
      g.addColorStop(0.5, lightCol);
      g.addColorStop(0.92, midCol);
      g.addColorStop(1, darkCol);
      ctx.fillStyle = g;
      ctx.fillRect(0, y + 1, 256, sh - 2);

      ctx.fillStyle = glowCol;
      ctx.globalAlpha = ridgeAlpha;
      ctx.fillRect(0, y + sh - 2, 256, 1.6);
      ctx.globalAlpha = 1;

      const bg = bctx.createLinearGradient(0, y, 0, y + sh);
      bg.addColorStop(0, '#707070');
      bg.addColorStop(0.5, '#f2f2f2');
      bg.addColorStop(0.92, '#9e9e9e');
      bg.addColorStop(1, '#101010');
      bctx.fillStyle = bg;
      bctx.fillRect(0, y + 1, 256, sh - 2);
    }

    const map = this.trackTex(new THREE.CanvasTexture(c));
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.colorSpace = THREE.SRGBColorSpace;
    map.repeat.set(1, 1.8);

    const bumpMap = this.trackTex(new THREE.CanvasTexture(bc));
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(1, 1.8);

    return { map, bumpMap };
  }

  computeActiveBounds(outBox = new THREE.Box3()) {
    outBox.makeEmpty();
    this.group.updateMatrixWorld(true);

    if (this.buffers && this._activeVertCount > 0) {
      const pos = this.buffers.positions;
      const limit = this._activeVertCount * 3;
      for (let i = 0; i < limit; i += 6) {
        this._tmpPt.set(pos[i], pos[i + 1], pos[i + 2]).applyMatrix4(this.group.matrixWorld);
        outBox.expandByPoint(this._tmpPt);
      }
    }

    const skip = this.buffers
      ? new Set([this.buffers.dorsalMesh, this.buffers.bellyMesh, this.buffers.veinMesh])
      : null;

    const visit = (obj) => {
      if (!obj.visible) return;
      if (skip && skip.has(obj)) return;
      if (obj.isMesh && obj.geometry) {
        if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
        if (obj.geometry.boundingBox) {
          this._tmpBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
          outBox.union(this._tmpBox);
        }
      }
      for (let i = 0; i < obj.children.length; i++) {
        visit(obj.children[i]);
      }
    };
    visit(this.group);

    if (outBox.isEmpty()) {
      outBox.set(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 1, 1));
    }
    return outBox;
  }

  applyCustomization(customization) {
    // Subclasses implement
  }

  disposeTextures() {
    for (const tex of this.textures) {
      if (tex && typeof tex.dispose === 'function') tex.dispose();
    }
    this.textures = [];
  }

  dispose() {
    this.disposeTextures();
    for (const d of this.disposables) {
      if (d && typeof d.dispose === 'function') d.dispose();
    }
    this.disposables = [];
    if (this.tailAssembly && typeof this.tailAssembly.dispose === 'function') {
      this.tailAssembly.dispose();
    }
  }
}
