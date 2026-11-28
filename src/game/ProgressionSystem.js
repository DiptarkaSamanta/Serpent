import { DEFAULT_PROPORTIONS } from '../entities/snakes/BaseSerpent.js';

const STORAGE_KEY = 'neon_serpent_save_v1';

export const ACHIEVEMENTS_LIST = [
  { id: 'first_orb', title: 'Grid Awakened', desc: 'Collect your first plasma orb.', rewardXp: 50 },
  { id: 'length_20', title: 'Cyber Leviathan', desc: 'Grow the serpent to 20 segments.', rewardXp: 120 },
  { id: 'score_500', title: 'Neon Overdrive', desc: 'Score 500 points in a single run.', rewardXp: 150 },
  { id: 'score_1500', title: 'Beyond The Grid', desc: 'Score 1,500 points in a single run.', rewardXp: 350 },
  { id: 'all_apples', title: 'Quantum Collector', desc: 'Collect 8 different apple types.', rewardXp: 250 },
  { id: 'drone_stun', title: 'EMP Striker', desc: 'Stun or destroy a Hunter Drone.', rewardXp: 150 },
  { id: 'boss_slayer', title: 'Apex Predator', desc: 'Defeat an Enemy Boss Serpent.', rewardXp: 400 },
  { id: 'dimension_shifter', title: 'Phase Runner', desc: 'Switch dimensions 10 times.', rewardXp: 120 },
  { id: 'daily_victor', title: 'Daily Champion', desc: 'Score 400+ in a Daily Challenge.', rewardXp: 250 },
  { id: 'relic_hunter', title: 'Ancient Seeker', desc: 'Collect 5 Ancient Cores.', rewardXp: 220 }
];

const DEFAULT_SAVE = {
  xp: 0,
  level: 1,
  shards: 100,
  selectedWorld: 'neon_city',
  selectedMode: 'classic',
  highScores: {},
  totalCollectibles: 0,
  collectibleStats: {},
  unlockedWorlds: ['neon_city', 'inferno_core'],
  unlockedSkins: ['neon', 'inferno', 'shadow', 'electric'],
  achievements: [],
  dimensionSwitches: 0,
  dronesStunned: 0,
  bossesDefeated: 0,
  dailyScores: {},
  customization: {
    snakeType: 'cobra',
    skinId: 'neon',
    eyeStyle: 'twin_core',
    tailStyle: 'auto',
    segmentScale: 1.0,
    glowIntensity: 1.0,
    proportions: { ...DEFAULT_PROPORTIONS }
  },
  equippedEvolutions: ['plasma', 'quantum'],
  evolutionLevels: {
    plasma: 1,
    ice: 1,
    magnetic: 1,
    shadow: 1,
    electric: 1,
    quantum: 1
  },
  settings: {
    quality: 'high',
    bloom: true,
    cameraZoom: 1.0,
    masterVol: 0.75,
    sfxVol: 0.85,
    musicVol: 0.45,
    muted: false,
    touchControls: 'auto' // 'auto' | 'on' | 'off'
  }
};

