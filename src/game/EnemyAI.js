import * as THREE from 'three';
import { HunterDrone } from '../entities/enemies/HunterDrone.js';

export class EnemyAI {
  constructor(scene, gridSystem, particleManager) {
    this.scene = scene;
    this.grid = gridSystem;
    this.particles = particleManager;
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.drones = [];
  }

  clear() {
    for (const d of this.drones) {
      this.group.remove(d.group);
      d.dispose();
    }
    this.drones = [];
  }

  spawnDrone(x, z, speed = 0.42, dimension = 'both') {
    const drone = new HunterDrone(x, z, this.grid.cellSize, dimension);
    drone.stepDuration = speed;
    this.group.add(drone.group);
    this.drones.push(drone);
    return drone;
  }

  stunAllNearby(originCell, radius = 9, duration = 5.5) {
    let hitCount = 0;
    for (const d of this.drones) {
      const dist = Math.abs(d.x - originCell.x) + Math.abs(d.z - originCell.z);
      if (dist <= radius) {
        d.stun(duration);
        hitCount++;
        if (this.particles) {
          this.particles.spawnBurst(d.group.position, 0x00ffaa, 16, 4.5, 0.5);
        }
      }
    }
    return hitCount;
  }

  chooseNextStep(drone, targetCell, isCloaked, activeDimension) {
    const dirs = [
      { x: 1, z: 0 },
      { x: -1, z: 0 },
      { x: 0, z: 1 },
      { x: 0, z: -1 }
    ];

    const valid = dirs
      .map((d) => ({ x: drone.x + d.x, z: drone.z + d.z }))
      .filter((p) => !this.grid.isCellBlocked(p.x, p.z, activeDimension));

    if (valid.length === 0) return null;
    if (isCloaked) {
      return valid[Math.floor(Math.random() * valid.length)];
    }

    // Intercept ahead of snake head when close, otherwise chase directly
    let best = valid[0];
    let bestDist = Infinity;
    for (const p of valid) {
      const d = Math.abs(p.x - targetCell.x) + Math.abs(p.z - targetCell.z);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  }

  update(dt, time, game, activeDimension) {
    const head = game.snake.cells[0];
    const dir = game.controller.direction;
    const isCloaked = game.snake.shadowCloakTimer > 0;
    const interceptTarget = {
      x: Math.max(-this.grid.halfSize, Math.min(this.grid.halfSize, head.x + dir.x * 2)),
      z: Math.max(-this.grid.halfSize, Math.min(this.grid.halfSize, head.z + dir.z * 2))
    };

    for (const d of this.drones) {
      d.update(dt, time, activeDimension);
      if (d.dimension !== 'both' && d.dimension !== activeDimension) continue;
      if (d.stunTimer > 0) continue;

      d.moveAccum += dt;
      if (d.moveAccum >= d.stepDuration) {
        d.moveAccum -= d.stepDuration;
        const distToHead = Math.abs(d.x - head.x) + Math.abs(d.z - head.z);
        const goal = distToHead <= 5 ? head : interceptTarget;
        const next = this.chooseNextStep(d, goal, isCloaked, activeDimension);
        if (next) {
          d.x = next.x;
          d.z = next.z;
          d.group.lookAt(next.x * this.grid.cellSize, 0.95, next.z * this.grid.cellSize);
        }
      }

      if (!isCloaked && d.x === head.x && d.z === head.z) {
        game.handleDamageOrDeath('Intercepted by Hunter Drone');
        return;
      }
    }
  }
}
