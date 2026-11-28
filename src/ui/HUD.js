import { MiniMap } from './MiniMap.js';

export class HUD {
  constructor(container) {
    this.container = container;
    this.root = document.createElement('div');
    this.root.className = 'hud-root hidden';
    this.root.innerHTML = `
      <div class="hud-top">
        <div class="hud-cluster">
          <div class="hud-stat">
            <div class="hud-label">Score</div>
            <div class="hud-value" id="hud-score">0</div>
          </div>
          <div class="hud-stat">
            <div class="hud-label">Best</div>
            <div class="hud-value orange" id="hud-best">0</div>
          </div>
          <div class="hud-stat">
            <div class="hud-label" id="hud-world-label">Neon City</div>
            <div class="hud-value purple" id="hud-mode-label">CLASSIC · LV 1</div>
          </div>
          <div class="hud-stat hidden" id="hud-timer-box">
            <div class="hud-label" id="hud-timer-title">Time</div>
            <div class="hud-value orange" id="hud-timer">60.0s</div>
          </div>
          <div class="hud-bars">
            <div class="hearts-row">
              <span class="hud-label">Integrity</span>
              <div class="hearts-icons" id="hud-lives"></div>
            </div>
            <div class="hearts-row">
              <span class="hud-label">Energy</span>
              <span class="hud-label" id="hud-length">LEN 6</span>
            </div>
            <div class="meter-track">
              <div class="meter-fill" id="hud-energy-fill" style="width: 100%"></div>
            </div>
          </div>
        </div>
        <div class="hud-right">
          <div class="hud-actions">
            <button class="icon-btn" id="hud-mute-btn" title="Mute [M]">SND</button>
            <button class="icon-btn" id="hud-pause-btn" title="Pause [P/Esc]">II</button>
          </div>
          <div class="minimap-box">
            <canvas id="minimap-canvas" width="124" height="124"></canvas>
          </div>
        </div>
      </div>

      <div class="boss-hud hidden" id="hud-boss-box">
        <div class="boss-name" id="hud-boss-name">LEVIATHAN CORE</div>
        <div class="meter-track">
          <div class="meter-fill boss" id="hud-boss-fill" style="width: 100%"></div>
        </div>
      </div>

      <div class="hud-center-alerts">
        <div class="buff-strip" id="hud-buffs"></div>
        <div id="hud-toasts"></div>
      </div>

      <div class="hud-bottom">
        <div class="ability-bar" id="hud-abilities">
          <div class="ability-slot ready" id="hud-ability-0">
            <div class="ability-key">[SPACE]</div>
            <div class="ability-name" id="hud-ab0-name">Plasma</div>
            <div class="ability-cd" id="hud-ab0-cd">READY</div>
            <div class="ability-cd-bar" id="hud-ab0-bar" style="width: 100%"></div>
          </div>
          <div class="ability-slot ready" id="hud-ability-1">
            <div class="ability-key">[E]</div>
            <div class="ability-name" id="hud-ab1-name">Quantum</div>
            <div class="ability-cd" id="hud-ab1-cd">READY</div>
            <div class="ability-cd-bar" id="hud-ab1-bar" style="width: 100%"></div>
          </div>
        </div>

        <button class="dimension-indicator" id="hud-dim-btn" title="Switch Dimension [Q]">
          <span>DIM:</span>
          <strong id="hud-dim-name">CYAN REALM</strong>
          <span>[Q]</span>
        </button>
      </div>

      <div class="countdown-overlay hidden" id="hud-countdown">
        <div class="countdown-number" id="hud-countdown-num">3</div>
      </div>
    `;
    this.container.appendChild(this.root);

    this.els = {
      score: this.root.querySelector('#hud-score'),
      best: this.root.querySelector('#hud-best'),
      worldLabel: this.root.querySelector('#hud-world-label'),
      modeLabel: this.root.querySelector('#hud-mode-label'),
      timerBox: this.root.querySelector('#hud-timer-box'),
      timerTitle: this.root.querySelector('#hud-timer-title'),
      timer: this.root.querySelector('#hud-timer'),
      lives: this.root.querySelector('#hud-lives'),
      length: this.root.querySelector('#hud-length'),
      energyFill: this.root.querySelector('#hud-energy-fill'),
      muteBtn: this.root.querySelector('#hud-mute-btn'),
      pauseBtn: this.root.querySelector('#hud-pause-btn'),
      bossBox: this.root.querySelector('#hud-boss-box'),
      bossName: this.root.querySelector('#hud-boss-name'),
      bossFill: this.root.querySelector('#hud-boss-fill'),
      buffs: this.root.querySelector('#hud-buffs'),
      toasts: this.root.querySelector('#hud-toasts'),
      ab0: this.root.querySelector('#hud-ability-0'),
      ab0Name: this.root.querySelector('#hud-ab0-name'),
      ab0Cd: this.root.querySelector('#hud-ab0-cd'),
      ab0Bar: this.root.querySelector('#hud-ab0-bar'),
      ab1: this.root.querySelector('#hud-ability-1'),
      ab1Name: this.root.querySelector('#hud-ab1-name'),
      ab1Cd: this.root.querySelector('#hud-ab1-cd'),
      ab1Bar: this.root.querySelector('#hud-ab1-bar'),
      dimBtn: this.root.querySelector('#hud-dim-btn'),
      dimName: this.root.querySelector('#hud-dim-name'),
      countdown: this.root.querySelector('#hud-countdown'),
      countdownNum: this.root.querySelector('#hud-countdown-num')
    };

    this.miniMap = new MiniMap(this.root.querySelector('#minimap-canvas'));
    this.toastTimers = [];
  }