export class ProgressionSystem {
  constructor() {
    this.data = this.load();
    this.onUnlockToast = null;
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_SAVE);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULT_SAVE),
        ...parsed,
        customization: {
          ...DEFAULT_SAVE.customization,
          ...(parsed.customization || {}),
          proportions: {
            ...DEFAULT_PROPORTIONS,
            ...(parsed.customization?.proportions || {})
          },
          tailStyle: ['auto', 'classic', 'blade', 'crystal', 'energy', 'feather', 'ring', 'whip', 'flame'].includes(parsed.customization?.tailStyle)
            ? parsed.customization.tailStyle
            : 'auto'
        },
        evolutionLevels: { ...DEFAULT_SAVE.evolutionLevels, ...(parsed.evolutionLevels || {}) },
        settings: { ...DEFAULT_SAVE.settings, ...(parsed.settings || {}) }
      };
    } catch {
      return structuredClone(DEFAULT_SAVE);
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }

  resetAll() {
    this.data = structuredClone(DEFAULT_SAVE);
    this.save();
  }

  xpForNextLevel(level = this.data.level) {
    return 200 + (level - 1) * 180;
  }

  addXp(amount) {
    this.data.xp += Math.max(0, Math.round(amount));
    let leveledUp = false;
    while (this.data.xp >= this.xpForNextLevel(this.data.level)) {
      this.data.xp -= this.xpForNextLevel(this.data.level);
      this.data.level++;
      this.data.shards += 75;
      leveledUp = true;
      this.checkLevelUnlocks();
    }
    this.save();
    return leveledUp;
  }

  addShards(amount) {
    this.data.shards += Math.max(0, Math.round(amount));
    this.save();
  }

  checkLevelUnlocks() {
    const lv = this.data.level;
    const worldUnlocks = [
      { id: 'frozen_dimension', lv: 2 },
      { id: 'cosmic_void', lv: 2 },
      { id: 'bio_jungle', lv: 3 },
      { id: 'cyber_factory', lv: 3 },
      { id: 'deep_ocean', lv: 4 },
      { id: 'glitch_dimension', lv: 5 }
    ];
    for (const w of worldUnlocks) {
      if (lv >= w.lv && !this.data.unlockedWorlds.includes(w.id)) {
        this.data.unlockedWorlds.push(w.id);
        if (this.onUnlockToast) this.onUnlockToast(`World Unlocked: ${w.id.replace('_', ' ').toUpperCase()}`);
      }
    }
    if (lv >= 3 && !this.data.unlockedSkins.includes('prismatic_gold')) {
      this.data.unlockedSkins.push('prismatic_gold');
      if (this.onUnlockToast) this.onUnlockToast('Rare Skin Unlocked: Solar Prime!');
    }
    if (lv >= 5 && !this.data.unlockedSkins.includes('cosmic_void')) {
      this.data.unlockedSkins.push('cosmic_void');
      if (this.onUnlockToast) this.onUnlockToast('Mythic Skin Unlocked: Apex Singularity!');
    }
  }

  unlockWorld(worldId) {
    if (!this.data.unlockedWorlds.includes(worldId)) {
      this.data.unlockedWorlds.push(worldId);
      this.save();
    }
  }

  recordCollectible(typeId) {
    this.data.totalCollectibles++;
    this.data.collectibleStats[typeId] = (this.data.collectibleStats[typeId] || 0) + 1;
    this.unlockAchievement('first_orb');
    if (Object.keys(this.data.collectibleStats).length >= 8) {
      this.unlockAchievement('all_apples');
    }
    if ((this.data.collectibleStats.ancient || 0) >= 5) {
      this.unlockAchievement('relic_hunter');
    }
  }

  recordScore(mode, score, snakeLength) {
    const prev = this.data.highScores[mode] || 0;
    const isNew = score > prev;
    if (isNew) {
      this.data.highScores[mode] = score;
    }
    if (snakeLength >= 20) this.unlockAchievement('length_20');
    if (score >= 500) this.unlockAchievement('score_500');
    if (score >= 1500) this.unlockAchievement('score_1500');
    if (mode === 'daily_challenge') {
      const todayKey = ProgressionSystem.getDailyKey();
      this.data.dailyScores[todayKey] = Math.max(this.data.dailyScores[todayKey] || 0, score);
      if (score >= 400) this.unlockAchievement('daily_victor');
    }
    this.save();
    return isNew;
  }

  getHighScore(mode) {
    return this.data.highScores[mode] || 0;
  }

  unlockAchievement(id) {
    if (this.data.achievements.includes(id)) return false;
    const spec = ACHIEVEMENTS_LIST.find((a) => a.id === id);
    if (!spec) return false;
    this.data.achievements.push(id);
    this.addXp(spec.rewardXp);
    this.addShards(30);
    if (this.onUnlockToast) {
      this.onUnlockToast(`Achievement: ${spec.title} (+${spec.rewardXp} XP)`);
    }
    this.save();
    return true;
  }

  upgradeEvolution(evoId) {
    const curr = this.data.evolutionLevels[evoId] || 1;
    if (curr >= 5) return false;
    const cost = curr * 80;
    if (this.data.shards < cost) return false;
    this.data.shards -= cost;
    this.data.evolutionLevels[evoId] = curr + 1;
    this.save();
    return true;
  }

  static getDailyKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  static getDailySeed() {
    const key = ProgressionSystem.getDailyKey();
    let hash = 2166136261;
    for (let i = 0; i < key.length; i++) {
      hash ^= key.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  static createSeededRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
}
