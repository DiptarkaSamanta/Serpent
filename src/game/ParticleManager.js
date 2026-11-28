import * as THREE from 'three';

export class ParticleManager {
  constructor(scene, quality = 'high') {
    this.scene = scene;
    this.quality = quality;
    this.burstParticles = [];
    this.maxBurst = quality === 'low' ? 120 : quality === 'medium' ? 280 : 520;

    // Shared small particle geometry + per-color material pool
    this.sharedGeo = new THREE.OctahedronGeometry(0.11, 0);
    this.matCache = new Map();

    // Ambient floating dust motes
    this.dustCount = quality === 'low' ? 60 : quality === 'medium' ? 140 : 240;
    this.dustPositions = new Float32Array(this.dustCount * 3);
    this.dustSpeeds = new Float32Array(this.dustCount);
    for (let i = 0; i < this.dustCount; i++) {
      this.dustPositions[i * 3] = (Math.random() - 0.5) * 48;
      this.dustPositions[i * 3 + 1] = 0.4 + Math.random() * 9.5;
      this.dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 48;
      this.dustSpeeds[i] = 0.15 + Math.random() * 0.45;
    }

    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(this.dustPositions, 3));
    this.dustMat = new THREE.PointsMaterial({
      color: 0x55e8ff,
      size: 0.13,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.dustPoints = new THREE.Points(dustGeo, this.dustMat);
    this.scene.add(this.dustPoints);

    // Moving snake energy trail pool
    this.trailCount = 90;
    this.trailPositions = new Float32Array(this.trailCount * 3);
    this.trailColors = new Float32Array(this.trailCount * 3);
    this.trailLife = new Float32Array(this.trailCount);
    this.trailCursor = 0;

    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(this.trailPositions, 3));
    trailGeo.setAttribute('color', new THREE.BufferAttribute(this.trailColors, 3));
    this.trailMat = new THREE.PointsMaterial({
      size: 0.28,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.trailPoints = new THREE.Points(trailGeo, this.trailMat);
    this.trailPoints.frustumCulled = false;
    this.scene.add(this.trailPoints);

    this.tmpColor = new THREE.Color();
  }

  setDustColor(hex) {
    this.dustMat.color.set(hex);
  }

  setQuality(quality) {
    this.quality = quality;
    this.maxBurst = quality === 'low' ? 120 : quality === 'medium' ? 280 : 520;
    this.dustPoints.visible = quality !== 'low';
  }

  getMaterial(hex) {
    let mat = this.matCache.get(hex);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.matCache.set(hex, mat);
    }
    return mat;
  }

  spawnBurst(position, colorHex = 0x00f0ff, count = 18, speed = 5.5, life = 0.65) {
    const scaledCount = this.quality === 'low' ? Math.ceil(count * 0.4) : count;
    const mat = this.getMaterial(colorHex);
    for (let i = 0; i < scaledCount; i++) {
      if (this.burstParticles.length >= this.maxBurst) {
        const oldest = this.burstParticles.shift();
        this.scene.remove(oldest.mesh);
      }
      const mesh = new THREE.Mesh(this.sharedGeo, mat);
      mesh.position.copy(position);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.65;
      const spd = speed * (0.45 + Math.random() * 0.8);
      const vx = Math.cos(theta) * Math.sin(phi) * spd;
      const vy = Math.cos(phi) * spd * 0.9 + 1.2;
      const vz = Math.sin(theta) * Math.sin(phi) * spd;
      const scale = 0.7 + Math.random() * 0.9;
      mesh.scale.setScalar(scale);
      this.scene.add(mesh);
      this.burstParticles.push({
        mesh,
        vx,
        vy,
        vz,
        life,
        maxLife: life,
        baseScale: scale
      });
    }
  }

  spawnTrailPoint(position, colorHex = 0x00f0ff) {
    const idx = this.trailCursor;
    this.trailCursor = (this.trailCursor + 1) % this.trailCount;
    this.trailPositions[idx * 3] = position.x + (Math.random() - 0.5) * 0.25;
    this.trailPositions[idx * 3 + 1] = position.y + (Math.random() - 0.5) * 0.12;
    this.trailPositions[idx * 3 + 2] = position.z + (Math.random() - 0.5) * 0.25;
    this.tmpColor.set(colorHex);
    this.trailColors[idx * 3] = this.tmpColor.r;
    this.trailColors[idx * 3 + 1] = this.tmpColor.g;
    this.trailColors[idx * 3 + 2] = this.tmpColor.b;
    this.trailLife[idx] = 1.0;
  }

  update(dt, time) {
    // Update floating dust
    if (this.dustPoints.visible) {
      const posAttr = this.dustPoints.geometry.attributes.position;
      for (let i = 0; i < this.dustCount; i++) {
        let y = this.dustPositions[i * 3 + 1] + this.dustSpeeds[i] * dt;
        if (y > 10.2) y = 0.3;
        this.dustPositions[i * 3 + 1] = y;
        this.dustPositions[i * 3] += Math.sin(time * 0.5 + i) * 0.004;
      }
      posAttr.needsUpdate = true;
    }

    // Update snake trail fade
    const trailPos = this.trailPoints.geometry.attributes.position;
    const trailCol = this.trailPoints.geometry.attributes.color;
    for (let i = 0; i < this.trailCount; i++) {
      if (this.trailLife[i] > 0) {
        this.trailLife[i] = Math.max(0, this.trailLife[i] - dt * 1.45);
        this.trailPositions[i * 3 + 1] += dt * 0.28;
        const fade = this.trailLife[i];
        this.trailColors[i * 3] *= Math.pow(fade, dt * 2.5);
        this.trailColors[i * 3 + 1] *= Math.pow(fade, dt * 2.5);
        this.trailColors[i * 3 + 2] *= Math.pow(fade, dt * 2.5);
      } else {
        this.trailPositions[i * 3 + 1] = -999;
      }
    }
    trailPos.needsUpdate = true;
    trailCol.needsUpdate = true;

    // Update bursts
    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const p = this.burstParticles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.burstParticles.splice(i, 1);
        continue;
      }
      p.vy -= 9.5 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 5;
      p.mesh.rotation.y += dt * 6;
      const ratio = p.life / p.maxLife;
      p.mesh.scale.setScalar(p.baseScale * ratio);
    }
  }

  dispose() {
    this.sharedGeo.dispose();
    for (const mat of this.matCache.values()) mat.dispose();
    this.dustPoints.geometry.dispose();
    this.dustMat.dispose();
    this.trailPoints.geometry.dispose();
    this.trailMat.dispose();
  }
}
