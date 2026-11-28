import { GAME_MODES } from '../game/GameState.js';
import { WORLD_CATALOG } from '../game/WorldManager.js';
import { CREATURE_CATALOG } from '../entities/snakes/BaseSerpent.js';

export class MainMenu {
  constructor(container) {
    this.container = container;
    this.root = document.createElement('div');
    this.root.className = 'menu-screen';
    this.root.innerHTML = `
      <div class="menu-header">
        <div class="brand-block">
          <div class="brand-kicker">BEYOND THE GRID // 3D CYBERNETIC ARCADE</div>
          <h1 class="brand-title">NEON SERPENT</h1>
          <p class="brand-subtitle">Translucent Evolution · Dual Dimensions · Boss Encounters</p>
        </div>

        <div class="neon-panel profile-pill">
          <div class="profile-level" id="menu-level">LV 1</div>
          <div class="profile-meta">
            <div id="menu-shards" style="font-weight: 700; color: #ffd166;">100 SHARDS</div>
            <div class="profile-xp-bar"><div class="profile-xp-fill" id="menu-xp-fill" style="width: 0%"></div></div>
            <div id="menu-xp-text" style="font-size: 0.78rem; color: var(--text-dim);">0 / 200 XP</div>
          </div>
        </div>
      </div>

      <div class="menu-body">
        <div class="neon-panel menu-nav">
          <div class="menu-active-loadout" id="menu-loadout">
            <div>SERPENT: <strong id="menu-active-snake">COBRA SERPENT</strong></div>
            <div>WORLD: <strong id="menu-active-world">NEON CITY</strong></div>
            <div>MODE: <strong id="menu-active-mode">CLASSIC</strong> · BEST: <strong id="menu-active-best">0</strong></div>
          </div>
          <button class="neon-btn primary" id="btn-play">Launch Grid</button>
          <div class="menu-nav-grid">
            <button class="neon-btn" id="btn-snakes">Select Snake</button>
            <button class="neon-btn" id="btn-worlds">Worlds</button>
            <button class="neon-btn" id="btn-modes">Modes</button>
            <button class="neon-btn orange" id="btn-customize">Skins & Optics</button>
            <button class="neon-btn purple" id="btn-upgrades">Evolutions</button>
            <button class="neon-btn small" id="btn-achievements">Achievements</button>
            <button class="neon-btn small" id="btn-settings">Settings</button>
            <button class="neon-btn small" id="btn-credits">Controls</button>
          </div>
        </div>
      </div>

      <div class="menu-footer">
        <div>WASD / Arrows: Steer · Space / E: Evolutions · Q: Switch Dimension · P: Pause · M: Mute</div>
        <div>Local Save Active · Three.js WebGL Engine</div>
      </div>
    `;
    this.container.appendChild(this.root);
  }

  bindActions(handlers) {
    this.root.querySelector('#btn-play').addEventListener('click', handlers.onPlay);
    this.root.querySelector('#btn-snakes').addEventListener('click', handlers.onSnakes);
    this.root.querySelector('#btn-worlds').addEventListener('click', handlers.onWorlds);
    this.root.querySelector('#btn-modes').addEventListener('click', handlers.onModes);
    this.root.querySelector('#btn-customize').addEventListener('click', handlers.onCustomize);
    this.root.querySelector('#btn-upgrades').addEventListener('click', handlers.onUpgrades);
    this.root.querySelector('#btn-achievements').addEventListener('click', handlers.onAchievements);
    this.root.querySelector('#btn-settings').addEventListener('click', handlers.onSettings);
    this.root.querySelector('#btn-credits').addEventListener('click', handlers.onCredits);
  }

  refresh(progression) {
    const data = progression.data;
    const nextXp = progression.xpForNextLevel(data.level);
    this.root.querySelector('#menu-level').textContent = `LV ${data.level}`;
    this.root.querySelector('#menu-shards').textContent = `${data.shards} SHARDS`;
    this.root.querySelector('#menu-xp-fill').style.width = `${Math.min(100, (data.xp / nextXp) * 100)}%`;
    this.root.querySelector('#menu-xp-text').textContent = `${data.xp} / ${nextXp} XP`;

    const snakeSpec = CREATURE_CATALOG.find((c) => c.id === data.customization.snakeType) || CREATURE_CATALOG[0];
    const world = WORLD_CATALOG.find((w) => w.id === data.selectedWorld);
    const mode = GAME_MODES.find((m) => m.id === data.selectedMode);
    this.root.querySelector('#menu-active-snake').textContent = snakeSpec.name.toUpperCase();
    this.root.querySelector('#menu-active-world').textContent = (world?.name || 'Neon City').toUpperCase();
    this.root.querySelector('#menu-active-mode').textContent = (mode?.name || 'Classic').toUpperCase();
    this.root.querySelector('#menu-active-best').textContent = (progression.getHighScore(data.selectedMode) || 0).toLocaleString();
  }

  show() {
    this.root.classList.remove('hidden');
  }

  hide() {
    this.root.classList.add('hidden');
  }
}
