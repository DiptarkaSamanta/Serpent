import * as THREE from 'three';
import { SNAKE_SKINS } from './SnakeSegment.js';
import { DEFAULT_PROPORTIONS } from '../entities/snakes/BaseSerpent.js';
import { CobraSerpent } from '../entities/snakes/CobraSerpent.js';
import { ViperSerpent } from '../entities/snakes/ViperSerpent.js';
import { DragonSerpent } from '../entities/snakes/DragonSerpent.js';
import { MechBotSerpent } from '../entities/snakes/MechBotSerpent.js';

export function createCreatureByType(typeId, customization) {
  switch (typeId) {
    case 'viper':
      return new ViperSerpent(customization);
    case 'dragon':
      return new DragonSerpent(customization);
    case 'mech':
      return new MechBotSerpent(customization);
    case 'cobra':
    default:
      return new CobraSerpent(customization);
  }
}

export class Snake {
  constructor(scene, gridSystem, particleManager) {
    this.scene = scene;
    this.grid = gridSystem;
    this.particles = particleManager;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.customization = {
      snakeType: 'cobra',
      skinId: 'neon',
      eyeStyle: 'twin_core',
      tailStyle: 'auto',
      segmentScale: 1.0,
      glowIntensity: 1.0,
      proportions: { ...DEFAULT_PROPORTIONS }
    };

    this.creature = createCreatureByType(this.customization.snakeType, this.customization);
    this.group.add(this.creature.group);

    this.cells = [];
    this.waypoints = [];
    this.pendingGrowth = 0;

    this.headWorldPos = new THREE.Vector3();
    this.headForward = new THREE.Vector3(1, 0, 0);
    this.headLight = new THREE.PointLight(0x00f0ff, 0.72, 10.5, 1.8);
    this.headLight.position.set(0, 2.4, 0);
    this.group.add(this.headLight);

    this.shieldMesh = this.createShieldMesh();
    this.group.add(this.shieldMesh);

    this.shieldTimer = 0;
    this.shadowCloakTimer = 0;
    this.fireTrailTimer = 0;
    this.speedBoostTimer = 0;
    this.eatPulse = 0;
    this.threatLevel = 0;
    this.isIdlePosture = false;
    this.trailEmitAccum = 0;
    this.spacingRatio = 0.94;

    this._p0 = new THREE.Vector3();
    this._p1 = new THREE.Vector3();
    this._p2 = new THREE.Vector3();
    this._pos = new THREE.Vector3();
    this._tan = new THREE.Vector3();
  }

  createShieldMesh() {
    const geo = new THREE.SphereGeometry(1.18, 20, 16);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x00ffaa,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    return mesh;
  }

  applyCustomization(nextCustom) {
    const prevType = this.customization.snakeType;
    const mergedProps = {
      ...DEFAULT_PROPORTIONS,
      ...(this.customization.proportions || {}),
      ...(nextCustom.proportions || {})
    };
    Object.assign(this.customization, nextCustom, { proportions: mergedProps });
    const skin = SNAKE_SKINS[this.customization.skinId] || SNAKE_SKINS.neon;
    this.headLight.color.setHex(skin.coreColor);

    if (prevType !== this.customization.snakeType) {
      this.group.remove(this.creature.group);
      this.creature.dispose();
      this.creature = createCreatureByType(this.customization.snakeType, this.customization);
      this.group.add(this.creature.group);
    } else {
      this.creature.applyCustomization(this.customization);
    }
  }

  triggerCreatureAction() {
    if (this.creature) this.creature.triggerAction();
  }

  reset(startX = -2, startZ = 0, initialLength = 6, dir = { x: 1, z: 0 }) {
    this.cells = [];
    this.waypoints = [];
    this.pendingGrowth = 0;
    this.shieldTimer = 0;
    this.shadowCloakTimer = 0;
    this.fireTrailTimer = 0;
    this.speedBoostTimer = 0;
    this.eatPulse = 0;
    this.threatLevel = 0;

    for (let i = 0; i < initialLength; i++) {
      this.cells.push({
        x: startX - dir.x * i,
        z: startZ - dir.z * i
      });
    }
    const initWaypoints = Math.ceil(initialLength * 1.8) + 18;
    for (let i = 0; i < initWaypoints; i++) {
      this.waypoints.push({
        x: startX + dir.x * (1 - i),
        z: startZ + dir.z * (1 - i)
      });
    }
    this.updateVisuals(0, 0, 0.016);
  }

  grow(amount = 1) {
    this.pendingGrowth += amount;
    this.eatPulse = 1.0;
    this.triggerCreatureAction();
  }

  advanceStep(dir) {
    const nextHead = {
      x: this.cells[0].x + dir.x,
      z: this.cells[0].z + dir.z
    };

    this.cells.unshift(nextHead);
    this.waypoints.unshift({
      x: nextHead.x + dir.x,
      z: nextHead.z + dir.z
    });
    this.waypoints[1] = { x: nextHead.x, z: nextHead.z };

    if (this.pendingGrowth > 0) {
      this.pendingGrowth--;
    } else {
      this.cells.pop();
    }

    const maxWaypoints = Math.ceil(this.cells.length * 1.8) + 18;
    if (this.waypoints.length > maxWaypoints) {
      this.waypoints.length = maxWaypoints;
    }
  }

