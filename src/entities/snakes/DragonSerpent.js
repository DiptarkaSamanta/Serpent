import * as THREE from 'three';
import { BaseSerpent } from './BaseSerpent.js';

const MAX_SPINES = 60;

/**
 * TYPE 3: DRAGON SERPENT
 * - Mythic armored dragon skull with socketed curved horns, brow plates, cheek armor, whiskers, teeth & U-jaw
 * - Continuous serpentine hexagonal-scaled armor body & ventral belly scutes
 * - Progressively smaller dorsal crystal spikes deeply rooted into dorsal ridge along spine & tail
 * - 100% integrated crystalline dorsal-ventral tail fin sculpted inside continuous mesh (zero separate cone!)
 */
export class DragonSerpent extends BaseSerpent {
  constructor(customization) {
    super('dragon');
    this.customization = customization;
    this.spines = [];
    this._prevSpinePos = new THREE.Vector3();
    this._spineDir = new THREE.Vector3();

    this.buildMaterials(customization);
    this.buildHead(customization);
    this.buffers = this.createOrganicBuffers(
      this.materials.dorsalSkin,
      this.materials.bellyArmor,
      this.materials.energyChannels
    );
    this.buildSpinePool();
  }

  makeDragonTextures(skin) {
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

    const cols = 14;
    const rows = 16;
    const w = size / cols;
    const h = size / rows;

    for (let r = -1; r <= rows + 1; r++) {
      const ox = (r % 2) * (w * 0.5);
      for (let c = -1; c <= cols + 1; c++) {
        const cx = c * w + ox;
        const cy = r * h;
        const tracePlate = (ctx) => {
          ctx.beginPath();
          ctx.moveTo(cx, cy - h * 0.65);
          ctx.lineTo(cx + w * 0.52, cy - h * 0.16);
          ctx.lineTo(cx + w * 0.42, cy + h * 0.48);
          ctx.lineTo(cx, cy + h * 0.72);
          ctx.lineTo(cx - w * 0.42, cy + h * 0.48);
          ctx.lineTo(cx - w * 0.52, cy - h * 0.16);
          ctx.closePath();
        };

        tracePlate(cctx);
        const cg = cctx.createLinearGradient(cx, cy - h * 0.6, cx, cy + h * 0.7);
        cg.addColorStop(0, darkCol);
        cg.addColorStop(0.5, midCol);
        cg.addColorStop(0.88, lightCol);
        cg.addColorStop(1, darkCol);
        cctx.fillStyle = cg;
        cctx.fill();
        cctx.lineWidth = 1.6;
        cctx.strokeStyle = 'rgba(0, 4, 12, 0.92)';
        cctx.stroke();

        tracePlate(bctx);
        const bg = bctx.createLinearGradient(cx, cy - h * 0.6, cx, cy + h * 0.7);
        bg.addColorStop(0, '#363636');
        bg.addColorStop(0.6, '#d8d8d8');
        bg.addColorStop(0.9, '#ffffff');
        bg.addColorStop(1, '#101010');
        bctx.fillStyle = bg;
        bctx.fill();
        bctx.lineWidth = 1.5;
        bctx.strokeStyle = '#050505';
        bctx.stroke();

        if ((c + r) % 2 === 0) {
          tracePlate(ectx);
          ectx.strokeStyle = glowCol;
          ectx.lineWidth = 1.4;
          ectx.globalAlpha = 0.42;
          ectx.stroke();
          ectx.globalAlpha = 1;
        }
      }
    }

    const wrap = (tex, srgb = false) => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(1.2, 1.2);
      if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
      return this.trackTex(tex);
    };

    const belly = this.makeBellyScutes(palette, 14, 0.28);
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
    const tex = this.makeDragonTextures(skin);

    const dorsalSkin = this.track(
      new THREE.MeshPhysicalMaterial({
        color: skin.bodyColor,
        map: tex.dorsalMap,
        bumpMap: tex.dorsalBump,
        bumpScale: 0.22,
        emissive: skin.coreColor,
        emissiveMap: tex.dorsalEmissive,
        emissiveIntensity: 0.34 * glow,
        transparent: true,
        opacity: 0.96,
        roughness: 0.4,
        metalness: 0.22,
        clearcoat: 0.28,
        clearcoatRoughness: 0.38,
        envMapIntensity: 0.68
      })
    );

