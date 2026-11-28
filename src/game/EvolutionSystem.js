export const EVOLUTIONS = [
  {
    id: 'plasma',
    name: 'Plasma',
    color: '#ff6a00',
    cooldown: 11,
    energyCost: 20,
    desc: 'Ignite barriers & fire a forward plasma wave that destroys weak walls and damages bosses.'
  },
  {
    id: 'ice',
    name: 'Ice',
    color: '#90e0ef',
    cooldown: 12,
    energyCost: 20,
    desc: 'Emit a cryo pulse that freezes moving hazards, traps, and slows time around the serpent.'
  },
  {
    id: 'magnetic',
    name: 'Magnetic',
    color: '#3a86ff',
    cooldown: 13,
    energyCost: 18,
    desc: 'Activate a high-powered attractor field pulling all nearby collectibles toward your head.'
  },
  {
    id: 'shadow',
    name: 'Shadow',
    color: '#9d4edd',
    cooldown: 14,
    energyCost: 22,
    desc: 'Phase cloak into stealth: evade Hunter Drones and pass safely through Ghost Snakes.'
  },
  {
    id: 'electric',
    name: 'Electric',
    color: '#00ff88',
    cooldown: 12,
    energyCost: 15,
    desc: 'Release an EMP shockwave that stuns nearby Hunter Drones, jolts Bosses, and restores +20 energy.'
  },
  {
    id: 'quantum',
    name: 'Quantum',
    color: '#00f0ff',
    cooldown: 9,
    energyCost: 18,
    desc: 'Short-range quantum blink teleporting the serpent safely forward across obstacles.'
  }
];

export class EvolutionSystem {
  constructor(progression) {
    this.progression = progression;
    this.cooldowns = {
      plasma: 0,
      ice: 0,
      magnetic: 0,
      shadow: 0,
      electric: 0,
      quantum: 0
    };
    this.plasmaTimer = 0;
  }

  isPlasmaActive() {
    return this.plasmaTimer > 0;
  }

  getEquipped() {
    return this.progression.data.equippedEvolutions || ['plasma', 'quantum'];
  }

  getSlotDisplay() {
    const equipped = this.getEquipped();
    return equipped.map((id) => {
      const spec = EVOLUTIONS.find((e) => e.id === id) || EVOLUTIONS[0];
      const rank = this.progression.data.evolutionLevels[id] || 1;
      const cd = Math.max(4, spec.cooldown - (rank - 1) * 0.8);
      return {
        id: spec.id,
        name: spec.name,
        color: spec.color,
        cooldown: cd,
        remaining: this.cooldowns[spec.id] || 0,
        active: spec.id === 'plasma' ? this.plasmaTimer > 0 : false
      };
    });
  }

