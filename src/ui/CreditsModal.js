export class CreditsModal {
  constructor(container) {
    this.container = container;
    this.root = document.createElement('div');
    this.root.className = 'modal-overlay hidden';
    this.root.innerHTML = `
      <div class="neon-panel modal-card" style="max-width: 680px;">
        <div class="modal-header">
          <div class="modal-title">NEON SERPENT — Field Manual & Credits</div>
          <button class="neon-btn small" id="cred-close">Close</button>
        </div>
        <div class="modal-content" style="display:flex; flex-direction:column; gap:14px;">
          <div>
            <h3 style="font-family:var(--font-display); color:var(--cyan); margin-bottom:6px;">Desktop Controls</h3>
            <p style="color:var(--text-dim); line-height:1.5;">
              <strong>WASD / Arrow Keys:</strong> Steer Serpent ·
              <strong>Space:</strong> Primary Evolution ·
              <strong>E:</strong> Secondary Evolution ·
              <strong>Q:</strong> Switch Dimension ·
              <strong>P / Esc:</strong> Pause ·
              <strong>M:</strong> Mute Audio
            </p>
          </div>
          <div>
            <h3 style="font-family:var(--font-display); color:var(--orange); margin-bottom:6px;">Boss & Hazard Tactics</h3>
            <p style="color:var(--text-dim); line-height:1.5;">
              Strike a Boss Serpent's glowing <strong>green Tail Weak Point</strong>, use <strong>Plasma / Electric Evolutions</strong>, or collect <strong>Ancient Cores</strong> to inflict heavy boss damage. Use <strong>Shadow Cloak</strong> to evade Hunter Drones and phase through Ghost Snakes.
            </p>
          </div>
          <div>
            <h3 style="font-family:var(--font-display); color:var(--purple); margin-bottom:6px;">Architecture & Engine</h3>
            <p style="color:var(--text-dim); line-height:1.5;">
              Built with Three.js WebGL PBR + UnrealBloomPass, procedural glass-segment shaders, Web Audio synthesis, GSAP UI transitions, and LocalStorage persistence.
            </p>
          </div>
        </div>
      </div>
    `;
    this.container.appendChild(this.root);
    this.root.querySelector('#cred-close').addEventListener('click', () => this.hide());
  }

  show() {
    this.root.classList.remove('hidden');
  }

  hide() {
    this.root.classList.add('hidden');
  }
}
