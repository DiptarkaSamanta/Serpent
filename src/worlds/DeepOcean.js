import * as THREE from 'three';
import { BaseWorld } from './BaseWorld.js';

export class DeepOcean extends BaseWorld {
  constructor() {
    super({
      id: 'deep_ocean',
      name: 'Deep Ocean',
      subtitle: 'Abyssal Trench Grid',
      unlockLevel: 4,
      palette: {
        bg: 0x020c1b,
        fog: 0x03182e,
        fogDensity: 0.015,
        floorColor: 0x031224,
        reflectorTint: 0x08345c,
        gridMain: 0x00b4d8,
        gridSub: 0x0b4b75,
        accent: 0x48cae4,
        wallBase: 0x06233d,
        hemiSky: 0x0096c7,
        hemiGround: 0x010814,
        keyLight: 0x90e0ef,
        rimLight: 0x00f5d4
      }
    });
    this.jellyfish = [];
  }

  buildDecorations(gridSystem) {
    const span = gridSystem.worldSpan;

    // Electric Bioluminescent Jellyfish drifting around trench
    const bellGeo = this.track(new THREE.SphereGeometry(1.1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55));
    const bellMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: 0x00f5d4,
        emissive: 0x00b4d8,
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.72
      })
    );

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const dist = span * 0.62 + (i % 2) * 3.5;
      const jf = new THREE.Group();
      const bell = new THREE.Mesh(bellGeo, bellMat);
      jf.add(bell);
      jf.position.set(Math.cos(a) * dist, 4.5 + (i % 3), Math.sin(a) * dist);
      this.group.add(jf);
      this.jellyfish.push({ mesh: jf, baseY: jf.position.y, phase: i * 0.9 });
    }

    // Bubble tunnel rings rising around border
    const ringGeo = this.track(new THREE.TorusGeometry(1.1, 0.06, 8, 24));
    const ringMat = this.track(new THREE.MeshBasicMaterial({ color: 0x90e0ef, transparent: true, opacity: 0.45 }));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(Math.cos(a) * span * 0.58, 1.5, Math.sin(a) * span * 0.58);
      this.group.add(ring);
      this.animatedProps.push({ mesh: ring, type: 'float', baseY: 2.5, speed: 1.6, amp: 1.8, phase: i });
    }
  }

  update(dt, time) {
    super.update(dt, time);
    for (const jf of this.jellyfish) {
      const pulse = Math.sin(time * 2.8 + jf.phase);
      jf.mesh.position.y = jf.baseY + pulse * 0.9;
      jf.mesh.scale.set(1 + pulse * 0.08, 1 - pulse * 0.1, 1 + pulse * 0.08);
    }
  }
}
