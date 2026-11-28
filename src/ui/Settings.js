export class SettingsModal {
  constructor(container) {
    this.container = container;
    this.root = document.createElement('div');
    this.root.className = 'modal-overlay hidden';
    this.root.innerHTML = `
      <div class="neon-panel modal-card" style="max-width: 600px;">
        <div class="modal-header">
          <div class="modal-title">System Settings</div>
          <button class="neon-btn small" id="set-close">Close</button>
        </div>
        <div class="modal-content">
          <div class="form-row">
            <label>Graphics Quality</label>
            <select id="set-quality">
              <option value="high">High (Bloom + Floor Reflection)</option>
              <option value="medium">Medium (Bloom + Particles)</option>
              <option value="low">Low (Performance Mode)</option>
            </select>
          </div>
          <div class="form-row">
            <label>Neon Bloom Post-FX</label>
            <select id="set-bloom">
              <option value="true">Enabled</option>
              <option value="false">Disabled</option>
            </select>
          </div>
          <div class="form-row">
            <label>Camera Zoom (<span id="set-zoom-val">1.0</span>x)</label>
            <input type="range" id="set-zoom" min="0.75" max="1.4" step="0.05" />
          </div>
          <div class="form-row">
            <label>Master Volume</label>
            <input type="range" id="set-master" min="0" max="1" step="0.05" />
          </div>
          <div class="form-row">
            <label>SFX Volume</label>
            <input type="range" id="set-sfx" min="0" max="1" step="0.05" />
          </div>
          <div class="form-row">
            <label>Music Volume</label>
            <input type="range" id="set-music" min="0" max="1" step="0.05" />
          </div>
          <div class="form-row">
            <label>Touch Controls</label>
            <select id="set-touch">
              <option value="auto">Auto Detect</option>
              <option value="on">Always Show</option>
              <option value="off">Hidden</option>
            </select>
          </div>
          <div class="form-row" style="border-bottom: none; padding-top: 18px;">
            <label style="color: var(--red);">Reset All Progression Data</label>
            <button class="neon-btn small orange" id="set-reset">Reset Save</button>
          </div>
        </div>
      </div>
    `;
    this.container.appendChild(this.root);
    this.onChange = null;
    this.onReset = null;

    this.root.querySelector('#set-close').addEventListener('click', () => this.hide());
    ['#set-quality', '#set-bloom', '#set-zoom', '#set-master', '#set-sfx', '#set-music', '#set-touch'].forEach((sel) => {
      this.root.querySelector(sel).addEventListener('input', () => this.emitChange());
    });
    this.root.querySelector('#set-reset').addEventListener('click', () => {
      if (this.onReset) this.onReset();
    });
  }

  emitChange() {
    const zoom = parseFloat(this.root.querySelector('#set-zoom').value);
    this.root.querySelector('#set-zoom-val').textContent = zoom.toFixed(2);
    if (this.onChange) {
      this.onChange({
        quality: this.root.querySelector('#set-quality').value,
        bloom: this.root.querySelector('#set-bloom').value === 'true',
        cameraZoom: zoom,
        masterVol: parseFloat(this.root.querySelector('#set-master').value),
        sfxVol: parseFloat(this.root.querySelector('#set-sfx').value),
        musicVol: parseFloat(this.root.querySelector('#set-music').value),
        touchControls: this.root.querySelector('#set-touch').value
      });
    }
  }

  show(settings) {
    this.root.querySelector('#set-quality').value = settings.quality;
    this.root.querySelector('#set-bloom').value = String(settings.bloom);
    this.root.querySelector('#set-zoom').value = settings.cameraZoom;
    this.root.querySelector('#set-zoom-val').textContent = Number(settings.cameraZoom).toFixed(2);
    this.root.querySelector('#set-master').value = settings.masterVol;
    this.root.querySelector('#set-sfx').value = settings.sfxVol;
    this.root.querySelector('#set-music').value = settings.musicVol;
    this.root.querySelector('#set-touch').value = settings.touchControls;
    this.root.classList.remove('hidden');
  }

  hide() {
    this.root.classList.add('hidden');
  }
}
