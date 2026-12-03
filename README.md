# NEON SERPENT — BEYOND THE GRID

[![Play Live](https://img.shields.io/badge/PLAY%20LIVE-NEON%20SERPENT-00f0ff?style=for-the-badge)](https://diptarkasamanta.github.io/Serpent/)

**Play Online:** https://diptarkasamanta.github.io/Serpent/

A 3D cybernetic arcade snake game built with **HTML5, CSS3, JavaScript ES Modules, Three.js, GSAP, Web Audio API, and LocalStorage**, served cleanly via Python without requiring Node.js or npm.

## In-Game Screenshots

![Neon Serpent Main Menu](assets/screenshots/hero-menu.png)

| Boss Rush — Dragon Serpent vs Pyro-Wyrm MK.I | Serpent Architectures Selection |
| :---: | :---: |
| ![Dragon Serpent Boss Rush](assets/screenshots/gameplay-dragon-boss.png) | ![Serpent Architectures](assets/screenshots/serpent-architectures.png) |

## Quick Start

1. Start the local HTTP server (sets strict `application/javascript` MIME headers for ES modules):
   ```bash
   python server.py 8080
   ```
2. Open [http://127.0.0.1:8080](http://127.0.0.1:8080) in Chrome or Edge.

> **Note:** An active internet connection is used by `<script type="importmap">` in `index.html` to load `three@0.174.0` and `gsap@3.12.7` from `cdn.jsdelivr.net`.

## Controls

### Desktop
- **Arrow Keys / WASD**: Steer serpent (buffered turns, safe against accidental 180-degree self-reversal)
- **Space**: Activate Primary Evolution
- **E**: Activate Secondary Evolution
- **Q**: Switch Dimension (Cyan Realm / Purple Void Realm with safe-cell verification)
- **P / Escape**: Pause / Resume
- **M**: Mute / Unmute Audio

### Mobile / Touch
- On-screen D-Pad + Swipe Steering on the 3D canvas (prevents accidental page scroll)
- On-screen Evolution, Dimension Switch, and Pause buttons

## Implemented Features

- **3D Visual Engine**: Translucent glass-like cyan segments with glowing edges, animated internal cores, detailed robotic head with eyes and animated glowing mouth, articulated tail, `RoomEnvironment` PBR reflections, planar floor `Reflector` (High quality), and `UnrealBloomPass` post-processing.
- **Smooth Arc-Length Spline Movement**: Continuous piecewise quadratic Bezier interpolation over deterministic grid logic.
- **10 Game Modes**: Classic, Survival, Time Attack (60s), Puzzle, Boss Rush, Dimension Run, Endless Chaos, Treasure Hunt, Ghost Challenge, Daily Challenge (deterministic seeded RNG).
- **12 Collectibles with Distinct Effects**: Plasma, Quantum, Time (5s rewind), Golden, Toxic (reversed controls), Frozen, Fire, Life, Void (teleport), Rainbow (2x multiplier + random ability), Magnetic Core (10s attraction), Ancient Core (relics + shards + boss damage).
- **7 Obstacles & Enemies**: Laser Gates, Rotating Blades, Electric Walls (energy drain + ability jam), Spike Traps, Hunter Drones (pursuit AI + stealth/stun response), Unstable Portals, Collapsing Grid Tiles.
- **Unique Systems**: Holographic Ghost Snake replays, Safe Dimension Switching, 6 Upgradeable Snake Evolutions (equip 2 simultaneously), Multi-phase Boss Snake battles with tail weak points, and Living Map mechanics (shifting walls, migrating collectibles, rotating safe zone).
- **8 Distinct 3D Worlds**: Neon City, Inferno Core, Frozen Dimension, Cosmic Void, Bio Jungle, Cyber Factory, Deep Ocean, Glitch Dimension.
- **Progression & Customization**: 6 skins (including level-unlocked rare skins), head/eye/body/tail styles, segment scale/glow sliders, achievements, collectible stats, and LocalStorage persistence.
