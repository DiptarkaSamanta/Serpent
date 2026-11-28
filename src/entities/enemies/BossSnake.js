import * as THREE from 'three';

export class BossSnake {
  constructor(config, cellSize) {
    this.name = config.name || 'LEVIATHAN CORE';
    this.maxHp = config.hp || 100;
    this.hp = this.maxHp;
    this.color = config.color || 0xff385c;
    this.length = config.length || 10;
    this.cellSize = cellSize;
    this.alive = true;
    this.phase = 1;

    this.cells = [];
    this.dir = { x: -1, z: 0 };
    this.stepAccum = 0;
    this.baseStepDur = config.stepDuration || 0.25;
    this.trailCells = []; // { x, z, life, mesh }

    this.group = new THREE.Group();
    this.segmentMeshes = [];
    this.disposables = [];

    this.buildModel(config.startX || 7, config.startZ || -7);
  }

  track(res) {
    this.disposables.push(res);
    return res;
  }

  buildModel(startX, startZ) {
    const headGeo = this.track(new THREE.BoxGeometry(1.48, 1.15, 1.56));
    const headMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x1c0810,
        emissive: this.color,
        emissiveIntensity: 1.1,
        metalness: 0.8,
        roughness: 0.2
      })
    );
    const bodyGeo = this.track(new THREE.BoxGeometry(1.22, 0.92, 1.22));
    const bodyMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: this.color,
        emissive: 0x440011,
        emissiveIntensity: 0.6,
        transparent: true,
        opacity: 0.85,
        roughness: 0.15
      })
    );
    const weakGeo = this.track(new THREE.OctahedronGeometry(0.68, 1));
    const weakMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0x00ffaa
      })
    );

    for (let i = 0; i < this.length; i++) {
      const gx = startX + i;
      const gz = startZ;
      this.cells.push({ x: gx, z: gz });
      let mesh;
      if (i === 0) {
        mesh = new THREE.Mesh(headGeo, headMat);
        // Boss horns
        const hornGeo = this.track(new THREE.ConeGeometry(0.18, 0.9, 5));
        for (const s of [-1, 1]) {
          const h = new THREE.Mesh(hornGeo, weakMat);
          h.position.set(s * 0.55, 0.72, 0.25);
          h.rotation.z = s * -0.35;
          mesh.add(h);
        }
      } else if (i === this.length - 1) {
        mesh = new THREE.Mesh(weakGeo, weakMat);
      } else {
        mesh = new THREE.Mesh(bodyGeo, bodyMat);
      }
      mesh.position.set(gx * this.cellSize, 0.7, gz * this.cellSize);
      this.group.add(mesh);
      this.segmentMeshes.push(mesh);
    }

    this.trailGeo = this.track(new THREE.BoxGeometry(this.cellSize * 0.84, 0.1, this.cellSize * 0.84));
    this.trailMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0xff5500,
        transparent: true,
        opacity: 0.65
      })
    );
  }

  spawnTrailTile(gx, gz) {
    const mesh = new THREE.Mesh(this.trailGeo, this.trailMat);
    mesh.position.set(gx * this.cellSize, 0.05, gz * this.cellSize);
    this.group.add(mesh);
    this.trailCells.push({ x: gx, z: gz, life: 3.6, mesh });
  }

  takeDamage(amount) {
    if (!this.alive) return false;
    this.hp = Math.max(0, this.hp - amount);
    if (this.hp <= this.maxHp * 0.55 && this.phase === 1) {
      this.phase = 2;
      this.baseStepDur *= 0.74;
    }
    if (this.hp <= 0) {
      this.alive = false;
      return true;
    }
    return false;
  }

  update(dt, time, game, activeDimension) {
    if (!this.alive) return;

    // Decay energy trails
    for (let i = this.trailCells.length - 1; i >= 0; i--) {
      const t = this.trailCells[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.group.remove(t.mesh);
        this.trailCells.splice(i, 1);
      }
    }

    const dur = this.baseStepDur;
    this.stepAccum += dt;
    const pHead = game.snake.cells[0];

    while (this.stepAccum >= dur) {
      this.stepAccum -= dur;
      const head = this.cells[0];
      const dirs = [
        { x: 1, z: 0 },
        { x: -1, z: 0 },
        { x: 0, z: 1 },
        { x: 0, z: -1 }
      ].filter((d) => !(d.x === -this.dir.x && d.z === -this.dir.z));

      const valid = dirs.filter((d) => {
        const nx = head.x + d.x;
        const nz = head.z + d.z;
        return !game.grid.isCellBlocked(nx, nz, activeDimension);
      });

      if (valid.length > 0) {
        // Phase 1 orbits/chases; Phase 2 aggressively targets player
        let chosen = valid[0];
        let bestScore = Infinity;
        const target = this.phase === 2 ? pHead : {
          x: Math.round(Math.cos(time * 0.8) * 7),
          z: Math.round(Math.sin(time * 0.8) * 7)
        };
        for (const d of valid) {
          const nx = head.x + d.x;
          const nz = head.z + d.z;
          const dist = Math.abs(nx - target.x) + Math.abs(nz - target.z) + Math.random() * 1.4;
          if (dist < bestScore) {
            bestScore = dist;
            chosen = d;
          }
        }
        this.dir = chosen;
      }

      const nextHead = {
        x: Math.max(-game.grid.halfSize, Math.min(game.grid.halfSize, head.x + this.dir.x)),
        z: Math.max(-game.grid.halfSize, Math.min(game.grid.halfSize, head.z + this.dir.z))
      };

      const tail = this.cells[this.cells.length - 1];
      this.spawnTrailTile(tail.x, tail.z);
      this.cells.unshift(nextHead);
      this.cells.pop();
    }

    // Smooth visual interpolation
    for (let i = 0; i < this.segmentMeshes.length; i++) {
      const c = this.cells[i];
      const m = this.segmentMeshes[i];
      m.position.x += (c.x * this.cellSize - m.position.x) * Math.min(1, dt * 12);
      m.position.z += (c.z * this.cellSize - m.position.z) * Math.min(1, dt * 12);
      m.position.y = 0.72 + Math.sin(time * 6 - i * 0.6) * 0.12;
      if (i === this.segmentMeshes.length - 1) {
        m.rotation.y += dt * 4;
      }
    }

    // Weak point strike vs Boss body/trail collision
    const weakCell = this.cells[this.cells.length - 1];
    if (pHead.x === weakCell.x && pHead.z === weakCell.z) {
      game.bosses.damageBoss(35, game);
      const safe = game.grid.getRandomSafeCell(game.snake.getOccupiedCellKeys(), activeDimension);
      game.snake.teleportTo(safe.x, safe.z, game.controller.direction);
      return;
    }

    for (let i = 0; i < this.cells.length - 1; i++) {
      if (this.cells[i].x === pHead.x && this.cells[i].z === pHead.z) {
        game.handleDamageOrDeath(`Crushed by ${this.name}`);
        return;
      }
    }

    for (const tr of this.trailCells) {
      if (tr.x === pHead.x && tr.z === pHead.z) {
        game.handleDamageOrDeath(`Scorched by ${this.name} Energy Trail`);
        return;
      }
    }
  }

  dispose() {
    for (const d of this.disposables) d.dispose();
  }
}
