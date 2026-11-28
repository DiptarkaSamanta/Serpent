import * as THREE from 'three';

class GhostSnakeEntity {
  constructor(pathSlice, cellSize) {
    this.path = pathSlice;
    this.cursor = 0;
    this.cells = [];
    this.length = Math.min(8, Math.max(4, Math.floor(pathSlice.length / 2)));
    this.stepAccum = 0;
    this.stepDuration = 0.16;
    this.alive = true;
    this.group = new THREE.Group();
    this.meshes = [];
    this.cellSize = cellSize;

    const geo = new THREE.BoxGeometry(1.05, 0.72, 1.05);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xb5179e,
      wireframe: true,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending
    });
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0x7df9ff,
      transparent: true,
      opacity: 0.24
    });

    for (let i = 0; i < this.length; i++) {
      const seg = new THREE.Group();
      const wire = new THREE.Mesh(geo, mat);
      const fill = new THREE.Mesh(geo, innerMat);
      fill.scale.setScalar(0.84);
      seg.add(fill, wire);
      this.group.add(seg);
      this.meshes.push(seg);
    }

    this.disposables = [geo, mat, innerMat];
    // Initialize cells at start of recorded path
    const first = this.path[0] || { x: 0, z: 0 };
    for (let i = 0; i < this.length; i++) {
      this.cells.push({ x: first.x, z: first.z });
      this.meshes[i].position.set(first.x * cellSize, 0.55, first.z * cellSize);
    }
  }

  update(dt, time, game, activeDimension) {
    if (!this.alive) return;
    this.stepAccum += dt;
    while (this.stepAccum >= this.stepDuration) {
      this.stepAccum -= this.stepDuration;
      this.cursor++;
      if (this.cursor >= this.path.length) {
        this.alive = false;
        return;
      }
      const next = this.path[this.cursor];
      this.cells.unshift({ x: next.x, z: next.z });
      if (this.cells.length > this.length) this.cells.pop();

      // Ghost snake can intercept standard collectibles along its path!
      const head = this.cells[0];
      const stolen = game.collectibles.consumeAt(head.x, head.z, activeDimension);
      if (stolen) {
        game.particles.spawnBurst(stolen.group.position, 0xb5179e, 14, 4, 0.45);
        game.ui.hud.showToast(`GHOST INTERCEPTED ${stolen.spec.name.toUpperCase()}!`, '#e0aaff');
      }
    }

    const cs = this.cellSize;
    for (let i = 0; i < this.meshes.length; i++) {
      const c = this.cells[i] || this.cells[this.cells.length - 1];
      const m = this.meshes[i];
      const tx = c.x * cs;
      const tz = c.z * cs;
      m.position.x += (tx - m.position.x) * Math.min(1, dt * 14);
      m.position.z += (tz - m.position.z) * Math.min(1, dt * 14);
      m.position.y = 0.55 + Math.sin(time * 5 + i) * 0.08;
    }

    // Check collision against player snake (unless player has Shadow Cloak)
    if (game.snake.shadowCloakTimer <= 0 && game.snake.cells.length > 0) {
      const pHead = game.snake.cells[0];
      for (const gc of this.cells) {
        if (gc.x === pHead.x && gc.z === pHead.z) {
          game.handleDamageOrDeath('Collided with Holographic Ghost Snake');
          this.alive = false;
          return;
        }
      }
    }
  }

  dispose() {
    for (const d of this.disposables) d.dispose();
  }
}

export class GhostSystem {
  constructor(scene, gridSystem, particleManager) {
    this.scene = scene;
    this.grid = gridSystem;
    this.particles = particleManager;
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.history = [];
    this.ghosts = [];
    this.spawnTimer = 20;
  }

  clear() {
    this.history = [];
    for (const g of this.ghosts) {
      this.group.remove(g.group);
      g.dispose();
    }
    this.ghosts = [];
    this.spawnTimer = 20;
  }

  recordStep(cell, dir) {
    this.history.push({ x: cell.x, z: cell.z, dir: { x: dir.x, z: dir.z } });
    if (this.history.length > 600) {
      this.history.shift();
    }
  }

  spawnGhostFromHistory(game) {
    if (this.history.length < 18) return false;
    if (this.ghosts.length >= 3) {
      const oldest = this.ghosts.shift();
      this.group.remove(oldest.group);
      oldest.dispose();
    }
    const sliceStart = Math.max(0, this.history.length - 85);
    const slice = this.history.slice(sliceStart, this.history.length - 6);
    if (slice.length < 10) return false;

    const ghost = new GhostSnakeEntity(slice, this.grid.cellSize);
    this.group.add(ghost.group);
    this.ghosts.push(ghost);
    game.audio.playTeleport();
    game.ui.hud.showToast('HOLOGRAPHIC GHOST SNAKE DEPLOYED!', '#e0aaff');
    return true;
  }

  update(dt, time, game, activeDimension) {
    const enabled =
      game.state.mode !== 'classic' &&
      game.state.mode !== 'puzzle';

    if (enabled) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = game.state.mode === 'ghost_challenge' ? 12 : 20;
        this.spawnGhostFromHistory(game);
      }
    }

    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      const g = this.ghosts[i];
      g.update(dt, time, game, activeDimension);
      if (!g.alive) {
        this.group.remove(g.group);
        g.dispose();
        this.ghosts.splice(i, 1);
      }
    }
  }
}
