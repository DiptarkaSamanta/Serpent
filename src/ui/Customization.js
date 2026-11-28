import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SNAKE_SKINS, SNAKE_STYLES } from '../game/SnakeSegment.js';
import { CREATURE_CATALOG, DEFAULT_PROPORTIONS } from '../entities/snakes/BaseSerpent.js';
import { createCreatureByType } from '../game/Snake.js';
import {
  PreviewSnakeAdapter,
  createPreviewScene,
  positionPreviewCamera
} from './PreviewStage.js';

const PROPORTION_FIELDS = [
  { key: 'headSize', label: 'Head Size', min: 0.8, max: 1.2 },
  { key: 'headWidth', label: 'Head Width', min: 0.8, max: 1.2 },
  { key: 'neckThickness', label: 'Neck Thickness', min: 0.8, max: 1.2 },
  { key: 'bodyThickness', label: 'Body Thickness', min: 0.8, max: 1.2 },
  { key: 'bodyLength', label: 'Body Length', min: 0.8, max: 1.5 },
  { key: 'tailLength', label: 'Tail Length', min: 0.8, max: 1.3 },
  { key: 'cobraHoodSize', label: 'Cobra Hood Size', min: 0.8, max: 1.2 },
  { key: 'dragonSpikeSize', label: 'Dragon Spike Size', min: 0.8, max: 1.2 }
];

