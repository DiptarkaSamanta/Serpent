export class PauseMenu {
  constructor(container) {
    this.container = container;
    this.root = document.createElement('div');
    this.root.className = 'modal-overlay hidden';
    this.root.innerHTML = `
      <div class="neon-panel modal-card" style="max-width: 420px; text-align: center;">
        <div class="modal-header">
          <div class="modal-title">Simulation Paused</div>
        </div>
        <div class="modal-content" style="display: flex; flex-direction: column; gap: 12px;">
          <button class="neon-btn primary" id="pause-resume">Resume Grid</button>
          <button class="neon-btn" id="pause-restart">Restart Run</button>
          <button class="neon-btn" id="pause-settings">Settings</button>
          <button class="neon-btn orange" id="pause-menu">Main Menu</button>
        </div>
      </div>
    `;
    this.container.appendChild(this.root);
  }

  bindActions({ onResume, onRestart, onSettings, onMainMenu }) {
    this.root.querySelector('#pause-resume').addEventListener('click', onResume);
    this.root.querySelector('#pause-restart').addEventListener('click', onRestart);
    this.root.querySelector('#pause-settings').addEventListener('click', onSettings);
    this.root.querySelector('#pause-menu').addEventListener('click', onMainMenu);
  }

  show() {
    this.root.classList.remove('hidden');
  }

  hide() {
    this.root.classList.add('hidden');
  }
}
