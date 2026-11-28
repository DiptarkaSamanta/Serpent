import { CREATURE_CATALOG } from '../entities/snakes/BaseSerpent.js';

/**
 * Displays high-resolution static concept artwork cards for all four serpents
 * with interactive FULL / HEAD / BODY / TAIL static inspection tabs beside each name.
 * Actual playable 3D creature models remain instantiated separately for gameplay.
 */
export class SnakeSelectionModal {
  constructor(container) {
    this.container = container;
    this.root = document.createElement('div');
    this.root.className = 'modal-overlay hidden';
    this.root.innerHTML = `
      <div class="neon-panel modal-card" style="width: min(1160px, 95vw);">
        <div class="modal-header" style="flex-wrap:wrap; gap:10px;">
          <div class="modal-title">Select Serpent Architecture</div>
          <div style="display:flex; align-items:center; gap:10px;">
            <span class="preview-drag-hint">Inspect Full, Head, Body & Tail Views</span>
            <button class="neon-btn small" id="snk-close">Close</button>
          </div>
        </div>
        <div class="modal-content">
          <div class="snake-preview-grid" id="snk-grid"></div>
        </div>
      </div>
    `;
    this.container.appendChild(this.root);
    this.root.querySelector('#snk-close').addEventListener('click', () => this.hide());

    this.onSelect = null;
    this.onTailChange = null;
    this.progression = null;
    this.cards = [];

    this.buildCards();
  }

  buildCards() {
    const gridEl = this.root.querySelector('#snk-grid');
    gridEl.innerHTML = '';

    for (const spec of CREATURE_CATALOG) {
      const card = document.createElement('div');
      card.className = 'select-card snake-art-card';
      card.dataset.snakeId = spec.id;
      card.innerHTML = `
        <div class="card-meta-row">
          <span class="card-badge">${spec.tag}</span>
          <span class="card-badge active-tag hidden" style="color:var(--green); border-color:var(--green);">EQUIPPED</span>
        </div>
        <div class="card-title-row">
          <div class="card-title">${spec.name}</div>
          <div class="detail-tabs-row">
            <button class="neon-btn small detail-tab active" data-detail="full">FULL</button>
            <button class="neon-btn small detail-tab" data-detail="head">HEAD</button>
            <button class="neon-btn small detail-tab" data-detail="body">BODY</button>
            <button class="neon-btn small detail-tab" data-detail="tail">TAIL</button>
          </div>
        </div>

        <div class="art-hero-wrap">
          <img src="${spec.art.full}" alt="${spec.name} full-body concept artwork" class="creature-hero-img" loading="eager" />
        </div>

        <div class="card-desc">${spec.desc}</div>

        <div class="ability-callout">
          <div class="ability-title">${spec.abilityTitle}</div>
          <div class="ability-desc">${spec.abilityDesc}</div>
        </div>

        <button class="neon-btn primary small select-snake-btn">Select ${spec.name.split(' ')[0]}</button>
      `;

      const heroImg = card.querySelector('.creature-hero-img');
      const descEl = card.querySelector('.card-desc');
      const tabButtons = card.querySelectorAll('.detail-tab');

      tabButtons.forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const part = btn.dataset.detail;
          tabButtons.forEach((b) => b.classList.toggle('active', b === btn));
          heroImg.src = spec.art[part] || spec.art.full;
          heroImg.alt =
            part === 'full'
              ? `${spec.name} full-body concept artwork`
              : `${spec.name} ${part} close-up`;
          descEl.textContent = part === 'full' ? spec.desc : spec.details[part] || spec.desc;
        });
      });

      card.querySelector('.select-snake-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.onSelect) this.onSelect(spec.id);
        this.hide();
      });

      this.cards.push({ id: spec.id, cardEl: card });
      gridEl.appendChild(card);
    }
  }

  show(progression) {
    this.progression = progression;
    const custom = progression.data.customization;
    const activeType = custom.snakeType || 'cobra';

    for (const entry of this.cards) {
      const isActive = entry.id === activeType;
      entry.cardEl.classList.toggle('active', isActive);
      entry.cardEl.querySelector('.active-tag').classList.toggle('hidden', !isActive);
      entry.cardEl.querySelector('.select-snake-btn').textContent = isActive
        ? 'Currently Selected'
        : `Select ${entry.id.charAt(0).toUpperCase() + entry.id.slice(1)}`;
    }

    this.root.classList.remove('hidden');
  }

  hide() {
    this.root.classList.add('hidden');
  }
}
