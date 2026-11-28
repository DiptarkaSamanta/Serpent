import * as THREE from 'three';
import { BossSnake } from '../entities/enemies/BossSnake.js';
import { STATES } from './GameState.js';

const BOSS_ROSTER = [
  { name: 'PYRO-WYRM MK.I', hp: 100, color: 0xff5a00, length: 9, stepDuration: 0.27 },
  { name: 'CRYO-LEVIATHAN', hp: 140, color: 0x00d9ff, length: 11, stepDuration: 0.23 },
  { name: 'VOID-HYDRA', hp: 180, color: 0xb5179e, length: 13, stepDuration: 0.20 },
  { name: 'OMEGA-NEXUS', hp: 230, color: 0xff2a9d, length: 15, stepDuration: 0.18 }
];

export class BossSystem {
  constructor(scene, gridSystem, particleManager) {
    this.scene = scene;
    this.grid = gridSystem;
    this.particles = particleManager;
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.activeBoss = null;
    this.bossWave = 0;
  }

  clear() {
    if (this.activeBoss) {
      this.group.remove(this.activeBoss.group);
      this.activeBoss.dispose();
      this.activeBoss = null;
    }
    this.bossWave = 0;
  }

  isActive() {
    return Boolean(this.activeBoss && this.activeBoss.alive);
  }

  spawnBoss(waveIdx = 0, game = null) {
    this.clear();
    this.bossWave = waveIdx;
    const spec = BOSS_ROSTER[waveIdx % BOSS_ROSTER.length];
    this.activeBoss = new BossSnake(spec, this.grid.cellSize);
    this.group.add(this.activeBoss.group);
    if (game) {
      game.state.setState(STATES.BOSS_ENCOUNTER);
      game.audio.playBossRoar();
      game.cameraCtrl.triggerShake(0.6, 0.35);
      game.ui.hud.showToast(`BOSS ALERT: ${spec.name}! HIT TAIL CORE OR COLLECT ANCIENT CORES`, '#ff385c');
    }
    return this.activeBoss;
  }

  damageBoss(amount, game) {
    if (!this.activeBoss || !this.activeBoss.alive) return;
    const weakPos = this.activeBoss.segmentMeshes[this.activeBoss.segmentMeshes.length - 1].position;
    this.particles.spawnBurst(weakPos, 0x00ffaa, 24, 6.5, 0.6);
    game.audio.playExplosion?.();
    game.cameraCtrl.triggerShake(0.38, 0.2);

    const prevPhase = this.activeBoss.phase;
    const defeated = this.activeBoss.takeDamage(amount);
    if (this.activeBoss.phase > prevPhase && !defeated) {
      game.audio.playBossRoar();
      game.ui.hud.showToast(`${this.activeBoss.name} ENRAGED — PHASE 2!`, '#ff5500');
      if (game.enemies && game.enemies.drones.length < 3) {
        game.enemies.spawnDrone(8, 8, 0.44);
      }
    }

    if (defeated) {
      this.particles.spawnBurst(this.activeBoss.segmentMeshes[0].position, this.activeBoss.color, 45, 9, 0.85);
      game.state.score += 300;
      game.progression.data.bossesDefeated++;
      game.progression.unlockAchievement('boss_slayer');
      game.progression.addShards(60);

      const nextWave = this.bossWave + 1;
      this.group.remove(this.activeBoss.group);
      this.activeBoss.dispose();
      this.activeBoss = null;

      if (game.state.mode === 'boss_rush') {
        if (nextWave >= BOSS_ROSTER.length) {
          game.endRun(true, 'All Cyber-Serpent Bosses Defeated!');
        } else {
          game.state.level = nextWave + 1;
          game.ui.hud.showToast(`BOSS DEFEATED! NEXT WAVE INCOMING...`, '#00ff88');
          this.spawnBoss(nextWave, game);
        }
      } else {
        game.state.setState(STATES.PLAYING);
        game.ui.hud.showToast('BOSS DEFEATED! +300 SCORE & +60 SHARDS', '#00ff88');
      }
    } else {
      game.ui.hud.showToast(`BOSS HIT! -${amount} HP`, '#00ffaa');
    }
  }

  update(dt, time, game) {
    if (!this.activeBoss || !this.activeBoss.alive) return;
    const dim = game.dimensions ? game.dimensions.active : 'cyan';
    this.activeBoss.update(dt, time, game, dim);
  }
}