  teleportTo(gx, gz, dir) {
    const len = this.cells.length;
    this.cells = [];
    this.waypoints = [];
    for (let i = 0; i < len; i++) {
      this.cells.push({ x: gx, z: gz });
    }
    for (let i = 0; i < len + 10; i++) {
      this.waypoints.push({
        x: gx + dir.x * (1 - i * 0.05),
        z: gz + dir.z * (1 - i * 0.05)
      });
    }
    this.waypoints[0] = { x: gx + dir.x, z: gz + dir.z };
    this.waypoints[1] = { x: gx, z: gz };
    this.updateVisuals(0, performance.now() * 0.001, 0.016);
  }

  restoreSnapshot(snapshot) {
    if (!snapshot) return;
    this.cells = snapshot.cells.map((c) => ({ x: c.x, z: c.z }));
    this.waypoints = snapshot.waypoints.map((w) => ({ x: w.x, z: w.z }));
    this.pendingGrowth = snapshot.pendingGrowth || 0;
  }

  createSnapshot(dir) {
    return {
      cells: this.cells.map((c) => ({ x: c.x, z: c.z })),
      waypoints: this.waypoints.map((w) => ({ x: w.x, z: w.z })),
      pendingGrowth: this.pendingGrowth,
      dir: { x: dir.x, z: dir.z }
    };
  }

  evaluateSpline(s, outPos, outTan) {
    const curveIdx = Math.max(0, -Math.floor(s));
    const u = s - Math.floor(s);
    const maxIdx = this.waypoints.length - 3;
    const idx = Math.min(curveIdx, Math.max(0, maxIdx));

    const w2 = this.waypoints[idx + 2] || this.waypoints[this.waypoints.length - 1];
    const w1 = this.waypoints[idx + 1] || w2;
    const w0 = this.waypoints[idx] || w1;

    const cs = this.grid.cellSize;
    this._p0.set(((w2.x + w1.x) * 0.5) * cs, 0.44, ((w2.z + w1.z) * 0.5) * cs);
    this._p1.set(w1.x * cs, 0.44, w1.z * cs);
    this._p2.set(((w1.x + w0.x) * 0.5) * cs, 0.44, ((w1.z + w0.z) * 0.5) * cs);

    const inv = 1 - u;
    outPos.set(
      inv * inv * this._p0.x + 2 * inv * u * this._p1.x + u * u * this._p2.x,
      0.44,
      inv * inv * this._p0.z + 2 * inv * u * this._p1.z + u * u * this._p2.z
    );

    outTan.set(
      2 * inv * (this._p1.x - this._p0.x) + 2 * u * (this._p2.x - this._p1.x),
      0,
      2 * inv * (this._p1.z - this._p0.z) + 2 * u * (this._p2.z - this._p1.z)
    );
    if (outTan.lengthSq() > 0.0001) {
      outTan.normalize();
    } else {
      outTan.set(1, 0, 0);
    }
  }

  updateTimers(dt) {
    if (this.shieldTimer > 0) this.shieldTimer = Math.max(0, this.shieldTimer - dt);
    if (this.shadowCloakTimer > 0) this.shadowCloakTimer = Math.max(0, this.shadowCloakTimer - dt);
    if (this.fireTrailTimer > 0) this.fireTrailTimer = Math.max(0, this.fireTrailTimer - dt);
    if (this.speedBoostTimer > 0) this.speedBoostTimer = Math.max(0, this.speedBoostTimer - dt);
    if (this.eatPulse > 0) this.eatPulse = Math.max(0, this.eatPulse - dt * 1.4);
  }

  updateVisuals(stepProgress, time, dt) {
    const total = this.cells.length;
    const skin = SNAKE_SKINS[this.customization.skinId] || SNAKE_SKINS.neon;
    const isCloaked = this.shadowCloakTimer > 0;

    this.creature.update({
      snake: this,
      stepProgress,
      time,
      dt,
      eatPulse: this.eatPulse,
      threatLevel: this.threatLevel,
      isIdle: this.isIdlePosture,
      isCloaked
    });

    this.headWorldPos.copy(this.creature.headGroup.position);
    this.evaluateSpline(stepProgress, this._pos, this._tan);
    this.headForward.copy(this._tan);
    this.headLight.position.set(this.headWorldPos.x, 2.4, this.headWorldPos.z);

    if (this.shieldTimer > 0) {
      this.shieldMesh.visible = true;
      this.shieldMesh.position.copy(this.headWorldPos);
      this.shieldMesh.rotation.y += dt * 2.2;
      this.shieldMesh.rotation.x += dt * 1.1;
    } else {
      this.shieldMesh.visible = false;
    }

    this.trailEmitAccum += dt;
    if (this.trailEmitAccum >= 0.035 && total > 0 && this.particles) {
      this.trailEmitAccum = 0;
      const trailHex = this.fireTrailTimer > 0 ? 0xff4500 : skin.trailColor;
      this.particles.spawnTrailPoint(this.creature.tailWorldPos, trailHex);
      if (this.fireTrailTimer > 0) {
        this.particles.spawnTrailPoint(this.headWorldPos, 0xff8800);
      }
    }
  }

  getOccupiedCellKeys() {
    const set = new Set();
    for (const c of this.cells) {
      set.add(this.grid.key(c.x, c.z));
    }
    return set;
  }

  dispose() {
    this.creature.dispose();
    this.shieldMesh.geometry.dispose();
    this.shieldMesh.material.dispose();
  }
}
