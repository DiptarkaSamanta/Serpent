import * as THREE from 'three';

export class DimensionSystem {
  constructor(scene, gridSystem) {
    this.scene = scene;
    this.grid = gridSystem;
    this.active = 'cyan'; // 'cyan' | 'purple'
    this.cooldown = 0;
  }

  reset() {
    this.active = 'cyan';
    this.cooldown = 0;
  }

  toggle(game) {
    if (this.cooldown > 0) {
      game.ui.hud.showToast(`Dimension recharging (${this.cooldown.toFixed(1)}s)`, '#9d4edd');
      return false;
    }

    const nextDim = this.active === 'cyan' ? 'purple' : 'cyan';
    const head = game.snake.cells[0];

    // Safe position check before switching so player doesn't instantly die inside a dimension wall
    let safePos = null;
    if (!this.grid.isCellBlocked(head.x, head.z, nextDim)) {
      safePos = head;
    } else {
      // Search nearby radius 1..3 for safe landing cell
      outer: for (let r = 1; r <= 3; r++) {
        for (let dx = -r; dx <= r; dx++) {
          for (let dz = -r; dz <= r; dz++) {
            const cx = head.x + dx;
            const cz = head.z + dz;
            if (!this.grid.isCellBlocked(cx, cz, nextDim)) {
              safePos = { x: cx, z: cz };
              break outer;
            }
          }
        }
      }
    }

    if (!safePos) {
      game.audio.playCollision();
      game.ui.hud.showToast('PHASE BLOCKED: NO SAFE TARGET CELL!', '#ff385c');
      return false;
    }

    this.active = nextDim;
    this.cooldown = 1.2;

    if (safePos.x !== head.x || safePos.z !== head.z) {
      game.snake.teleportTo(safePos.x, safePos.z, game.controller.direction);
    }

    // Visual atmosphere shift
    const world = game.worldMgr.currentWorld;
    if (world) {
      const swap = world.getDimensionColorSwap(nextDim);
      this.scene.background = new THREE.Color(swap.fog);
      if (this.scene.fog) this.scene.fog.color.setHex(swap.fog);
      game.particles.setDustColor(nextDim === 'purple' ? 0xe0aaff : world.palette.accent);
    }

    // Update dimension-specific wall visibility
    for (const wall of this.grid.wallCells.values()) {
      if (wall.mesh) {
        wall.mesh.visible = wall.dimension === 'both' || wall.dimension === nextDim;
      }
    }

    game.audio.playAbility('dimension');
    game.particles.spawnBurst(
      game.snake.headWorldPos,
      nextDim === 'purple' ? 0xb5179e : 0x00f0ff,
      24,
      6,
      0.55
    );
    game.ui.hud.showToast(
      nextDim === 'purple' ? 'SHIFTED: PURPLE VOID DIMENSION' : 'SHIFTED: CYAN CYBER DIMENSION',
      nextDim === 'purple' ? '#e0aaff' : '#00f0ff'
    );

    game.progression.data.dimensionSwitches++;
    if (game.progression.data.dimensionSwitches >= 10) {
      game.progression.unlockAchievement('dimension_shifter');
    } else {
      game.progression.save();
    }
    return true;
  }

  update(dt) {
    if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - dt);
  }
}
