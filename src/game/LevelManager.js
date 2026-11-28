import * as THREE from 'three';

export class LevelManager {
  constructor(scene, gridSystem) {
    this.scene = scene;
    this.grid = gridSystem;
    this.wallGroup = new THREE.Group();
    this.scene.add(this.wallGroup);
    this.chaosTimer = 0;
    this.survivalWaveTimer = 0;
    this.safeZoneAngle = 0;
    this.safeZoneTick = 0;
    this.wallGeo = new THREE.BoxGeometry(gridSystem.cellSize * 0.9, 1.35, gridSystem.cellSize * 0.9);

    const szGeo = new THREE.RingGeometry(gridSystem.cellSize * 1.4, gridSystem.cellSize * 1.65, 32);
    szGeo.rotateX(-Math.PI / 2);
    const szMat = new THREE.MeshBasicMaterial({
      color: 0x00ff88,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide
    });
    this.safeZoneMesh = new THREE.Mesh(szGeo, szMat);
    this.safeZoneMesh.position.y = 0.08;
    this.safeZoneMesh.visible = false;
    this.scene.add(this.safeZoneMesh);
  }

  clearDecorWalls() {
    while (this.wallGroup.children.length > 0) {
      const child = this.wallGroup.children[0];
      this.wallGroup.remove(child);
      if (child.material) child.material.dispose();
    }
    this.safeZoneMesh.visible = false;
  }

  placeWall(gx, gz, { dimension = 'both', burnable = false, color = 0x00f0ff } = {}) {
    const mat = new THREE.MeshStandardMaterial({
      color: burnable ? 0x331808 : dimension === 'purple' ? 0x26093b : 0x092238,
      emissive: burnable ? 0xff6a00 : dimension === 'purple' ? 0xb5179e : color,
      emissiveIntensity: 0.72,
      roughness: 0.25,
      metalness: 0.7
    });
    const mesh = new THREE.Mesh(this.wallGeo, mat);
    mesh.position.set(gx * this.grid.cellSize, 0.68, gz * this.grid.cellSize);
    mesh.visible = dimension !== 'purple';
    this.wallGroup.add(mesh);
    this.grid.setWallCell(gx, gz, { dimension, burnable, mesh });
  }

