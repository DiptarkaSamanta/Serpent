import * as THREE from 'three';
import { BaseWorld } from './BaseWorld.js';

export class CosmicVoid extends BaseWorld {
  constructor() {
    super({
      id: 'cosmic_void',
      name: 'Cosmic Void',
      subtitle: 'Singularity Nebula',
      unlockLevel: 2,
      gravityPulse: true,
      wrapChance: 1,
      palette: {
        bg: 0x080314,
        fog: 0x0e0522,
        fogDensity: 0.012,
        floorColor: 0x080416,
        reflectorTint: 0x220d3f,
        gridMain: 0x9d4edd,
        gridSub: 0x3c096c,
        accent: 0xff77cc,
        wallBase: 0x1c0836,
        hemiSky: 0xc77dff,
        hemiGround: 0x05020b,
        keyLight: 0xe0aaff,
        rimLight: 0x00f0ff
      }
    });
  }

  buildDecorations(gridSystem) {
    const span = gridSystem.worldSpan;

    // Giant Black Hole Singularity with glowing accretion disc in the sky
    const bhGroup = new THREE.Group();
    bhGroup.position.set(0, 14, -span * 0.78);
    const coreGeo = this.track(new THREE.SphereGeometry(4.2, 24, 24));
    const coreMat = this.track(new THREE.MeshBasicMaterial({ color: 0x020005 }));
    bhGroup.add(new THREE.Mesh(coreGeo, coreMat));

    const discGeo = this.track(new THREE.TorusGeometry(6.8, 0.35, 12, 48));
    const discMat = this.track(new THREE.MeshBasicMaterial({ color: 0x9d4edd }));
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.rotation.x = Math.PI * 0.42;
    bhGroup.add(disc);
    this.group.add(bhGroup);
    this.animatedProps.push({ mesh: disc, type: 'orbit', speed: 0.9 });

    // Orbiting cosmic monolith asteroids
    const rockGeo = this.track(new THREE.DodecahedronGeometry(1.1, 0));
    const rockMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x1a0933,
        emissive: 0x5a189a,
        emissiveIntensity: 0.65,
        roughness: 0.4
      })
    );
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const dist = span * 0.64 + (i % 3) * 4;
      const baseY = 2.8 + (i % 4) * 1.6;
      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.position.set(Math.cos(a) * dist, baseY, Math.sin(a) * dist);
      this.group.add(rock);
      this.animatedProps.push({ mesh: rock, type: 'float', baseY, speed: 1.1, amp: 0.85, phase: i });
    }
  }
}
