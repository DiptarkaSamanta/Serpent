export class GameOver {
  constructor(container) {
    this.container = container;
    this.root = document.createElement('div');
    this.root.className = 'modal-overlay hidden';
    this.root.innerHTML = `
      <div class="neon-panel modal-card" style="max-width: 480px; text-align: center;">
        <div class="modal-header" style="justify-content: center;">
          <div class="modal-title" id="go-title">GRID TERMINATED</div>
        </div>
        <div class="modal-content" style="display: flex; flex-direction: column; gap: 14px;">
          <div id="go-reason" style="color: var(--text-dim); font-size: 1rem;">Collision detected</div>
          <div class="card-grid" style="grid-template-columns: repeat(2, minmax(0, 1fr));">
            <div class="hud-stat">
              <div class="hud-label">Final Score</div>
              <div class="hud-value" id="go-score">0</div>
            </div>
            <div class="hud-stat">
              <div class="hud-label">High Score</div>
              <div class="hud-value orange" id="go-best">0</div>
            </div>
            <div class="hud-stat">
              <div class="hud-label">Length</div>
              <div class="hud-value purple" id="go-length">0</div>
            </div>
            <div class="hud-stat">
              <div class="hud-label">XP Earned</div>
              <div class="hud-value" id="go-xp" style="color: var(--green);">+0</div>
            </div>
          </div>
          <div id="go-record" class="toast-banner hidden" style="align-self: center;">NEW HIGH SCORE!</div>
          <div style="display: flex; gap: 10px; justify-content: center; margin-top: 6px;">
            <button class="neon-btn primary" id="go-retry">Play Again</button>
            <button class="neon-btn" id="go-menu">Main Menu</button>
          </div>
        </div>
      </div>
    `;
    this.container.appendChild(this.root);
  }

  bindActions({ onRetry, onMainMenu }) {
    this.root.querySelector('#go-retry').addEventListener('click', onRetry);
    this.root.querySelector('#go-menu').addEventListener('click', onMainMenu);
  }

  show({ isVictory, reason, score, highScore, length, xpEarned, isNewRecord }) {
    this.root.querySelector('#go-title').textContent = isVictory ? 'SECTOR CONQUERED' : 'GRID TERMINATED';
    this.root.querySelector('#go-title').style.color = isVictory ? 'var(--green)' : 'var(--red)';
    this.root.querySelector('#go-reason').textContent = reason || '';
    this.root.querySelector('#go-score').textContent = score.toLocaleString();
    this.root.querySelector('#go-best').textContent = highScore.toLocaleString();
    this.root.querySelector('#go-length').textContent = `${length} SEG`;
    this.root.querySelector('#go-xp').textContent = `+${xpEarned} XP`;
    this.root.querySelector('#go-record').classList.toggle('hidden', !isNewRecord);
    this.root.classList.remove('hidden');
  }

  hide() {
    this.root.classList.add('hidden');
  }
}
