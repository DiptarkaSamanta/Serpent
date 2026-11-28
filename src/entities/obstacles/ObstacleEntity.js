import * as THREE from 'three';

export class ObstacleEntity {
  constructor(type, config, cellSize) {
    this.type = type;
    this.x = config.x;
    this.z = config.z;
    this.dimension = config.dimension || 'both';
    this.cellSize = cellSize;
    this.cells = config.cells || [{ x: config.x, z: config.z }];
    this.pairId = config.pairId || null;
    this.targetPortal = null;
    this.group = new THREE.Group();
    this.disposables = [];

    this.timer = config.phaseOffset || 0;
    this.state = 'idle'; // 'idle' | 'warning' | 'active'
    this.lethal = false;
    this.patrolAxis = config.patrolAxis || 'x';
    this.patrolRange = config.patrolRange || 0;
    this.originX = config.x;
    this.originZ = config.z;
    this.triggered = false;

    this.buildModel(config);
  }

  track(res) {
    this.disposables.push(res);
    return res;
  }

  buildModel(config) {
    const cs = this.cellSize;

    if (this.type === 'laser_gate') {
      const spanCells = this.cells.length;
      const first = this.cells[0];
      const last = this.cells[spanCells - 1];
      const cx = ((first.x + last.x) * 0.5) * cs;
      const cz = ((first.z + last.z) * 0.5) * cs;
      const horizontal = first.z === last.z;
      const beamLen = Math.max(1, spanCells - 1) * cs + cs * 0.7;

      const postGeo = this.track(new THREE.CylinderGeometry(0.22, 0.28, 1.5, 8));
      const postMat = this.track(
        new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          emissive: 0xff2244,
          emissiveIntensity: 0.7
        })
      );

      const postA = new THREE.Mesh(postGeo, postMat);
      postA.position.set(first.x * cs, 0.75, first.z * cs);
      const postB = new THREE.Mesh(postGeo, postMat);
      postB.position.set(last.x * cs, 0.75, last.z * cs);
      this.group.add(postA, postB);

      const beamGeo = this.track(
        new THREE.CylinderGeometry(0.14, 0.14, beamLen, 8)
      );
      if (horizontal) beamGeo.rotateZ(Math.PI / 2);
      else beamGeo.rotateX(Math.PI / 2);