export class CustomizationModal {
  constructor(container) {
    this.container = container;
    this.root = document.createElement('div');
    this.root.className = 'modal-overlay hidden';
    this.root.innerHTML = `
      <div class="neon-panel modal-card" style="width: min(1140px, 95vw);">
        <div class="modal-header">
          <div class="modal-title">Serpent Workshop · Skins & Proportions</div>
          <button class="neon-btn small" id="cust-close">Done</button>
        </div>
        <div class="modal-content">
          <div class="menu-active-loadout" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:16px;">
            <div>ACTIVE ARCHITECTURE: <strong id="cust-arch-name">COBRA SERPENT</strong></div>
            <button class="neon-btn small" id="cust-open-snakes">Change Snake Model</button>
          </div>

          <div class="cust-workshop-grid">
            <div class="cust-preview-pane">
              <div class="preview-canvas-wrap">
                <canvas id="cust-preview-canvas" width="380" height="260" class="snake-preview-canvas"></canvas>
              </div>
              <div class="preview-controls-row" style="margin-top:8px;">
                <button class="neon-btn small" data-cam="full">Full</button>
                <button class="neon-btn small" data-cam="head">Head</button>
                <button class="neon-btn small" data-cam="tail">Tail</button>
                <button class="neon-btn small" data-zoom="-1">-</button>
                <button class="neon-btn small" data-zoom="1">+</button>
                <button class="neon-btn small" id="cust-cam-reset">Reset</button>
                <button class="neon-btn small orange" id="cust-act">Pose</button>
              </div>
              <div class="cust-length-row">
                <span style="color:var(--text-dim); font-size:0.82rem;">Preview Length:</span>
                <select id="cust-preview-len" class="preview-mini-select">
                  <option value="5">Short (5)</option>
                  <option value="8" selected>Medium (8)</option>
                  <option value="14">Grown (14)</option>
                </select>
              </div>

              <div class="proportion-editor">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; gap:8px;">
                  <h3 style="font-family:var(--font-display); font-size:0.9rem; color:var(--cyan);">Creature Proportion Editor</h3>
                  <button class="neon-btn small" id="cust-prop-reset">Reset</button>
                </div>
                <div id="cust-prop-list"></div>
              </div>
            </div>

            <div class="cust-controls-pane">
              <h3 style="font-family:var(--font-display); color:var(--cyan); margin-bottom:10px;">Select Energy Skin Color</h3>
              <div class="card-grid" id="cust-skins" style="margin-bottom:20px;"></div>

              <h3 style="font-family:var(--font-display); color:var(--cyan); margin-bottom:10px;">Optics, Tail & Material Glow</h3>
              <div class="form-row">
                <label>Optic Sensor Style</label>
                <select id="cust-eye"></select>
              </div>
              <div class="form-row">
                <label>Tail Variation</label>
                <select id="cust-tail"></select>
              </div>
              <div class="form-row">
                <label>Overall Scale (<span id="cust-scale-val">1.00</span>x)</label>
                <input type="range" id="cust-scale" min="0.78" max="1.22" step="0.04" />
              </div>
              <div class="form-row" style="border-bottom:none;">
                <label>Glow Intensity (<span id="cust-glow-val">1.0</span>x)</label>
                <input type="range" id="cust-glow" min="0.5" max="1.8" step="0.1" />
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    this.container.appendChild(this.root);
    this.onUpdate = null;
    this.onOpenSnakeSelector = null;
    this.progression = null;
    this.rafId = null;
    this.lastTime = 0;

    this.populateSelect('#cust-eye', SNAKE_STYLES.eyes);
    this.populateSelect('#cust-tail', SNAKE_STYLES.tails);
    this.buildProportionSliders();
    this.initLivePreview();

    this.root.querySelector('#cust-close').addEventListener('click', () => this.hide());
    this.root.querySelector('#cust-open-snakes').addEventListener('click', () => {
      this.hide();
      if (this.onOpenSnakeSelector) this.onOpenSnakeSelector();
    });
    ['#cust-eye', '#cust-tail', '#cust-scale', '#cust-glow'].forEach((sel) => {
      this.root.querySelector(sel).addEventListener('input', () => this.emitStyle());
    });
  }

  initLivePreview() {
    this.previewWidth = 380;
    this.previewHeight = 260;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setSize(this.previewWidth, this.previewHeight);
    this.renderer.setPixelRatio(1);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.envTex = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    pmrem.dispose();

    this.scene = createPreviewScene(this.envTex);
    this.adapter = new PreviewSnakeAdapter(8);
    this.creatureType = 'cobra';
    this.creature = createCreatureByType('cobra', this.adapter.customization);
    this.scene.add(this.creature.group);

    this.camera = new THREE.PerspectiveCamera(
      40,
      this.previewWidth / this.previewHeight,
      0.1,
      80
    );
    this.camState = { yaw: -0.56, pitch: 0.48, zoom: 1.0, focus: 'full', dragging: false, lastX: 0, lastY: 0 };

    const canvas = this.root.querySelector('#cust-preview-canvas');
    this.ctx2d = canvas.getContext('2d');

    canvas.addEventListener('pointerdown', (e) => {
      this.camState.dragging = true;
      this.camState.lastX = e.clientX;
      this.camState.lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this.camState.dragging) return;
      const dx = e.clientX - this.camState.lastX;
      const dy = e.clientY - this.camState.lastY;
      this.camState.lastX = e.clientX;
      this.camState.lastY = e.clientY;
      this.camState.yaw += dx * 0.012;
      this.camState.pitch = Math.max(0.12, Math.min(1.15, this.camState.pitch + dy * 0.008));
    });
    const endDrag = () => {
      this.camState.dragging = false;
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.camState.zoom = THREE.MathUtils.clamp(
          this.camState.zoom * (e.deltaY < 0 ? 1.1 : 0.9),
          0.6,
          2.5
        );
      },
      { passive: false }
    );

    this.root.querySelectorAll('.cust-preview-pane [data-cam]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.camState.focus = btn.dataset.cam;
      });
    });
    this.root.querySelectorAll('.cust-preview-pane [data-zoom]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dir = Number(btn.dataset.zoom);
        this.camState.zoom = THREE.MathUtils.clamp(
          this.camState.zoom * (dir > 0 ? 1.18 : 0.85),
          0.6,
          2.5
        );
      });
    });
    this.root.querySelector('#cust-cam-reset').addEventListener('click', () => {
      this.camState.focus = 'full';
      this.camState.yaw = -0.56;
      this.camState.pitch = 0.48;
      this.camState.zoom = 1.0;
    });
    this.root.querySelector('#cust-act').addEventListener('click', () => {
      this.creature?.triggerAction();
    });
    this.root.querySelector('#cust-preview-len').addEventListener('change', (e) => {
      this.adapter.setLengthPreset(parseInt(e.target.value, 10) || 8);
    });
  }

  buildProportionSliders() {
    const list = this.root.querySelector('#cust-prop-list');
    list.innerHTML = PROPORTION_FIELDS.map(
      (f) => `
      <div class="prop-row">
        <label for="prop-${f.key}">${f.label} <span id="prop-val-${f.key}">100%</span></label>
        <input type="range" id="prop-${f.key}" data-prop="${f.key}" min="${f.min}" max="${f.max}" step="0.02" value="1.0" />
      </div>
    `
    ).join('');

    list.querySelectorAll('input[data-prop]').forEach((input) => {
      input.addEventListener('input', () => this.emitProportions());
    });

    this.root.querySelector('#cust-prop-reset').addEventListener('click', () => {
      for (const f of PROPORTION_FIELDS) {
        const el = this.root.querySelector(`#prop-${f.key}`);
        if (el) el.value = DEFAULT_PROPORTIONS[f.key];
      }
      this.emitProportions();
    });
  }

  readProportionsFromUI() {
    const next = { ...DEFAULT_PROPORTIONS };
    for (const f of PROPORTION_FIELDS) {
      const el = this.root.querySelector(`#prop-${f.key}`);
      const val = el ? parseFloat(el.value) : DEFAULT_PROPORTIONS[f.key];
      next[f.key] = val;
      const lbl = this.root.querySelector(`#prop-val-${f.key}`);
      if (lbl) lbl.textContent = `${Math.round(val * 100)}%`;
    }
    return next;
  }

  emitProportions() {
    const proportions = this.readProportionsFromUI();
    this.syncLivePreviewCustomization({ proportions });
    if (this.onUpdate) this.onUpdate({ proportions });
  }

  populateSelect(selector, items) {
    const sel = this.root.querySelector(selector);
    sel.innerHTML = items.map((i) => `<option value="${i.id}">${i.name}</option>`).join('');
  }

  emitStyle() {
    const scale = parseFloat(this.root.querySelector('#cust-scale').value);
    const glow = parseFloat(this.root.querySelector('#cust-glow').value);
    this.root.querySelector('#cust-scale-val').textContent = scale.toFixed(2);
    this.root.querySelector('#cust-glow-val').textContent = glow.toFixed(1);
    const patch = {
      eyeStyle: this.root.querySelector('#cust-eye').value,
      tailStyle: this.root.querySelector('#cust-tail').value,
      segmentScale: scale,
      glowIntensity: glow
    };
    this.syncLivePreviewCustomization(patch);
    if (this.onUpdate) this.onUpdate(patch);
  }

  syncLivePreviewCustomization(patch) {
    const next = {
      ...this.adapter.customization,
      ...patch,
      proportions: {
        ...DEFAULT_PROPORTIONS,
        ...(this.adapter.customization.proportions || {}),
        ...(patch.proportions || {})
      }
    };
    const nextType = next.snakeType || 'cobra';
    this.adapter.customization = next;

    if (nextType !== this.creatureType) {
      this.scene.remove(this.creature.group);
      this.creature.dispose();
      this.creatureType = nextType;
      this.creature = createCreatureByType(nextType, next);
      this.scene.add(this.creature.group);
    } else {
      this.creature.applyCustomization(next);
    }
  }

  startRenderLoop() {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const tick = (now) => {
      if (this.root.classList.contains('hidden')) {
        this.rafId = null;
        return;
      }
      const dt = Math.min(0.05, (now - this.lastTime) * 0.001);
      this.lastTime = now;
      const time = now * 0.001;

      if (!this.camState.dragging) {
        this.camState.yaw += dt * 0.25;
      }
      this.creature.update({
        snake: this.adapter,
        stepProgress: 0,
        time,
        dt,
        eatPulse: 0,
        threatLevel: this.creatureType === 'cobra' ? 0.68 : 0.3,
        isIdle: true,
        isCloaked: false
      });
      positionPreviewCamera({
        camera: this.camera,
        creature: this.creature,
        focus: this.camState.focus,
        yaw: this.camState.yaw,
        pitch: this.camState.pitch,
        zoom: this.camState.zoom
      });
      this.renderer.render(this.scene, this.camera);
      this.ctx2d.clearRect(0, 0, this.previewWidth, this.previewHeight);
      this.ctx2d.drawImage(this.renderer.domElement, 0, 0);

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  show(progression) {
    this.progression = progression;
    const custom = progression.data.customization;
    const arch = CREATURE_CATALOG.find((c) => c.id === custom.snakeType) || CREATURE_CATALOG[0];
    this.root.querySelector('#cust-arch-name').textContent = arch.name.toUpperCase();

    const unlocked = progression.data.unlockedSkins;
    const skinsEl = this.root.querySelector('#cust-skins');
    skinsEl.innerHTML = '';

    for (const skin of Object.values(SNAKE_SKINS)) {
      const isUnlocked =
        skin.unlockedByDefault ||
        unlocked.includes(skin.id) ||
        (skin.unlockLevel && progression.data.level >= skin.unlockLevel);
      const hex = `#${skin.bodyColor.toString(16).padStart(6, '0')}`;
      const card = document.createElement('div');
      card.className = `select-card ${custom.skinId === skin.id ? 'active' : ''} ${isUnlocked ? '' : 'locked'}`;
      card.innerHTML = `
        <div class="card-meta-row">
          <span class="card-badge" style="color:${hex}; border-color:${hex}55;">${skin.rarity}</span>
          <span class="swatch-dot" style="color:${hex}; background:${hex};"></span>
        </div>
        <div class="card-title">${skin.name}</div>
      `;
      if (isUnlocked) {
        card.addEventListener('click', () => {
          this.syncLivePreviewCustomization({ skinId: skin.id });
          if (this.onUpdate) this.onUpdate({ skinId: skin.id });
          this.show(progression);
        });
      }
      skinsEl.appendChild(card);
    }

    this.root.querySelector('#cust-eye').value = custom.eyeStyle || 'twin_core';
    const tailSel = this.root.querySelector('#cust-tail');
    const validTail = Array.from(tailSel.options).some((o) => o.value === custom.tailStyle);
    tailSel.value = validTail ? custom.tailStyle : 'auto';
    this.root.querySelector('#cust-scale').value = custom.segmentScale;
    this.root.querySelector('#cust-glow').value = custom.glowIntensity;
    this.root.querySelector('#cust-scale-val').textContent = Number(custom.segmentScale).toFixed(2);
    this.root.querySelector('#cust-glow-val').textContent = Number(custom.glowIntensity).toFixed(1);

    const props = { ...DEFAULT_PROPORTIONS, ...(custom.proportions || {}) };
    for (const f of PROPORTION_FIELDS) {
      const el = this.root.querySelector(`#prop-${f.key}`);
      const lbl = this.root.querySelector(`#prop-val-${f.key}`);
      if (el) el.value = props[f.key];
      if (lbl) lbl.textContent = `${Math.round(props[f.key] * 100)}%`;
    }

    this.syncLivePreviewCustomization({ ...custom, proportions: props });
    this.root.classList.remove('hidden');
    this.startRenderLoop();
  }

  hide() {
    this.root.classList.add('hidden');
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
