import { ACHIEVEMENTS_LIST } from '../game/ProgressionSystem.js';
import { COLLECTIBLE_LIST } from '../entities/collectibles/CollectibleTypes.js';

export class AchievementsModal {
  constructor(container) {
    this.container = container;
    this.root = document.createElement('div');
    this.root.className = 'modal-overlay hidden';
    this.root.innerHTML = `
      <div class="neon-panel modal-card">
        <div class="modal-header">
          <div class="modal-title">Achievements & Telemetry</div>
          <button class="neon-btn small" id="ach-close">Close</button>
        </div>
        <div class="modal-content">
          <h3 style="font-family:var(--font-display); color:var(--cyan); margin-bottom:10px;">
            Achievements (<span id="ach-count">0</span> / ${ACHIEVEMENTS_LIST.length})
          </h3>
          <div class="card-grid" id="ach-grid" style="margin-bottom:22px;"></div>

          <h3 style="font-family:var(--font-display); color:var(--orange); margin-bottom:10px;">
            12 Collectible Encounters
          </h3>
          <div class="card-grid" id="ach-stats-grid"></div>
        </div>
      </div>
    `;
    this.container.appendChild(this.root);
    this.root.querySelector('#ach-close').addEventListener('click', () => this.hide());
  }

  show(progression) {
    const unlocked = progression.data.achievements || [];
    this.root.querySelector('#ach-count').textContent = unlocked.length;

    const achGrid = this.root.querySelector('#ach-grid');
    achGrid.innerHTML = '';
    for (const a of ACHIEVEMENTS_LIST) {
      const done = unlocked.includes(a.id);
      const card = document.createElement('div');
      card.className = `select-card ${done ? 'active' : 'locked'}`;
      card.innerHTML = `
        <div class="card-meta-row">
          <span class="card-badge" style="${done ? 'color:var(--green); border-color:var(--green);' : ''}">
            ${done ? 'UNLOCKED' : 'LOCKED'}
          </span>
          <span style="font-family:var(--font-display); font-size:0.75rem; color:var(--gold);">+${a.rewardXp} XP</span>
        </div>
        <div class="card-title">${a.title}</div>
        <div class="card-desc">${a.desc}</div>
      `;
      achGrid.appendChild(card);
    }

    const statsGrid = this.root.querySelector('#ach-stats-grid');
    statsGrid.innerHTML = '';
    const stats = progression.data.collectibleStats || {};
    for (const c of COLLECTIBLE_LIST) {
      const hex = `#${c.color.toString(16).padStart(6, '0')}`;
      const count = stats[c.id] || 0;
      const card = document.createElement('div');
      card.className = 'select-card';
      card.innerHTML = `
        <div class="card-meta-row">
          <span class="card-badge" style="color:${hex}; border-color:${hex}55;">${c.icon}</span>
          <span style="font-family:var(--font-display); font-size:0.85rem; color:${hex};">x${count}</span>
        </div>
        <div class="card-title">${c.name}</div>
        <div class="card-desc">${c.desc}</div>
      `;
      statsGrid.appendChild(card);
    }

    this.root.classList.remove('hidden');
  }

  hide() {
    this.root.classList.add('hidden');
  }
}
