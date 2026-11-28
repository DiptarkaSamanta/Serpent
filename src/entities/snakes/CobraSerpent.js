import * as THREE from 'three';
import { BaseSerpent } from './BaseSerpent.js';

/**
 * TYPE 1: COBRA SERPENT
 * - Anatomical sculpted Cobra skull: flat parietal crown, brow overhangs with recessed sockets,
 *   distinct blunt-rounded snout, twin nostrils, vaulted buccal mouth cavity, U-shaped jaw & dual fangs
 * - TRUE biological Cobra Hood formed inside continuous mesh: muscular central neck/throat column flanked
 *   by two curved expanding/contracting lateral hood lobes with subtle internal rib undulations
 * - Seamless 100% continuous body-to-whip-tail mesh (zero separate tail cone)
 */
export class CobraSerpent extends BaseSerpent {
  constructor(customization) {
    super('cobra');
    this.customization = customization;
    this.hoodExpand = 0.75;

    this.buildMaterials(customization);
    this.buildHead(customization);
    this.buffers = this.createOrganicBuffers(
      this.materials.dorsalSkin,
      this.materials.bellyScutes,
      this.materials.innerVeins
    );
  }

  makeCobraTextures(skin) {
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
    bctx.fillStyle = '#121212';
    bctx.fillRect(0, 0, size, size);
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, size, size);

    // Hundreds of crisp overlapping diamond/oval cobra scales (28 cols x 34 rows)
    const cols = 28;
    const rows = 34;
    const w = size / cols;
    const h = size / rows;

    for (let r = -1; r <= rows + 1; r++) {
      const ox = (r % 2) * (w * 0.5);
      for (let c = -1; c <= cols + 1; c++) {
        const cx = c * w + ox;
        const cy = r * h;
        const hash = Math.sin(c * 91.7 + r * 213.3) * 43758.5453;
        const jitter = hash - Math.floor(hash);

        const trace = (ctx) => {
          ctx.beginPath();
          ctx.ellipse(cx, cy, w * 0.54, h * 0.65, 0, 0, Math.PI * 2);
        };

        trace(cctx);
        const cg = cctx.createRadialGradient(cx, cy - h * 0.14, 0.8, cx, cy, w * 0.72);
        cg.addColorStop(0, jitter > 0.76 ? glowCol : lightCol);
        cg.addColorStop(0.54, midCol);
        cg.addColorStop(1, darkCol);
        cctx.fillStyle = cg;
        cctx.fill();
        cctx.lineWidth = 1.0;
        cctx.strokeStyle = 'rgba(0, 5, 14, 0.88)';
        cctx.stroke();

        trace(bctx);
        const bg = bctx.createRadialGradient(cx, cy - h * 0.12, 0.8, cx, cy, w * 0.7);
        bg.addColorStop(0, '#f8f8f8');
        bg.addColorStop(0.62, '#828282');
        bg.addColorStop(1, '#101010');
        bctx.fillStyle = bg;
        bctx.fill();

        if (jitter > 0.74) {
          trace(ectx);
          ectx.strokeStyle = glowCol;
          ectx.lineWidth = 0.95;
          ectx.globalAlpha = jitter > 0.9 ? 0.52 : 0.24;
          ectx.stroke();
          ectx.globalAlpha = 1;
        }
      }
    }

    const wrap = (tex, srgb = false) => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(1.3, 1.3);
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
    const tex = this.makeCobraTextures(skin);

    const dorsalSkin = this.track(
      new THREE.MeshPhysicalMaterial({
        color: skin.bodyColor,
        map: tex.dorsalMap,
        bumpMap: tex.dorsalBump,
        bumpScale: 0.2,
        emissive: skin.coreColor,
        emissiveMap: tex.dorsalEmissive,
        emissiveIntensity: 0.34 * glow,
        transparent: true,
        opacity: 0.96,
        roughness: 0.24,
        metalness: 0.18,
        clearcoat: 0.78,
        clearcoatRoughness: 0.14,
        envMapIntensity: 1.02
      })
    );

    const bellyScutes = this.track(
      new THREE.MeshStandardMaterial({
        color: skin.bodyColor,
        map: tex.bellyMap,
        bumpMap: tex.bellyBump,
        bumpScale: 0.12,
        emissive: skin.emissive,
        emissiveIntensity: 0.2 * glow,
        roughness: 0.3,
        metalness: 0.2,
        envMapIntensity: 0.85
      })
    );

