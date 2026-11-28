import { EVOLUTIONS } from '../game/EvolutionSystem.js';

export class UpgradesModal {
  constructor(container) {
    this.container = container;
    this.root = document.createElement('div');
    this.root.className = 'modal-overlay hidden';
    this.root.innerHTML = `
      <div class="neon-panel modal-card">
        <div class="modal-header">
          <div class="modal-title">Snake Evolutions & Upgrades</div>
          <div style="display:flex; align-items:center; gap:14px;">
            <span id="upg-shards" style="color:var(--gold); font-family:var(--font-display);">100 SHARDS</span>
            <button class="neon-btn small" id="upg-close">Done</button>
          </div>
        </div>
        <div class="modal-content">
          <p style="color:var(--text-dim); margin-bottom:14px;">
            Equip <strong>two evolutions</strong> simultaneously ([Space] Primary, [E] Secondary). Upgrade ranks using Energy Shards to shorten cooldowns and boost power.
          </p>
          <div class="card-grid" id="upg-grid"></div>
        </div>
      </div>
    `;
    this.container.appendChild(this.root);
    this.root.querySelector('#upg-close').addEventListener('click', () => this.hide());
    this.onChange = null;
  }

  show(progression) {
    this.root.querySelector('#upg-shards').textContent = `${progression.data.shards} SHARDS`;
    const grid = this.root.querySelector('#upg-grid');
    grid.innerHTML = '';
    const equipped = progression.data.equippedEvolutions;

    for (const evo of EVOLUTIONS) {
      const rank = progression.data.evolutionLevels[evo.id] || 1;
      const slotIdx = equipped.indexOf(evo.id);
      const upgradeCost = rank * 80;
      const canUpgrade = rank < 5 && progression.data.shards >= upgradeCost;

      const card = document.createElement('div');
      card.className = `select-card ${slotIdx !== -1 ? 'active' : ''}`;
      card.innerHTML = `
        <div class="card-meta-row">
          <span class="card-badge" style="color:${evo.color}; border-color:${evo.color}55;">
            ${slotIdx === 0 ? 'SLOT 1 [SPACE]' : slotIdx === 1 ? 'SLOT 2 [E]' : `RANK ${rank}/5`}
          </span>
          <span style="font-family:var(--font-display); font-size:0.78rem; color:#fff;">LV ${rank}</span>
        </div>
        <div class="card-title">${evo.name} Evolution</div>
        <div class="card-desc">${evo.desc}</div>
        <div class="upgrade-actions">
          <div class="upgrade-slot-row">
            <button class="neon-btn small ${slotIdx === 0 ? 'primary' : ''}" data-equip="0">
              ${slotIdx === 0 ? 'Equipped 1' : 'Equip Slot 1'}
            </button>
            <button class="neon-btn small ${slotIdx === 1 ? 'primary' : ''}" data-equip="1">
              ${slotIdx === 1 ? 'Equipped 2' : 'Equip Slot 2'}
            </button>
          </div>
          <button class="neon-btn small orange" data-upg="1" ${canUpgrade ? '' : 'disabled'}>
            ${rank >= 5 ? 'Max Rank' : `Upgrade · ${upgradeCost} Shards`}
          </button>
        </div>
      `;

      card.querySelector('[data-equip="0"]').addEventListener('click', (e) => {
        e.stopPropagation();
        if (equipped[1] === evo.id) equipped[1] = equipped[0];
        equipped[0] = evo.id;
        progression.save();
        if (this.onChange) this.onChange();
        this.show(progression);
      });

      card.querySelector('[data-equip="1"]').addEventListener('click', (e) => {
        e.stopPropagation();
        if (equipped[0] === evo.id) equipped[0] = equipped[1];
        equipped[1] = evo.id;
        progression.save();
        if (this.onChange) this.onChange();
        this.show(progression);
      });

      card.querySelector('[data-upg="1"]').addEventListener('click', (e) => {
        e.stopPropagation();
        if (progression.upgradeEvolution(evo.id)) {
          if (this.onChange) this.onChange();
          this.show(progression);
        }
      });

      grid.appendChild(card);
    }

    this.root.classList.remove('hidden');
  }

  hide() {
    this.root.classList.add('hidden');
  }
}
