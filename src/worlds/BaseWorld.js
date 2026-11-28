import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

export class BaseWorld {
  constructor(config) {
    this.id = config.id;
    this.name = config.name;
    this.subtitle = config.subtitle;
    this.unlockLevel = config.unlockLevel || 1;
    this.palette = config.palette;
    this.group = new THREE.Group();
    this.disposables = [];
    this.animatedProps = [];
    this.slippery = Boolean(config.slippery);
    this.gravityPulse = Boolean(config.gravityPulse);
    this.wrapChance = config.wrapChance || 0;
  }

  track(resource) {
    this.disposables.push(resource);
    return resource;
  }

  buildArenaBase(scene, gridSystem, quality = 'high') {
    const span = gridSystem.worldSpan;
    const half = span * 0.5;
    const p = this.palette;

    scene.background = new THREE.Color(p.bg);
    scene.fog = new THREE.FogExp2(p.fog, p.fogDensity || 0.015);

    // Subtle planar mirror reflector on High quality + glossy dark deck overlay
    if (quality === 'high') {
      const mirrorGeo = this.track(new THREE.PlaneGeometry(span + 16, span + 16));
      const reflector = new Reflector(mirrorGeo, {
        clipBias: 0.003,
        textureWidth: 512,
        textureHeight: 512,
        color: p.reflectorTint || 0x162436
      });
      reflector.rotation.x = -Math.PI / 2;
      reflector.position.y = -0.04;
      this.group.add(reflector);
      this.track(reflector.getRenderTarget());
    }

    const deckGeo = this.track(new THREE.PlaneGeometry(span + 22, span + 22));
    const deckMat = this.track(
      new THREE.MeshStandardMaterial({
        color: p.floorColor,
        roughness: 0.16,
        metalness: 0.85,
        transparent: quality === 'high',
        opacity: quality === 'high' ? 0.72 : 1.0
      })
    );
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.rotation.x = -Math.PI / 2;
    deck.position.y = -0.02;
    deck.receiveShadow = true;
    this.group.add(deck);

    // Primary perspective neon grid aligned strictly to cell boundaries
    const lines = [];
    const majorLines = [];
    const cs = gridSystem.cellSize;
    const n = gridSystem.halfSize;

    for (let i = -n - 0.5; i <= n + 0.5; i += 1) {
      const coord = i * cs;
      const isMajor = Math.abs(Math.round(i + 0.5)) % 4 === 0;
      const target = isMajor ? majorLines : lines;
      target.push(-half, 0.004, coord, half, 0.004, coord);
      target.push(coord, 0.004, -half, coord, 0.004, half);
    }

    const subGeo = this.track(new THREE.BufferGeometry());
    subGeo.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
    const subMat = this.track(
      new THREE.LineBasicMaterial({
        color: p.gridSub,
        transparent: true,
        opacity: 0.36
      })
    );
    this.group.add(new THREE.LineSegments(subGeo, subMat));

    const majGeo = this.track(new THREE.BufferGeometry());
    majGeo.setAttribute('position', new THREE.Float32BufferAttribute(majorLines, 3));
    const majMat = this.track(
      new THREE.LineBasicMaterial({
        color: p.gridMain,
        transparent: true,
        opacity: 0.82
      })
    );
    this.group.add(new THREE.LineSegments(majGeo, majMat));

    // Outer infinite horizon fade grid
    const outerGrid = new THREE.GridHelper(130, 52, p.gridMain, p.gridSub);
    outerGrid.position.y = -0.08;
    outerGrid.material.transparent = true;
    outerGrid.material.opacity = 0.18;
    this.group.add(outerGrid);
    this.track(outerGrid.geometry);
    this.track(outerGrid.material);

    // Glowing arena boundary rails + corner pylons
    const wallH = 0.72;
    const railMat = this.track(
      new THREE.MeshStandardMaterial({
        color: p.wallBase || 0x091628,
        emissive: p.gridMain,
        emissiveIntensity: 0.6,
        roughness: 0.25,
        metalness: 0.8
      })
    );
    const stripMat = this.track(
      new THREE.MeshBasicMaterial({
        color: p.accent || p.gridMain
      })
    );

    const railSpecs = [
      { w: span + 0.6, d: 0.36, x: 0, z: -half - 0.18 },
      { w: span + 0.6, d: 0.36, x: 0, z: half + 0.18 },
      { w: 0.36, d: span + 0.6, x: -half - 0.18, z: 0 },
      { w: 0.36, d: span + 0.6, x: half + 0.18, z: 0 }
    ];

    for (const r of railSpecs) {
      const geo = this.track(new THREE.BoxGeometry(r.w, wallH, r.d));
      const mesh = new THREE.Mesh(geo, railMat);
      mesh.position.set(r.x, wallH * 0.5, r.z);
      this.group.add(mesh);

      const stripGeo = this.track(new THREE.BoxGeometry(r.w * 0.99, 0.08, r.d * 0.99));
      const strip = new THREE.Mesh(stripGeo, stripMat);
      strip.position.set(r.x, wallH + 0.04, r.z);
      this.group.add(strip);
    }

    const pylonGeo = this.track(new THREE.BoxGeometry(0.95, 3.4, 0.95));
    const capGeo = this.track(new THREE.OctahedronGeometry(0.45, 0));
    const corners = [
      [-half - 0.25, -half - 0.25],
      [half + 0.25, -half - 0.25],
      [-half - 0.25, half + 0.25],
      [half + 0.25, half + 0.25]
    ];
    for (const [cx, cz] of corners) {
      const pylon = new THREE.Mesh(pylonGeo, railMat);
      pylon.position.set(cx, 1.7, cz);
      this.group.add(pylon);

      const cap = new THREE.Mesh(capGeo, stripMat);
      cap.position.set(cx, 4.1, cz);
      this.group.add(cap);
      this.animatedProps.push({ mesh: cap, type: 'spin_bob', baseY: 4.1 });
    }

    // Lighting
    const hemi = new THREE.HemisphereLight(p.hemiSky || 0x4cc9f0, p.hemiGround || 0x050914, 0.85);
    this.group.add(hemi);

    const dirLight = new THREE.DirectionalLight(p.keyLight || 0xcaf0f8, 1.65);
    dirLight.position.set(16, 28, 14);
    dirLight.castShadow = quality !== 'low';
    dirLight.shadow.mapSize.set(1024, 1024);
    this.group.add(dirLight);

    const rimLight = new THREE.DirectionalLight(p.rimLight || 0x7209b7, 0.9);
    rimLight.position.set(-20, 14, -18);
    this.group.add(rimLight);
  }

