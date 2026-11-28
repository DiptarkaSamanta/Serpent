import { WORLD_CATALOG } from '../game/WorldManager.js';

export class WorldSelection {
  constructor(container) {
    this.container = container;
    this.root = document.createElement('div');
    this.root.className = 'modal-overlay hidden';
    this.root.innerHTML = `
      <div class="neon-panel modal-card">
        <div class="modal-header">
          <div class="modal-title">Select Grid World</div>
          <button class="neon-btn small" id="world-close">Close</button>
        </div>
        <div class="modal-content">
          <div class="card-grid" id="world-grid"></div>
        </div>
      </div>
    `;
    this.container.appendChild(this.root);
    this.root.querySelector('#world-close').addEventListener('click', () => this.hide());
    this.onSelect = null;
  }

  show(progression) {
    const grid = this.root.querySelector('#world-grid');
    grid.innerHTML = '';
    const unlocked = progression.data.unlockedWorlds;
    const selected = progression.data.selectedWorld;

    for (const w of WORLD_CATALOG) {
      const isUnlocked = unlocked.includes(w.id) || progression.data.level >= w.unlockLevel;
      const card = document.createElement('div');
      card.className = `select-card ${w.id === selected ? 'active' : ''} ${isUnlocked ? '' : 'locked'}`;
      card.innerHTML = `
        <div class="card-meta-row">
          <span class="card-badge" style="color:${w.color}; border-color:${w.color}55;">
            ${isUnlocked ? 'UNLOCKED' : `LV ${w.unlockLevel} REQUIRED`}
          </span>
          <span class="swatch-dot" style="color:${w.color}; background:${w.color};"></span>
        </div>
        <div class="card-title">${w.name}</div>
        <div style="font-size:0.78rem; color:${w.color}; letter-spacing:0.06em;">${w.subtitle}</div>
        <div class="card-desc">${w.desc}</div>
        <div style="font-size:0.78rem; color:var(--orange); margin-top:auto;">Hazards: ${w.hazards}</div>
      `;
      if (isUnlocked) {
        card.addEventListener('click', () => {
          if (this.onSelect) this.onSelect(w.id);
          this.hide();
        });
      }
      grid.appendChild(card);
    }
    this.root.classList.remove('hidden');
  }

  hide() {
    this.root.classList.add('hidden');
  }
}