      this.beamMat = this.track(
        new THREE.MeshBasicMaterial({
          color: 0xff2244,
          transparent: true,
          opacity: 0.9
        })
      );
      this.beamMesh = new THREE.Mesh(beamGeo, this.beamMat);
      this.beamMesh.position.set(cx, 0.7, cz);
      this.group.add(this.beamMesh);
      return;
    }

    if (this.type === 'rotating_blade') {
      this.group.position.set(this.x * cs, 0, this.z * cs);

      const baseGeo = this.track(new THREE.CylinderGeometry(0.55, 0.65, 0.16, 16));
      const baseMat = this.track(
        new THREE.MeshStandardMaterial({
          color: 0x1a1e2e,
          emissive: 0xff5500,
          emissiveIntensity: 0.65
        })
      );
      const base = new THREE.Mesh(baseGeo, baseMat);
      base.position.y = 0.08;
      this.group.add(base);

      this.rotor = new THREE.Group();
      this.rotor.position.y = 0.62;
      const bladeGeo = this.track(new THREE.BoxGeometry(cs * 1.35, 0.1, 0.24));
      const bladeMat = this.track(
        new THREE.MeshStandardMaterial({
          color: 0xff7b00,
          emissive: 0xff3300,
          emissiveIntensity: 1.35,
          metalness: 0.9,
          roughness: 0.2
        })
      );
      const b1 = new THREE.Mesh(bladeGeo, bladeMat);
      const b2 = new THREE.Mesh(bladeGeo, bladeMat);
      b2.rotation.y = Math.PI / 2;
      this.rotor.add(b1, b2);
      this.group.add(this.rotor);
      this.lethal = true;
      return;
    }

    if (this.type === 'electric_wall') {
      const postGeo = this.track(new THREE.CylinderGeometry(0.18, 0.24, 1.8, 6));
      const postMat = this.track(
        new THREE.MeshStandardMaterial({
          color: 0x0f2544,
          emissive: 0x00d9ff,
          emissiveIntensity: 1.1
        })
      );

      for (const c of this.cells) {
        const p = new THREE.Mesh(postGeo, postMat);
        p.position.set(c.x * cs, 0.9, c.z * cs);
        this.group.add(p);
      }

      const first = this.cells[0];
      const last = this.cells[this.cells.length - 1];
      const cx = ((first.x + last.x) * 0.5) * cs;
      const cz = ((first.z + last.z) * 0.5) * cs;
      const horiz = first.z === last.z;
      const len = Math.max(1, this.cells.length - 1) * cs + cs * 0.5;

      const arcGeo = this.track(
        new THREE.BoxGeometry(horiz ? len : 0.18, 0.85, horiz ? 0.18 : len)
      );
      this.arcMat = this.track(
        new THREE.MeshBasicMaterial({
          color: 0x00f0ff,
          transparent: true,
          opacity: 0.68,
          blending: THREE.AdditiveBlending
        })
      );
      this.arcMesh = new THREE.Mesh(arcGeo, this.arcMat);
      this.arcMesh.position.set(cx, 0.85, cz);
      this.group.add(this.arcMesh);
      this.lethal = false; // Drains energy & disables abilities on contact/proximity
      return;
    }

    if (this.type === 'spike_trap') {
      this.group.position.set(this.x * cs, 0, this.z * cs);
      const padGeo = this.track(new THREE.BoxGeometry(cs * 0.86, 0.08, cs * 0.86));
      this.padMat = this.track(
        new THREE.MeshStandardMaterial({
          color: 0x1e131e,
          emissive: 0xffaa00,
          emissiveIntensity: 0.45
        })
      );
      const pad = new THREE.Mesh(padGeo, this.padMat);
      pad.position.y = 0.04;
      this.group.add(pad);

      this.spikesGroup = new THREE.Group();
      const spikeGeo = this.track(new THREE.ConeGeometry(0.14, 0.95, 5));
      const spikeMat = this.track(
        new THREE.MeshStandardMaterial({
          color: 0xff385c,
          emissive: 0xcc0033,
          emissiveIntensity: 1.1,
          metalness: 0.8,
          roughness: 0.2
        })
      );
      const offsets = [
        [-0.32, -0.32],
        [0.32, -0.32],
        [0, 0],
        [-0.32, 0.32],
        [0.32, 0.32]
      ];
      for (const [ox, oz] of offsets) {
        const s = new THREE.Mesh(spikeGeo, spikeMat);
        s.position.set(ox, 0.45, oz);
        this.spikesGroup.add(s);
      }
      this.spikesGroup.position.y = -0.85;
      this.group.add(this.spikesGroup);
      return;
    }

    if (this.type === 'portal') {
      this.group.position.set(this.x * cs, 0.75, this.z * cs);
      const outerGeo = this.track(new THREE.TorusGeometry(0.62, 0.08, 10, 32));
      const outerMat = this.track(
        new THREE.MeshBasicMaterial({
          color: 0xb5179e,
          transparent: true,
          opacity: 0.95
        })
      );
      this.portalOuter = new THREE.Mesh(outerGeo, outerMat);
      this.portalOuter.rotation.x = Math.PI / 2;
      this.group.add(this.portalOuter);

      const innerGeo = this.track(new THREE.CircleGeometry(0.54, 24));
      const innerMat = this.track(
        new THREE.MeshBasicMaterial({
          color: 0x00f5d4,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide
        })
      );
      this.portalInner = new THREE.Mesh(innerGeo, innerMat);
      this.portalInner.rotation.x = Math.PI / 2;
      this.group.add(this.portalInner);
      return;
    }
  }

  occupiesCell(gx, gz) {
    return this.cells.some((c) => c.x === gx && c.z === gz);
  }

  update(dt, time, snakeHeadCell, activeDimension) {
    const dimVisible = this.dimension === 'both' || this.dimension === activeDimension;
    this.group.visible = dimVisible;
    if (!dimVisible) return;

    if (this.type === 'laser_gate') {
      this.timer = (this.timer + dt) % 5.4;
      if (this.timer < 2.2) {
        this.state = 'idle';
        this.lethal = false;
        this.beamMesh.visible = false;
      } else if (this.timer < 3.1) {
        this.state = 'warning';
        this.lethal = false;
        this.beamMesh.visible = Math.sin(time * 36) > 0;
        this.beamMat.color.setHex(0xffaa00);
        this.beamMesh.scale.set(0.4, 1, 0.4);
      } else {
        this.state = 'active';
        this.lethal = true;
        this.beamMesh.visible = true;
        this.beamMat.color.setHex(0xff2244);
        this.beamMesh.scale.set(1.15, 1, 1.15);
      }
      return;
    }

    if (this.type === 'rotating_blade') {
      this.rotor.rotation.y += dt * 7.5;
      if (this.patrolRange > 0) {
        this.timer += dt * 1.4;
        const offset = Math.round(Math.sin(this.timer) * this.patrolRange);
        this.x = this.originX + (this.patrolAxis === 'x' ? offset : 0);
        this.z = this.originZ + (this.patrolAxis === 'z' ? offset : 0);
        this.cells = [{ x: this.x, z: this.z }];
        const tx = this.x * this.cellSize;
        const tz = this.z * this.cellSize;
        this.group.position.x += (tx - this.group.position.x) * Math.min(1, dt * 10);
        this.group.position.z += (tz - this.group.position.z) * Math.min(1, dt * 10);
      }
      return;
    }

    if (this.type === 'electric_wall') {
      const flicker = 0.55 + 0.45 * Math.sin(time * 28 + this.x);
      this.arcMat.opacity = flicker;
      return;
    }

    if (this.type === 'spike_trap') {
      const dist = Math.abs(snakeHeadCell.x - this.x) + Math.abs(snakeHeadCell.z - this.z);
      if (this.state === 'idle' && dist <= 3) {
        this.state = 'warning';
        this.timer = 0.58;
      }

      if (this.state === 'warning') {
        this.timer -= dt;
        this.padMat.emissive.setHex(0xffaa00);
        this.padMat.emissiveIntensity = 0.8 + Math.sin(time * 40) * 0.7;
        if (this.timer <= 0) {
          this.state = 'active';
          this.timer = 1.7;
          this.lethal = true;
        }
      } else if (this.state === 'active') {
        this.timer -= dt;
        this.padMat.emissive.setHex(0xff2244);
        this.padMat.emissiveIntensity = 1.5;
        this.spikesGroup.position.y += (0 - this.spikesGroup.position.y) * Math.min(1, dt * 18);
        if (this.timer <= 0) {
          this.state = 'idle';
          this.lethal = false;
        }
      } else {
        this.padMat.emissive.setHex(0xffaa00);
        this.padMat.emissiveIntensity = 0.35;
        this.spikesGroup.position.y += (-0.85 - this.spikesGroup.position.y) * Math.min(1, dt * 8);
      }
      return;
    }

    if (this.type === 'portal') {
      this.portalOuter.rotation.z += dt * 2.5;
      this.portalInner.scale.setScalar(0.85 + Math.sin(time * 5) * 0.12);
    }
  }

  dispose() {
    for (const d of this.disposables) {
      if (d && typeof d.dispose === 'function') d.dispose();
    }
  }
}