  activateSlot(slotIndex, game) {
    if (game.obstacles && game.obstacles.abilityDisableTimer > 0) {
      game.audio.playCollision();
      game.ui.hud.showToast('ABILITIES JAMMED BY ELECTRIC WALL!', '#00d9ff');
      return false;
    }

    const equipped = this.getEquipped();
    const id = equipped[slotIndex];
    const spec = EVOLUTIONS.find((e) => e.id === id);
    if (!spec) return false;

    if ((this.cooldowns[id] || 0) > 0) {
      game.ui.hud.showToast(`${spec.name} cooling down (${this.cooldowns[id].toFixed(1)}s)`, spec.color);
      return false;
    }

    if (game.state.energy < spec.energyCost) {
      game.ui.hud.showToast('INSUFFICIENT ENERGY!', '#ff385c');
      return false;
    }

    const rank = this.progression.data.evolutionLevels[id] || 1;
    const finalCooldown = Math.max(4, spec.cooldown - (rank - 1) * 0.8);
    game.state.energy -= spec.energyCost;
    this.cooldowns[id] = finalCooldown;

    const head = game.snake.cells[0];
    const dir = game.controller.direction;

    switch (id) {
      case 'plasma': {
        this.plasmaTimer = 5 + rank;
        game.snake.fireTrailTimer = Math.max(game.snake.fireTrailTimer, 5 + rank);
        // Burn up to 4 cells ahead
        for (let step = 1; step <= 3 + rank; step++) {
          const tx = head.x + dir.x * step;
          const tz = head.z + dir.z * step;
          const wall = game.grid.getWall(tx, tz);
          if (wall && wall.burnable) {
            game.grid.removeWallCell(tx, tz);
            game.particles.spawnBurst(game.grid.gridToWorld(tx, tz, 0.7), 0xff5500, 16, 5, 0.5);
          }
        }
        if (game.bosses && game.bosses.isActive()) {
          game.bosses.damageBoss(20 + rank * 6, game);
        }
        game.ui.hud.showToast('PLASMA EVOLUTION: BARRIERS BURNED!', '#ff6a00');
        break;
      }
      case 'ice': {
        game.frozenTimer = Math.max(game.frozenTimer, 5 + rank);
        if (game.obstacles) game.obstacles.freezeSpikeTraps(5 + rank);
        if (game.enemies) game.enemies.stunAllNearby(head, 7 + rank, 4 + rank * 0.5);
        game.particles.spawnBurst(game.snake.headWorldPos, 0x90e0ef, 28, 7, 0.65);
        game.ui.hud.showToast('CRYO EVOLUTION: HAZARDS FROZEN!', '#90e0ef');
        break;
      }
      case 'magnetic': {
        game.collectibles.activateMagnet(8 + rank * 1.5);
        game.particles.spawnBurst(game.snake.headWorldPos, 0x3a86ff, 24, 6, 0.55);
        game.ui.hud.showToast('MAGNETIC EVOLUTION: VORTEX ACTIVE!', '#3a86ff');
        break;
      }
      case 'shadow': {
        game.snake.shadowCloakTimer = Math.max(game.snake.shadowCloakTimer, 4 + rank * 0.8);
        game.particles.spawnBurst(game.snake.headWorldPos, 0x9d4edd, 24, 6, 0.6);
        game.ui.hud.showToast('SHADOW EVOLUTION: PHASE CLOAKED!', '#d580ff');
        break;
      }
      case 'electric': {
        const stunned = game.enemies ? game.enemies.stunAllNearby(head, 8 + rank * 1.5, 5 + rank) : 0;
        game.state.energy = Math.min(game.state.maxEnergy, game.state.energy + 25);
        if (stunned > 0) {
          game.progression.data.dronesStunned += stunned;
          game.progression.unlockAchievement('drone_stun');
        }
        if (game.bosses && game.bosses.isActive()) {
          game.bosses.damageBoss(16 + rank * 5, game);
        }
        game.particles.spawnBurst(game.snake.headWorldPos, 0x00ff88, 30, 8, 0.6);
        game.ui.hud.showToast(`ELECTRIC EMP: ${stunned} DRONES STUNNED!`, '#00ff88');
        break;
      }
      case 'quantum': {
        const jumpDist = 4 + Math.min(3, rank - 1);
        const dim = game.dimensions ? game.dimensions.active : 'cyan';
        let dest = null;
        for (let d = jumpDist; d >= 1; d--) {
          const tx = Math.max(-game.grid.halfSize, Math.min(game.grid.halfSize, head.x + dir.x * d));
          const tz = Math.max(-game.grid.halfSize, Math.min(game.grid.halfSize, head.z + dir.z * d));
          if (!game.grid.isCellBlocked(tx, tz, dim)) {
            dest = { x: tx, z: tz };
            break;
          }
        }
        if (dest) {
          game.particles.spawnBurst(game.snake.headWorldPos, 0x00f0ff, 20, 6, 0.45);
          game.snake.teleportTo(dest.x, dest.z, dir);
          game.particles.spawnBurst(game.snake.headWorldPos, 0x00f0ff, 22, 6, 0.55);
          game.audio.playTeleport();
          game.ui.hud.showToast('QUANTUM BLINK!', '#00f0ff');
        } else {
          game.ui.hud.showToast('NO SAFE BLINK TARGET!', '#ff385c');
        }
        break;
      }
    }

    game.audio.playAbility(id);
    return true;
  }

  update(dt) {
    if (this.plasmaTimer > 0) this.plasmaTimer = Math.max(0, this.plasmaTimer - dt);
    for (const k of Object.keys(this.cooldowns)) {
      if (this.cooldowns[k] > 0) {
        this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
      }
    }
  }
}
