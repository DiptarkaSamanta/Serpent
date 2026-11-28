import * as THREE from 'three';
import { BaseWorld } from './BaseWorld.js';

export class BioJungle extends BaseWorld {
  constructor() {
    super({
      id: 'bio_jungle',
      name: 'Bio Jungle',
      subtitle: 'Bioluminescent Canopy',
      unlockLevel: 3,
      palette: {
        bg: 0x02120c,
        fog: 0x041d14,
        fogDensity: 0.014,
        floorColor: 0x03170e,
        reflectorTint: 0x0a3822,
        gridMain: 0x00ff88,
        gridSub: 0x0d5c37,
        accent: 0xb7ff5e,
        wallBase: 0x072919,
        hemiSky: 0x52b788,
        hemiGround: 0x020d08,
        keyLight: 0xb7ffd8,
        rimLight: 0x80ff00
      }
    });
  }

  buildDecorations(gridSystem) {
    const span = gridSystem.worldSpan;
    const trunkMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x0b2618,
        emissive: 0x084c2e,
        emissiveIntensity: 0.45,
        roughness: 0.7
      })
    );
    const bulbMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0x00ff88
      })
    );

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const dist = span * 0.66 + (i % 2) * 3.8;
      const h = 5 + (i % 4) * 2.5;
      const trunkGeo = this.track(new THREE.CylinderGeometry(0.32, 0.65, h, 7));
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.set(Math.cos(a) * dist, h * 0.5, Math.sin(a) * dist);
      this.group.add(trunk);

      const canopyGeo = this.track(new THREE.SphereGeometry(1.5, 10, 10));
      const canopy = new THREE.Mesh(canopyGeo, bulbMat);
      canopy.scale.set(1.2, 0.55, 1.2);
      canopy.position.set(Math.cos(a) * dist, h + 0.3, Math.sin(a) * dist);
      this.group.add(canopy);
    }

    // Floating spore orbs
    const sporeGeo = this.track(new THREE.SphereGeometry(0.45, 10, 10));
    const sporeMat = this.track(new THREE.MeshBasicMaterial({ color: 0xccff33 }));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const s = new THREE.Mesh(sporeGeo, sporeMat);
      const baseY = 3.5 + (i % 3) * 1.4;
      s.position.set(Math.cos(a) * span * 0.58, baseY, Math.sin(a) * span * 0.58);
      this.group.add(s);
      this.animatedProps.push({ mesh: s, type: 'float', baseY, speed: 1.8, amp: 0.7, phase: i });
    }
  }
}
