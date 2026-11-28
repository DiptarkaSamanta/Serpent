import * as THREE from 'three';

export const SNAKE_SKINS = {
  neon: {
    id: 'neon',
    name: 'Neon Serpent',
    rarity: 'Starter',
    unlockedByDefault: true,
    bodyColor: 0x00b4ff,
    emissive: 0x052852,
    edgeColor: 0x9cf5ff,
    coreColor: 0x00e5ff,
    accentStripColor: 0x26d9ff,
    headArmorColor: 0x05182e,
    headEmissive: 0x062d54,
    eyeColor: 0xa6f7ff,
    mouthColor: 0x00e5ff,
    trailColor: 0x00c8ff,
    scalePalette: ['#021024', '#084b8a', '#00c8ff', '#9cf5ff']
  },
  inferno: {
    id: 'inferno',
    name: 'Inferno Serpent',
    rarity: 'Core',
    unlockedByDefault: true,
    bodyColor: 0xff5a00,
    emissive: 0x7a1a00,
    edgeColor: 0xffc04d,
    coreColor: 0xff3b00,
    accentStripColor: 0xffaa00,
    headArmorColor: 0x260b06,
    headEmissive: 0x701e00,
    eyeColor: 0xffe066,
    mouthColor: 0xff6a00,
    trailColor: 0xff6a00,
    scalePalette: ['#1c0602', '#7a1f05', '#ff6e1a', '#ffd166']
  },
  shadow: {
    id: 'shadow',
    name: 'Shadow Serpent',
    rarity: 'Core',
    unlockedByDefault: true,
    bodyColor: 0x7b2cbf,
    emissive: 0x2a084d,
    edgeColor: 0xe0aaff,
    coreColor: 0x9d4edd,
    accentStripColor: 0xc77dff,
    headArmorColor: 0x160728,
    headEmissive: 0x451078,
    eyeColor: 0xff77ff,
    mouthColor: 0xc77dff,
    trailColor: 0x9d4edd,
    scalePalette: ['#0d0318', '#421275', '#9d4edd', '#e0aaff']
  },
  electric: {
    id: 'electric',
    name: 'Electric Serpent',
    rarity: 'Core',
    unlockedByDefault: true,
    bodyColor: 0x00e676,
    emissive: 0x00522b,
    edgeColor: 0xb7ff5e,
    coreColor: 0x00ffaa,
    accentStripColor: 0x00ff88,
    headArmorColor: 0x062417,
    headEmissive: 0x005a35,
    eyeColor: 0xeaff6b,
    mouthColor: 0x00ff99,
    trailColor: 0x00ff88,
    scalePalette: ['#02160c', '#0b5c34', '#1ae67c', '#b7ff5e']
  },
  prismatic_gold: {
    id: 'prismatic_gold',
    name: 'Solar Prime',
    rarity: 'Rare Unlock (Lv.3)',
    unlockedByDefault: false,
    unlockLevel: 3,
    bodyColor: 0xffcc33,
    emissive: 0x664400,
    edgeColor: 0xfff3b0,
    coreColor: 0xffaa00,
    accentStripColor: 0xffd166,
    headArmorColor: 0x2b1d05,
    headEmissive: 0x7a5200,
    eyeColor: 0xffffff,
    mouthColor: 0xffd166,
    trailColor: 0xffd166,
    scalePalette: ['#1c1202', '#7a5207', '#f0b829', '#fff3b0']
  },
  cosmic_void: {
    id: 'cosmic_void',
    name: 'Apex Singularity',
    rarity: 'Mythic Unlock (Lv.5)',
    unlockedByDefault: false,
    unlockLevel: 5,
    bodyColor: 0xff2a9d,
    emissive: 0x52003a,
    edgeColor: 0x7df9ff,
    coreColor: 0xff55cc,
    accentStripColor: 0x00f5d4,
    headArmorColor: 0x1d0626,
    headEmissive: 0x5e0059,
    eyeColor: 0x00ffff,
    mouthColor: 0xff2a9d,
    trailColor: 0xff2a9d,
    scalePalette: ['#14021c', '#630c57', '#e62e96', '#7df9ff']
  }
};