    const bellyArmor = this.track(
      new THREE.MeshStandardMaterial({
        color: skin.bodyColor,
        map: tex.bellyMap,
        bumpMap: tex.bellyBump,
        bumpScale: 0.14,
        emissive: skin.emissive,
        emissiveIntensity: 0.15 * glow,
        roughness: 0.38,
        metalness: 0.36,
        envMapIntensity: 0.7
      })
    );

    const crystalSpines = this.track(
      new THREE.MeshPhysicalMaterial({
        color: 0x0c66b0,
        emissive: skin.coreColor,
        emissiveIntensity: 0.18 * glow,
        transparent: true,
        opacity: 0.96,
        roughness: 0.28,
        metalness: 0.34,
        clearcoat: 0.5
      })
    );

    const energyChannels = this.track(
      new THREE.MeshBasicMaterial({
        color: skin.coreColor,
        transparent: true,
        opacity: 0.22
      })
    );

    const eye = this.track(new THREE.MeshBasicMaterial({ color: skin.eyeColor }));
    const mouth = this.track(new THREE.MeshBasicMaterial({ color: skin.mouthColor }));
    const darkBuccal = this.track(new THREE.MeshBasicMaterial({ color: 0x041222 }));
    const fangMat = this.track(new THREE.MeshBasicMaterial({ color: 0xdffbff }));
    const pupil = this.track(new THREE.MeshBasicMaterial({ color: 0x030c18 }));

