import * as THREE from 'three';
import { BaseWorld } from './BaseWorld.js';

export class FrozenDimension extends BaseWorld {
  constructor() {
    super({
      id: 'frozen_dimension',
      name: 'Frozen Dimension',
      subtitle: 'Cryo-Crystal Vault',
      unlockLevel: 2,
      slippery: true,
      palette: {
        bg: 0x051423,
        fog: 0x091d32,
        fogDensity: 0.013,
        floorColor: 0x0a1e33,
        reflectorTint: 0x224c6b,
        gridMain: 0x90e0ef,
        gridSub: 0x1e5f85,
        accent: 0xe0fbfc,
        wallBase: 0x0f2d47,
        hemiSky: 0xcaf0f8,
        hemiGround: 0x061524,
        keyLight: 0xeafaff,
        rimLight: 0x00b4d8
      }
    });
  }

  buildDecorations(gridSystem) {
    const span = gridSystem.worldSpan;
    const crystalMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: 0xa8e6ff,
        emissive: 0x006699,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.78,
        roughness: 0.06,
        clearcoat: 1.0
      })
    );

    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const dist = span * 0.65 + (i % 3) * 3.5;
      const h = 4.5 + (i % 4) * 3.1;
      const geo = this.track(new THREE.OctahedronGeometry(1.4, 0));
      geo.scale(0.85, h * 0.45, 0.85);
      const crystal = new THREE.Mesh(geo, crystalMat);
      crystal.position.set(Math.cos(a) * dist, h * 0.35, Math.sin(a) * dist);
      crystal.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.16;
      this.group.add(crystal);
    }

    // Floating ice prisms
    const shardGeo = this.track(new THREE.OctahedronGeometry(0.75, 0));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const shard = new THREE.Mesh(shardGeo, crystalMat);
      const baseY = 5.5 + (i % 3) * 1.5;
      shard.position.set(Math.cos(a) * span * 0.56, baseY, Math.sin(a) * span * 0.56);
      this.group.add(shard);
      this.animatedProps.push({ mesh: shard, type: 'float', baseY, speed: 1.4, amp: 0.7, phase: i });
    }
  }
}