export const SNAKE_STYLES = {
  heads: [
    { id: 'cyber_viper', name: 'Real Viper' },
    { id: 'mech_cobra', name: 'King Cobra' },
    { id: 'apex_dragon', name: 'Apex Dragon' },
    { id: 'cyber_mech', name: 'Cyber Mech' }
  ],
  eyes: [
    { id: 'twin_core', name: 'Reptile Slit' },
    { id: 'visor', name: 'Mech Visor' },
    { id: 'quad_sensor', name: 'Quad Array' }
  ],
  bodies: [
    { id: 'pill', name: 'Smooth Viper' },
    { id: 'hex', name: 'Keeled Ridge' },
    { id: 'scale', name: 'Spined Serpent' }
  ],
  tails: [
    { id: 'auto', name: 'Signature Default' },
    { id: 'classic', name: 'Classic Tail' },
    { id: 'blade', name: 'Blade Tail' },
    { id: 'crystal', name: 'Crystal Spikes' },
    { id: 'energy', name: 'Energy Trail' },
    { id: 'feather', name: 'Feather Tail' },
    { id: 'ring', name: 'Ring Tail' },
    { id: 'whip', name: 'Whip Tail' },
    { id: 'flame', name: 'Flame Tail' }
  ]
};

/**
 * Generates seamless procedural textures matching head and body skin:
 * - Dorsal/flank overlapping diamond reptile scales with subtle organic variation & glowing scale-edge veins
 * - Transverse muscular ventral belly scutes arranged in wide horizontal rows
 */
