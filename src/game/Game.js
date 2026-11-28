import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { gsap } from 'gsap';

import { STATES, GameState } from './GameState.js';
import { GameLoop } from './GameLoop.js';
import { GridSystem } from './GridSystem.js';
import { CameraController } from './CameraController.js';
import { ParticleManager } from './ParticleManager.js';
import { AudioManager } from './AudioManager.js';
import { Snake } from './Snake.js';
import { SnakeController } from './SnakeController.js';
import { CollisionSystem } from './CollisionSystem.js';
import { CollectibleManager } from './CollectibleManager.js';
import { ObstacleManager } from './ObstacleManager.js';
import { EnemyAI } from './EnemyAI.js';
import { GhostSystem } from './GhostSystem.js';
import { DimensionSystem } from './DimensionSystem.js';
import { EvolutionSystem } from './EvolutionSystem.js';
import { BossSystem } from './BossSystem.js';
import { LevelManager } from './LevelManager.js';
import { WorldManager, WORLD_CATALOG } from './WorldManager.js';
import { ProgressionSystem } from './ProgressionSystem.js';

export class Game {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.ui = ui;

    this.progression = new ProgressionSystem();
    this.state = new GameState();
    this.grid = new GridSystem(13, 1.6);
    this.audio = new AudioManager();

    this.initRenderer();

    this.cameraCtrl = new CameraController(this.camera);
    this.particles = new ParticleManager(this.scene, this.progression.data.settings.quality);
    this.worldMgr = new WorldManager(this.scene, this.grid);
    this.snake = new Snake(this.scene, this.grid, this.particles);
    this.controller = new SnakeController();
    this.collision = new CollisionSystem(this.grid);
    this.collectibles = new CollectibleManager(this.scene, this.grid, this.particles);

    // Stage 3-6 Gameplay Systems
    this.obstacles = new ObstacleManager(this.scene, this.grid, this.particles);
    this.enemies = new EnemyAI(this.scene, this.grid, this.particles);
    this.ghosts = new GhostSystem(this.scene, this.grid, this.particles);
    this.dimensions = new DimensionSystem(this.scene, this.grid);
    this.evolutions = new EvolutionSystem(this.progression);
    this.bosses = new BossSystem(this.scene, this.grid, this.particles);
    this.levels = new LevelManager(this.scene, this.grid);
    this.levels.attachManagers({
      obstacles: this.obstacles,
      enemies: this.enemies,
      bosses: this.bosses,
      collectibles: this.collectibles,
      game: this
    });

    this.stepAccum = 0;
    this.baseStepDuration = 0.145;
    this.frozenTimer = 0;
    this.menuDemoTimer = 0;
    this.rewindBuffer = [];
    this.rewindSampleAccum = 0;
    this.countdownLast = 0;

    this.progression.onUnlockToast = (msg) => {
      this.ui.hud.showToast(msg, '#ffd166');
    };

    this.applySettings(this.progression.data.settings);
    this.snake.applyCustomization(this.progression.data.customization);
    this.enterMainMenu();