    this.materials = {
      dorsalSkin,
      bellyArmor,
      crystalSpines,
      energyChannels,
      eye,
      mouth,
      darkBuccal,
      fangMat,
      pupil
    };
  }

  /**
   * Sculpted Dragon Skull (length 1.04, width 0.64) with vaulted oral palate, deep orbital sockets & nasal ridge
   */
  createDragonSkullGeometry() {
    const zSteps = 22;
    const uSteps = 28;
    const pos = [];
    const uvs = [];
    const idx = [];

    for (let zi = 0; zi <= zSteps; zi++) {
      const t = zi / zSteps;
      const z = -0.34 + t * 1.04;
      let rx;
      if (t < 0.28) {
        rx = 0.2 + Math.sin((t / 0.28) * (Math.PI / 2)) * 0.125; // 0.20 -> 0.325
      } else {
        const k = (t - 0.28) / 0.72;
        rx = 0.325 * Math.pow(Math.max(0, 1 - k * 0.72), 0.78);
      }

      const ryTop =
        t < 0.3
          ? 0.145 + (t / 0.3) * 0.055
          : 0.2 * (1 - Math.pow((t - 0.3) / 0.7, 1.35) * 0.52);
      const ryBot = t < 0.3 ? 0.1 : 0.065;
      const browEnv = Math.exp(-Math.pow((t - 0.48) / 0.14, 2));

      for (let ui = 0; ui <= uSteps; ui++) {
        const u = ui / uSteps;
        const theta = u * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        let x = cosT * rx;
        let y;
        if (sinT >= 0) {
          y = Math.pow(sinT, 0.78) * ryTop;
          y += browEnv * Math.exp(-Math.pow((Math.abs(cosT) - 0.56) / 0.22, 2)) * 0.072;
          if (t > 0.6 && Math.abs(cosT) < 0.24) {
            y += 0.032; // armored nasal bridge
          }
        } else {
          if (t < 0.3) {
            y = sinT * ryBot;
          } else {
            const edgeLip = Math.pow(Math.abs(cosT), 2.1);
            const palate = (1 - edgeLip) * 0.044 * Math.min(1, (t - 0.3) / 0.22);
            y = sinT * ryBot * (0.22 + 0.78 * edgeLip) + palate;
          }
        }

        if (Math.abs(cosT) > 0.65 && Math.abs(sinT) < 0.65) {
          x -= Math.sign(cosT) * browEnv * 0.032 * (1 - Math.abs(sinT) / 0.65);
        }

        if (t > 0.94) {
          const cap = Math.sqrt(Math.max(0, (1 - t) / 0.06));
          x *= 0.32 + 0.68 * cap;
          y *= 0.4 + 0.6 * cap;
        }
        pos.push(x, y + 0.028, z);
        uvs.push(u, t * 0.95);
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

  createCurvedHorn(points, baseRadius = 0.048, tipScale = 0.9) {
    const curve = new THREE.CatmullRomCurve3(points);
    const geo = this.track(new THREE.TubeGeometry(curve, 14, baseRadius, 8, false));
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();
    const c = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const ringIdx = Math.floor(i / 9);
      const t = Math.min(1, ringIdx / 14);
      curve.getPointAt(t, c);
      v.fromBufferAttribute(pos, i).sub(c).multiplyScalar(1 - t * tipScale).add(c);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  buildHead(customization) {
    while (this.headGroup.children.length > 0) {
      this.headGroup.remove(this.headGroup.children[0]);
    }

    const cranium = new THREE.Mesh(this.createDragonSkullGeometry(), this.materials.dorsalSkin);
    cranium.castShadow = true;
    this.headGroup.add(cranium);

    this.buildEyes(
      customization.eyeStyle || 'twin_core',
      this.materials.eye,
      this.materials.pupil,
      { x: 0.21, y: 0.115, z: 0.23, r: 0.052, yaw: 0.4 }
    );
    this.addNostrils(0.072, 0.095, 0.62, 0x01070f, 0.015);

    const props = this.getProportions(customization);
    const hornMul = 0.85 + 0.15 * props.dragonSpikeSize;

    for (const side of [-1, 1]) {
      // Horn bases seated deeply inside cranial occipital shield (y=0.14, z=0.0 -> zero floating base!)
      const mainHorn = this.createCurvedHorn(
        [
          new THREE.Vector3(side * 0.13, 0.14, 0.0),
          new THREE.Vector3(side * 0.25, 0.34 * hornMul, -0.32),
          new THREE.Vector3(side * 0.33 * hornMul, 0.44 * hornMul, -0.66),
          new THREE.Vector3(side * 0.29 * hornMul, 0.54 * hornMul, -0.94)
        ],
        0.048 * hornMul
      );
      this.headGroup.add(new THREE.Mesh(mainHorn, this.materials.crystalSpines));

      const browHorn = this.createCurvedHorn(
        [
          new THREE.Vector3(side * 0.19, 0.14, 0.08),
          new THREE.Vector3(side * 0.31, 0.22 * hornMul, -0.2),
          new THREE.Vector3(side * 0.38 * hornMul, 0.25 * hornMul, -0.44)
        ],
        0.03 * hornMul
      );
      this.headGroup.add(new THREE.Mesh(browHorn, this.materials.dorsalSkin));

      // Slender curved whiskers emerging from snout labial cushion
      const whisker = this.createCurvedHorn(
        [
          new THREE.Vector3(side * 0.11, 0.06, 0.6),
          new THREE.Vector3(side * 0.25, 0.02, 0.4),
          new THREE.Vector3(side * 0.34, -0.02, 0.14)
        ],
        0.011,
        0.92
      );
      this.headGroup.add(new THREE.Mesh(whisker, this.materials.energyChannels));

      // Sleek armored facial cheek spikes integrated along jawline
      const spikeGeo = this.track(new THREE.ConeGeometry(0.034, 0.2 * hornMul, 5));
      for (let k = 0; k < 2; k++) {
        const spike = new THREE.Mesh(spikeGeo, this.materials.crystalSpines);
        spike.rotation.x = -Math.PI * 0.48;
        spike.rotation.z = side * -(0.48 + k * 0.14);
        spike.position.set(side * (0.27 - k * 0.03), 0.045 - k * 0.035, -0.06 - k * 0.12);
        this.headGroup.add(spike);
      }
    }

    const noseHorn = new THREE.Mesh(
      this.track(new THREE.ConeGeometry(0.03, 0.14 * hornMul, 5)),
      this.materials.crystalSpines
    );
    noseHorn.rotation.x = -0.58;
    noseHorn.position.set(0, 0.145, 0.56);
    this.headGroup.add(noseHorn);

    // Sculpted U-shaped armored lower jaw with dark oral palate + slender glowing dragon energy core
    this.jawGroup = new THREE.Group();
    this.jawGroup.position.set(0, -0.004, -0.08);
    const jawGeo = this.createAnatomicalJawGeometry({
      length: 0.76,
      rearHalfW: 0.245,
      thickness: 0.058,
      tipHalfW: 0.088
    });
    const jaw = new THREE.Mesh(jawGeo, this.materials.dorsalSkin);

    const mouthFloor = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.14, 0.01, 0.34)),
      this.materials.darkBuccal
    );
    mouthFloor.position.set(0, 0.01, 0.35);

    const flameCore = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.01, 0.012, 0.14, 6)),
      this.materials.mouth
    );
    flameCore.rotation.x = Math.PI / 2;
    flameCore.scale.set(1.2, 0.35, 1.0);
    flameCore.position.set(0, 0.011, 0.24);
    this.jawGroup.add(jaw, mouthFloor, flameCore);

    const toothGeo = this.track(new THREE.ConeGeometry(0.014, 0.072, 4));
    for (let t = 0; t < 4; t++) {
      for (const side of [-1, 1]) {
        const tooth = new THREE.Mesh(toothGeo, this.materials.fangMat);
        tooth.rotation.x = Math.PI + 0.08;
        tooth.position.set(side * (0.115 - t * 0.018), -0.012, 0.3 + t * 0.09);
        this.headGroup.add(tooth);
      }
    }

    this.headGroup.add(this.jawGroup);
  }

  buildSpinePool() {
    // Deeply-rooted dorsal osteoderm fin (bottom -0.14 extends well inside dorsal core so zero hover/gap!)
    const shape = new THREE.Shape();
    shape.moveTo(0.11, -0.14);
    shape.lineTo(0.08, 0.04);
    shape.lineTo(-0.08, 0.28);
    shape.lineTo(-0.17, 0.02);
    shape.lineTo(-0.14, -0.14);
    shape.closePath();

    const spineGeo = this.track(
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.032,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2
      })
    );
    spineGeo.rotateY(Math.PI / 2);
    spineGeo.translate(-0.016, 0, 0);

    for (let i = 0; i < MAX_SPINES; i++) {
      const m = new THREE.Mesh(spineGeo, this.materials.crystalSpines);
      m.visible = false;
      this.group.add(m);
      this.spines.push(m);
    }
  }

  applyCustomization(customization) {
    this.customization = customization;
    const skin = this.getSkinPalette(customization);
    const glow = customization.glowIntensity || 1.0;

    this.disposeTextures();
    const tex = this.makeDragonTextures(skin);
    this.materials.dorsalSkin.color.setHex(skin.bodyColor);
    this.materials.dorsalSkin.map = tex.dorsalMap;
    this.materials.dorsalSkin.bumpMap = tex.dorsalBump;
    this.materials.dorsalSkin.emissive.setHex(skin.coreColor);
    this.materials.dorsalSkin.emissiveMap = tex.dorsalEmissive;
    this.materials.dorsalSkin.emissiveIntensity = 0.34 * glow;
    this.materials.dorsalSkin.needsUpdate = true;

    this.materials.bellyArmor.color.setHex(skin.bodyColor);
    this.materials.bellyArmor.map = tex.bellyMap;
    this.materials.bellyArmor.bumpMap = tex.bellyBump;
    this.materials.bellyArmor.emissive.setHex(skin.emissive);
    this.materials.bellyArmor.needsUpdate = true;

    this.materials.crystalSpines.color.setHex(skin.bodyColor);
    this.materials.crystalSpines.emissive.setHex(skin.coreColor);
    this.materials.crystalSpines.emissiveIntensity = 0.24 * glow;
    this.materials.energyChannels.color.setHex(skin.coreColor);
    this.materials.eye.color.setHex(skin.eyeColor);
    this.materials.mouth.color.setHex(skin.mouthColor);

    this.buildHead(customization);
  }

  getRadiusProfile(t, segCount, time, eatPulse, props) {
    const neckR = 0.21 * props.neckThickness;
    const bodyR = 0.24 * props.bodyThickness;
    const tailFraction = THREE.MathUtils.clamp(0.28 * props.tailLength, 0.2, 0.38);
    const tailBaseStart = 1 - tailFraction;
    const rearBodyStart = tailBaseStart - 0.14;

    let rx;
    let ry;
    if (t < 0.1) {
      const k = t / 0.1;
      rx = THREE.MathUtils.lerp(0.2 * props.headWidth, neckR + (bodyR - neckR) * 0.4, k);
      ry = THREE.MathUtils.lerp(0.145 * props.headSize, bodyR * 0.86, k);
    } else if (t < rearBodyStart) {
      const m = (t - 0.1) / Math.max(0.01, rearBodyStart - 0.1);
      rx = THREE.MathUtils.lerp(neckR + (bodyR - neckR) * 0.4, bodyR, Math.min(1, m * 2.2));
      ry = rx * 0.88;
    } else if (t < tailBaseStart) {
      const k = (t - rearBodyStart) / Math.max(0.01, tailBaseStart - rearBodyStart);
      rx = bodyR * (1.0 - k * 0.22);
      ry = rx * 0.88;
    } else {
      // Gradual armored tail taper converging seamlessly to 0.014 inside integrated dorsal-ventral fin tip
      const k = Math.min(1, Math.max(0, (t - tailBaseStart) / Math.max(0.01, 1 - tailBaseStart)));
      const startR = bodyR * 0.78;
      rx = Math.max(0.014, startR * Math.pow(Math.max(0, 1 - k * 0.94), 1.38));
      ry = rx * 0.9;
    }

    const wave = 1 + 0.032 * Math.sin(t * segCount * 2.0 - time * 7.0);
    const bulge = eatPulse > 0 ? Math.exp(-Math.pow((t - (1 - eatPulse)) / 0.12, 2)) * 0.18 : 0;
    const mScale = wave + bulge;
    return { rx: rx * mScale, ry: ry * mScale };
  }

  update({ snake, stepProgress, time, dt, eatPulse, threatLevel = 0, isCloaked = false }) {
    if (this.actionPulse > 0) this.actionPulse = Math.max(0, this.actionPulse - dt * 0.8);
    const total = snake.cells.length;
    const baseScale = this.customization.segmentScale || 1.0;
    const props = this.getProportions(this.customization);

    const roarLevel = Math.max(this.actionPulse, eatPulse > 0.72 ? 1 : 0, threatLevel * 0.7);
    this.materials.dorsalSkin.opacity = isCloaked ? 0.28 : 0.96;
    this.materials.crystalSpines.opacity = isCloaked ? 0.25 : 0.92;
    this.materials.crystalSpines.emissiveIntensity =
      (0.24 + roarLevel * 0.18) * (this.customization.glowIntensity || 1.0);
    this.materials.energyChannels.opacity = isCloaked ? 0.08 : 0.22 + roarLevel * 0.15;

    snake.evaluateSpline(stepProgress, this._center, this._tan);
    const roarLift = roarLevel * 0.18;
    const headY = (0.26 + roarLift + Math.sin(time * 4.0) * 0.03) * props.headSize;
    this.headGroup.position.set(this._center.x, headY, this._center.z);
    this._lookTarget.set(
      this._center.x + this._tan.x,
      headY + roarLevel * 0.1,
      this._center.z + this._tan.z
    );
    this.headGroup.lookAt(this._lookTarget);
    this.headGroup.scale.set(
      baseScale * props.headWidth,
      baseScale * props.headSize,
      baseScale * props.headSize
    );

    if (this.jawGroup) {
      this.jawGroup.rotation.x = 0.025 + roarLevel * 0.22;
    }

    const activeSpineCount = Math.min(MAX_SPINES, Math.max(22, Math.round(total * 3.6)));
    for (let i = 0; i < MAX_SPINES; i++) {
      this.spines[i].visible = false;
    }
    let nextSpineIdx = 0;

    const bodyLenScale = props.bodyLength * (0.85 + 0.15 * props.tailLength);
    const sSpan = Math.max(2.0, (total - 0.45) * snake.spacingRatio * bodyLenScale);
    const finStartT = 0.86;

    this.loftOrganicBody({
      snake,
      stepProgress,
      time,
      eatPulse,
      baseScale,
      props,
      headSocketLocal: new THREE.Vector3(0, 0.025, -0.22),
      headSocketRx: 0.2 * props.headWidth * baseScale,
      headSocketRy: 0.145 * props.headSize * baseScale,
      neckBlendT: 0.14,
      baseNeckArcY: 0.04,
      neckLift: Math.max(0, headY - 0.2),
      neckArcSpan: 1.05 * props.headSize,
      uvFreq: 2.2,
      sSpan,
      sStartOffset: 0.15,
      bellyFlatness: 0.56,
      dorsalKeel: 0.16,
      veinRatio: 0.3,
      getProfile: (t) => this.getRadiusProfile(t, total, time, eatPulse, props),
      getLateralWave: (t) => {
        const neckLock = Math.min(1, t / 0.14);
        return Math.sin(t * total * 1.45 - time * 7.0) * 0.13 * baseScale * neckLock * (1 + t * 0.35);
      },
      shapeCrossSection: ({ t, cosT, sinT, sx, sy, bellyFlatness, dorsalKeel, out }) => {
        const ventralSpread = sinT < 0 ? 1.0 + 0.12 * Math.pow(-sinT, 1.4) : 1.0 - 0.08 * sinT * sinT;
        const keelFactor = dorsalKeel > 0 && sinT > 0 ? 1.0 + dorsalKeel * Math.pow(sinT, 3.5) : 1.0;

        let lx = cosT * sx * ventralSpread;
        let ly = sinT >= 0 ? sinT * sy * keelFactor : sinT * sy * bellyFlatness;

        // Integrated Dragon Tail Fin sculpted directly into final 14% of continuous spline mesh!
        if (t > finStartT) {
          const ft = (t - finStartT) / (1 - finStartT);
          const finEnv = Math.sin(ft * Math.PI) * (1 - 0.2 * ft);
          lx *= 1 - 0.65 * finEnv;
          if (sinT > 0.35) {
            ly += Math.pow((sinT - 0.35) / 0.65, 1.45) * finEnv * 0.24 * props.dragonSpikeSize * baseScale;
          } else if (sinT < -0.45) {
            ly -= Math.pow((-sinT - 0.45) / 0.55, 1.6) * finEnv * 0.03 * baseScale;
          }
        }
        out.lx = lx;
        out.ly = ly;
        out.lz = 0;
      },
      onRing: ({ zi, t, cx, cy, cz, sy, tan }) => {
        if (zi === 0) this._prevSpinePos.set(cx, cy, cz);
        if (nextSpineIdx < activeSpineCount) {
          const targetT = 0.015 + (nextSpineIdx / Math.max(1, activeSpineCount - 1)) * 0.88;
          if (t >= targetT) {
            const sp = this.spines[nextSpineIdx];
            sp.visible = !isCloaked;
            // Seat base well INSIDE body core (cy + sy * 0.55) so root emerges cleanly from dorsal crest!
            const seatY = cy + sy * 0.58;
            sp.position.set(cx, seatY, cz);
            this._spineDir.set(
              this._prevSpinePos.x - cx,
              this._prevSpinePos.y - cy,
              this._prevSpinePos.z - cz
            );
            if (this._spineDir.lengthSq() > 0.0001) {
              this._lookTarget.set(
                cx + this._spineDir.x,
                seatY + this._spineDir.y,
                cz + this._spineDir.z
              );
            } else {
              this._lookTarget.set(cx + tan.x, seatY, cz + tan.z);
            }
            sp.lookAt(this._lookTarget);

            const prog = nextSpineIdx / Math.max(1, activeSpineCount - 1);
            const sizeCurve = (1.02 - prog * 0.84) * props.dragonSpikeSize;
            const finScale = baseScale * Math.max(0.16, sizeCurve) * (1 + roarLevel * 0.16);
            sp.scale.set(
              finScale,
              finScale * (1 + 0.1 * Math.sin(time * 7.5 - nextSpineIdx * 0.45)),
              finScale
            );
            nextSpineIdx++;
          }
        }
        this._prevSpinePos.set(cx, cy, cz);
      }
    });
  }
}
