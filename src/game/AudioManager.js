export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.muted = false;
    this.masterVol = 0.75;
    this.sfxVol = 0.85;
    this.musicVol = 0.45;
    this.musicInterval = null;
    this.musicStep = 0;
    this.currentWorldTheme = 'neon_city';
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  applyVolumes() {
    if (!this.ctx) return;
    const m = this.muted ? 0 : this.masterVol;
    this.masterGain.gain.setTargetAtTime(m, this.ctx.currentTime, 0.02);
    this.sfxGain.gain.setTargetAtTime(this.sfxVol, this.ctx.currentTime, 0.02);
    this.musicGain.gain.setTargetAtTime(this.musicVol, this.ctx.currentTime, 0.02);
  }

  setVolumes({ master, sfx, music, muted }) {
    if (master !== undefined) this.masterVol = master;
    if (sfx !== undefined) this.sfxVol = sfx;
    if (music !== undefined) this.musicVol = music;
    if (muted !== undefined) this.muted = muted;
    this.applyVolumes();
  }

  toggleMute() {
    this.muted = !this.muted;
    this.applyVolumes();
    return this.muted;
  }

  playTone(freq, duration = 0.14, type = 'sine', gainVal = 0.2, slideTo = null, target = 'sfx') {
    if (!this.ensureContext() || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(target === 'music' ? this.musicGain : this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playMove() {
    this.playTone(170, 0.045, 'triangle', 0.045, 130);
  }

  playGrow() {
    this.playTone(320, 0.12, 'sine', 0.14, 520);
  }

  playCollectible(typeId) {
    switch (typeId) {
      case 'plasma':
        this.playTone(520, 0.11, 'triangle', 0.22, 880);
        setTimeout(() => this.playTone(880, 0.14, 'sine', 0.16, 1120), 45);
        break;
      case 'quantum':
        this.playTone(440, 0.15, 'sawtooth', 0.14, 1320);
        setTimeout(() => this.playTone(980, 0.18, 'sine', 0.18, 1760), 60);
        break;
      case 'time':
        this.playTone(900, 0.28, 'sine', 0.2, 300);
        setTimeout(() => this.playTone(600, 0.24, 'triangle', 0.16, 1200), 120);
        break;
      case 'golden':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          setTimeout(() => this.playTone(f, 0.18, 'triangle', 0.2), idx * 55);
        });
        break;
      case 'toxic':
        this.playTone(220, 0.22, 'sawtooth', 0.16, 140);
        setTimeout(() => this.playTone(185, 0.22, 'square', 0.12, 110), 80);
        break;
      case 'frozen':
        this.playTone(1200, 0.26, 'sine', 0.18, 1800);
        setTimeout(() => this.playTone(1600, 0.22, 'triangle', 0.14, 2200), 70);
        break;
      case 'fire':
        this.playTone(190, 0.24, 'sawtooth', 0.22, 420);
        break;
      case 'life':
        this.playTone(440, 0.14, 'sine', 0.2, 660);
        setTimeout(() => this.playTone(660, 0.22, 'sine', 0.22, 990), 80);
        break;
      case 'void':
        this.playTone(300, 0.3, 'sine', 0.22, 90);
        setTimeout(() => this.playTone(720, 0.2, 'triangle', 0.15, 240), 90);
        break;
      case 'rainbow':
        [440, 554, 659, 880, 1108].forEach((f, idx) => {
          setTimeout(() => this.playTone(f, 0.15, 'sine', 0.16), idx * 42);
        });
        break;
      case 'magnetic':
        this.playTone(280, 0.25, 'triangle', 0.2, 620);
        break;
      case 'ancient':
        [220, 330, 440, 660, 880].forEach((f, idx) => {
          setTimeout(() => this.playTone(f, 0.26, 'triangle', 0.18), idx * 65);
        });
        break;
      default:
        this.playTone(540, 0.14, 'sine', 0.2, 820);
    }
  }

  playAbility(typeId) {
    this.playTone(360, 0.18, 'sawtooth', 0.18, 960);
    if (typeId === 'quantum' || typeId === 'dimension') {
      setTimeout(() => this.playTone(720, 0.22, 'sine', 0.18, 360), 60);
    }
  }

  playTeleport() {
    this.playTone(260, 0.26, 'sine', 0.22, 1340);
  }

  playCollision() {
    this.playTone(130, 0.32, 'sawtooth', 0.28, 45);
    setTimeout(() => this.playTone(90, 0.26, 'square', 0.18, 35), 40);
  }

  playLaser() {
    this.playTone(880, 0.12, 'sawtooth', 0.08, 440);
  }

  playBossRoar() {
    this.playTone(95, 0.55, 'sawtooth', 0.26, 48);
    setTimeout(() => this.playTone(140, 0.45, 'square', 0.16, 65), 110);
  }

  playExplosion() {
    this.playTone(110, 0.35, 'sawtooth', 0.25, 32);
    setTimeout(() => this.playTone(75, 0.28, 'triangle', 0.2, 28), 50);
  }

  playVictory() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.3, 'triangle', 0.22), idx * 90);
    });
  }

  playDefeat() {
    [392, 349.23, 311.13, 261.63].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.34, 'sawtooth', 0.18, f * 0.85), idx * 120);
    });
  }

  startAmbientMusic(worldId = 'neon_city') {
    this.currentWorldTheme = worldId;
    this.stopAmbientMusic();
    const scales = {
      neon_city: [130.81, 155.56, 174.61, 196.0, 233.08, 261.63],
      inferno_core: [110.0, 116.54, 146.83, 164.81, 174.61, 220.0],
      frozen_dimension: [164.81, 196.0, 220.0, 246.94, 293.66, 329.63],
      cosmic_void: [98.0, 116.54, 146.83, 185.0, 220.0, 293.66],
      bio_jungle: [146.83, 174.61, 196.0, 220.0, 261.63, 293.66],
      cyber_factory: [110.0, 130.81, 146.83, 164.81, 196.0, 220.0],
      deep_ocean: [123.47, 146.83, 185.0, 220.0, 246.94, 293.66],
      glitch_dimension: [138.59, 164.81, 207.65, 246.94, 277.18, 329.63]
    };
    const pattern = [0, 2, 4, 3, 5, 2, 1, 4];
    this.musicInterval = setInterval(() => {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      const scale = scales[this.currentWorldTheme] || scales.neon_city;
      const note = scale[pattern[this.musicStep % pattern.length]];
      const wave = this.currentWorldTheme === 'inferno_core' || this.currentWorldTheme === 'cyber_factory'
        ? 'sawtooth'
        : 'triangle';
      this.playTone(note, 0.42, wave, 0.08, null, 'music');
      if (this.musicStep % 4 === 0) {
        this.playTone(note * 0.5, 0.72, 'sine', 0.11, null, 'music');
      }
      this.musicStep++;
    }, 460);
  }

  stopAmbientMusic() {
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }
}