export function createSerpentSkinTextures(skin) {
  const palette = skin.scalePalette || SNAKE_SKINS.neon.scalePalette;
  const [darkCol, midCol, lightCol, glowCol] = palette;

  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = size;
  emissiveCanvas.height = size;
  const ectx = emissiveCanvas.getContext('2d');

  cctx.fillStyle = darkCol;
  cctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#121212';
  bctx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  // Subtle internal cybernetic energy veins beneath scales
  ectx.strokeStyle = glowCol;
  ectx.globalAlpha = 0.28;
  ectx.lineWidth = 2.5;
  for (let v = 0; v < 5; v++) {
    const xBase = (v / 5) * size + 42;
    ectx.beginPath();
    ectx.moveTo(xBase, 0);
    ectx.bezierCurveTo(xBase + 22, size * 0.33, xBase - 22, size * 0.66, xBase, size);
    ectx.stroke();
  }
  ectx.globalAlpha = 1.0;

  // Small overlapping reptile scales along body direction (vertical V along body)
  const cols = 16;
  const rows = 20;
  const w = size / cols;
  const h = size / rows;

  // Deterministic pseudo-random for organic scale-to-scale variation
  const hash = (a, b) => {
    const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };

  for (let r = -1; r <= rows + 1; r++) {
    const ox = (r % 2) * (w * 0.5);
    for (let c = -1; c <= cols + 1; c++) {
      const cx = c * w + ox;
      const cy = r * h;
      const jitter = hash(c, r);

      const traceScale = (ctx) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy - h * 0.65);
        ctx.quadraticCurveTo(cx + w * 0.54, cy - h * 0.14, cx + w * 0.44, cy + h * 0.36);
        ctx.quadraticCurveTo(cx, cy + h * 0.74, cx - w * 0.44, cy + h * 0.36);
        ctx.quadraticCurveTo(cx - w * 0.54, cy - h * 0.14, cx, cy - h * 0.65);
        ctx.closePath();
      };

      // Color gradient with organic variation & reflective scale edges
      traceScale(cctx);
      const cGrad = cctx.createLinearGradient(cx, cy - h * 0.55, cx, cy + h * 0.65);
      cGrad.addColorStop(0, darkCol);
      cGrad.addColorStop(0.45, jitter > 0.3 ? midCol : darkCol);
      cGrad.addColorStop(0.85, lightCol);
      cGrad.addColorStop(1, darkCol);
      cctx.fillStyle = cGrad;
      cctx.fill();
      cctx.lineWidth = 1.4;
      cctx.strokeStyle = 'rgba(0, 0, 0, 0.78)';
      cctx.stroke();

      // Bump height for crisp scale ridges
      traceScale(bctx);
      const bGrad = bctx.createLinearGradient(cx, cy - h * 0.55, cx, cy + h * 0.65);
      bGrad.addColorStop(0, '#3a3a3a');
      bGrad.addColorStop(0.55, '#dcdcdc');
      bGrad.addColorStop(0.9, '#ffffff');
      bGrad.addColorStop(1, '#141414');
      bctx.fillStyle = bGrad;
      bctx.fill();
      bctx.lineWidth = 1.4;
      bctx.strokeStyle = '#080808';
      bctx.stroke();

      // Glowing neon outlines along selected cybernetic dorsal/flank scales
      if (jitter > 0.84) {
        traceScale(ectx);
        ectx.strokeStyle = glowCol;
        ectx.lineWidth = 1.8;
        ectx.globalAlpha = 0.72;
        ectx.stroke();
        ectx.globalAlpha = 1.0;
      }
    }
  }

  // Separate larger transverse ventral belly scutes texture (wide horizontal plates)
  const bellyCanvas = document.createElement('canvas');
  bellyCanvas.width = 256;
  bellyCanvas.height = 256;
  const belCtx = bellyCanvas.getContext('2d');

  const bellyBumpCanvas = document.createElement('canvas');
  bellyBumpCanvas.width = 256;
  bellyBumpCanvas.height = 256;
  const belBumpCtx = bellyBumpCanvas.getContext('2d');

  belCtx.fillStyle = darkCol;
  belCtx.fillRect(0, 0, 256, 256);
  belBumpCtx.fillStyle = '#181818';
  belBumpCtx.fillRect(0, 0, 256, 256);

  const scuteRows = 12;
  const sh = 256 / scuteRows;
  for (let r = 0; r < scuteRows; r++) {
    const y = r * sh;
    const gCol = belCtx.createLinearGradient(0, y, 0, y + sh);
    gCol.addColorStop(0, midCol);
    gCol.addColorStop(0.55, lightCol);
    gCol.addColorStop(0.92, midCol);
    gCol.addColorStop(1, darkCol);
    belCtx.fillStyle = gCol;
    belCtx.fillRect(0, y + 1, 256, sh - 2);

    // Glowing seam edge between transverse scutes
    belCtx.fillStyle = glowCol;
    belCtx.globalAlpha = 0.22;
    belCtx.fillRect(0, y + sh - 2, 256, 1.5);
    belCtx.globalAlpha = 1.0;

    const gBump = belBumpCtx.createLinearGradient(0, y, 0, y + sh);
    gBump.addColorStop(0, '#787878');
    gBump.addColorStop(0.5, '#f0f0f0');
    gBump.addColorStop(0.92, '#b0b0b0');
    gBump.addColorStop(1, '#101010');
    belBumpCtx.fillStyle = gBump;
    belBumpCtx.fillRect(0, y + 1, 256, sh - 2);
  }

  const wrapRepeat = (tex, rx, ry, srgb = false) => {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    dorsalMap: wrapRepeat(new THREE.CanvasTexture(colorCanvas), 1.0, 1.0, true),
    dorsalBumpMap: wrapRepeat(new THREE.CanvasTexture(bumpCanvas), 1.0, 1.0, false),
    dorsalEmissiveMap: wrapRepeat(new THREE.CanvasTexture(emissiveCanvas), 1.0, 1.0, true),
    bellyMap: wrapRepeat(new THREE.CanvasTexture(bellyCanvas), 1.0, 1.4, true),
    bellyBumpMap: wrapRepeat(new THREE.CanvasTexture(bellyBumpCanvas), 1.0, 1.4, false)
  };
}

/**
 * Lofts a seamless, anatomical 3D reptile upper cranium BufferGeometry along Z:
 * - Wide flared viper temporal cheeks at rear (-Z)
 * - Sculpted raised supraorbital brow ridges overhanging recessed eye sockets
 * - Recessed central prefrontal valley between the brows
 * - Sleek low-profile tapered rounded snout at +Z
 */
