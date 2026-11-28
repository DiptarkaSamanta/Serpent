import * as THREE from 'three';
import { BaseWorld } from './BaseWorld.js';

export class InfernoCore extends BaseWorld {
  constructor() {
    super({
      id: 'inferno_core',
      name: 'Inferno Core',
      subtitle: 'Molten Reactor Forge',
      unlockLevel: 1,
      palette: {
        bg: 0x160503,
        fog: 0x1e0703,
        fogDensity: 0.014,
        floorColor: 0x140806,
        reflectorTint: 0x331008,
        gridMain: 0xff5a00,
        gridSub: 0x6b1d07,
        accent: 0xffba08,
        wallBase: 0x260c07,
        hemiSky: 0xff7b00,
        hemiGround: 0x140402,
        keyLight: 0xffc499,
        rimLight: 0xff2a00
      }
    });
    this.fireballs = [];
  }

  buildDecorations(gridSystem) {
    const span = gridSystem.worldSpan;

    // Glowing molten magma plane beneath deck
    const lavaGeo = this.track(new THREE.PlaneGeometry(140, 140));
    const lavaMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0xff3b00,
        transparent: true,
        opacity: 0.35
      })
    );
    const lava = new THREE.Mesh(lavaGeo, lavaMat);
    lava.rotation.x = -Math.PI / 2;
    lava.position.y = -0.6;
    this.group.add(lava);

    // Jagged volcanic obsidian spires & magma rings
    const spireMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x1a0b08,
        emissive: 0x801a00,
        emissiveIntensity: 0.7,
        roughness: 0.6,
        metalness: 0.4
      })
    );
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const dist = span * 0.68 + (i % 3) * 4;
      const h = 5 + (i % 4) * 3.2;
      const geo = this.track(new THREE.ConeGeometry(1.6 + (i % 2) * 0.6, h, 5));
      const spire = new THREE.Mesh(geo, spireMat);
      spire.position.set(Math.cos(a) * dist, h * 0.45, Math.sin(a) * dist);
      this.group.add(spire);
    }

    // Arcing orbital fireballs
    const fbGeo = this.track(new THREE.SphereGeometry(0.65, 12, 12));
    const fbMat = this.track(new THREE.MeshBasicMaterial({ color: 0xff8800 }));
    for (let i = 0; i < 6; i++) {
      const fb = new THREE.Mesh(fbGeo, fbMat);
      this.group.add(fb);
      this.fireballs.push({ mesh: fb, angle: (i / 6) * Math.PI * 2, radius: span * 0.62 });
    }
  }

  update(dt, time) {
    super.update(dt, time);
    for (const fb of this.fireballs) {
      fb.angle += dt * 0.65;
      fb.mesh.position.set(
        Math.cos(fb.angle) * fb.radius,
        2.6 + Math.abs(Math.sin(time * 2.1 + fb.angle)) * 4.5,
        Math.sin(fb.angle) * fb.radius
      );
    }
  }
}