  setupStage({ worldId, mode, level, snake }) {
    this.clearDecorWalls();
    this.chaosTimer = 0;
    this.survivalWaveTimer = 0;

    if (mode === 'classic') return;

    const obstacles = snake._gameRef?.obstacles || this._obstacles;
    const enemies = this._enemies;
    const bosses = this._bosses;
    const collectibles = this._collectibles;

    // World-specific base layout & hazards
    if (mode === 'puzzle') {
      this.buildPuzzleChamber(level, collectibles, obstacles);
      return;
    }

    if (mode === 'dimension_run') {
      // Interleaved Cyan & Purple walls across corridors
      for (let x = -8; x <= 8; x += 4) {
        for (let z = -8; z <= 8; z++) {
          if (Math.abs(z) <= 1) continue;
          const dim = (x + 8) % 8 === 0 ? 'cyan' : 'purple';
          this.placeWall(x, z, { dimension: dim, burnable: false });
        }
      }
      if (obstacles) {
        obstacles.addPortalPair(-9, -9, 9, 9, 'both');
        obstacles.addLaserGate(-4, -6, 3, true, 'cyan', 0);
        obstacles.addLaserGate(2, 6, 3, true, 'purple', 1.5);
      }
      return;
    }

    if (mode === 'boss_rush') {
      if (obstacles) {
        obstacles.addPortalPair(-10, 0, 10, 0, 'both');
      }
      if (bosses) {
        bosses.spawnBoss(level - 1, this._game);
      }
      return;
    }

    // World signature layout
    if (worldId === 'inferno_core') {
      for (let x = -5; x <= 5; x += 5) {
        this.placeWall(x, -5, { burnable: true });
        this.placeWall(x, 5, { burnable: true });
      }
      if (obstacles) {
        obstacles.addRotatingBlade(0, -6, 4, 'x');
        obstacles.addRotatingBlade(0, 6, 4, 'x');
      }
    } else if (worldId === 'frozen_dimension') {
      for (const sx of [-6, 6]) {
        for (const sz of [-6, 6]) {
          this.placeWall(sx, sz, { color: 0x90e0ef });
          if (obstacles) obstacles.addSpikeTrap(sx, sz - Math.sign(sz) * 2);
        }
      }
    } else if (worldId === 'cosmic_void') {
      if (obstacles) {
        obstacles.addPortalPair(-8, -8, 8, 8);
        obstacles.addPortalPair(-8, 8, 8, -8);
      }
    } else if (worldId === 'bio_jungle') {
      for (let i = -7; i <= 7; i += 7) {
        if (i !== 0) {
          this.placeWall(i, -4, { burnable: true, color: 0x00ff88 });
          this.placeWall(i, 4, { burnable: true, color: 0x00ff88 });
        }
      }
      if (obstacles) {
        obstacles.addSpikeTrap(-4, 0);
        obstacles.addSpikeTrap(4, 0);
      }
    } else if (worldId === 'cyber_factory') {
      if (obstacles) {
        obstacles.addLaserGate(-6, -4, 4, true, 'both', 0);
        obstacles.addLaserGate(3, 4, 4, true, 'both', 2.4);
        obstacles.addRotatingBlade(0, 0, 4, 'z');
      }
    } else if (worldId === 'deep_ocean') {
      if (obstacles) {
        obstacles.addElectricWall(-6, -6, 4, true);
        obstacles.addElectricWall(3, 6, 4, true);
        obstacles.addPortalPair(0, -9, 0, 9);
      }
    } else if (worldId === 'glitch_dimension') {
      if (obstacles) {
        obstacles.addPortalPair(-9, -4, 9, 4);
        obstacles.addElectricWall(-2, 5, 4, true);
        obstacles.addLaserGate(-2, -5, 4, true);
      }
    } else {
      // Neon City standard tactical barriers
      if (obstacles) {
        obstacles.addLaserGate(-6, -6, 3, true, 'both', 0);
        obstacles.addLaserGate(4, 6, 3, true, 'both', 2.2);
        obstacles.addPortalPair(-9, 8, 9, -8);
      }
    }

    if (mode === 'survival' || mode === 'treasure_hunt' || mode === 'endless_chaos') {
      this.safeZoneMesh.visible = true;
      if (enemies) {
        enemies.spawnDrone(9, -9, mode === 'treasure_hunt' ? 0.36 : 0.44);
        if (mode === 'treasure_hunt') {
          enemies.spawnDrone(-9, 9, 0.42);
        }
      }
      if (obstacles) {
        obstacles.addSpikeTrap(6, 0);
        obstacles.addSpikeTrap(0, 7);
      }
    }
  }

  buildPuzzleChamber(level, collectibles, obstacles) {
    const pattern = (level - 1) % 3;
    if (pattern === 0) {
      for (let z = -8; z <= 8; z++) {
        if (z !== 0 && z !== -6) this.placeWall(-3, z);
        if (z !== 0 && z !== 6) this.placeWall(3, z);
      }
      if (obstacles) obstacles.addPortalPair(-8, 8, 8, -8);
      const targets = [[-9, -9], [-9, 9], [0, -8], [0, 8], [9, -9], [9, 9]];
      targets.forEach(([x, z], idx) => {
        collectibles.spawnOne(idx === 5 ? 'golden' : 'quantum', new Set(), { pos: { x, z } });
      });
    } else if (pattern === 1) {
      for (let x = -8; x <= 8; x++) {
        if (Math.abs(x) > 1) {
          this.placeWall(x, -4, { burnable: x % 3 === 0 });
          this.placeWall(x, 4, { burnable: x % 3 === 0 });
        }
      }
      if (obstacles) obstacles.addLaserGate(-1, -4, 3, true);
      const targets = [[-8, -8], [8, -8], [-8, 8], [8, 8], [0, 8], [0, -8]];
      targets.forEach(([x, z], idx) => {
        collectibles.spawnOne(idx === 0 ? 'fire' : 'plasma', new Set(), { pos: { x, z } });
      });
    } else {
      for (let i = -7; i <= 7; i++) {
        if (i !== 0) {
          this.placeWall(i, i, { color: 0x00f0ff });
          if (Math.abs(i) > 2) this.placeWall(i, -i, { burnable: true });
        }
      }
      if (obstacles) obstacles.addPortalPair(-9, 0, 9, 0);
      const targets = [[-9, -9], [9, -9], [-9, 9], [9, 9], [0, -9], [0, 9]];
      targets.forEach(([x, z], idx) => {
        collectibles.spawnOne(idx === 5 ? 'ancient' : 'quantum', new Set(), { pos: { x, z } });
      });
    }
  }

