import * as THREE from 'three';
import { COLLECTIBLE_LIST, COLLECTIBLE_TYPES } from '../entities/collectibles/CollectibleTypes.js';
import { CollectibleEntity } from '../entities/collectibles/CollectibleEntity.js';

export class CollectibleManager {
  constructor(scene, gridSystem, particleManager) {
    this.scene = scene;
    this.grid = gridSystem;
    this.particles = particleManager;
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.items = [];
    this.rng = Math.random;
    this.magnetTimer = 0;
    this.magnetStepAccum = 0;
    this.migrationTimer = 0;
  }

  setRng(rngFn) {
    this.rng = rngFn || Math.random;
  }

  clear() {
    for (const item of this.items) {
      this.group.remove(item.group);
      item.dispose();
    }
    this.items = [];
    this.magnetTimer = 0;
  }

  getOccupiedKeys(snakeOccupied = new Set()) {
    const keys = new Set(snakeOccupied);
    for (const item of this.items) {
      keys.add(this.grid.key(item.x, item.z));
    }
    return keys;
  }

  pickWeightedType(allowedTypes = null) {
    const pool = allowedTypes
      ? COLLECTIBLE_LIST.filter((c) => allowedTypes.includes(c.id))
      : COLLECTIBLE_LIST;
    let total = 0;
    for (const c of pool) total += c.weight;
    let r = this.rng() * total;
    for (const c of pool) {
      r -= c.weight;
      if (r <= 0) return c.id;
    }
    return pool[0]?.id || 'plasma';
  }

  spawnOne(typeId = null, snakeOccupied = new Set(), options = {}) {
    const occ = this.getOccupiedKeys(snakeOccupied);
    const dim = options.dimension || 'both';
    const pos = options.pos || this.grid.getRandomSafeCell(occ, dim === 'both' ? 'cyan' : dim, this.rng, 1);
    const chosenType = typeId || this.pickWeightedType(options.allowedTypes);
    const entity = new CollectibleEntity(
      chosenType,
      pos.x,
      pos.z,
      this.grid.cellSize,
      dim,
      Boolean(options.isFake)
    );
    this.group.add(entity.group);
    this.items.push(entity);
    if (this.particles) {
      const spec = COLLECTIBLE_TYPES[chosenType];
      this.particles.spawnBurst(entity.group.position, spec.color, 10, 3.2, 0.45);
    }
    return entity;
  }

  ensureMinimumCount(minCount, snakeOccupied, mode, worldId, activeDimension) {
    const allowedByMode =
      mode === 'classic'
        ? ['plasma', 'plasma', 'golden', 'quantum']
        : mode === 'treasure_hunt'
          ? ['ancient', 'plasma', 'golden', 'magnetic', 'void']
          : mode === 'boss_rush'
            ? ['plasma', 'quantum', 'life', 'fire', 'ancient', 'golden']
            : null;

    while (this.items.length < minCount) {
      let type = null;
      if (this.items.length === 0) {
        type = mode === 'treasure_hunt' ? 'ancient' : 'plasma';
      } else {
        type = this.pickWeightedType(allowedByMode);
      }

      let dim = 'both';
      if (mode === 'dimension_run') {
        const r = this.rng();
        dim = r < 0.35 ? 'cyan' : r < 0.7 ? 'purple' : 'both';
      }

      const isFake = worldId === 'glitch_dimension' && this.items.length > 0 && this.rng() < 0.22;
      this.spawnOne(type, snakeOccupied, { dimension: dim, isFake });
    }
  }

  activateMagnet(duration = 10) {
    this.magnetTimer = Math.max(this.magnetTimer, duration);
  }

  consumeAt(gx, gz, activeDimension = 'cyan') {
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      if (item.x === gx && item.z === gz) {
        if (item.dimension !== 'both' && item.dimension !== activeDimension) {
          continue;
        }
        this.group.remove(item.group);
        item.dispose();
        this.items.splice(i, 1);
        return item;
      }
    }
    return null;
  }

  update(dt, time, snake, activeDimension, livingMapEnabled = false) {
    if (this.magnetTimer > 0) {
      this.magnetTimer = Math.max(0, this.magnetTimer - dt);
      this.magnetStepAccum += dt;
      if (this.magnetStepAccum >= 0.24 && snake && snake.cells.length > 0) {
        this.magnetStepAccum = 0;
        const head = snake.cells[0];
        for (const item of this.items) {
          if (item.isFake) continue;
          const dx = head.x - item.x;
          const dz = head.z - item.z;
          const dist = Math.abs(dx) + Math.abs(dz);
          if (dist > 0 && dist <= 7) {
            const stepX = Math.abs(dx) >= Math.abs(dz) ? Math.sign(dx) : 0;
            const stepZ = stepX === 0 ? Math.sign(dz) : 0;
            const nx = item.x + stepX;
            const nz = item.z + stepZ;
            if (!this.grid.isCellBlocked(nx, nz, activeDimension)) {
              item.setGridPosition(nx, nz);
            }
          }
        }
      }
    }

    // Living map: migrating collectibles slowly drift in later levels/chaos
    if (livingMapEnabled) {
      this.migrationTimer += dt;
      if (this.migrationTimer >= 4.5) {
        this.migrationTimer = 0;
        for (const item of this.items) {
          if (this.rng() < 0.45) {
            const dirs = [
              { x: 1, z: 0 },
              { x: -1, z: 0 },
              { x: 0, z: 1 },
              { x: 0, z: -1 }
            ];
            const d = dirs[Math.floor(this.rng() * dirs.length)];
            const nx = item.x + d.x;
            const nz = item.z + d.z;
            if (!this.grid.isCellBlocked(nx, nz, activeDimension)) {
              item.setGridPosition(nx, nz);
            }
          }
        }
      }
    }

    for (const item of this.items) {
      item.update(dt, time, activeDimension);
    }
  }
}
