import * as THREE from 'three';
import { BaseWorld } from './BaseWorld.js';

export class CyberFactory extends BaseWorld {
  constructor() {
    super({
      id: 'cyber_factory',
      name: 'Cyber Factory',
      subtitle: 'Automated Foundry',
      unlockLevel: 3,
      palette: {
        bg: 0x0e0c06,
        fog: 0x161208,
        fogDensity: 0.013,
        floorColor: 0x12100a,
        reflectorTint: 0x2d2410,
        gridMain: 0xffd166,
        gridSub: 0x6b531c,
        accent: 0xff7b00,
        wallBase: 0x241d10,
        hemiSky: 0xffd166,
        hemiGround: 0x0a0905,
        keyLight: 0xfff0c2,
        rimLight: 0xff6a00
      }
    });
    this.gears = [];
  }

  buildDecorations(gridSystem) {
    const span = gridSystem.worldSpan;
    const metalMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x22201c,
        emissive: 0x664400,
        emissiveIntensity: 0.45,
        metalness: 0.9,
        roughness: 0.28
      })
    );
    const toothMat = this.track(new THREE.MeshBasicMaterial({ color: 0xffa600 }));

    // Giant rotating industrial gears around the arena
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const dist = span * 0.68;
      const gearGroup = new THREE.Group();
      gearGroup.position.set(Math.cos(a) * dist, 3.8, Math.sin(a) * dist);
      gearGroup.lookAt(0, 3.8, 0);

      const ringGeo = this.track(new THREE.TorusGeometry(2.6, 0.36, 8, 18));
      const ring = new THREE.Mesh(ringGeo, metalMat);
      gearGroup.add(ring);

      const spokeGeo = this.track(new THREE.BoxGeometry(5.8, 0.4, 0.4));
      gearGroup.add(new THREE.Mesh(spokeGeo, toothMat));
      const spoke2 = new THREE.Mesh(spokeGeo, toothMat);
      spoke2.rotation.z = Math.PI / 2;
      gearGroup.add(spoke2);

      this.group.add(gearGroup);
      this.gears.push({ mesh: gearGroup, dir: i % 2 === 0 ? 1 : -1 });
    }
  }

  update(dt, time) {
    super.update(dt, time);
    for (const g of this.gears) {
      g.mesh.rotation.z += dt * 1.1 * g.dir;
    }
  }
}
