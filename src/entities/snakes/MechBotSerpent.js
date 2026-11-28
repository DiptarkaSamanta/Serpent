import * as THREE from 'three';
import { BaseSerpent } from './BaseSerpent.js';

const MAX_MECH_MODULES = 160;

/**
 * TYPE 4: MECH BOT SERPENT
 * - Angular dark titanium skull with recessed optical visors, cheek guards, rear sensor antennae & U-jaw
 * - Interlocking overlapping curved armor modules + translucent cyan energy inlays + visible pistons/joints
 * - All tail modules follow spline direction, overlap tightly with decreasing scale, and end in
 *   an integrated designed mechanical emitter stinger cap (zero separate cone!)
 */
export class MechBotSerpent extends BaseSerpent {
  constructor(customization) {
    super('mech');
    this.customization = customization;
    this.modules = [];
    this.mechTailTip = null;
    this._tailJoint = null;

    this.buildMaterials(customization);
    this.buildSharedGeometries();
    this.buildHead(customization);
    this.buildModulePool();
  }

  makeCircuitryTextures(skin) {
    const glowHex = `#${(skin.coreColor || 0x00e5ff).toString(16).padStart(6, '0')}`;
    const size = 256;
    const cCan = document.createElement('canvas');
    cCan.width = size;
    cCan.height = size;
    const ctx = cCan.getContext('2d');

    const eCan = document.createElement('canvas');
    eCan.width = size;
    eCan.height = size;
    const ectx = eCan.getContext('2d');

    ctx.fillStyle = '#0e192b';
    ctx.fillRect(0, 0, size, size);
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, size, size);

