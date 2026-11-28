import { GAME_MODES } from '../game/GameState.js';
import { ProgressionSystem } from '../game/ProgressionSystem.js';

export class GameModesModal {
  constructor(container) {
    this.container = container;
    this.root = document.createElement('div');
    this.root.className = 'modal-overlay hidden';
    this.root.innerHTML = `
      <div class="neon-panel modal-card">
        <div class="modal-header">
          <div class="modal-title">Game Modes (10 Protocols)</div>
          <button class="neon-btn small" id="modes-close">Close</button>
        </div>
        <div class="modal-content">
          <div class="card-grid" id="modes-grid"></div>
        </div>
      </div>
    `;
    this.container.appendChild(this.root);
    this.root.querySelector('#modes-close').addEventListener('click', () => this.hide());
    this.onSelect = null;
  }

  show(progression) {
    const grid = this.root.querySelector('#modes-grid');
    grid.innerHTML = '';
    const selected = progression.data.selectedMode;
    const dailyKey = ProgressionSystem.getDailyKey();

    for (const m of GAME_MODES) {
      const best = progression.getHighScore(m.id);
      const card = document.createElement('div');
      card.className = `select-card ${m.id === selected ? 'active' : ''}`;
      card.innerHTML = `
        <div class="card-meta-row">
          <span class="card-badge">${m.badge}</span>
          <span style="font-family:var(--font-display); font-size:0.76rem; color:var(--gold);">
            BEST: ${best.toLocaleString()}
          </span>
        </div>
        <div class="card-title">${m.name}</div>
        <div class="card-desc">${m.desc}</div>
        ${m.id === 'daily_challenge' ? `<div style="font-size:0.75rem; color:var(--cyan);">Seed: ${dailyKey}</div>` : ''}
      `;
      card.addEventListener('click', () => {
        if (this.onSelect) this.onSelect(m.id);
        this.hide();
      });
      grid.appendChild(card);
    }
    this.root.classList.remove('hidden');
  }

  hide() {
    this.root.classList.add('hidden');
  }
}
