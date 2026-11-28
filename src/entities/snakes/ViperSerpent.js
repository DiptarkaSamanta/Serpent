import * as THREE from 'three';
import { BaseSerpent } from './BaseSerpent.js';

/**
 * TYPE 2: VIPER SERPENT
 * - Broad triangular viper skull (headW ~1.25x torso dia), angry brow sockets, nostril + heat pits,
 *   vaulted open mouth cavity, U-jaw & curved anterior venom fangs
 * - Heavy muscular neck & body with keeled overlapping scales, diamond dorsal markings & ventral plates
 * - 100% continuous body-to-muscular-conical-tail mesh (zero separate tail cone)
 */
export class ViperSerpent extends BaseSerpent {
  constructor(customization) {
    super('viper');
    this.customization = customization;
    this.strikeOffset = 0;

    this.buildMaterials(customization);
    this.buildHead(customization);
    this.buffers = this.createOrganicBuffers(
      this.materials.dorsalSkin,
      this.materials.bellyScutes,
      this.materials.innerVeins
    );
  }

  makeViperTextures(skin) {
    const palette = skin.scalePalette || ['#021024', '#084b8a', '#00c8ff', '#9cf5ff'];
    const [darkCol, midCol, lightCol, glowCol] = palette;

    const size = 512;
    const cCan = document.createElement('canvas');
    cCan.width = size;
    cCan.height = size;
    const cctx = cCan.getContext('2d');

    const bCan = document.createElement('canvas');
    bCan.width = size;
    bCan.height = size;
    const bctx = bCan.getContext('2d');

    const eCan = document.createElement('canvas');
    eCan.width = size;
    eCan.height = size;
    const ectx = eCan.getContext('2d');

    cctx.fillStyle = darkCol;
    cctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#0c0c0c';
    bctx.fillRect(0, 0, size, size);
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, size, size);

    // Heavy overlapping keeled diamond scales (20 cols x 24 rows)
    const cols = 20;
    const rows = 24;
    const w = size / cols;
    const h = size / rows;

    for (let r = -1; r <= rows + 1; r++) {
      const ox = (r % 2) * (w * 0.5);
      for (let c = -1; c <= cols + 1; c++) {
        const cx = c * w + ox;
        const cy = r * h;
        const hash = Math.sin(c * 57.3 + r * 149.1) * 43758.5453;
        const jitter = hash - Math.floor(hash);

        const trace = (ctx) => {
          ctx.beginPath();
          ctx.moveTo(cx, cy - h * 0.68);
          ctx.lineTo(cx + w * 0.52, cy);
          ctx.lineTo(cx, cy + h * 0.72);
          ctx.lineTo(cx - w * 0.52, cy);
          ctx.closePath();
        };

        trace(cctx);
        const cg = cctx.createLinearGradient(cx - w * 0.42, cy, cx + w * 0.42, cy);
        cg.addColorStop(0, darkCol);
        cg.addColorStop(0.42, midCol);
        cg.addColorStop(0.5, lightCol);
        cg.addColorStop(0.58, midCol);
        cg.addColorStop(1, darkCol);
        cctx.fillStyle = cg;
        cctx.fill();
        cctx.lineWidth = 1.4;
        cctx.strokeStyle = 'rgba(0, 4, 10, 0.92)';
        cctx.stroke();

        trace(bctx);
        const bg = bctx.createLinearGradient(cx - w * 0.4, cy, cx + w * 0.4, cy);
        bg.addColorStop(0, '#181818');
        bg.addColorStop(0.44, '#888888');
        bg.addColorStop(0.5, '#ffffff');
        bg.addColorStop(0.56, '#888888');
        bg.addColorStop(1, '#181818');
        bctx.fillStyle = bg;
        bctx.fill();
        bctx.strokeStyle = '#050505';
        bctx.stroke();

        if (jitter > 0.72) {
          trace(ectx);
          ectx.strokeStyle = glowCol;
          ectx.lineWidth = 1.1;
          ectx.globalAlpha = jitter > 0.9 ? 0.55 : 0.25;
          ectx.stroke();
          ectx.globalAlpha = 1;
        }
      }
    }

