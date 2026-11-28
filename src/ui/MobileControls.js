export class MobileControls {
  constructor(container, canvas) {
    this.container = container;
    this.canvas = canvas;
    this.root = document.createElement('div');
    this.root.className = 'mobile-controls hidden';
    this.root.innerHTML = `
      <div class="dpad-cluster">
        <div></div>
        <button class="dpad-btn" data-dir="0,-1">▲</button>
        <div></div>
        <button class="dpad-btn" data-dir="-1,0">◀</button>
        <div></div>
        <button class="dpad-btn" data-dir="1,0">▶</button>
        <div></div>
        <button class="dpad-btn" data-dir="0,1">▼</button>
        <div></div>
      </div>
      <div class="mobile-actions">
        <button class="mobile-act-btn" id="mob-ab0">EVO 1</button>
        <button class="mobile-act-btn" id="mob-ab1">EVO 2</button>
        <button class="mobile-act-btn" id="mob-dim">DIM Q</button>
        <button class="mobile-act-btn" id="mob-pause">PAUSE</button>
      </div>
    `;
    this.container.appendChild(this.root);

    this.handlers = {};
    this.touchStart = null;
    this.mode = 'auto';

    this.root.querySelectorAll('.dpad-btn').forEach((btn) => {
      const trigger = (e) => {
        e.preventDefault();
        const [dx, dz] = btn.dataset.dir.split(',').map(Number);
        if (this.handlers.onDirection) this.handlers.onDirection(dx, dz);
      };
      btn.addEventListener('touchstart', trigger, { passive: false });
      btn.addEventListener('mousedown', trigger);
    });

    const bindBtn = (id, fnName) => {
      const el = this.root.querySelector(id);
      const fn = (e) => {
        e.preventDefault();
        if (this.handlers[fnName]) this.handlers[fnName]();
      };
      el.addEventListener('touchstart', fn, { passive: false });
      el.addEventListener('click', fn);
    };

    bindBtn('#mob-ab0', 'onAbility0');
    bindBtn('#mob-ab1', 'onAbility1');
    bindBtn('#mob-dim', 'onSwitchDim');
    bindBtn('#mob-pause', 'onPause');

    this.bindSwipe();
  }

  bindSwipe() {
    this.canvas.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length === 1) {
          this.touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }
      },
      { passive: false }
    );

    this.canvas.addEventListener(
      'touchmove',
      (e) => {
        // Prevent accidental browser scroll during gameplay
        e.preventDefault();
        if (!this.touchStart || e.touches.length !== 1) return;
        const dx = e.touches[0].clientX - this.touchStart.x;
        const dy = e.touches[0].clientY - this.touchStart.y;
        const threshold = 24;
        if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

        if (Math.abs(dx) > Math.abs(dy)) {
          this.handlers.onDirection?.(dx > 0 ? 1 : -1, 0);
        } else {
          this.handlers.onDirection?.(0, dy > 0 ? 1 : -1);
        }
        this.touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      },
      { passive: false }
    );
  }

  bindHandlers(handlers) {
    this.handlers = handlers;
  }

  setLabels(ab0Name, ab1Name, dimName) {
    const b0 = this.root.querySelector('#mob-ab0');
    const b1 = this.root.querySelector('#mob-ab1');
    const bd = this.root.querySelector('#mob-dim');
    if (b0 && ab0Name) b0.textContent = ab0Name.slice(0, 7).toUpperCase();
    if (b1 && ab1Name) b1.textContent = ab1Name.slice(0, 7).toUpperCase();
    if (bd && dimName) bd.textContent = dimName === 'purple' ? 'VOID' : 'CYAN';
  }

  setMode(mode, isPlaying) {
    this.mode = mode;
    const isCoarsePointer = Boolean(
      window.matchMedia && window.matchMedia('(pointer: coarse)').matches
    );
    const isNarrowScreen = window.innerWidth <= 768;
    const isTouchDevice = (isCoarsePointer && window.innerWidth <= 1024) || isNarrowScreen;
    const shouldShow =
      isPlaying && (mode === 'on' || (mode === 'auto' && isTouchDevice));
    this.root.classList.toggle('hidden', !shouldShow);
    document.body.classList.toggle('touch-ui-active', shouldShow);
  }
}