    const innerVeins = this.track(
      new THREE.MeshBasicMaterial({
        color: skin.coreColor,
        transparent: true,
        opacity: 0.2
      })
    );

    const eye = this.track(new THREE.MeshBasicMaterial({ color: skin.eyeColor }));
    const mouth = this.track(new THREE.MeshBasicMaterial({ color: skin.mouthColor }));
    const darkMouth = this.track(new THREE.MeshBasicMaterial({ color: 0x041322 }));
    const fangMat = this.track(new THREE.MeshBasicMaterial({ color: 0xe6ffff }));
    const pupil = this.track(new THREE.MeshBasicMaterial({ color: 0x030e17 }));

    this.materials = {
      dorsalSkin,
      bellyScutes,
      innerVeins,
      eye,
      mouth,
      darkMouth,
      fangMat,
      pupil
    };
  }

  /**
   * Anatomically accurate King Cobra Skull (length 1.00, rear collar -0.34 to snout +0.66):
   * - Flat slightly furrowed parietal crown shield
   * - Flared rear jaw cheeks behind eyes (~0.62 total width) tapering to distinct blunt-rounded snout
   * - Deep concave eye sockets nestled under proud supraorbital brow shields
   * - Vaulted hollow upper buccal mouth roof & lip margin (not a solid egg!)
   */
  createCobraSkullGeometry() {
    const zSteps = 22;
    const uSteps = 28;
    const pos = [];
    const uvs = [];
    const idx = [];

    for (let zi = 0; zi <= zSteps; zi++) {
      const t = zi / zSteps;
      const z = -0.34 + t * 1.0;

      // Contour: cervical socket rx=0.165 -> rear jaw cheek flare 0.31 -> orbital waist 0.23 -> broad snout 0.145
      let rx;
      if (t < 0.26) {
        rx = 0.165 + Math.sin((t / 0.26) * (Math.PI / 2)) * 0.145; // 0.165 -> 0.31 (0.62 wide behind eyes)
      } else if (t < 0.62) {
        const k = (t - 0.26) / 0.36;
        rx = 0.31 - Math.sin(k * Math.PI * 0.5) * 0.085; // narrows slightly through eye sockets to 0.225
      } else {
        const k = (t - 0.62) / 0.38;
        rx = 0.225 * (1 - Math.pow(k, 1.35) * 0.52); // blunt-rounded Cobra muzzle
      }

      // Flattened Cobra cranial crown profile sloping softly down at rostrum
      const ryTop =
        t < 0.3
          ? 0.125 + Math.sin((t / 0.3) * (Math.PI / 2)) * 0.032
          : 0.157 * (1 - Math.pow((t - 0.3) / 0.7, 1.65) * 0.42);
      const ryBot = t < 0.3 ? 0.085 : 0.055;

      const eyeZone = Math.exp(-Math.pow((t - 0.55) / 0.12, 2));
      const cheekZone = Math.exp(-Math.pow((t - 0.28) / 0.14, 2));

      for (let ui = 0; ui <= uSteps; ui++) {
        const u = ui / uSteps;
        const theta = u * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        let x = cosT * rx;
        let y;

        if (sinT >= 0) {
          // Broad flattened dorsal parietal table + subtle central cranial furrow
          const flatCrown = Math.pow(sinT, 0.72) * ryTop;
          const centerFurrow = Math.exp(-Math.pow(cosT / 0.22, 2)) * 0.015 * (1 - t * 0.5);
          // Distinct supraorbital brow ridge arching outward over eye socket
          const browShield =
            eyeZone * Math.exp(-Math.pow((Math.abs(cosT) - 0.72) / 0.22, 2)) * 0.042;
          y = flatCrown - centerFurrow + browShield;
        } else {
          if (t < 0.28) {
            y = sinT * ryBot;
          } else {
            // Lateral upper jaw lip rim drops down while central interior palate vaults up (+mouth opening!)
            const edgeLip = Math.pow(Math.abs(cosT), 2.2);
            const palateRoof = (1 - edgeLip) * 0.042 * Math.min(1, (t - 0.28) / 0.22);
            y = sinT * ryBot * (0.25 + 0.75 * edgeLip) + palateRoof;
          }
        }

        // Deep lateral eye socket recess immediately beneath brow shield
        if (Math.abs(cosT) > 0.68 && Math.abs(sinT) < 0.65) {
          x -= Math.sign(cosT) * eyeZone * 0.038 * (1 - Math.abs(sinT) / 0.65);
        }

        // Temporal cheek fullness at jaw articulation
        if (Math.abs(cosT) > 0.6) {
          y += cheekZone * (1 - Math.abs(sinT)) * 0.014;
        }

        if (t > 0.93) {
          const cap = Math.sqrt(Math.max(0, (1 - t) / 0.07));
          x *= 0.35 + 0.65 * cap;
          y *= 0.4 + 0.6 * cap;
        }

        pos.push(x, y + 0.025, z);
        uvs.push(u, t * 0.85);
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

    const cranium = new THREE.Mesh(this.createCobraSkullGeometry(), this.materials.dorsalSkin);
    cranium.castShadow = true;
    this.headGroup.add(cranium);

    // Eyes nestled squarely inside sculpted orbital sockets under brow ridges
    this.buildEyes(
      customization.eyeStyle || 'twin_core',
      this.materials.eye,
      this.materials.pupil,
      { x: 0.215, y: 0.082, z: 0.22, r: 0.048, yaw: 0.36 }
    );

    // Distinct twin Cobra anterior nostril pits on blunted snout
    this.addNostrils(0.068, 0.068, 0.56, 0x01070f, 0.015);

    // Sculpted anatomical U-shaped lower mandible tucked flush into rear cheeks + dark mouth floor + forked tongue
    this.jawGroup = new THREE.Group();
    this.jawGroup.position.set(0, -0.002, -0.08);
    const jawGeo = this.createAnatomicalJawGeometry({
      length: 0.72,
      rearHalfW: 0.25,
      thickness: 0.052,
      tipHalfW: 0.09
    });
    const jaw = new THREE.Mesh(jawGeo, this.materials.dorsalSkin);

    const palate = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.14, 0.01, 0.34)),
      this.materials.darkMouth
    );
    palate.position.set(0, 0.01, 0.35);

    const tongueBase = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.004, 0.006, 0.16, 6)),
      this.materials.mouth
    );
    tongueBase.rotation.x = Math.PI / 2;
    tongueBase.position.set(0, 0.004, 0.66);

    const forkGeo = this.track(new THREE.CylinderGeometry(0.002, 0.004, 0.065, 5));
    const forkL = new THREE.Mesh(forkGeo, this.materials.mouth);
    forkL.rotation.set(Math.PI / 2, 0, -0.38);
    forkL.position.set(0.012, 0.004, 0.755);
    const forkR = new THREE.Mesh(forkGeo, this.materials.mouth);
    forkR.rotation.set(Math.PI / 2, 0, 0.38);
    forkR.position.set(-0.012, 0.004, 0.755);

    this.jawGroup.add(jaw, palate, tongueBase, forkL, forkR);
    this.headGroup.add(this.jawGroup);

    // Two small curved anterior venom fangs inside upper palate margin
    const fangGeo = this.track(new THREE.ConeGeometry(0.013, 0.072, 6));
    for (const side of [-1, 1]) {
      const f = new THREE.Mesh(fangGeo, this.materials.fangMat);
      f.rotation.x = Math.PI + 0.14;
      f.position.set(side * 0.07, -0.014, 0.52);
      this.headGroup.add(f);
    }
  }

  applyCustomization(customization) {
    this.customization = customization;
    const skin = this.getSkinPalette(customization);
    const glow = customization.glowIntensity || 1.0;

    this.disposeTextures();
    const tex = this.makeCobraTextures(skin);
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

  /**
   * Computes biological Cobra hood envelope factor [0..1] along cervical spine behind skull
   */
  getHoodWeight(distBehind, sSpan, props) {
    const hoodStart = 0.02 * props.headSize;
    const hoodEnd = Math.min(sSpan * 0.54, 1.65 * (0.7 + 0.3 * props.cobraHoodSize));
    if (distBehind <= hoodStart || distBehind >= hoodEnd) return 0;
    const h = (distBehind - hoodStart) / Math.max(0.05, hoodEnd - hoodStart);
    const smoothIn = h < 0.28 ? (h / 0.28) * (h / 0.28) * (3 - 2 * (h / 0.28)) : 1.0;
    const bellOut = Math.pow(Math.sin(h * Math.PI), 1.05) * (1 - 0.24 * h);
    return THREE.MathUtils.clamp(smoothIn * bellOut * 1.15, 0, 1);
  }

  getRadiusProfile(t, distBehind, sSpan, segCount, time, eatPulse, props) {
    const neckR = 0.15 * props.neckThickness;
    const bodyR = 0.205 * props.bodyThickness;

    const tailFraction = THREE.MathUtils.clamp(0.28 * props.tailLength, 0.2, 0.38);
    const tailBaseStart = 1 - tailFraction; // e.g. 0.72
    const rearBodyStart = tailBaseStart - 0.14; // e.g. 0.58

    let rx;
    let ry;

    const hoodEnd = Math.min(sSpan * 0.54, 1.65 * (0.7 + 0.3 * props.cobraHoodSize));
    if (distBehind < 0.08 * props.headSize) {
      const k = distBehind / Math.max(0.01, 0.08 * props.headSize);
      rx = THREE.MathUtils.lerp(0.165 * props.headWidth, neckR, k);
      ry = THREE.MathUtils.lerp(0.125 * props.headSize, neckR * 0.88, k);
    } else if (distBehind < hoodEnd) {
      const h = distBehind / Math.max(0.1, hoodEnd);
      const central = THREE.MathUtils.lerp(neckR, bodyR * 0.92, Math.pow(h, 1.2));
      rx = central;
      ry = central * 0.86;
    } else if (t < rearBodyStart) {
      const hoodT = hoodEnd / Math.max(0.1, sSpan);
      const m = (t - hoodT) / Math.max(0.01, rearBodyStart - hoodT);
      rx = bodyR * (0.94 + Math.sin(m * Math.PI) * 0.06);
      ry = rx * 0.88;
    } else if (t < tailBaseStart) {
      // Rear body: slight progressive narrowing into tail base
      const k = (t - rearBodyStart) / Math.max(0.01, tailBaseStart - rearBodyStart);
      rx = bodyR * (0.94 - k * 0.16);
      ry = rx * 0.88;
    } else {
      // Tail base -> tail middle -> natural slender whip tip (continuous mesh to 0.008!)
      const k = Math.min(1, Math.max(0, (t - tailBaseStart) / Math.max(0.01, 1 - tailBaseStart)));
      const startR = bodyR * 0.78;
      rx = Math.max(0.008, startR * Math.pow(Math.max(0, 1 - k * 0.96), 1.65));
      ry = rx * 0.9;
    }

    const wave = 1 + 0.028 * Math.sin(t * segCount * 2.0 - time * 6.5);
    const bulge = eatPulse > 0 ? Math.exp(-Math.pow((t - (1 - eatPulse)) / 0.12, 2)) * 0.16 : 0;
    const mScale = wave + bulge;
    return { rx: rx * mScale, ry: ry * mScale };
  }

  update({ snake, stepProgress, time, dt, eatPulse, threatLevel = 0, isIdle = false, isCloaked = false }) {
    if (this.actionPulse > 0) this.actionPulse = Math.max(0, this.actionPulse - dt * 0.75);
    const total = snake.cells.length;
    const baseScale = this.customization.segmentScale || 1.0;
    const props = this.getProportions(this.customization);

    this.materials.dorsalSkin.opacity = isCloaked ? 0.28 : 0.96;
    this.materials.innerVeins.opacity = isCloaked ? 0.08 : 0.2;

    const targetExpand =
      Math.max(threatLevel, this.actionPulse) > 0.2 || isIdle
        ? Math.min(1.0, 0.7 + Math.max(threatLevel, this.actionPulse) * 0.3 + (isIdle ? 0.18 : 0))
        : 0.24 + 0.06 * Math.sin(time * 2.5);
    this.hoodExpand += (targetExpand - this.hoodExpand) * Math.min(1, dt * 6.0);

    const neckElevation =
      ((isIdle ? 0.36 : 0.16) + Math.max(threatLevel, this.actionPulse) * 0.26) * props.headSize;

    snake.evaluateSpline(stepProgress, this._center, this._tan);
    this._right.set(this._tan.z, 0, -this._tan.x).normalize();
    const neckSway = Math.sin(time * 2.9) * (isIdle ? 0.07 : 0.025) * baseScale;

    const headY = 0.28 + neckElevation + Math.sin(time * 3.6) * 0.022;
    this.headGroup.position.set(
      this._center.x + this._right.x * neckSway,
      headY,
      this._center.z + this._right.z * neckSway
    );
    this._lookTarget.set(
      this.headGroup.position.x + this._tan.x,
      headY - 0.06 * neckElevation,
      this.headGroup.position.z + this._tan.z
    );
    this.headGroup.lookAt(this._lookTarget);
    this.headGroup.scale.set(
      baseScale * props.headWidth,
      baseScale * props.headSize,
      baseScale * props.headSize
    );

    if (this.jawGroup) {
      const strike = Math.max(eatPulse > 0.45 ? (eatPulse - 0.45) * 1.8 : 0, this.actionPulse * 0.8);
      this.jawGroup.rotation.x = 0.02 + Math.min(1, strike) * 0.24;
    }

    const bodyLenScale = props.bodyLength * (0.85 + 0.15 * props.tailLength);
    const sSpan = Math.max(2.0, (total - 0.45) * snake.spacingRatio * bodyLenScale);

    // Target hood width: ~1.5-1.8x head width (head half-width 0.31 -> expanded ~0.50 half-width = 1.61x)
    const headBaseHalfW = 0.31 * props.headWidth * baseScale;
    const expandedLobeExtra = headBaseHalfW * (0.35 + 0.85 * this.hoodExpand) * props.cobraHoodSize;

    this.loftOrganicBody({
      snake,
      stepProgress,
      time,
      eatPulse,
      baseScale,
      props,
      headSocketLocal: new THREE.Vector3(0, 0.025, -0.24),
      headSocketRx: 0.165 * props.headWidth * baseScale,
      headSocketRy: 0.125 * props.headSize * baseScale,
      neckBlendT: 0.14,
      baseNeckArcY: 0.04,
      neckLift: Math.max(0, headY - 0.2),
      neckArcSpan: Math.min(sSpan * 0.55, 1.65 * (0.7 + 0.3 * props.cobraHoodSize)),
      uvFreq: 2.4,
      sSpan,
      sStartOffset: 0.15,
      bellyFlatness: 0.6,
      dorsalKeel: 0.04,
      veinRatio: 0.28,
      getProfile: (t, distBehind) =>
        this.getRadiusProfile(t, distBehind, sSpan, total, time, eatPulse, props),
      getLateralWave: (t) => {
        const neckLock = Math.min(1, t / 0.14);
        const swayBlend = (1 - Math.min(1, t / 0.2)) * neckSway;
        const tailWhip = t > 0.72 ? Math.pow((t - 0.72) / 0.28, 1.35) * 0.09 : 0;
        return (
          swayBlend +
          Math.sin(t * total * 1.45 - time * 6.5 - tailWhip * 5.0) *
            (0.11 + tailWhip) *
            baseScale *
            neckLock
        );
      },
      shapeCrossSection: ({ distBehind, cosT, sinT, sx, sy, bellyFlatness, dorsalKeel, out }) => {
        const w = this.getHoodWeight(distBehind, sSpan, props);
        const absCos = Math.abs(cosT);

        // Lateral hood lobes emerge smoothly beside the central muscular neck/throat column
        const lobeZone = Math.max(0, (absCos - 0.22) / 0.78);
        const lobeCurve = Math.pow(lobeZone, 1.15);

        // Preserve central muscular neck/belly column while flattening lateral skin membrane over curved hood ribs
        const membraneThin = 1.0 - w * lobeCurve * 0.72;
        const rimRoll = w * Math.exp(-Math.pow((1 - absCos) / 0.15, 2)) * 0.016 * baseScale;
        const ribRipple = w * lobeZone * Math.sin(distBehind * 24.0) * 0.0085 * baseScale;

        const ventralSpread =
          sinT < 0 ? 1.0 + 0.12 * Math.pow(-sinT, 1.4) : 1.0 - 0.06 * sinT * sinT;
        const keelFactor =
          dorsalKeel > 0 && sinT > 0 ? 1.0 + dorsalKeel * Math.pow(sinT, 3.5) * (1 - w * 0.6) : 1.0;

        out.lx = Math.sign(cosT) * (absCos * sx * ventralSpread + lobeCurve * w * expandedLobeExtra);
        const baseLy =
          sinT >= 0 ? sinT * sy * keelFactor : sinT * sy * (bellyFlatness + (1 - lobeZone) * 0.18 * w);
        // Outer lateral lobes cup gently forward (+lz) and lift slightly dorsally (+ly) like real King Cobra ribs
        out.ly = baseLy * membraneThin + (sinT >= 0 ? rimRoll + ribRipple : -rimRoll - ribRipple) + lobeCurve * w * 0.025 * baseScale;
        out.lz = lobeCurve * w * 0.14 * baseScale;
      }
    });
  }
}