function createOrganicCraniumGeometry() {
  const zSteps = 22;
  const uSteps = 28;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let zi = 0; zi <= zSteps; zi++) {
    const t = zi / zSteps;
    const z = -0.75 + t * 1.77;

    let rx;
    if (t < 0.28) {
      rx = 0.50 + Math.sin((t / 0.28) * (Math.PI / 2)) * 0.26;
    } else if (t < 0.58) {
      const k = (t - 0.28) / 0.30;
      rx = 0.76 - k * 0.23;
    } else {
      const k = Math.min(1, Math.max(0, (t - 0.58) / 0.42));
      rx = 0.53 * Math.pow(Math.max(0, 1 - k * 0.86), 0.78);
    }

    const ryTop =
      t < 0.35
        ? 0.32 + (t / 0.35) * 0.09
        : 0.41 * (1 - Math.pow(Math.max(0, (t - 0.35) / 0.65), 1.45) * 0.72);
    const ryBot = 0.10 * (1 - t * 0.65);

    const browEnv = Math.exp(-Math.pow((t - 0.54) / 0.17, 2));
    const eyeSocketEnv = Math.exp(-Math.pow((t - 0.56) / 0.08, 2));

    for (let ui = 0; ui <= uSteps; ui++) {
      const u = ui / uSteps;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      let x = cosT * rx;
      let y;

      if (sinT >= 0) {
        y = sinT * ryTop;
        const ridgeWeight = Math.exp(-Math.pow((Math.abs(cosT) - 0.58) / 0.22, 2));
        y += browEnv * ridgeWeight * 0.16;

        const centerGroove = Math.exp(-Math.pow(cosT / 0.24, 2));
        y -= browEnv * centerGroove * 0.055;

        const socketWeight =
          Math.exp(-Math.pow((Math.abs(cosT) - 0.92) / 0.16, 2)) * (1 - sinT * 0.6);
        x -= Math.sign(cosT) * eyeSocketEnv * socketWeight * 0.07;
      } else {
        y = sinT * ryBot;
      }

      if (t > 0.94) {
        const cap = (1 - t) / 0.06;
        x *= 0.25 + 0.75 * Math.sqrt(Math.max(0, cap));
        y *= 0.35 + 0.65 * Math.sqrt(Math.max(0, cap));
      }

      positions.push(x, y + 0.06, z);
      uvs.push(u * 1.15, t * 1.15);
    }
  }

  for (let zi = 0; zi < zSteps; zi++) {
    for (let ui = 0; ui < uSteps; ui++) {
      const a = zi * (uSteps + 1) + ui;
      const b = a + uSteps + 1;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, c, b, c, d, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createOrganicJawGeometry() {
  const zSteps = 14;
  const uSteps = 20;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let zi = 0; zi <= zSteps; zi++) {
    const t = zi / zSteps;
    const z = -0.68 + t * 1.62;
    const rx =
      t < 0.3
        ? 0.44 + (t / 0.3) * 0.20
        : 0.64 * Math.pow(Math.max(0, 1 - ((t - 0.3) / 0.7) * 0.85), 0.78);
    const ry = 0.11 * (1 - t * 0.45);

    for (let ui = 0; ui <= uSteps; ui++) {
      const u = ui / uSteps;
      const theta = u * Math.PI * 2;
      let x = Math.cos(theta) * rx;
      let y = Math.sin(theta) * ry;
      if (Math.sin(theta) > 0) y *= 0.35;
      if (t > 0.93) {
        const cap = Math.sqrt(Math.max(0, (1 - t) / 0.07));
        x *= 0.3 + 0.7 * cap;
        y *= 0.3 + 0.7 * cap;
      }
      positions.push(x, y, z);
      uvs.push(u, t);
    }
  }

  for (let zi = 0; zi < zSteps; zi++) {
    for (let ui = 0; ui < uSteps; ui++) {
      const a = zi * (uSteps + 1) + ui;
      const b = a + uSteps + 1;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, c, b, c, d, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createCobraHoodGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.35);
  shape.bezierCurveTo(0.85, 0.32, 1.38, -0.15, 1.26, -0.78);
  shape.bezierCurveTo(1.08, -1.28, 0.56, -1.52, 0, -1.48);
  shape.bezierCurveTo(-0.56, -1.52, -1.08, -1.28, -1.26, -0.78);
  shape.bezierCurveTo(-1.38, -0.15, -0.85, 0.32, 0, 0.35);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.07,
    bevelSegments: 3,
    curveSegments: 16
  });
  geo.rotateX(Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const arch = Math.cos(Math.min(1, Math.abs(x) / 1.35) * Math.PI * 0.5) * 0.28;
    const droop = -Math.pow(Math.abs(x) / 1.35, 2) * 0.18;
    pos.setY(i, y + arch + droop + 0.18);
    pos.setZ(i, z - 0.52);
  }
  geo.computeVertexNormals();
  return geo;
}

