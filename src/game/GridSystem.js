import * as THREE from 'three';

export class GridSystem {
  constructor(halfSize = 13, cellSize = 1.6) {
    this.halfSize = halfSize;
    this.cellSize = cellSize;
    this.size = halfSize * 2 + 1;
    this.worldSpan = this.size * cellSize;
    this.collapsingTiles = new Map(); // key "x,z" -> { state: 'cracking'|'collapsed', timer, mesh }
    this.wallCells = new Map(); // key "x,z" -> { dimension: 'both'|'cyan'|'purple', burnable, mesh }
    this.rotatingSafeCenter = { x: 0, z: 0 };
  }

  key(gx, gz) {
    return `${gx},${gz}`;
  }

  gridToWorld(gx, gz, y = 0, target = null) {
    const out = target || new THREE.Vector3();
    out.set(gx * this.cellSize, y, gz * this.cellSize);
    return out;
  }

  worldToGrid(wx, wz) {
    return {
      x: Math.round(wx / this.cellSize),
      z: Math.round(wz / this.cellSize)
    };
  }

  isInside(gx, gz) {
    return (
      gx >= -this.halfSize &&
      gx <= this.halfSize &&
      gz >= -this.halfSize &&
      gz <= this.halfSize
    );
  }

  setWallCell(gx, gz, options = {}) {
    const k = this.key(gx, gz);
    this.wallCells.set(k, {
      x: gx,
      z: gz,
      dimension: options.dimension || 'both',
      burnable: Boolean(options.burnable),
      mesh: options.mesh || null
    });
  }

  removeWallCell(gx, gz) {
    const k = this.key(gx, gz);
    const cell = this.wallCells.get(k);
    if (cell && cell.mesh && cell.mesh.parent) {
      cell.mesh.parent.remove(cell.mesh);
    }
    this.wallCells.delete(k);
    return cell;
  }

  clearWalls() {
    for (const cell of this.wallCells.values()) {
      if (cell.mesh && cell.mesh.parent) {
        cell.mesh.parent.remove(cell.mesh);
      }
    }
    this.wallCells.clear();
  }

  isWall(gx, gz, activeDimension = 'cyan') {
    const cell = this.wallCells.get(this.key(gx, gz));
    if (!cell) return false;
    return cell.dimension === 'both' || cell.dimension === activeDimension;
  }

  getWall(gx, gz) {
    return this.wallCells.get(this.key(gx, gz)) || null;
  }

  triggerCollapse(gx, gz, sceneGroup) {
    const k = this.key(gx, gz);
    if (this.collapsingTiles.has(k)) return;
    const geo = new THREE.BoxGeometry(this.cellSize * 0.92, 0.1, this.cellSize * 0.92);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xff5500,
      emissive: 0xff3300,
      emissiveIntensity: 1.2,
      transparent: true,
      opacity: 0.7
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(gx * this.cellSize, 0.02, gz * this.cellSize);
    if (sceneGroup) sceneGroup.add(mesh);
    this.collapsingTiles.set(k, {
      x: gx,
      z: gz,
      state: 'cracking',
      timer: 1.2,
      mesh,
      sceneGroup
    });
  }

  updateCollapsingTiles(dt) {
    for (const [k, tile] of this.collapsingTiles.entries()) {
      tile.timer -= dt;
      if (tile.state === 'cracking') {
        const pulse = 0.5 + 0.5 * Math.sin(tile.timer * 18);
        tile.mesh.material.emissiveIntensity = 0.8 + pulse * 1.4;
        if (tile.timer <= 0) {
          tile.state = 'collapsed';
          tile.timer = 6.5;
          tile.mesh.material.color.setHex(0x020308);
          tile.mesh.material.emissive.setHex(0xff0033);
          tile.mesh.material.emissiveIntensity = 0.35;
          tile.mesh.material.opacity = 0.92;
          tile.mesh.position.y = -0.06;
        }
      } else if (tile.state === 'collapsed') {
        if (tile.timer <= 0) {
          if (tile.mesh.parent) tile.mesh.parent.remove(tile.mesh);
          tile.mesh.geometry.dispose();
          tile.mesh.material.dispose();
          this.collapsingTiles.delete(k);
        }
      }
    }
  }

  isCollapsed(gx, gz) {
    const tile = this.collapsingTiles.get(this.key(gx, gz));
    return Boolean(tile && tile.state === 'collapsed');
  }

  clearCollapsingTiles() {
    for (const tile of this.collapsingTiles.values()) {
      if (tile.mesh && tile.mesh.parent) tile.mesh.parent.remove(tile.mesh);
      if (tile.mesh) {
        tile.mesh.geometry.dispose();
        tile.mesh.material.dispose();
      }
    }
    this.collapsingTiles.clear();
  }

  isCellBlocked(gx, gz, activeDimension = 'cyan') {
    if (!this.isInside(gx, gz)) return true;
    if (this.isWall(gx, gz, activeDimension)) return true;
    if (this.isCollapsed(gx, gz)) return true;
    return false;
  }

  getRandomSafeCell(occupiedKeys = new Set(), activeDimension = 'cyan', rng = Math.random, margin = 1) {
    const min = -this.halfSize + margin;
    const max = this.halfSize - margin;
    for (let attempt = 0; attempt < 250; attempt++) {
      const gx = min + Math.floor(rng() * (max - min + 1));
      const gz = min + Math.floor(rng() * (max - min + 1));
      const k = this.key(gx, gz);
      if (occupiedKeys.has(k)) continue;
      if (this.isCellBlocked(gx, gz, activeDimension)) continue;
      return { x: gx, z: gz };
    }
    for (let gx = -this.halfSize; gx <= this.halfSize; gx++) {
      for (let gz = -this.halfSize; gz <= this.halfSize; gz++) {
        const k = this.key(gx, gz);
        if (!occupiedKeys.has(k) && !this.isCellBlocked(gx, gz, activeDimension)) {
          return { x: gx, z: gz };
        }
      }
    }
    return { x: 0, z: 0 };
  }
}