    // Distinct Viper diamond markings down spine crest (u = 0.25 -> theta = PI/2)
    const dX = size * 0.25;
    for (let d = 0; d < 4; d++) {
      const dy = (d + 0.5) * (size / 4);
      const drawDiamond = (ctx, rx, ry) => {
        ctx.beginPath();
        ctx.moveTo(dX, dy - ry);
        ctx.lineTo(dX + rx, dy);
        ctx.lineTo(dX, dy + ry);
        ctx.lineTo(dX - rx, dy);
        ctx.closePath();
      };
      drawDiamond(cctx, 34, 42);
      cctx.fillStyle = 'rgba(2, 10, 22, 0.85)';
      cctx.fill();
      cctx.lineWidth = 2.4;
      cctx.strokeStyle = glowCol;
      cctx.stroke();

      drawDiamond(ectx, 34, 42);
      ectx.lineWidth = 2.0;
      ectx.strokeStyle = glowCol;
      ectx.globalAlpha = 0.68;
      ectx.stroke();
      ectx.globalAlpha = 1;
    }

    const wrap = (tex, srgb = false) => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(1.2, 1.2);
      if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
      return this.trackTex(tex);
    };

    const belly = this.makeBellyScutes(palette, 16, 0.24);
    return {
      dorsalMap: wrap(new THREE.CanvasTexture(cCan), true),
      dorsalBump: wrap(new THREE.CanvasTexture(bCan), false),
      dorsalEmissive: wrap(new THREE.CanvasTexture(eCan), true),
      bellyMap: belly.map,
      bellyBump: belly.bumpMap
    };
  }

  buildMaterials(customization) {
    const skin = this.getSkinPalette(customization);
    const glow = customization.glowIntensity || 1.0;
    const tex = this.makeViperTextures(skin);

    const dorsalSkin = this.track(
      new THREE.MeshPhysicalMaterial({
        color: skin.bodyColor,
        map: tex.dorsalMap,
        bumpMap: tex.dorsalBump,
        bumpScale: 0.25,
        emissive: skin.coreColor,
        emissiveMap: tex.dorsalEmissive,
        emissiveIntensity: 0.34 * glow,
        transparent: true,
        opacity: 0.96,
        roughness: 0.42,
        metalness: 0.2,
        clearcoat: 0.35,
        clearcoatRoughness: 0.34,
        envMapIntensity: 0.72
      })
    );

    const bellyScutes = this.track(
      new THREE.MeshStandardMaterial({
        color: skin.bodyColor,
        map: tex.bellyMap,
        bumpMap: tex.bellyBump,
        bumpScale: 0.12,
        emissive: skin.emissive,
        emissiveIntensity: 0.14 * glow,
        roughness: 0.42,
        metalness: 0.2,
        envMapIntensity: 0.65
      })
    );

    const innerVeins = this.track(
      new THREE.MeshBasicMaterial({
        color: skin.coreColor,
        transparent: true,
        opacity: 0.18
      })
    );

    const eye = this.track(new THREE.MeshBasicMaterial({ color: skin.eyeColor }));
    const mouth = this.track(new THREE.MeshBasicMaterial({ color: skin.mouthColor }));
    const darkBuccal = this.track(new THREE.MeshBasicMaterial({ color: 0x041221 }));
    const fangMat = this.track(new THREE.MeshBasicMaterial({ color: 0xe6ffff }));
    const pupil = this.track(new THREE.MeshBasicMaterial({ color: 0x030c12 }));

    this.materials = {
      dorsalSkin,
      bellyScutes,
      innerVeins,
      eye,
      mouth,
      darkBuccal,
      fangMat,
      pupil
    };
  }

  /**
   * Sculpted Triangular Viper Skull (length 1.00, flared rear glands rx=0.34 -> 0.68 width, deep eye sockets + vaulted palate)
   */
  createViperSkullGeometry() {
    const zSteps = 22;
    const uSteps = 28;
    const pos = [];
    const uvs = [];
    const idx = [];

    for (let zi = 0; zi <= zSteps; zi++) {
      const t = zi / zSteps;
      const z = -0.34 + t * 1.0;

      let rx;
      if (t < 0.26) {
        rx = 0.22 + Math.sin((t / 0.26) * (Math.PI / 2)) * 0.125; // flares cleanly to 0.345 (~0.69 triangular cheeks)
      } else {
        const k = (t - 0.26) / 0.74;
        rx = 0.345 * Math.pow(Math.max(0, 1 - k * 0.8), 0.92);
      }

      const ryTop =
        t < 0.28
          ? 0.14 + (t / 0.28) * 0.045
          : 0.185 * (1 - Math.pow((t - 0.28) / 0.72, 1.38) * 0.56);
      const ryBot = t < 0.28 ? 0.098 : 0.062;
      const browEnv = Math.exp(-Math.pow((t - 0.5) / 0.14, 2));

      for (let ui = 0; ui <= uSteps; ui++) {
        const u = ui / uSteps;
        const theta = u * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        let x = cosT * rx;
        let y;
        if (sinT >= 0) {
          const baseY = Math.pow(sinT, 0.78) * ryTop;
          const ridge = browEnv * Math.exp(-Math.pow((Math.abs(cosT) - 0.6) / 0.2, 2)) * 0.065;
          const crownDip = browEnv * Math.exp(-Math.pow(cosT / 0.24, 2)) * 0.025;
          y = baseY + ridge - crownDip;
        } else {
          if (t < 0.28) {
            y = sinT * ryBot;
          } else {
            const edgeLip = Math.pow(Math.abs(cosT), 2.1);
            const palate = (1 - edgeLip) * 0.045 * Math.min(1, (t - 0.28) / 0.22);
            y = sinT * ryBot * (0.22 + 0.78 * edgeLip) + palate;
          }
        }

        if (Math.abs(cosT) > 0.66 && Math.abs(sinT) < 0.65) {
          x -= Math.sign(cosT) * browEnv * 0.036 * (1 - Math.abs(sinT) / 0.65);
        }

        if (t > 0.94) {
          const cap = Math.sqrt(Math.max(0, (1 - t) / 0.06));
          x *= 0.28 + 0.72 * cap;
          y *= 0.36 + 0.64 * cap;
        }
        pos.push(x, y + 0.028, z);
        uvs.push(u, t * 0.9);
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

  buildHead(customization) {
    while (this.headGroup.children.length > 0) {
      this.headGroup.remove(this.headGroup.children[0]);
    }

    const cranium = new THREE.Mesh(this.createViperSkullGeometry(), this.materials.dorsalSkin);
    cranium.castShadow = true;
    this.headGroup.add(cranium);

    this.buildEyes(
      customization.eyeStyle || 'twin_core',
      this.materials.eye,
      this.materials.pupil,
      { x: 0.23, y: 0.1, z: 0.2, r: 0.052, yaw: 0.44 }
    );
    // Anterior nostrils + anterior heat-sensing loreal facial pits!
    this.addNostrils(0.078, 0.084, 0.56, 0x01070f, 0.015);
    this.addNostrils(0.118, 0.068, 0.42, 0x041524, 0.017);

    // Sculpted U-shaped mandible tucked cleanly with dark mouth palate & delicate forked tongue + fangs
    this.jawGroup = new THREE.Group();
    this.jawGroup.position.set(0, -0.004, -0.08);
    const jawGeo = this.createAnatomicalJawGeometry({
      length: 0.72,
      rearHalfW: 0.26,
      thickness: 0.056,
      tipHalfW: 0.082
    });
    const jaw = new THREE.Mesh(jawGeo, this.materials.dorsalSkin);

    const palate = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.14, 0.01, 0.34)),
      this.materials.darkBuccal
    );
    palate.position.set(0, 0.01, 0.34);

    const tongue = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.004, 0.006, 0.15, 6)),
      this.materials.mouth
    );
    tongue.rotation.x = Math.PI / 2;
    tongue.position.set(0, 0.004, 0.66);

    const forkGeo = this.track(new THREE.CylinderGeometry(0.002, 0.004, 0.06, 5));
    const forkL = new THREE.Mesh(forkGeo, this.materials.mouth);
    forkL.rotation.set(Math.PI / 2, 0, -0.38);
    forkL.position.set(0.011, 0.004, 0.745);
    const forkR = new THREE.Mesh(forkGeo, this.materials.mouth);
    forkR.rotation.set(Math.PI / 2, 0, 0.38);
    forkR.position.set(-0.011, 0.004, 0.745);

    this.jawGroup.add(jaw, palate, tongue, forkL, forkR);

    const lowerFangGeo = this.track(new THREE.ConeGeometry(0.012, 0.065, 5));
    for (const side of [-1, 1]) {
      const lf = new THREE.Mesh(lowerFangGeo, this.materials.fangMat);
      lf.position.set(side * 0.075, 0.025, 0.56);
      this.jawGroup.add(lf);
    }

    this.headGroup.add(this.jawGroup);

    const upperFangGeo = this.track(new THREE.ConeGeometry(0.018, 0.11, 6));
    for (const side of [-1, 1]) {
      const uf = new THREE.Mesh(upperFangGeo, this.materials.fangMat);
      uf.rotation.x = Math.PI + 0.16;
      uf.position.set(side * 0.09, -0.016, 0.52);
      this.headGroup.add(uf);
    }
  }

  applyCustomization(customization) {
    this.customization = customization;
    const skin = this.getSkinPalette(customization);
    const glow = customization.glowIntensity || 1.0;

    this.disposeTextures();
    const tex = this.makeViperTextures(skin);
    this.materials.dorsalSkin.color.setHex(skin.bodyColor);
    this.materials.dorsalSkin.map = tex.dorsalMap;
    this.materials.dorsalSkin.bumpMap = tex.dorsalBump;
    this.materials.dorsalSkin.emissive.setHex(skin.coreColor);
    this.materials.dorsalSkin.emissiveMap = tex.dorsalEmissive;
    this.materials.dorsalSkin.emissiveIntensity = 0.34 * glow;
    this.materials.dorsalSkin.needsUpdate = true;

    this.materials.bellyScutes.color.setHex(skin.bodyColor);
    this.materials.bellyScutes.map = tex.bellyMap;
    this.materials.bellyScutes.bumpMap = tex.bellyBump;
    this.materials.bellyScutes.emissive.setHex(skin.emissive);
    this.materials.bellyScutes.needsUpdate = true;

    this.materials.innerVeins.color.setHex(skin.coreColor);
    this.materials.eye.color.setHex(skin.eyeColor);
    this.materials.mouth.color.setHex(skin.mouthColor);

    this.buildHead(customization);
  }

  getRadiusProfile(t, distBehind, segCount, time, eatPulse, props) {
    // Viper profile: muscular neck -> consistent powerful mid-body -> rear body -> muscular tail base -> smooth conical tip
    const neckR = 0.22 * props.neckThickness;
    const bodyR = 0.26 * props.bodyThickness;
    const tailFraction = THREE.MathUtils.clamp(0.24 * props.tailLength, 0.18, 0.34);
    const tailBaseStart = 1 - tailFraction;
    const rearBodyStart = tailBaseStart - 0.16;

    let rx;
    let ry;

    if (t < 0.12) {
      const k = t / 0.12;
      rx = THREE.MathUtils.lerp(0.22 * props.headWidth, bodyR * 0.94, k);
      ry = THREE.MathUtils.lerp(0.14 * props.headSize, bodyR * 0.82, k);
    } else if (t < rearBodyStart) {
      const m = (t - 0.12) / Math.max(0.01, rearBodyStart - 0.12);
      rx = THREE.MathUtils.lerp(neckR, bodyR, Math.min(1, m * 2.0)) * (0.98 + Math.sin(m * Math.PI) * 0.04);
      ry = rx * 0.84;
    } else if (t < tailBaseStart) {
      // Rear body gradual pre-taper
      const k = (t - rearBodyStart) / Math.max(0.01, tailBaseStart - rearBodyStart);
      rx = bodyR * (0.98 - k * 0.22);
      ry = rx * 0.84;
    } else {
      // Thick muscular tail base -> gradual natural narrowing to 0.012 tip inside continuous spline mesh!
      const k = Math.min(1, Math.max(0, (t - tailBaseStart) / Math.max(0.01, 1 - tailBaseStart)));
      const startR = bodyR * 0.76;
      rx = Math.max(0.012, startR * Math.pow(Math.max(0, 1 - k * 0.94), 1.4));
      ry = rx * 0.86;
    }

    const contraction = 1 + 0.04 * Math.sin(t * segCount * 2.1 - time * 6.0) * (1 - t * 0.45);
    const bulge = eatPulse > 0 ? Math.exp(-Math.pow((t - (1 - eatPulse)) / 0.14, 2)) * 0.2 : 0;
    const mScale = contraction + bulge;
    return { rx: rx * mScale, ry: ry * mScale };
  }

  update({ snake, stepProgress, time, dt, eatPulse, threatLevel = 0, isCloaked = false }) {
    if (this.actionPulse > 0) this.actionPulse = Math.max(0, this.actionPulse - dt * 1.4);
    const total = snake.cells.length;
    const baseScale = this.customization.segmentScale || 1.0;
    const props = this.getProportions(this.customization);

    this.materials.dorsalSkin.opacity = isCloaked ? 0.28 : 0.96;
    this.materials.innerVeins.opacity = isCloaked ? 0.08 : 0.18;

    const strikeTrigger = Math.max(eatPulse > 0.7 ? (eatPulse - 0.7) * 3.3 : 0, this.actionPulse);
    this.strikeOffset += (strikeTrigger * 0.26 - this.strikeOffset) * Math.min(1, dt * 16);

    snake.evaluateSpline(stepProgress, this._center, this._tan);
    const jawOpen = 0.02 + Math.max(strikeTrigger, threatLevel * 0.35) * 0.18;
    const headY = (0.25 + jawOpen * 0.36 + Math.sin(time * 4.5) * 0.015 + threatLevel * 0.055) * props.headSize;
    this.headGroup.position.set(
      this._center.x + this._tan.x * this.strikeOffset,
      headY,
      this._center.z + this._tan.z * this.strikeOffset
    );
    this._lookTarget.set(
      this.headGroup.position.x + this._tan.x,
      headY,
      this.headGroup.position.z + this._tan.z
    );
    this.headGroup.lookAt(this._lookTarget);
    this.headGroup.scale.set(
      baseScale * props.headWidth,
      baseScale * props.headSize,
      baseScale * props.headSize
    );

    if (this.jawGroup) {
      this.jawGroup.rotation.x = jawOpen;
    }

    const bodyLenScale = props.bodyLength * 0.92 * (0.86 + 0.14 * props.tailLength);
    const sSpan = Math.max(1.8, (total - 0.45) * snake.spacingRatio * bodyLenScale);

    this.loftOrganicBody({
      snake,
      stepProgress,
      time,
      eatPulse,
      baseScale,
      props,
      headSocketLocal: new THREE.Vector3(0, 0.025, -0.22),
      headSocketRx: 0.22 * props.headWidth * baseScale,
      headSocketRy: 0.14 * props.headSize * baseScale,
      neckBlendT: 0.14,
      baseNeckArcY: 0.04,
      neckLift: Math.max(0, headY - 0.16),
      neckArcSpan: 0.95 * props.headSize,
      uvFreq: 2.2,
      sSpan,
      sStartOffset: 0.15,
      bellyFlatness: 0.54,
      dorsalKeel: 0.14,
      veinRatio: 0.3,
      getProfile: (t, distBehind) =>
        this.getRadiusProfile(t, distBehind, total, time, eatPulse, props),
      getLateralWave: (t) => {
        const neckLock = Math.min(1, t / 0.14);
        const tailLag = t > 0.72 ? (t - 0.72) * 1.8 : 0;
        return Math.sin(t * total * 1.5 - time * 6.2 - tailLag) * 0.12 * baseScale * neckLock;
      }
    });
  }
}
