import * as THREE from 'three';

export class HunterDrone {
  constructor(x, z, cellSize, dimension = 'both') {
    this.x = x;
    this.z = z;
    this.cellSize = cellSize;
    this.dimension = dimension;
    this.stunTimer = 0;
    this.moveAccum = 0;
    this.stepDuration = 0.42;
    this.group = new THREE.Group();
    this.disposables = [];

    this.buildModel();
    this.group.position.set(x * cellSize, 0.95, z * cellSize);
  }

  track(res) {
    this.disposables.push(res);
    return res;
  }

  buildModel() {
    const bodyGeo = this.track(new THREE.OctahedronGeometry(0.48, 1));
    this.bodyMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x1a0b2e,
        emissive: 0xff2a9d,
        emissiveIntensity: 0.9,
        metalness: 0.85,
        roughness: 0.2
      })
    );
    const body = new THREE.Mesh(bodyGeo, this.bodyMat);
    this.group.add(body);

    const ringGeo = this.track(new THREE.TorusGeometry(0.72, 0.05, 8, 24));
    this.ringMat = this.track(new THREE.MeshBasicMaterial({ color: 0xff2a9d }));
    this.rotorRing = new THREE.Mesh(ringGeo, this.ringMat);
    this.rotorRing.rotation.x = Math.PI / 2;
    this.group.add(this.rotorRing);

    const eyeGeo = this.track(new THREE.SphereGeometry(0.16, 10, 10));
    const eyeMat = this.track(new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(0, 0.08, 0.42);
    this.group.add(eye);
  }

  stun(duration = 5.0) {
    this.stunTimer = Math.max(this.stunTimer, duration);
  }

  update(dt, time, activeDimension) {
    const vis = this.dimension === 'both' || this.dimension === activeDimension;
    this.group.visible = vis;
    if (!vis) return;

    if (this.stunTimer > 0) {
      this.stunTimer = Math.max(0, this.stunTimer - dt);
      this.bodyMat.emissive.setHex(0x00f0ff);
      this.ringMat.color.setHex(0x00f0ff);
      this.group.position.y = 0.72 + Math.sin(time * 24) * 0.08;
    } else {
      this.bodyMat.emissive.setHex(0xff2a9d);
      this.ringMat.color.setHex(0xff2a9d);
      this.rotorRing.rotation.z += dt * 6;
      this.group.position.y = 0.95 + Math.sin(time * 4.5 + this.x) * 0.14;
    }

    const tx = this.x * this.cellSize;
    const tz = this.z * this.cellSize;
    this.group.position.x += (tx - this.group.position.x) * Math.min(1, dt * 9);
    this.group.position.z += (tz - this.group.position.z) * Math.min(1, dt * 9);
  }

  dispose() {
    for (const d of this.disposables) {
      if (d && typeof d.dispose === 'function') d.dispose();
    }
  }
}