  buildDecorations(gridSystem) {
    // Subclasses override
  }

  getDimensionColorSwap(activeDimension) {
    if (activeDimension === 'purple') {
      return {
        gridMain: 0xb5179e,
        gridSub: 0x560bad,
        fog: 0x0e041b
      };
    }
    return {
      gridMain: this.palette.gridMain,
      gridSub: this.palette.gridSub,
      fog: this.palette.fog
    };
  }

  update(dt, time) {
    for (const prop of this.animatedProps) {
      if (prop.type === 'spin_bob') {
        prop.mesh.rotation.y += dt * 1.4;
        prop.mesh.position.y = prop.baseY + Math.sin(time * 2.5) * 0.22;
      } else if (prop.type === 'orbit') {
        prop.mesh.rotation.y += dt * prop.speed;
      } else if (prop.type === 'float') {
        prop.mesh.position.y = prop.baseY + Math.sin(time * prop.speed + prop.phase) * prop.amp;
      }
    }
  }

  mount(scene, gridSystem, quality) {
    this.buildArenaBase(scene, gridSystem, quality);
    this.buildDecorations(gridSystem);
    scene.add(this.group);
  }

  dispose(scene) {
    scene.remove(this.group);
    for (const d of this.disposables) {
      if (d && typeof d.dispose === 'function') {
        d.dispose();
      }
    }
    this.disposables = [];
    this.animatedProps = [];
  }
}
