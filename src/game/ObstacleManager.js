import * as THREE from 'three';
import { ObstacleEntity } from '../entities/obstacles/ObstacleEntity.js';

export class ObstacleManager {
  constructor(scene, gridSystem, particleManager) {
    this.scene = scene;
    this.grid = gridSystem;
    this.particles = particleManager;
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.items = [];
    this.portalCooldown = 0;
    this.abilityDisableTimer = 0;
    this.electricDrainCooldown = 0;
  }

  clear() {
    for (const item of this.items) {
      this.group.remove(item.group);
      item.dispose();
    }
    this.items = [];
    this.portalCooldown = 0;
    this.abilityDisableTimer = 0;
  }

  addLaserGate(x, z, length = 3, horizontal = true, dimension = 'both', phaseOffset = 0) {
    const cells = [];
    for (let i = 0; i < length; i++) {
      cells.push({
        x: horizontal ? x + i : x,
        z: horizontal ? z : z + i
      });
    }
    const entity = new ObstacleEntity(
      'laser_gate',
      { x, z, cells, dimension, phaseOffset },
      this.grid.cellSize
    );
    this.group.add(entity.group);
    this.items.push(entity);
    return entity;
  }

  addRotatingBlade(x, z, patrolRange = 2, patrolAxis = 'x', dimension = 'both') {
    const entity = new ObstacleEntity(
      'rotating_blade',
      { x, z, patrolRange, patrolAxis, dimension },
      this.grid.cellSize
    );
    this.group.add(entity.group);
    this.items.push(entity);
    return entity;
  }

  addElectricWall(x, z, length = 3, horizontal = true, dimension = 'both') {
    const cells = [];
    for (let i = 0; i < length; i++) {
      cells.push({
        x: horizontal ? x + i : x,
        z: horizontal ? z : z + i
      });
    }
    const entity = new ObstacleEntity(
      'electric_wall',
      { x, z, cells, dimension },
      this.grid.cellSize
    );
    this.group.add(entity.group);
    this.items.push(entity);
    return entity;
  }

  addSpikeTrap(x, z, dimension = 'both') {
    const entity = new ObstacleEntity(
      'spike_trap',
      { x, z, dimension },
      this.grid.cellSize
    );
    this.group.add(entity.group);
    this.items.push(entity);
    return entity;
  }

  addPortalPair(ax, az, bx, bz, dimension = 'both') {
    const pA = new ObstacleEntity('portal', { x: ax, z: az, dimension }, this.grid.cellSize);
    const pB = new ObstacleEntity('portal', { x: bx, z: bz, dimension }, this.grid.cellSize);
    pA.targetPortal = pB;
    pB.targetPortal = pA;
    this.group.add(pA.group, pB.group);
    this.items.push(pA, pB);
    return [pA, pB];
  }

  freezeSpikeTraps(duration = 5.0) {
    for (const item of this.items) {
      if (item.type === 'spike_trap') {
        item.state = 'idle';
        item.lethal = false;
        item.timer = duration;
      }
    }
  }

  update(dt, time, game, activeDimension) {
    if (this.portalCooldown > 0) this.portalCooldown = Math.max(0, this.portalCooldown - dt);
    if (this.abilityDisableTimer > 0) this.abilityDisableTimer = Math.max(0, this.abilityDisableTimer - dt);
    if (this.electricDrainCooldown > 0) this.electricDrainCooldown = Math.max(0, this.electricDrainCooldown - dt);

    const head = game.snake.cells[0];

    for (const item of this.items) {
      item.update(dt, time, head, activeDimension);
      if (item.dimension !== 'both' && item.dimension !== activeDimension) continue;

      if (item.type === 'portal' && this.portalCooldown <= 0) {
        if (head.x === item.x && head.z === item.z && item.targetPortal) {
          this.portalCooldown = 1.4;
          const dest = item.targetPortal;
          game.snake.teleportTo(dest.x, dest.z, game.controller.direction);
          game.audio.playTeleport();
          this.particles.spawnBurst(item.group.position, 0xb5179e, 18, 5, 0.5);
          this.particles.spawnBurst(dest.group.position, 0x00f5d4, 22, 6, 0.55);
          game.ui.hud.showToast('UNSTABLE PORTAL WARP!', '#d580ff');
          return;
        }
      }

      if (item.type === 'electric_wall') {
        const hitCell = item.occupiesCell(head.x, head.z);
        const near = item.cells.some(
          (c) => Math.abs(c.x - head.x) + Math.abs(c.z - head.z) <= 1
        );
        if ((hitCell || near) && this.electricDrainCooldown <= 0) {
          this.electricDrainCooldown = hitCell ? 0.65 : 1.0;
          game.state.energy = Math.max(0, game.state.energy - (hitCell ? 38 : 16));
          this.abilityDisableTimer = 3.5;
          game.audio.playLaser();
          this.particles.spawnBurst(game.snake.headWorldPos, 0x00d9ff, 14, 4.5, 0.4);
          game.ui.hud.showToast('ELECTRIC WALL: ENERGY DRAINED & ABILITIES JAMMED!', '#00d9ff');
        }
        continue;
      }

      if (item.lethal && item.occupiesCell(head.x, head.z)) {
        const nameMap = {
          laser_gate: 'Incinerated by Laser Gate',
          rotating_blade: 'Sliced by Rotating Blade',
          spike_trap: 'Impaled by Spike Trap'
        };
        game.handleDamageOrDeath(nameMap[item.type] || 'Struck grid hazard');
        return;
      }
    }
  }
}
