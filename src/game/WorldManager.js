import { NeonCity } from '../worlds/NeonCity.js';
import { InfernoCore } from '../worlds/InfernoCore.js';
import { FrozenDimension } from '../worlds/FrozenDimension.js';
import { CosmicVoid } from '../worlds/CosmicVoid.js';
import { BioJungle } from '../worlds/BioJungle.js';
import { CyberFactory } from '../worlds/CyberFactory.js';
import { DeepOcean } from '../worlds/DeepOcean.js';
import { GlitchDimension } from '../worlds/GlitchDimension.js';

export const WORLD_CATALOG = [
  {
    id: 'neon_city',
    name: 'Neon City',
    subtitle: 'Cyan Hypergrid Metropolis',
    unlockLevel: 1,
    color: '#00f0ff',
    hazards: 'Laser Gates, Basic Barriers',
    desc: 'Sleek translucent cyan horizon grid with iconic cyber towers and crisp reflections.'
  },
  {
    id: 'inferno_core',
    name: 'Inferno Core',
    subtitle: 'Molten Reactor Forge',
    unlockLevel: 1,
    color: '#ff5a00',
    hazards: 'Fireballs, Rotating Blades, Melting Floor',
    desc: 'Superheated obsidian deck suspended above glowing magma channels and thermal surges.'
  },
  {
    id: 'frozen_dimension',
    name: 'Frozen Dimension',
    subtitle: 'Cryo-Crystal Vault',
    unlockLevel: 2,
    color: '#90e0ef',
    hazards: 'Cryo Spikes, Slippery Drift, Ice Pillars',
    desc: 'Sub-zero reflective crystal grid with towering glacial shards and slippery momentum.'
  },
  {
    id: 'cosmic_void',
    name: 'Cosmic Void',
    subtitle: 'Singularity Nebula',
    unlockLevel: 2,
    color: '#9d4edd',
    hazards: 'Black Holes, Unstable Portals, Gravity Pulses',
    desc: 'Deep ultraviolet space expanse warped by miniature singularities and nebula dust.'
  },
  {
    id: 'bio_jungle',
    name: 'Bio Jungle',
    subtitle: 'Bioluminescent Canopy',
    unlockLevel: 3,
    color: '#00ff88',
    hazards: 'Venom Spores, Vine Barriers, Collapsing Tiles',
    desc: 'Living alien flora pulsing with emerald spores and organic energy tendrils.'
  },
  {
    id: 'cyber_factory',
    name: 'Cyber Factory',
    subtitle: 'Automated Foundry',
    unlockLevel: 3,
    color: '#ffd166',
    hazards: 'Crushing Pistons, Rotating Gears, Moving Doors',
    desc: 'Heavy industrial robotics deck with giant rotating cogs and synchronized laser gates.'
  },
  {
    id: 'deep_ocean',
    name: 'Deep Ocean',
    subtitle: 'Abyssal Trench Grid',
    unlockLevel: 4,
    color: '#00b4d8',
    hazards: 'Electric Jellyfish, Bubble Currents, Shock Walls',
    desc: 'Bioluminescent deep-sea trench bathed in caustic blue light and drifting current rings.'
  },
  {
    id: 'glitch_dimension',
    name: 'Glitch Dimension',
    subtitle: 'Corrupted Matrix Sector',
    unlockLevel: 5,
    color: '#ff2a9d',
    hazards: 'Fake Collectibles, Shifting Tiles, Chaos Portals',
    desc: 'Unstable fragmented reality where geometry flickers and phantom apples deceive the senses.'
  }
];

export class WorldManager {
  constructor(scene, gridSystem) {
    this.scene = scene;
    this.grid = gridSystem;
    this.currentWorld = null;
    this.factories = new Map([
      ['neon_city', () => new NeonCity()],
      ['inferno_core', () => new InfernoCore()],
      ['frozen_dimension', () => new FrozenDimension()],
      ['cosmic_void', () => new CosmicVoid()],
      ['bio_jungle', () => new BioJungle()],
      ['cyber_factory', () => new CyberFactory()],
      ['deep_ocean', () => new DeepOcean()],
      ['glitch_dimension', () => new GlitchDimension()]
    ]);
  }

  loadWorld(worldId, quality = 'high') {
    if (this.currentWorld) {
      this.currentWorld.dispose(this.scene);
      this.currentWorld = null;
    }
    const factory = this.factories.get(worldId) || this.factories.get('neon_city');
    this.currentWorld = factory();
    this.currentWorld.mount(this.scene, this.grid, quality);
    return this.currentWorld;
  }

  update(dt, time) {
    if (this.currentWorld) {
      this.currentWorld.update(dt, time);
    }
  }
}