    ctx.strokeStyle = '#050a14';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, size - 16, size - 16);
    for (let y = 48; y < size; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }

    ectx.strokeStyle = glowHex;
    ectx.lineWidth = 2.0;
    ectx.globalAlpha = 0.72;
    for (let i = 0; i < 4; i++) {
      const y = 26 + i * 62;
      ectx.beginPath();
      ectx.moveTo(14, y);
      ectx.lineTo(84, y);
      ectx.lineTo(110, y + 16);
      ectx.lineTo(size - 22, y + 16);
      ectx.stroke();

      ectx.fillStyle = glowHex;
      ectx.beginPath();
      ectx.arc(size - 22, y + 16, 3.5, 0, Math.PI * 2);
      ectx.fill();
    }
    ectx.globalAlpha = 1;

    const map = this.trackTex(new THREE.CanvasTexture(cCan));
    map.colorSpace = THREE.SRGBColorSpace;
    const emissiveMap = this.trackTex(new THREE.CanvasTexture(eCan));
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
    return { map, emissiveMap };
  }

  buildMaterials(customization) {
    const skin = this.getSkinPalette(customization);
    const glow = customization.glowIntensity || 1.0;
    const tex = this.makeCircuitryTextures(skin);

    const titanium = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x16243a,
        map: tex.map,
        emissive: skin.coreColor,
        emissiveMap: tex.emissiveMap,
        emissiveIntensity: 0.42 * glow,
        metalness: 0.9,
        roughness: 0.24,
        envMapIntensity: 1.3
      })
    );

    const jointMetal = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x203048,
        metalness: 0.92,
        roughness: 0.22,
        envMapIntensity: 1.1
      })
    );

    const bellyPlate = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x0b1422,
        metalness: 0.88,
        roughness: 0.28
      })
    );

    const cyanCowl = this.track(
      new THREE.MeshPhysicalMaterial({
        color: skin.bodyColor,
        emissive: skin.emissive,
        emissiveIntensity: 0.32 * glow,
        transparent: true,
        opacity: 0.56,
        roughness: 0.1,
        metalness: 0.22,
        clearcoat: 1.0
      })
    );

    const energyCore = this.track(
      new THREE.MeshBasicMaterial({
        color: skin.coreColor
      })
    );

    const orangeAccent = this.track(
      new THREE.MeshBasicMaterial({
        color: 0xff8a1f
      })
    );

    const edge = this.track(
      new THREE.LineBasicMaterial({
        color: skin.edgeColor,
        transparent: true,
        opacity: 0.68
      })
    );

    const eye = this.track(new THREE.MeshBasicMaterial({ color: skin.eyeColor }));
    const mouth = this.track(new THREE.MeshBasicMaterial({ color: skin.mouthColor }));
    const darkBuccal = this.track(new THREE.MeshBasicMaterial({ color: 0x05111e }));

    this.materials = {
      titanium,
      jointMetal,
      bellyPlate,
      cyanCowl,
      energyCore,
      orangeAccent,
      edge,
      eye,
      mouth,
      darkBuccal
    };
  }

  buildSharedGeometries() {
    // Tapered overlapping titanium shell (rear flare 0.242 overlaps front collar 0.195 of next module!)
    const shellGeo = new THREE.CylinderGeometry(0.195, 0.242, 0.42, 12, 1, false);
    shellGeo.rotateX(Math.PI / 2);
    shellGeo.scale(1.12, 0.78, 1.0);
    this.track(shellGeo);

    const coreGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.46, 10);
    coreGeo.rotateX(Math.PI / 2);
    this.track(coreGeo);

    const seamRingGeo = new THREE.TorusGeometry(0.205, 0.014, 6, 14);
    seamRingGeo.scale(1.1, 0.78, 1.0);
    this.track(seamRingGeo);

    const bellyGeo = new THREE.CylinderGeometry(0.175, 0.175, 0.36, 8);
    bellyGeo.rotateX(Math.PI / 2);
    bellyGeo.scale(1.12, 0.22, 1.0);
    this.track(bellyGeo);

    const dorsalPlateGeo = new THREE.CylinderGeometry(0.085, 0.12, 0.38, 6);
    dorsalPlateGeo.rotateX(Math.PI / 2);
    dorsalPlateGeo.scale(1.3, 0.4, 1.0);
    this.track(dorsalPlateGeo);

    const connectorGeo = new THREE.SphereGeometry(0.16, 10, 8);
    this.track(connectorGeo);

    const inlayGeo = new THREE.CylinderGeometry(0.205, 0.246, 0.28, 10, 1, false, Math.PI * 0.18, Math.PI * 0.32);
    inlayGeo.rotateX(Math.PI / 2);
    inlayGeo.scale(1.12, 0.78, 1.0);
    this.track(inlayGeo);

    this.geos = {
      shell: shellGeo,
      shellEdges: this.track(new THREE.EdgesGeometry(shellGeo, 28)),
      inlay: inlayGeo,
      core: coreGeo,
      seamRing: seamRingGeo,
      belly: bellyGeo,
      dorsalPlate: dorsalPlateGeo,
      pistonHousing: this.track(new THREE.CylinderGeometry(0.028, 0.028, 0.2, 8)),
      pistonRod: this.track(new THREE.CylinderGeometry(0.017, 0.017, 0.22, 8)),
      gear: this.track(new THREE.CylinderGeometry(0.065, 0.065, 0.038, 8)),
      orangeStrip: this.track(new THREE.BoxGeometry(0.018, 0.026, 0.16)),
      connector: connectorGeo
    };

    this.geos.pistonHousing.rotateX(Math.PI / 2);
    this.geos.pistonRod.rotateX(Math.PI / 2);
    this.geos.gear.rotateZ(Math.PI / 2);
  }

  /**
   * Angular Robotic Serpent Skull (length 0.96, width 0.60) with recessed optic visors & vaulted jaw bay
   */
  createMechSkullGeometry() {
    const zSteps = 18;
    const uSteps = 18;
    const pos = [];
    const uvs = [];
    const idx = [];

    for (let zi = 0; zi <= zSteps; zi++) {
      const t = zi / zSteps;
      const z = -0.34 + t * 0.96;
      let rx;
      if (t < 0.3) {
        rx = 0.19 + (t / 0.3) * 0.11; // 0.19 -> 0.30
      } else {
        const k = (t - 0.3) / 0.7;
        rx = 0.3 * (1 - Math.pow(k, 1.15) * 0.66);
      }

      const ryTop = t < 0.35 ? 0.14 + (t / 0.35) * 0.045 : 0.185 * (1 - Math.pow((t - 0.35) / 0.65, 1.2) * 0.54);
      const ryBot = t < 0.32 ? 0.092 : 0.056;
      const browEnv = Math.exp(-Math.pow((t - 0.48) / 0.15, 2));

      for (let ui = 0; ui <= uSteps; ui++) {
        const u = ui / uSteps;
        const theta = u * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        let x = cosT * rx;
        let y;
        if (sinT >= 0) {
          y = Math.pow(sinT, 0.85) * ryTop;
          y += browEnv * Math.exp(-Math.pow((Math.abs(cosT) - 0.56) / 0.2, 2)) * 0.054;
          if (Math.abs(cosT) < 0.24) y += 0.024;
        } else {
          if (t < 0.32) {
            y = sinT * ryBot;
          } else {
            const edgeLip = Math.pow(Math.abs(cosT), 2.1);
            const palate = (1 - edgeLip) * 0.04 * Math.min(1, (t - 0.32) / 0.22);
            y = sinT * ryBot * (0.25 + 0.75 * edgeLip) + palate;
          }
        }

        if (t > 0.92) {
          const cap = Math.sqrt(Math.max(0, (1 - t) / 0.08));
          x *= 0.4 + 0.6 * cap;
          y *= 0.45 + 0.55 * cap;
        }
        pos.push(x, y + 0.025, z);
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

  buildHead(customization) {
    while (this.headGroup.children.length > 0) {
      this.headGroup.remove(this.headGroup.children[0]);
    }

    const skull = new THREE.Mesh(this.createMechSkullGeometry(), this.materials.titanium);
    skull.castShadow = true;
    this.headGroup.add(skull);

    // Sculpted sloped titanium cranial brow armor crest + fine glowing optic slit
    const browShape = new THREE.Shape();
    browShape.moveTo(0, 0.28);
    browShape.lineTo(0.145, 0.1);
    browShape.lineTo(0.1, -0.22);
    browShape.lineTo(-0.1, -0.22);
    browShape.lineTo(-0.145, 0.1);
    browShape.closePath();
    const canopyGeo = this.track(
      new THREE.ExtrudeGeometry(browShape, {
        depth: 0.032,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.01,
        bevelSegments: 1
      })
    );
    canopyGeo.rotateX(Math.PI / 2 + 0.1);
    const canopy = new THREE.Mesh(canopyGeo, this.materials.titanium);
    canopy.position.set(0, 0.205, 0.12);
    const canopyEdge = new THREE.LineSegments(
      this.track(new THREE.EdgesGeometry(canopyGeo, 28)),
      this.materials.edge
    );
    canopyEdge.position.copy(canopy.position);

    const crownSlit = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.026, 0.014, 0.34)),
      this.materials.energyCore
    );
    crownSlit.rotation.x = 0.1;
    crownSlit.position.set(0, 0.214, 0.1);
    this.headGroup.add(canopy, canopyEdge, crownSlit);

    // Cervical ball joint collar overlapping cleanly into module 0
    const neckCollar = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.17, 0.185, 0.34, 12)),
      this.materials.jointMetal
    );
    neckCollar.rotation.x = Math.PI / 2;
    neckCollar.position.set(0, 0.02, -0.32);
    this.headGroup.add(neckCollar);

    for (const side of [-1, 1]) {
      const cheek = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.062, 0.082, 0.4, 6)),
        this.materials.titanium
      );
      cheek.rotation.x = Math.PI / 2;
      cheek.scale.set(0.65, 1.0, 0.85);
      cheek.position.set(side * 0.24, 0.055, -0.02);
      cheek.rotation.z = side * -0.22;
      this.headGroup.add(cheek);

      const antenna = new THREE.Mesh(
        this.track(new THREE.ConeGeometry(0.024, 0.42, 4)),
        this.materials.jointMetal
      );
      antenna.rotation.x = -Math.PI * 0.38;
      antenna.rotation.z = side * -0.22;
      antenna.position.set(side * 0.18, 0.23, -0.26);
      this.headGroup.add(antenna);

      const visor = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(0.05, 0.034, 0.19)),
        this.materials.energyCore
      );
      visor.position.set(side * 0.195, 0.108, 0.22);
      visor.rotation.y = side * 0.42;
      visor.rotation.z = side * -0.14;
      this.headGroup.add(visor);

      const orangeLed = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(0.016, 0.018, 0.095)),
        this.materials.orangeAccent
      );
      orangeLed.position.set(side * 0.265, 0.105, -0.05);
      this.headGroup.add(orangeLed);
    }

    // Articulated U-shaped robotic mandible following skull curve with dark mouth liner
    this.jawGroup = new THREE.Group();
    this.jawGroup.position.set(0, -0.004, -0.08);
    const jawGeo = this.createAnatomicalJawGeometry({
      length: 0.68,
      rearHalfW: 0.225,
      thickness: 0.052,
      tipHalfW: 0.082
    });
    const jawPlate = new THREE.Mesh(jawGeo, this.materials.titanium);

    const jawLiner = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.12, 0.01, 0.3)),
      this.materials.darkBuccal
    );
    jawLiner.position.set(0, 0.01, 0.34);

    const jawCore = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.008, 0.01, 0.16, 6)),
      this.materials.energyCore
    );
    jawCore.rotation.x = Math.PI / 2;
    jawCore.position.set(0, 0.014, 0.3);
    this.jawGroup.add(jawPlate, jawLiner, jawCore);

    const fangGeo = this.track(new THREE.ConeGeometry(0.013, 0.074, 4));
    for (const side of [-1, 1]) {
      const uf = new THREE.Mesh(fangGeo, this.materials.energyCore);
      uf.rotation.x = Math.PI + 0.14;
      uf.position.set(side * 0.086, -0.014, 0.5);
      this.headGroup.add(uf);
    }

    this.headGroup.add(this.jawGroup);
  }

  createBodyModule(index) {
    const g = new THREE.Group();

    const coreMat = this.materials.energyCore.clone();
    this.track(coreMat);
    const core = new THREE.Mesh(this.geos.core, coreMat);
    core.renderOrder = 1;
    g.add(core);

    const shell = new THREE.Mesh(this.geos.shell, this.materials.titanium);
    shell.castShadow = true;
    g.add(shell);

    const shellEdges = new THREE.LineSegments(this.geos.shellEdges, this.materials.edge);
    g.add(shellEdges);

    const dorsalPlate = new THREE.Mesh(this.geos.dorsalPlate, this.materials.jointMetal);
    dorsalPlate.position.set(0, 0.17, -0.03);
    g.add(dorsalPlate);

    const seamRing = new THREE.Mesh(this.geos.seamRing, coreMat);
    seamRing.position.z = 0.18;
    g.add(seamRing);

    const belly = new THREE.Mesh(this.geos.belly, this.materials.bellyPlate);
    belly.position.y = -0.155;
    g.add(belly);

    const pistons = [];
    const gears = [];
    for (const side of [-1, 1]) {
      const housing = new THREE.Mesh(this.geos.pistonHousing, this.materials.jointMetal);
      housing.position.set(side * 0.255, -0.02, -0.04);
      g.add(housing);

      const rod = new THREE.Mesh(this.geos.pistonRod, this.materials.energyCore);
      rod.position.set(side * 0.255, -0.02, 0.08);
      g.add(rod);
      pistons.push({ side, rod });

      const gear = new THREE.Mesh(this.geos.gear, this.materials.jointMetal);
      gear.position.set(side * 0.235, 0.068, 0);
      g.add(gear);
      gears.push({ side, gear });

      const led = new THREE.Mesh(this.geos.orangeStrip, this.materials.orangeAccent);
      led.position.set(side * 0.25, -0.08, 0);
      g.add(led);

      const inlay = new THREE.Mesh(this.geos.inlay, this.materials.cyanCowl);
      if (side < 0) inlay.rotation.z = Math.PI;
      g.add(inlay);
    }

    g.visible = false;
    this.group.add(g);

    const conn = new THREE.Mesh(this.geos.connector, this.materials.jointMetal);
    conn.visible = false;
    this.group.add(conn);

    return { index, group: g, connector: conn, pistons, gears, coreMat };
  }

  buildModulePool() {
    for (let i = 0; i < MAX_MECH_MODULES; i++) {
      this.modules.push(this.createBodyModule(i));
    }

    // Engineered articulated tail cap connected directly onto final active joint ball (zero loose straight cone!)
    this.mechTailTip = new THREE.Group();
    const housingGeo = this.track(new THREE.CylinderGeometry(0.18, 0.055, 0.42, 10));
    housingGeo.rotateX(Math.PI / 2);
    const shroud = new THREE.Mesh(housingGeo, this.materials.titanium);
    shroud.position.z = -0.16;

    const tipCoreGeo = this.track(new THREE.CylinderGeometry(0.09, 0.025, 0.46, 8));
    tipCoreGeo.rotateX(Math.PI / 2);
    const tipCore = new THREE.Mesh(tipCoreGeo, this.materials.energyCore);
    tipCore.position.z = -0.18;

    const ringGeo = this.track(new THREE.TorusGeometry(0.145, 0.02, 6, 12));
    const ringGlow = new THREE.Mesh(ringGeo, this.materials.orangeAccent);
    ringGlow.position.z = -0.04;

    const stabShape = new THREE.Shape();
    stabShape.moveTo(0.06, 0.02);
    stabShape.lineTo(-0.22, 0.14);
    stabShape.lineTo(-0.32, 0.03);
    stabShape.lineTo(-0.1, -0.04);
    stabShape.closePath();
    const stabGeo = this.track(
      new THREE.ExtrudeGeometry(stabShape, { depth: 0.022, bevelEnabled: false })
    );
    stabGeo.rotateY(Math.PI / 2);
    stabGeo.translate(-0.011, 0, 0);
    const topFin = new THREE.Mesh(stabGeo, this.materials.jointMetal);
    topFin.position.set(0, 0.07, -0.08);

    this.mechTailTip.add(shroud, tipCore, ringGlow, topFin);
    this.group.add(this.mechTailTip);

    this._tailJoint = new THREE.Mesh(this.geos.connector, this.materials.jointMetal);
    this.group.add(this._tailJoint);
  }

  applyCustomization(customization) {
    this.customization = customization;
    const skin = this.getSkinPalette(customization);
    const glow = customization.glowIntensity || 1.0;

    this.disposeTextures();
    const tex = this.makeCircuitryTextures(skin);
    this.materials.titanium.map = tex.map;
    this.materials.titanium.emissive.setHex(skin.coreColor);
    this.materials.titanium.emissiveMap = tex.emissiveMap;
    this.materials.titanium.emissiveIntensity = 0.42 * glow;
    this.materials.titanium.needsUpdate = true;

    this.materials.cyanCowl.color.setHex(skin.bodyColor);
    this.materials.cyanCowl.emissive.setHex(skin.emissive);
    this.materials.cyanCowl.emissiveIntensity = 0.32 * glow;
    this.materials.energyCore.color.setHex(skin.coreColor);
    this.materials.edge.color.setHex(skin.edgeColor);
    this.materials.eye.color.setHex(skin.eyeColor);
    this.materials.mouth.color.setHex(skin.mouthColor);

    this.buildHead(customization);
  }

  update({ snake, stepProgress, time, dt, eatPulse, threatLevel = 0, isCloaked = false }) {
    if (this.actionPulse > 0) this.actionPulse = Math.max(0, this.actionPulse - dt * 1.1);
    const total = snake.cells.length;
    const baseScale = this.customization.segmentScale || 1.0;
    const props = this.getProportions(this.customization);
    const skin = this.getSkinPalette(this.customization);

    this.materials.titanium.opacity = isCloaked ? 0.35 : 1.0;
    this.materials.titanium.transparent = isCloaked;

    snake.evaluateSpline(stepProgress, this._center, this._tan);
    const jawOpen = 0.02 + Math.max(eatPulse > 0.45 ? (eatPulse - 0.45) * 1.8 : 0, this.actionPulse * 0.9, threatLevel * 0.35) * 0.18;
    const headY = (0.27 + jawOpen * 0.36 + Math.sin(time * 5.0) * 0.015) * props.headSize;
    this.headGroup.position.set(this._center.x, headY, this._center.z);
    this._lookTarget.set(this._center.x + this._tan.x, headY, this._center.z + this._tan.z);
    this.headGroup.lookAt(this._lookTarget);
    this.headGroup.scale.set(
      baseScale * props.headWidth,
      baseScale * props.headSize,
      baseScale * props.headSize
    );

    if (this.jawGroup) {
      this.jawGroup.rotation.x = jawOpen;
    }

    this.headGroup.updateMatrixWorld(true);
    this._socketWorld.set(0, 0.02, -0.38).applyMatrix4(this.headGroup.matrixWorld);

    const bodyLenScale = props.bodyLength * (0.85 + 0.15 * props.tailLength);
    const activeMods = Math.min(
      MAX_MECH_MODULES,
      Math.max(18, Math.round((total - 1) * 5.2 * bodyLenScale))
    );
    // cellSize = 2.0 -> 0.19 in spline units matches -0.38m world socket cleanly with zero neck gap
    const sStart = stepProgress - 0.19 * props.headSize;
    const sSpan = Math.max(1.8, (total - 0.45) * snake.spacingRatio * bodyLenScale);

    const tailFraction = THREE.MathUtils.clamp(0.28 * props.tailLength, 0.18, 0.36);
    const tailBaseStart = 1 - tailFraction;
    const rearBodyStart = tailBaseStart - 0.12;

    let prevX = this._socketWorld.x;
    let prevY = this._socketWorld.y;
    let prevZ = this._socketWorld.z;
    let penultX = prevX;
    let penultY = prevY;
    let penultZ = prevZ;
    let lastS = sStart;
    let lastScale = props.bodyThickness;

    for (let i = 0; i < MAX_MECH_MODULES; i++) {
      const mod = this.modules[i];
      if (i >= activeMods) {
        mod.group.visible = false;
        mod.connector.visible = false;
        continue;
      }

      mod.group.visible = true;
      mod.connector.visible = true;

      const t = i / Math.max(1, activeMods);
      const s = sStart - t * sSpan;
      lastS = s;
      snake.evaluateSpline(s, this._center, this._tan);

      let radScale;
      if (t < 0.14) {
        const k = t / 0.14;
        radScale = THREE.MathUtils.lerp(0.76 * props.neckThickness, 1.0 * props.bodyThickness, k);
      } else if (t < rearBodyStart) {
        radScale = 1.0 * props.bodyThickness;
      } else if (t < tailBaseStart) {
        const k = (t - rearBodyStart) / Math.max(0.01, tailBaseStart - rearBodyStart);
        radScale = THREE.MathUtils.lerp(1.0, 0.78, k) * props.bodyThickness;
      } else {
        const k = Math.min(1, (t - tailBaseStart) / Math.max(0.01, 1 - tailBaseStart));
        radScale = THREE.MathUtils.lerp(0.78, 0.32, Math.pow(k, 1.2)) * props.bodyThickness;
      }
      lastScale = radScale;

      const neckArc = Math.pow(Math.max(0, 1 - t / 0.16), 1.35) * Math.max(0, headY - 0.22);
      const posBlend = t < 0.04 ? Math.pow(Math.max(0, 1 - t / 0.04), 1.5) : 0;
      // Floor clearance safeguard (>= 0.225 * radScale so belly plates never clip into y=0 floor!)
      const nominalY = Math.max(0.11, 0.225 * radScale * baseScale + neckArc + Math.sin(time * 6 - i * 0.4) * 0.008);
      const cx = THREE.MathUtils.lerp(this._center.x, this._socketWorld.x, posBlend);
      const modY = Math.max(0.11, THREE.MathUtils.lerp(nominalY, this._socketWorld.y, posBlend));
      const cz = THREE.MathUtils.lerp(this._center.z, this._socketWorld.z, posBlend);

      mod.group.position.set(cx, modY, cz);
      this._lookTarget.set(cx + this._tan.x, modY, cz + this._tan.z);
      mod.group.lookAt(this._lookTarget);
      mod.group.scale.set(
        baseScale * radScale,
        baseScale * radScale,
        baseScale * Math.max(0.7, radScale)
      );

      mod.connector.position.set((prevX + cx) * 0.5, (prevY + modY) * 0.5, (prevZ + cz) * 0.5);
      mod.connector.scale.setScalar(baseScale * radScale * 0.94);

      const stroke = Math.sin(time * 9.0 - i * 0.65) * 0.055;
      for (const p of mod.pistons) {
        p.rod.position.z = 0.06 + stroke * p.side;
      }
      for (const gr of mod.gears) {
        gr.gear.rotation.x += dt * 4.5 * gr.side;
      }

      const energyWave = 0.72 + 0.34 * Math.sin(time * 9 - i * 0.55);
      mod.coreMat.color.setHex(skin.coreColor).multiplyScalar(energyWave + this.actionPulse * 0.35);

      penultX = prevX;
      penultY = prevY;
      penultZ = prevZ;
      prevX = cx;
      prevY = modY;
      prevZ = cz;
    }

    // Engineered mechanical emitter tail cap mounted cleanly onto last module's rear joint
    const tipS = lastS - 0.14;
    snake.evaluateSpline(tipS, this._center, this._tan);
    const tipY = Math.max(0.1, prevY * 0.94);
    this.tailWorldPos.set(this._center.x, tipY, this._center.z);

    if (this._tailJoint) {
      this._tailJoint.position.set(prevX, prevY, prevZ);
      this._tailJoint.scale.setScalar(baseScale * lastScale * 0.88);
    }

    if (this.mechTailTip) {
      this.mechTailTip.position.set(prevX, prevY, prevZ);
      this._tailDir.set(prevX - this.tailWorldPos.x, prevY - tipY, prevZ - this.tailWorldPos.z);
      if (this._tailDir.lengthSq() < 0.0001) {
        this._tailDir.set(penultX - prevX, penultY - prevY, penultZ - prevZ);
      }
      if (this._tailDir.lengthSq() < 0.0001) {
        this._tailDir.copy(this._tan);
      } else {
        this._tailDir.normalize();
      }
      this._lookTarget.set(
        prevX + this._tailDir.x,
        prevY + this._tailDir.y * 0.4,
        prevZ + this._tailDir.z
      );
      this.mechTailTip.lookAt(this._lookTarget);
      this.mechTailTip.scale.setScalar(baseScale * lastScale);
    }
  }
}
