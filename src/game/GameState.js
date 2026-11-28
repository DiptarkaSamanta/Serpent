export const STATES = Object.freeze({
  MAIN_MENU: 'MAIN_MENU',
  WORLD_SELECTION: 'WORLD_SELECTION',
  COUNTDOWN: 'COUNTDOWN',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY',
  BOSS_ENCOUNTER: 'BOSS_ENCOUNTER',
  LEVEL_TRANSITION: 'LEVEL_TRANSITION'
});

export const GAME_MODES = [
  {
    id: 'classic',
    name: 'Classic',
    badge: 'Arcade',
    desc: 'Pure futuristic snake action. Eat glowing orbs, grow longer, and avoid walls and yourself.'
  },
  {
    id: 'survival',
    name: 'Survival',
    badge: 'Endurance',
    desc: 'Escalate through intensifying waves of lasers, spike traps, blades, and hunter drones.'
  },
  {
    id: 'time_attack',
    name: 'Time Attack',
    badge: '60s Blitz',
    desc: 'Score as high as possible inside 60 seconds with rapid collectible spawns and multipliers.'
  },
  {
    id: 'puzzle',
    name: 'Puzzle',
    badge: 'Tactical',
    desc: 'Navigate handcrafted labyrinth chambers and collect all quantum cores to unlock the exit.'
  },
  {
    id: 'boss_rush',
    name: 'Boss Rush',
    badge: 'Combat',
    desc: 'Face consecutive giant cyber-serpent bosses with phase patterns, shields, and weak points.'
  },
  {
    id: 'dimension_run',
    name: 'Dimension Run',
    badge: 'Dual Realm',
    desc: 'Phase between Cyan and Purple dimensions using [Q] to bypass walls and gather cross-realm cores.'
  },
  {
    id: 'endless_chaos',
    name: 'Endless Chaos',
    badge: 'Procedural',
    desc: 'The grid mutates dynamically every 15 seconds with shifting walls, portals, and mixed hazards.'
  },
  {
    id: 'treasure_hunt',
    name: 'Treasure Hunt',
    badge: 'Relics',
    desc: 'Track down hidden Ancient Cores across guarded sectors while evading patrolling security drones.'
  },
  {
    id: 'ghost_challenge',
    name: 'Ghost Challenge',
    badge: 'Phantom',
    desc: 'Outsmart holographic echoes of your previous paths that intercept collectibles and block lanes.'
  },
  {
    id: 'daily_challenge',
    name: 'Daily Challenge',
    badge: 'Seeded',
    desc: 'A deterministic daily seed shared across runs with curated world modifiers and bonus XP.'
  }
];

export class GameState {
  constructor() {
    this.current = STATES.MAIN_MENU;
    this.previous = null;
    this.mode = 'classic';
    this.worldId = 'neon_city';
    this.level = 1;
    this.score = 0;
    this.scoreMultiplier = 1;
    this.multiplierTimer = 0;
    this.lives = 3;
    this.maxLives = 3;
    this.energy = 100;
    this.maxEnergy = 100;
    this.elapsedTime = 0;
    this.timeRemaining = 60;
    this.collectiblesEaten = 0;
    this.artifactsCollected = 0;
    this.artifactsTarget = 5;
    this.puzzleStage = 0;
    this.countdownTimer = 0;
    this.transitionTimer = 0;
    this.isNewHighScore = false;
    this.listeners = new Set();
  }

  setState(nextState) {
    if (this.current === nextState) return;
    this.previous = this.current;
    this.current = nextState;
    for (const cb of this.listeners) {
      cb(nextState, this.previous);
    }
  }

  onChange(cb) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  isGameplayActive() {
    return this.current === STATES.PLAYING || this.current === STATES.BOSS_ENCOUNTER;
  }

  resetRun({ mode, worldId, level = 1 }) {
    this.mode = mode || this.mode;
    this.worldId = worldId || this.worldId;
    this.level = level;
    this.score = 0;
    this.scoreMultiplier = 1;
    this.multiplierTimer = 0;
    this.lives = this.mode === 'classic' ? 1 : 3;
    this.maxLives = 3;
    this.energy = 100;
    this.elapsedTime = 0;
    this.timeRemaining = 60;
    this.collectiblesEaten = 0;
    this.artifactsCollected = 0;
    this.artifactsTarget = 5 + Math.min(4, level - 1);
    this.puzzleStage = 0;
    this.isNewHighScore = false;
  }
}
