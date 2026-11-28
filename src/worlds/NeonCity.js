import * as THREE from 'three';
import { BaseWorld } from './BaseWorld.js';

export class NeonCity extends BaseWorld {
  constructor() {
    super({
      id: 'neon_city',
      name: 'Neon City',
      subtitle: 'Cyan Hypergrid Metropolis',
      unlockLevel: 1,
      palette: {
        bg: 0x030814,
        fog: 0x040b1c,
        fogDensity: 0.013,
        floorColor: 0x050b16,
        reflectorTint: 0x102238,
        gridMain: 0x00f0ff,
        gridSub: 0x0a3b5c,
        accent: 0x7df9ff,
        wallBase: 0x071426,
        hemiSky: 0x4deeea,
        hemiGround: 0x04070f,
        keyLight: 0xd0f8ff,
        rimLight: 0x2d7dff
      }
    });
  }

  buildDecorations(gridSystem) {
    const span = gridSystem.worldSpan;
    const ringRadius = span * 0.62;
    const towerMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x061021,
        emissive: 0x003355,
        emissiveIntensity: 0.6,
        roughness: 0.3,
        metalness: 0.85
      })
    );
    const neonTrimMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0x00f0ff,
        transparent: true,
        opacity: 0.85
      })
    );

    const count = 20;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const dist = ringRadius + 6 + (i % 3) * 4.5;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      const h = 6 + (i % 5) * 3.8;
      const w = 2.2 + (i % 2) * 1.1;

      const geo = this.track(new THREE.BoxGeometry(w, h, w));
      const tower = new THREE.Mesh(geo, towerMat);
      tower.position.set(x, h * 0.5 - 0.5, z);
      this.group.add(tower);

      const trimGeo = this.track(new THREE.BoxGeometry(w + 0.08, 0.16, w + 0.08));
      const trim = new THREE.Mesh(trimGeo, neonTrimMat);
      trim.position.set(x, h - 0.9, z);
      this.group.add(trim);
    }

    // Overhead holographic data rings
    const haloGeo = this.track(new THREE.TorusGeometry(span * 0.72, 0.09, 8, 64));
    const haloMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0x00d9ff,
        transparent: true,
        opacity: 0.32
      })
    );
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 14;
    this.group.add(halo);
    this.animatedProps.push({ mesh: halo, type: 'orbit', speed: 0.15 });
  }
}