function createDragonHornGeometry(side) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.36, 0.38, -0.12),
    new THREE.Vector3(side * 0.58, 0.66, -0.56),
    new THREE.Vector3(side * 0.74, 0.78, -1.08),
    new THREE.Vector3(side * 0.64, 0.94, -1.48)
  ]);
  const geo = new THREE.TubeGeometry(curve, 16, 0.095, 8, false);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const ringIdx = Math.floor(i / 9);
    const t = Math.min(1, ringIdx / 16);
    curve.getPointAt(t, c);
    v.fromBufferAttribute(pos, i).sub(c).multiplyScalar(1 - t * 0.84).add(c);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createSegmentGeometryLibrary() {
  const craniumGeo = createOrganicCraniumGeometry();
  const jawGeo = createOrganicJawGeometry();
  const cobraHoodGeo = createCobraHoodGeometry();
  const dragonHornL = createDragonHornGeometry(-1);
  const dragonHornR = createDragonHornGeometry(1);

  return {
    craniumGeo,
    craniumEdgesGeo: new THREE.EdgesGeometry(craniumGeo, 24),
    jawGeo,
    cobraHoodGeo,
    cobraHoodEdgesGeo: new THREE.EdgesGeometry(cobraHoodGeo, 24),
    dragonHornL,
    dragonHornR
  };
}

export class SerpentHead {
  constructor(geoLib, materials, customization) {
    this.group = new THREE.Group();
    this.materials = materials;
    this.jawGroup = null;
    this.mouthMesh = null;
    this.build(geoLib, customization);
  }

