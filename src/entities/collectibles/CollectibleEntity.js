import * as THREE from 'three';
import { COLLECTIBLE_TYPES } from './CollectibleTypes.js';

export class CollectibleEntity {
  constructor(typeId, gx, gz, cellSize, dimension = 'both', isFake = false) {
    this.typeId = typeId;
    this.spec = COLLECTIBLE_TYPES[typeId] || COLLECTIBLE_TYPES.plasma;
    this.x = gx;
    this.z = gz;
    this.cellSize = cellSize;
    this.dimension = dimension; // 'both' | 'cyan' | 'purple'
    this.isFake = isFake; // Used in Glitch Dimension
    this.age = 0;
    this.spawnDuration = 0.42;
    this.group = new THREE.Group();
    this.disposables = [];

    this.buildModel();
    this.group.position.set(gx * cellSize, 0.65, gz * cellSize);
  }

  buildModel() {
    const { color, emissive, ringColor } = this.spec;
    const isCore = this.typeId === 'magnetic' || this.typeId === 'ancient';

    // Core geometry distinct per collectible family
    let coreGeo;
    if (this.typeId === 'frozen') {
      coreGeo = new THREE.OctahedronGeometry(0.42, 0);
    } else if (this.typeId === 'quantum' || this.typeId === 'void') {
      coreGeo = new THREE.IcosahedronGeometry(0.38, 0);
    } else if (this.typeId === 'ancient') {
      coreGeo = new THREE.DodecahedronGeometry(0.44, 0);
    } else if (this.typeId === 'magnetic') {
      coreGeo = new THREE.TorusKnotGeometry(0.24, 0.08, 36, 8);
    } else if (this.typeId === 'life') {
      coreGeo = new THREE.OctahedronGeometry(0.39, 1);
    } else {
      coreGeo = new THREE.SphereGeometry(0.43, 18, 18);
    }

    const coreMat = new THREE.MeshPhysicalMaterial({
      color,
      emissive,
      emissiveIntensity: 1.3,
      transparent: true,
      opacity: 0.9,
      roughness: 0.1,
      metalness: 0.15,
      clearcoat: 1.0
    });
    this.coreMesh = new THREE.Mesh(coreGeo, coreMat);
    this.group.add(this.coreMesh);
    this.disposables.push(coreGeo, coreMat);

    // Inner bright plasma kernel
    const kernelGeo = new THREE.SphereGeometry(0.2, 10, 10);
    const kernelMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.kernelMesh = new THREE.Mesh(kernelGeo, kernelMat);
    this.group.add(this.kernelMesh);
    this.disposables.push(kernelGeo, kernelMat);

    // Orbital glowing ring(s)
    const ringGeo = new THREE.TorusGeometry(0.56, 0.032, 8, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: 0.9
    });
    this.ringA = new THREE.Mesh(ringGeo, ringMat);
    this.ringA.rotation.x = Math.PI * 0.35;
    this.group.add(this.ringA);
    this.disposables.push(ringGeo, ringMat);

    if (isCore || this.typeId === 'rainbow' || this.typeId === 'golden' || this.typeId === 'time') {
      this.ringB = new THREE.Mesh(ringGeo, ringMat);
      this.ringB.rotation.y = Math.PI * 0.4;
      this.group.add(this.ringB);
    }

    // Subtle stem / plasma halo for apple look
    if (!isCore) {
      const stemGeo = new THREE.ConeGeometry(0.08, 0.24, 5);
      const stemMat = new THREE.MeshBasicMaterial({ color: ringColor });
      const stem = new THREE.Mesh(stemGeo, stemMat);
      stem.position.y = 0.44;
      this.group.add(stem);
      this.disposables.push(stemGeo, stemMat);
    }

    // PointLight for primary glow on reflective floor
    this.light = new THREE.PointLight(color, 1.9, 6.5, 1.8);
    this.light.position.set(0, 0.2, 0);
    this.group.add(this.light);
  }

  setGridPosition(gx, gz) {
    this.x = gx;
    this.z = gz;
  }

  update(dt, time, activeDimension = 'cyan') {
    this.age += dt;
    const spawnScale = Math.min(1, this.age / this.spawnDuration);
    const ease = 1 - Math.pow(1 - spawnScale, 3);

    const visibleInDim = this.dimension === 'both' || this.dimension === activeDimension;
    this.coreMesh.material.opacity = visibleInDim ? 0.88 : 0.18;
    this.ringA.material.opacity = visibleInDim ? 0.9 : 0.2;
    this.light.intensity = visibleInDim ? 1.9 : 0.25;

    const targetX = this.x * this.cellSize;
    const targetZ = this.z * this.cellSize;
    this.group.position.x += (targetX - this.group.position.x) * Math.min(1, dt * 8);
    this.group.position.z += (targetZ - this.group.position.z) * Math.min(1, dt * 8);
    this.group.position.y = 0.65 + Math.sin(time * 3.4 + this.x) * 0.16;

    const pulse = 1 + Math.sin(time * 5.2 + this.z) * 0.08;
    this.group.scale.setScalar(ease * pulse);

    this.coreMesh.rotation.y += dt * 1.8;
    this.coreMesh.rotation.x += dt * 0.7;
    this.ringA.rotation.z += dt * 2.4;
    if (this.ringB) {
      this.ringB.rotation.x -= dt * 2.1;
      this.ringB.rotation.y += dt * 1.4;
    }

    if (this.typeId === 'rainbow') {
      const hue = (time * 0.35) % 1;
      this.coreMesh.material.color.setHSL(hue, 0.95, 0.55);
      this.coreMesh.material.emissive.setHSL(hue, 0.95, 0.45);
      this.ringA.material.color.setHSL((hue + 0.35) % 1, 0.95, 0.6);
    }

    if (this.isFake) {
      // Glitch flicker
      this.group.visible = Math.sin(time * 32) > -0.65;
    }
  }

  dispose() {
    for (const d of this.disposables) {
      d.dispose();
    }
  }
}
