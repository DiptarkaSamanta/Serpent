import * as THREE from 'three';
import { BaseWorld } from './BaseWorld.js';

export class GlitchDimension extends BaseWorld {
  constructor() {
    super({
      id: 'glitch_dimension',
      name: 'Glitch Dimension',
      subtitle: 'Corrupted Matrix Sector',
      unlockLevel: 5,
      palette: {
        bg: 0x0d0210,
        fog: 0x16031c,
        fogDensity: 0.014,
        floorColor: 0x0b0312,
        reflectorTint: 0x36083f,
        gridMain: 0xff2a9d,
        gridSub: 0x560bad,
        accent: 0x00f5d4,
        wallBase: 0x260530,
        hemiSky: 0xff2a9d,
        hemiGround: 0x06010a,
        keyLight: 0xff99dd,
        rimLight: 0x00f0ff
      }
    });
    this.glitchBlocks = [];
  }

  buildDecorations(gridSystem) {
    const span = gridSystem.worldSpan;
    const wireMatA = this.track(new THREE.MeshBasicMaterial({ color: 0xff2a9d, wireframe: true }));
    const wireMatB = this.track(new THREE.MeshBasicMaterial({ color: 0x00f5d4, wireframe: true }));

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const dist = span * 0.62 + (i % 3) * 4;
      const geo = this.track(new THREE.BoxGeometry(1.8, 2.8 + (i % 4) * 1.4, 1.8));
      const block = new THREE.Mesh(geo, i % 2 === 0 ? wireMatA : wireMatB);
      block.position.set(Math.cos(a) * dist, 3.2 + (i % 3) * 1.5, Math.sin(a) * dist);
      this.group.add(block);
      this.glitchBlocks.push({ mesh: block, baseX: block.position.x, baseY: block.position.y, idx: i });
    }
  }

  update(dt, time) {
    super.update(dt, time);
    for (const gb of this.glitchBlocks) {
      gb.mesh.rotation.x += dt * 0.8;
      gb.mesh.rotation.y += dt * 1.1;
      if (Math.sin(time * 18 + gb.idx) > 0.92) {
        gb.mesh.position.x = gb.baseX + (Math.random() - 0.5) * 0.9;
        gb.mesh.position.y = gb.baseY + (Math.random() - 0.5) * 0.7;
      } else {
        gb.mesh.position.x = gb.baseX;
        gb.mesh.position.y = gb.baseY;
      }
    }
  }
}