  build(geoLib, customization) {
    while (this.group.children.length > 0) {
      this.group.remove(this.group.children[0]);
    }

    const headStyle = customization.headStyle || 'cyber_viper';
    const isMech = headStyle === 'cyber_mech';
    // Organic heads share the exact crystalline scale material of the neck/body!
    const skullMat = isMech ? this.materials.mechArmor : this.materials.headArmor;

    const cranium = new THREE.Mesh(geoLib.craniumGeo, skullMat);
    cranium.castShadow = true;
    this.group.add(cranium);

    if (isMech) {
      const edges = new THREE.LineSegments(geoLib.craniumEdgesGeo, this.materials.edge);
      this.group.add(edges);
    }

    // Recessed snout nostril slits
    for (const side of [-1, 1]) {
      const nostril = new THREE.Mesh(
        new THREE.SphereGeometry(0.024, 8, 8),
        this.materials.mechArmor
      );
      nostril.position.set(side * 0.095, 0.165, 0.90);
      this.group.add(nostril);
    }

    // Deep-set glowing reptilian eyes inside sculpted orbital sockets
    const eyeStyle = customization.eyeStyle || 'twin_core';
    if (eyeStyle === 'visor') {
      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 0.09, 0.36),
        this.materials.eye
      );
      visor.position.set(0, 0.25, 0.42);
      this.group.add(visor);
    } else if (eyeStyle === 'quad_sensor') {
      const coords = [
        [-0.44, 0.24, 0.27],
        [0.44, 0.24, 0.27],
        [-0.57, 0.20, -0.02],
        [0.57, 0.20, -0.02]
      ];
      for (const [ex, ey, ez] of coords) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), this.materials.eye);
        eye.position.set(ex, ey, ez);
        this.group.add(eye);
      }
    } else {
      for (const side of [-1, 1]) {
        const socket = new THREE.Group();
        socket.position.set(side * 0.44, 0.24, 0.26);
        socket.rotation.y = side * 0.42;

        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.118, 12, 12), this.materials.eye);
        eye.scale.set(0.66, 0.82, 1.25);
        socket.add(eye);

        const pupil = new THREE.Mesh(
          new THREE.BoxGeometry(0.036, 0.14, 0.055),
          this.materials.mechArmor
        );
        pupil.position.set(side * 0.068, 0, 0.035);
        socket.add(pupil);

        this.group.add(socket);
      }
    }

    // Articulated Lower Jaw + Glowing Inner Mouth & Fangs
    this.jawGroup = new THREE.Group();
    this.jawGroup.position.set(0, -0.06, 0);

    const lowerJaw = new THREE.Mesh(geoLib.jawGeo, skullMat);
    this.jawGroup.add(lowerJaw);

    this.mouthMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.06, 0.56),
      this.materials.mouth
    );
    this.mouthMesh.position.set(0, 0.06, 0.34);
    this.jawGroup.add(this.mouthMesh);

    for (const side of [-1, 1]) {
      const fang = new THREE.Mesh(
        new THREE.ConeGeometry(0.038, 0.17, 5),
        this.materials.eye
      );
      fang.rotation.x = Math.PI;
      fang.position.set(side * 0.17, -0.02, 0.72);
      this.group.add(fang);
    }
    this.group.add(this.jawGroup);

    // Head-style silhouettes blending seamlessly into the neck
    if (headStyle === 'mech_cobra') {
      const hood = new THREE.Mesh(geoLib.cobraHoodGeo, skullMat);
      hood.rotation.x = 0.06;
      this.group.add(hood);

      const hoodEdges = new THREE.LineSegments(geoLib.cobraHoodEdgesGeo, this.materials.edge);
      hoodEdges.rotation.x = 0.06;
      this.group.add(hoodEdges);

      for (const side of [-1, 1]) {
        const mark = new THREE.Mesh(
          new THREE.TorusGeometry(0.16, 0.026, 6, 16),
          this.materials.accentStrip
        );
        mark.rotation.x = Math.PI / 2 + 0.06;
        mark.position.set(side * 0.66, 0.30, -0.78);
        this.group.add(mark);
      }
    } else if (headStyle === 'apex_dragon') {
      const hornL = new THREE.Mesh(geoLib.dragonHornL, skullMat);
      const hornR = new THREE.Mesh(geoLib.dragonHornR, skullMat);
      this.group.add(hornL, hornR);

      for (const side of [-1, 1]) {
        const cheekHorn = new THREE.Mesh(
          new THREE.ConeGeometry(0.085, 0.55, 6),
          this.materials.accentStrip
        );
        cheekHorn.rotation.x = -Math.PI * 0.48;
        cheekHorn.rotation.z = side * -0.58;
        cheekHorn.position.set(side * 0.76, 0.08, -0.45);
        this.group.add(cheekHorn);
      }

      for (let s = 0; s < 4; s++) {
        const spine = new THREE.Mesh(
          new THREE.ConeGeometry(0.065, 0.28 - s * 0.03, 4),
          this.materials.accentStrip
        );
        spine.rotation.x = -0.5;
        spine.position.set(0, 0.46 - s * 0.02, 0.14 - s * 0.28);
        this.group.add(spine);
      }
    } else if (headStyle === 'cyber_mech') {
      const visorCrown = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.09, 0.32),
        this.materials.innerVeins
      );
      visorCrown.position.set(0, 0.42, 0.24);
      this.group.add(visorCrown);

      for (const side of [-1, 1]) {
        const plate = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.26, 0.84),
          this.materials.dorsalSkin
        );
        plate.position.set(side * 0.68, 0.14, -0.18);
        plate.rotation.y = side * -0.16;
        this.group.add(plate);

        const antenna = new THREE.Mesh(
          new THREE.CylinderGeometry(0.028, 0.045, 0.78, 6),
          this.materials.accentStrip
        );
        antenna.rotation.x = -0.92;
        antenna.position.set(side * 0.52, 0.48, -0.62);
        this.group.add(antenna);
      }
    }
  }
}