  attachManagers({ obstacles, enemies, bosses, collectibles, game }) {
    this._obstacles = obstacles;
    this._enemies = enemies;
    this._bosses = bosses;
    this._collectibles = collectibles;
    this._game = game;
  }

  update(dt, time, game) {
    // Rotating Safe Zone (grants bonus energy & points when inside)
    if (this.safeZoneMesh.visible) {
      this.safeZoneAngle += dt * 0.35;
      const gx = Math.round(Math.cos(this.safeZoneAngle) * 6);
      const gz = Math.round(Math.sin(this.safeZoneAngle) * 6);
      this.safeZoneMesh.position.x += (gx * this.grid.cellSize - this.safeZoneMesh.position.x) * Math.min(1, dt * 4);
      this.safeZoneMesh.position.z += (gz * this.grid.cellSize - this.safeZoneMesh.position.z) * Math.min(1, dt * 4);
      this.safeZoneMesh.rotation.y += dt * 1.2;

      const head = game.snake.cells[0];
      const dist = Math.hypot(head.x - gx, head.z - gz);
      if (dist <= 1.8) {
        game.state.energy = Math.min(game.state.maxEnergy, game.state.energy + dt * 12);
        this.safeZoneTick += dt;
        if (this.safeZoneTick >= 1.0) {
          this.safeZoneTick = 0;
          game.state.score += 5;
        }
      }
    }

    // Living Map & Endless Chaos mutations
    if (game.state.mode === 'endless_chaos' || game.state.mode === 'survival') {
      this.survivalWaveTimer += dt;
      if (this.survivalWaveTimer >= 22) {
        this.survivalWaveTimer = 0;
        game.state.level++;
        game.ui.hud.showToast(`WAVE ${game.state.level} ESCALATION!`, '#ff7b00');
        if (game.enemies && game.enemies.drones.length < 4) {
          const safe = this.grid.getRandomSafeCell(game.snake.getOccupiedCellKeys());
          game.enemies.spawnDrone(safe.x, safe.z, Math.max(0.28, 0.45 - game.state.level * 0.03));
        }
        if (game.state.mode === 'survival' && game.state.level % 3 === 0 && game.bosses && !game.bosses.isActive()) {
          game.bosses.spawnBoss(Math.floor(game.state.level / 3) - 1, game);
        }
      }
    }

    if (game.state.mode === 'endless_chaos') {
      this.chaosTimer += dt;
      if (this.chaosTimer >= 15) {
        this.chaosTimer = 0;
        this.clearDecorWalls();
        this.grid.clearWalls();
        const occ = game.snake.getOccupiedCellKeys();
        for (let i = 0; i < 8; i++) {
          const cell = this.grid.getRandomSafeCell(occ, 'cyan', Math.random, 2);
          this.placeWall(cell.x, cell.z, { burnable: i % 2 === 0, color: 0xff2a9d });
        }
        game.ui.hud.showToast('LIVING GRID SHIFTED!', '#ff2a9d');
      }
    }
  }
}