    this.bindInput();
    this.loop = new GameLoop(
      (dt, time) => this.update(dt, time),
      () => this.render()
    );
    this.loop.start();
  }

  initRenderer() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      52,
      window.innerWidth / window.innerHeight,
      0.1,
      240
    );
    this.camera.position.set(0, 20.5, 14.5);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.52,
      0.34,
      0.86
    );
    this.composer.addPass(this.bloomPass);

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);

    window.addEventListener('resize', () => this.onResize());
  }

  onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloomPass.resolution.set(w, h);
    this.ui.updateTouchControls?.(this.state.isGameplayActive());
  }

  applySettings(settings) {
    this.progression.data.settings = { ...this.progression.data.settings, ...settings };
    const s = this.progression.data.settings;
    const q = s.quality || 'high';

    const maxDpr = q === 'low' ? 1 : q === 'medium' ? 1.5 : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.shadowMap.enabled = q !== 'low';
    this.bloomPass.enabled = Boolean(s.bloom) && q !== 'low';
    this.bloomPass.strength = q === 'high' ? 0.52 : 0.38;
    this.cameraCtrl.setZoom(s.cameraZoom ?? 1.0);
    this.particles.setQuality(q);
    this.audio.setVolumes({
      master: s.masterVol,
      sfx: s.sfxVol,
      music: s.musicVol,
      muted: s.muted
    });
    this.ui.updateTouchControls?.(this.state.isGameplayActive());
    this.progression.save();
  }

  bindInput() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      const key = e.key.toLowerCase();

      if (key === 'm') {
        const muted = this.audio.toggleMute();
        this.progression.data.settings.muted = muted;
        this.progression.save();
        if (this.state.isGameplayActive()) {
          this.ui.hud.showToast(muted ? 'Audio Muted' : 'Audio Restored', '#00f0ff');
        }
        return;
      }

      if (key === 'p' || code === 'Escape') {
        if (this.state.isGameplayActive()) {
          this.pauseGame();
          return;
        } else if (this.state.current === STATES.PAUSED) {
          this.resumeGame();
          return;
        }
      }

      if (!this.state.isGameplayActive()) return;

      if (code === 'ArrowUp' || key === 'w') {
        e.preventDefault();
        this.controller.enqueueDirection(0, -1);
      } else if (code === 'ArrowDown' || key === 's') {
        e.preventDefault();
        this.controller.enqueueDirection(0, 1);
      } else if (code === 'ArrowLeft' || key === 'a') {
        e.preventDefault();
        this.controller.enqueueDirection(-1, 0);
      } else if (code === 'ArrowRight' || key === 'd') {
        e.preventDefault();
        this.controller.enqueueDirection(1, 0);
      } else if (code === 'Space') {
        e.preventDefault();
        this.activateAbility(0);
      } else if (key === 'e') {
        e.preventDefault();
        this.activateAbility(1);
      } else if (key === 'q') {
        e.preventDefault();
        this.switchDimension();
      }
    });
  }

  enterMainMenu() {
    this.audio.stopAmbientMusic();
    this.state.setState(STATES.MAIN_MENU);
    this.grid.clearWalls();
    this.grid.clearCollapsingTiles();
    this.levels.clearDecorWalls();
    this.obstacles.clear();
    this.enemies.clear();
    this.ghosts.clear();
    this.bosses.clear();

    const worldId = this.progression.data.selectedWorld || 'neon_city';
    this.worldMgr.loadWorld(worldId, this.progression.data.settings.quality);

    this.snake.reset(-3, 0, 8, { x: 1, z: 0 });
    this.controller.reset({ x: 1, z: 0 });
    this.collectibles.clear();
    this.collectibles.spawnOne('plasma', this.snake.getOccupiedCellKeys(), { pos: { x: 0, z: 0 } });

    this.ui.showMainMenu();
    this.ui.updateTouchControls?.(false);
    gsap.fromTo('.menu-nav', { x: -24, opacity: 0 }, { x: 0, opacity: 1, duration: 0.45, ease: 'power2.out' });
  }

  startNewRun(modeOverride = null, worldOverride = null) {
    this.audio.ensureContext();
    const mode = modeOverride || this.progression.data.selectedMode || 'classic';
    const worldId = worldOverride || this.progression.data.selectedWorld || 'neon_city';
    this.progression.data.selectedMode = mode;
    this.progression.data.selectedWorld = worldId;
    this.progression.save();

    this.state.resetRun({ mode, worldId, level: 1 });
    this.setupLevel(worldId, mode, 1);

    this.state.countdownTimer = 2.6;
    this.countdownLast = 3;
    this.state.setState(STATES.COUNTDOWN);
    this.ui.showGameplayHUD();
    this.ui.updateTouchControls?.(true);
    this.ui.hud.setCountdown('3');
    gsap.fromTo('#hud-countdown-num', { scale: 1.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35 });
    this.audio.startAmbientMusic(worldId);
  }

  setupLevel(worldId, mode, level) {
    this.grid.clearWalls();
    this.grid.clearCollapsingTiles();
    this.levels.clearDecorWalls();
    this.collectibles.clear();
    this.obstacles.clear();
    this.enemies.clear();
    this.ghosts.clear();
    this.bosses.clear();
    this.dimensions.reset();

    if (mode === 'daily_challenge') {
      const seed = ProgressionSystem.getDailySeed();
      this.collectibles.setRng(ProgressionSystem.createSeededRng(seed));
    } else {
      this.collectibles.setRng(Math.random);
    }

    const world = this.worldMgr.loadWorld(worldId, this.progression.data.settings.quality);
    this.particles.setDustColor(world.palette.accent || world.palette.gridMain);

    this.snake.applyCustomization(this.progression.data.customization);
    this.snake.reset(-4, 0, 6, { x: 1, z: 0 });
    this.controller.reset({ x: 1, z: 0 });
    this.rewindBuffer = [];
    this.frozenTimer = 0;
    this.stepAccum = 0;

    this.levels.setupStage({ worldId, mode, level, snake: this.snake });

    if (mode !== 'puzzle') {
      const initialTarget = mode === 'time_attack' ? 5 : mode === 'classic' ? 1 : 3;
      this.collectibles.ensureMinimumCount(
        initialTarget,
        this.snake.getOccupiedCellKeys(),
        mode,
        worldId,
        this.dimensions.active
      );
    }
  }

  pauseGame() {
    if (!this.state.isGameplayActive()) return;
    this.state.setState(STATES.PAUSED);
    this.ui.pauseMenu.show();
    this.ui.updateTouchControls?.(false);
  }

  resumeGame() {
    if (this.state.current !== STATES.PAUSED) return;
    this.ui.pauseMenu.hide();
    this.state.setState(this.bosses.isActive() ? STATES.BOSS_ENCOUNTER : STATES.PLAYING);
    this.ui.updateTouchControls?.(true);
  }

  activateAbility(slotIdx) {
    if (!this.state.isGameplayActive()) return;
    if (this.evolutions.activateSlot(slotIdx, this)) {
      this.snake.triggerCreatureAction();
    }
  }

  switchDimension() {
    if (!this.state.isGameplayActive()) return;
    this.dimensions.toggle(this);
  }

  handleDamageOrDeath(reasonText) {
    if (this.snake.shieldTimer > 0) {
      this.snake.shieldTimer = 0;
      this.cameraCtrl.triggerShake(0.45, 0.22);
      this.audio.playAbility('shield');
      this.particles.spawnBurst(this.snake.headWorldPos, 0x00ffaa, 22, 6, 0.55);
      this.ui.hud.showToast('SHIELD ABSORBED IMPACT!', '#00ffaa');
      const safe = this.grid.getRandomSafeCell(
        this.snake.getOccupiedCellKeys(),
        this.dimensions.active
      );
      this.snake.teleportTo(safe.x, safe.z, this.controller.direction);
      return;
    }

    this.audio.playCollision();
    this.cameraCtrl.triggerShake(0.7, 0.35);
    this.particles.spawnBurst(this.snake.headWorldPos, 0xff385c, 28, 7.5, 0.7);

    this.state.lives--;
    if (this.state.lives > 0) {
      this.snake.shieldTimer = 2.5;
      const safe = this.grid.getRandomSafeCell(
        this.snake.getOccupiedCellKeys(),
        this.dimensions.active
      );
      this.snake.teleportTo(safe.x, safe.z, this.controller.direction);
      this.ui.hud.showToast(`IMPACT! ${this.state.lives} INTEGRITY LEFT`, '#ff385c');
      return;
    }

    this.endRun(false, reasonText);
  }

  endRun(isVictory, reasonText) {
    this.audio.stopAmbientMusic();
    if (isVictory) this.audio.playVictory();
    else this.audio.playDefeat();

    this.state.setState(isVictory ? STATES.VICTORY : STATES.GAME_OVER);
    this.ui.updateTouchControls?.(false);

    const isNewRecord = this.progression.recordScore(
      this.state.mode,
      this.state.score,
      this.snake.cells.length
    );
    const xpEarned = Math.max(
      25,
      Math.round(this.state.score * 0.35 + this.state.collectiblesEaten * 8 + (isVictory ? 150 : 0))
    );
    this.progression.addXp(xpEarned);
    this.progression.addShards(Math.round(xpEarned * 0.4));

    this.ui.gameOver.show({
      isVictory,
      reason: reasonText,
      score: this.state.score,
      highScore: this.progression.getHighScore(this.state.mode),
      length: this.snake.cells.length,
      xpEarned,
      isNewRecord
    });
  }

  applyCollectibleEffect(item) {
    if (item.isFake) {
      this.audio.playCollision();
      this.particles.spawnBurst(item.group.position, 0xff2a9d, 18, 5, 0.5);
      this.ui.hud.showToast('GLITCH MIRAGE! NO EFFECT', '#ff2a9d');
      return;
    }

    const spec = item.spec;
    this.audio.playCollectible(item.typeId);
    this.particles.spawnBurst(item.group.position, spec.color, 22, 5.5, 0.6);

    const creatureType = this.progression.data.customization.snakeType || 'cobra';
    const scoreBonus = creatureType === 'viper' ? 1.15 : 1.0;
    const gained = Math.round(spec.score * this.state.scoreMultiplier * scoreBonus);
    this.state.score += gained;
    this.state.collectiblesEaten++;
    const energyGain = creatureType === 'mech' ? 16 : 12;
    this.state.energy = Math.min(this.state.maxEnergy, this.state.energy + energyGain);
    this.progression.recordCollectible(item.typeId);

    if (spec.growth > 0) {
      this.snake.grow(spec.growth);
      this.audio.playGrow();
    }

    if (this.bosses.isActive() && item.typeId !== 'ancient') {
      const baseDmg = item.typeId === 'golden' ? 24 : item.typeId === 'fire' ? 18 : 10;
      const dmg = baseDmg + (creatureType === 'dragon' ? 5 : 0);
      this.bosses.damageBoss(dmg, this);
    }

    switch (item.typeId) {
      case 'plasma':
        this.ui.hud.showToast(`PLASMA +${gained}`, '#ff7b00');
        break;
      case 'quantum':
        this.snake.speedBoostTimer = creatureType === 'dragon' ? 7.8 : 6.0;
        this.ui.hud.showToast(`QUANTUM BOOST! +${gained}`, '#00f0ff');
        break;
      case 'time': {
        const snap = this.rewindBuffer.length > 0 ? this.rewindBuffer[0] : null;
        if (snap) {
          this.snake.restoreSnapshot(snap);
          this.controller.reset(snap.dir);
          this.particles.spawnBurst(this.snake.headWorldPos, 0x4cc9f0, 26, 6, 0.65);
        }
        this.ui.hud.showToast(`TIME REWOUND 5S! +${gained}`, '#4cc9f0');
        break;
      }
      case 'golden':
        this.ui.hud.showToast(`GOLDEN CORE +${gained}!`, '#ffd166');
        break;
      case 'toxic':
        this.controller.setReversed(5.0);
        this.ui.hud.showToast('TOXIC SURGE! CONTROLS REVERSED 5S', '#80ff00');
        break;
      case 'frozen':
        this.frozenTimer = 6.0;
        this.obstacles.freezeSpikeTraps(6.0);
        this.ui.hud.showToast('CRYO FREEZE! HAZARDS SLOWED 6S', '#90e0ef');
        break;
      case 'fire':
        this.snake.fireTrailTimer = creatureType === 'dragon' ? 10.4 : 8.0;
        this.ui.hud.showToast('INFERNO TRAIL! BARRIERS BURNABLE', '#ff4500');
        break;
      case 'life':
        if (this.state.lives < this.state.maxLives) this.state.lives++;
        this.snake.shieldTimer = Math.max(this.snake.shieldTimer, creatureType === 'mech' ? 6.5 : 5.0);
        this.ui.hud.showToast('VITALITY RESTORED + SHIELD!', '#ff385c');
        break;
      case 'void': {
        const safe = this.grid.getRandomSafeCell(
          this.snake.getOccupiedCellKeys(),
          this.dimensions.active
        );
        this.snake.teleportTo(safe.x, safe.z, this.controller.direction);
        this.audio.playTeleport();
        this.particles.spawnBurst(this.snake.headWorldPos, 0x9d4edd, 24, 6.5, 0.6);
        this.ui.hud.showToast(`VOID WARP! +${gained}`, '#d580ff');
        break;
      }
      case 'rainbow': {
        this.state.scoreMultiplier = 2;
        this.state.multiplierTimer = 10.0;
        const roll = Math.floor(Math.random() * 4);
        if (roll === 0) this.snake.shieldTimer = 6.0;
        else if (roll === 1) this.snake.speedBoostTimer = 6.0;
        else if (roll === 2) this.collectibles.activateMagnet(10.0);
        else this.snake.fireTrailTimer = 8.0;
        this.ui.hud.showToast('PRISM 2X MULTIPLIER + ABILITY!', '#ff2a9d');
        break;
      }
      case 'magnetic':
        this.collectibles.activateMagnet(10.0);
        this.ui.hud.showToast('MAGNETIC FIELD ACTIVE 10S', '#3a86ff');
        break;
      case 'ancient':
        this.state.artifactsCollected++;
        this.progression.addShards(25);
        if (this.bosses.isActive()) {
          this.bosses.damageBoss(35, this);
        }
        this.ui.hud.showToast(`ANCIENT RELIC +${gained} & +25 SHARDS`, '#f4a261');
        break;
    }
  }

  getCurrentStepDuration() {
    let dur = this.baseStepDuration;
    const levelFactor = Math.max(0.68, 1 - (this.state.level - 1) * 0.045);
    dur *= levelFactor;
    if (this.snake.speedBoostTimer > 0) dur *= 0.66;
    if (this.frozenTimer > 0) dur *= 1.35;
    if (this.worldMgr.currentWorld && this.worldMgr.currentWorld.slippery) dur *= 0.88;
    return dur;
  }

  updateMenuDemo(dt, time) {
    this.menuDemoTimer += dt;
    const dur = 0.16;
    while (this.menuDemoTimer >= dur) {
      this.menuDemoTimer -= dur;
      const head = this.snake.cells[0];
      const d = this.controller.direction;
      const limit = 4;
      if (d.x === 1 && head.x >= limit) this.controller.enqueueDirection(0, 1);
      else if (d.z === 1 && head.z >= limit) this.controller.enqueueDirection(-1, 0);
      else if (d.x === -1 && head.x <= -limit) this.controller.enqueueDirection(0, -1);
      else if (d.z === -1 && head.z <= -limit) this.controller.enqueueDirection(1, 0);
      const nextDir = this.controller.consumeNextDirection();
      this.snake.advanceStep(nextDir);
    }
    const progress = this.menuDemoTimer / dur;
    this.snake.isIdlePosture = true;
    this.snake.threatLevel = 0.35;
    this.snake.updateVisuals(progress, time, dt);
    this.collectibles.update(dt, time, this.snake, 'cyan', false);
    this.worldMgr.update(dt, time);
    this.particles.update(dt, time);
    this.cameraCtrl.update(dt, this.snake.headWorldPos, this.snake.headForward, false);
  }

  update(dt, time) {
    if (this.state.current === STATES.MAIN_MENU || this.state.current === STATES.WORLD_SELECTION) {
      this.updateMenuDemo(dt, time);
      return;
    }

    if (this.state.current === STATES.COUNTDOWN) {
      this.state.countdownTimer -= dt;
      const ceil = Math.ceil(this.state.countdownTimer);
      if (ceil !== this.countdownLast && ceil > 0) {
        this.countdownLast = ceil;
        this.ui.hud.setCountdown(String(ceil));
        gsap.fromTo('#hud-countdown-num', { scale: 1.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35 });
        this.audio.playTone(520 + (3 - ceil) * 140, 0.12, 'triangle', 0.16);
      }
      if (this.state.countdownTimer <= 0) {
        this.ui.hud.setCountdown(null);
        this.audio.playTone(980, 0.2, 'triangle', 0.22);
        this.state.setState(
          this.state.mode === 'boss_rush' ? STATES.BOSS_ENCOUNTER : STATES.PLAYING
        );
      }
      this.snake.updateVisuals(0, time, dt);
      this.collectibles.update(dt, time, this.snake, 'cyan', false);
      this.cameraCtrl.update(dt, this.snake.headWorldPos, this.snake.headForward, true);
      return;
    }

    if (!this.state.isGameplayActive()) return;

    this.state.elapsedTime += dt;
    const regenRate = this.progression.data.customization.snakeType === 'cobra' ? 5.4 : 4.5;
    this.state.energy = Math.min(this.state.maxEnergy, this.state.energy + dt * regenRate);
    if (this.state.multiplierTimer > 0) {
      this.state.multiplierTimer -= dt;
      if (this.state.multiplierTimer <= 0) {
        this.state.scoreMultiplier = 1;
      }
    }
    if (this.frozenTimer > 0) this.frozenTimer = Math.max(0, this.frozenTimer - dt);

    if (this.state.mode === 'time_attack') {
      this.state.timeRemaining -= dt;
      if (this.state.timeRemaining <= 0) {
        this.state.timeRemaining = 0;
        this.endRun(true, '60-Second Blitz Complete!');
        return;
      }
    }

    this.controller.update(dt);
    this.snake.updateTimers(dt);
    this.grid.updateCollapsingTiles(dt);
    this.dimensions.update(dt);

    // Sample 5-second Time Rewind buffer
    this.rewindSampleAccum += dt;
    if (this.rewindSampleAccum >= 0.25) {
      this.rewindSampleAccum = 0;
      this.rewindBuffer.push(this.snake.createSnapshot(this.controller.direction));
      if (this.rewindBuffer.length > 20) this.rewindBuffer.shift();
    }

    const stepDuration = this.getCurrentStepDuration();
    this.stepAccum += dt;
    const activeDim = this.dimensions.active;

    while (this.stepAccum >= stepDuration) {
      this.stepAccum -= stepDuration;
      const dir = this.controller.consumeNextDirection();
      const allowBurn = this.snake.fireTrailTimer > 0 || this.evolutions.isPlasmaActive();
      const wrap =
        this.worldMgr.currentWorld &&
        this.worldMgr.currentWorld.wrapChance > 0 &&
        this.state.mode !== 'classic';

      const check = this.collision.checkNextStep(this.snake, dir, {
        activeDimension: activeDim,
        wrapBoundaries: wrap,
        allowBurnWalls: allowBurn
      });

      if (check.burnedWall) {
        this.grid.removeWallCell(check.burnedWall.x, check.burnedWall.z);
        this.particles.spawnBurst(
          this.grid.gridToWorld(check.burnedWall.x, check.burnedWall.z, 0.6),
          0xff5500,
          20,
          5.5,
          0.55
        );
        this.audio.playCollectible('fire');
        this.ui.hud.showToast('BARRIER INCINERATED!', '#ff6a00');
      }

      if (check.hit) {
        const label =
          check.reason === 'self'
            ? 'Self-collision on grid'
            : check.reason === 'barrier'
              ? 'Struck energy barrier'
              : check.reason === 'void_tile'
                ? 'Fell into collapsed void tile'
                : 'Struck perimeter grid wall';
        this.handleDamageOrDeath(label);
        if (!this.state.isGameplayActive()) return;
        break;
      }

      this.snake.advanceStep(dir);
      if (wrap && !this.grid.isInside(this.snake.cells[0].x, this.snake.cells[0].z)) {
        this.snake.teleportTo(check.x, check.z, dir);
        this.particles.spawnBurst(this.snake.headWorldPos, 0x9d4edd, 16, 4.5, 0.4);
      }

      const headCell = this.snake.cells[0];

      if (
        (this.worldMgr.currentWorld?.id === 'bio_jungle' ||
          this.worldMgr.currentWorld?.id === 'glitch_dimension' ||
          this.state.mode === 'endless_chaos') &&
        this.snake.cells.length > 2
      ) {
        const tail = this.snake.cells[this.snake.cells.length - 1];
        if (Math.random() < 0.16) {
          this.grid.triggerCollapse(tail.x, tail.z, this.worldMgr.currentWorld?.group);
        }
      }

      const eaten = this.collectibles.consumeAt(headCell.x, headCell.z, activeDim);
      if (eaten) {
        this.applyCollectibleEffect(eaten);
        if (this.state.mode === 'treasure_hunt' && this.state.artifactsCollected >= this.state.artifactsTarget) {
          this.endRun(true, 'All Ancient Relics Secured!');
          return;
        }
        if (this.state.mode === 'puzzle' && this.collectibles.items.length === 0) {
          this.state.level++;
          this.ui.hud.showToast(`PUZZLE CHAMBER ${this.state.level - 1} SOLVED!`, '#00ff88');
          this.setupLevel(this.state.worldId, this.state.mode, this.state.level);
          break;
        }
      }

      if (this.state.mode !== 'puzzle') {
        const minItems = this.state.mode === 'time_attack' ? 5 : this.state.mode === 'classic' ? 1 : 3;
        this.collectibles.ensureMinimumCount(
          minItems,
          this.snake.getOccupiedCellKeys(),
          this.state.mode,
          this.state.worldId,
          activeDim
        );
      }

      this.ghosts.recordStep(this.snake.cells[0], dir);
    }

    // Detect nearby threat for dynamic creature posture (Cobra hood flare, Viper threat jaw, Dragon alert)
    let threat = 0;
    const headCell = this.snake.cells[0];
    if (headCell) {
      for (const d of this.enemies.drones) {
        const dist = Math.abs(d.x - headCell.x) + Math.abs(d.z - headCell.z);
        if (dist <= 6) threat = Math.max(threat, 1 - dist / 6);
      }
      if (this.bosses.isActive()) {
        threat = Math.max(threat, 0.85);
      }
      for (const obs of this.obstacles.items) {
        if (obs.lethal && Math.abs(obs.x - headCell.x) + Math.abs(obs.z - headCell.z) <= 4) {
          threat = Math.max(threat, 0.75);
        }
      }
    }
    this.snake.isIdlePosture = false;
    this.snake.threatLevel += (threat - this.snake.threatLevel) * Math.min(1, dt * 6);

    const stepProgress = this.stepAccum / stepDuration;
    this.snake.updateVisuals(stepProgress, time, dt);
    this.collectibles.update(
      dt,
      time,
      this.snake,
      activeDim,
      this.state.level >= 2 || this.state.mode === 'endless_chaos'
    );
    this.worldMgr.update(dt, time);
    this.particles.update(dt, time);
    this.cameraCtrl.update(dt, this.snake.headWorldPos, this.snake.headForward, true);

    const hazardDt = this.frozenTimer > 0 ? dt * 0.25 : dt;
    this.obstacles.update(hazardDt, time, this, activeDim);
    this.enemies.update(hazardDt, time, this, activeDim);
    this.ghosts.update(dt, time, this, activeDim);
    this.evolutions.update(dt);
    this.bosses.update(hazardDt, time, this);
    this.levels.update(dt, time, this);

    const worldMeta = WORLD_CATALOG.find((w) => w.id === this.state.worldId);
    this.ui.hud.update({
      gameState: this.state,
      highScore: this.progression.getHighScore(this.state.mode),
      worldName: worldMeta ? worldMeta.name : 'Neon City',
      snake: this.snake,
      controller: this.controller,
      collectibleMgr: this.collectibles,
      evolutionSys: this.evolutions,
      dimensionSys: this.dimensions,
      boss: this.bosses.activeBoss,
      muted: this.audio.muted
    });

    if (this.ui.mobileControls) {
      const slots = this.evolutions.getSlotDisplay();
      this.ui.mobileControls.setLabels(
        slots[0]?.name,
        slots[1]?.name,
        activeDim
      );
    }

    this.ui.hud.miniMap.render({
      grid: this.grid,
      snake: this.snake,
      collectibles: this.collectibles.items,
      obstacles: this.obstacles.items,
      drones: this.enemies.drones,
      ghostSnakes: this.ghosts.ghosts,
      boss: this.bosses.activeBoss,
      activeDimension: activeDim
    });
  }

  render() {
    if (this.bloomPass.enabled) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