  bindActions({ onPause, onMute, onAbility, onSwitchDimension }) {
    this.els.pauseBtn.addEventListener('click', onPause);
    this.els.muteBtn.addEventListener('click', onMute);
    this.els.ab0.addEventListener('click', () => onAbility(0));
    this.els.ab1.addEventListener('click', () => onAbility(1));
    this.els.dimBtn.addEventListener('click', onSwitchDimension);
  }

  show() {
    this.root.classList.remove('hidden');
  }

  hide() {
    this.root.classList.add('hidden');
  }

  showToast(text, color = '#00f0ff') {
    const el = document.createElement('div');
    el.className = 'toast-banner';
    el.style.borderColor = color;
    el.textContent = text;
    this.els.toasts.appendChild(el);
    if (this.els.toasts.children.length > 3) {
      this.els.toasts.removeChild(this.els.toasts.firstChild);
    }
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 2400);
  }

  setCountdown(value) {
    if (value === null) {
      this.els.countdown.classList.add('hidden');
      return;
    }
    this.els.countdown.classList.remove('hidden');
    this.els.countdownNum.textContent = value;
  }

  update({
    gameState,
    highScore,
    worldName,
    snake,
    controller,
    collectibleMgr,
    evolutionSys,
    dimensionSys,
    boss,
    muted
  }) {
    this.els.score.textContent = gameState.score.toLocaleString();
    this.els.best.textContent = Math.max(highScore, gameState.score).toLocaleString();
    this.els.worldLabel.textContent = worldName;
    this.els.modeLabel.textContent = `${gameState.mode.replace('_', ' ').toUpperCase()} · LV ${gameState.level}`;
    this.els.length.textContent = `LEN ${snake.cells.length}`;
    this.els.energyFill.style.width = `${Math.max(0, Math.min(100, (gameState.energy / gameState.maxEnergy) * 100))}%`;
    this.els.muteBtn.textContent = muted ? 'MUTE' : 'SND';

    // Mode timer / objective indicator
    if (gameState.mode === 'time_attack') {
      this.els.timerBox.classList.remove('hidden');
      this.els.timerTitle.textContent = 'Time Left';
      this.els.timer.textContent = `${Math.max(0, gameState.timeRemaining).toFixed(1)}s`;
    } else if (gameState.mode === 'treasure_hunt') {
      this.els.timerBox.classList.remove('hidden');
      this.els.timerTitle.textContent = 'Relics';
      this.els.timer.textContent = `${gameState.artifactsCollected}/${gameState.artifactsTarget}`;
    } else if (gameState.mode === 'puzzle') {
      this.els.timerBox.classList.remove('hidden');
      this.els.timerTitle.textContent = 'Cores Left';
      this.els.timer.textContent = `${collectibleMgr.items.length}`;
    } else {
      this.els.timerBox.classList.add('hidden');
    }

    // Lives pips
    let heartsHtml = '';
    for (let i = 0; i < gameState.maxLives; i++) {
      heartsHtml += `<span class="heart-pip ${i < gameState.lives ? '' : 'empty'}"></span>`;
    }
    this.els.lives.innerHTML = heartsHtml;

    // Dimension badge
    const dim = dimensionSys ? dimensionSys.active : 'cyan';
    this.els.dimName.textContent = dim === 'purple' ? 'VOID REALM' : 'CYAN REALM';
    this.els.dimBtn.classList.toggle('alt', dim === 'purple');

    // Abilities
    if (evolutionSys) {
      const slots = evolutionSys.getSlotDisplay();
      [
        { slot: slots[0], box: this.els.ab0, name: this.els.ab0Name, cd: this.els.ab0Cd, bar: this.els.ab0Bar },
        { slot: slots[1], box: this.els.ab1, name: this.els.ab1Name, cd: this.els.ab1Cd, bar: this.els.ab1Bar }
      ].forEach(({ slot, box, name, cd, bar }) => {
        if (!slot) return;
        name.textContent = slot.name;
        const ready = slot.remaining <= 0;
        box.classList.toggle('ready', ready);
        box.classList.toggle('cooldown', !ready);
        cd.textContent = ready ? (slot.active ? 'ACTIVE' : 'READY') : `${slot.remaining.toFixed(1)}s`;
        const pct = ready ? 100 : Math.max(0, (1 - slot.remaining / slot.cooldown) * 100);
        bar.style.width = `${pct}%`;
      });
    }

    // Active buffs
    const buffs = [];
    if (gameState.scoreMultiplier > 1) buffs.push(`${gameState.scoreMultiplier}X SCORE (${gameState.multiplierTimer.toFixed(0)}s)`);
    if (snake.speedBoostTimer > 0) buffs.push(`QUANTUM SPEED (${snake.speedBoostTimer.toFixed(1)}s)`);
    if (snake.shieldTimer > 0) buffs.push(`SHIELD (${snake.shieldTimer.toFixed(1)}s)`);
    if (snake.fireTrailTimer > 0) buffs.push(`FIRE TRAIL (${snake.fireTrailTimer.toFixed(1)}s)`);
    if (snake.shadowCloakTimer > 0) buffs.push(`CLOAK (${snake.shadowCloakTimer.toFixed(1)}s)`);
    if (collectibleMgr.magnetTimer > 0) buffs.push(`MAGNET (${collectibleMgr.magnetTimer.toFixed(1)}s)`);
    if (controller.reversedControls) buffs.push(`TOXIC REVERSE (${controller.reversedTimer.toFixed(1)}s)`);
    this.els.buffs.innerHTML = buffs.map((b) => `<span class="buff-chip">${b}</span>`).join('');

    // Boss bar
    if (boss && boss.alive) {
      this.els.bossBox.classList.remove('hidden');
      this.els.bossName.textContent = `${boss.name} · PHASE ${boss.phase}`;
      this.els.bossFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
    } else {
      this.els.bossBox.classList.add('hidden');
    }
  }
}
