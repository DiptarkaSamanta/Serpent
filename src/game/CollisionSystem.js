export class CollisionSystem {
  constructor(gridSystem) {
    this.grid = gridSystem;
  }

  checkNextStep(snake, dir, options = {}) {
    const {
      activeDimension = 'cyan',
      wrapBoundaries = false,
      allowBurnWalls = false
    } = options;

    let nx = snake.cells[0].x + dir.x;
    let nz = snake.cells[0].z + dir.z;

    // Boundary check
    if (!this.grid.isInside(nx, nz)) {
      if (wrapBoundaries) {
        const hs = this.grid.halfSize;
        if (nx < -hs) nx = hs;
        else if (nx > hs) nx = -hs;
        if (nz < -hs) nz = hs;
        else if (nz > hs) nz = -hs;
      } else {
        return { hit: true, reason: 'wall', x: nx, z: nz };
      }
    }

    // Dynamic / Dimension wall check
    const wall = this.grid.getWall(nx, nz);
    if (wall && (wall.dimension === 'both' || wall.dimension === activeDimension)) {
      if (allowBurnWalls && wall.burnable) {
        return { hit: false, burnedWall: { x: nx, z: nz }, x: nx, z: nz };
      }
      return { hit: true, reason: 'barrier', x: nx, z: nz };
    }

    // Collapsed grid tile check
    if (this.grid.isCollapsed(nx, nz)) {
      return { hit: true, reason: 'void_tile', x: nx, z: nz };
    }

    // Self collision check: exclude tail tip if snake is not growing this tick
    const checkLimit = snake.pendingGrowth > 0 ? snake.cells.length : snake.cells.length - 1;
    for (let i = 0; i < checkLimit; i++) {
      if (snake.cells[i].x === nx && snake.cells[i].z === nz) {
        return { hit: true, reason: 'self', x: nx, z: nz };
      }
    }

    return { hit: false, x: nx, z: nz };
  }
}
