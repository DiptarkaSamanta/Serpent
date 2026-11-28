export class MiniMap {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  render({
    grid,
    snake,
    collectibles,
    obstacles = [],
    drones = [],
    ghostSnakes = [],
    boss = null,
    activeDimension = 'cyan'
  }) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = activeDimension === 'purple' ? 'rgba(20, 6, 36, 0.92)' : 'rgba(4, 12, 26, 0.92)';
    ctx.fillRect(0, 0, w, h);

    const span = grid.size;
    const cellPx = w / span;
    const toPx = (g) => (g + grid.halfSize) * cellPx;

    // Walls
    ctx.fillStyle = 'rgba(130, 175, 220, 0.65)';
    for (const wall of grid.wallCells.values()) {
      if (wall.dimension === 'both' || wall.dimension === activeDimension) {
        ctx.fillRect(toPx(wall.x), toPx(wall.z), cellPx, cellPx);
      }
    }

    // Obstacles & Portals
    for (const obs of obstacles) {
      if (obs.dimension !== 'both' && obs.dimension !== activeDimension) continue;
      ctx.fillStyle = obs.type === 'portal' ? '#b5179e' : '#ff385c';
      ctx.fillRect(toPx(obs.x), toPx(obs.z), cellPx, cellPx);
    }

    // Collectibles
    for (const item of collectibles) {
      if (item.dimension !== 'both' && item.dimension !== activeDimension) continue;
      ctx.fillStyle = `#${item.spec.color.toString(16).padStart(6, '0')}`;
      ctx.beginPath();
      ctx.arc(
        toPx(item.x) + cellPx * 0.5,
        toPx(item.z) + cellPx * 0.5,
        Math.max(2.2, cellPx * 0.42),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // Ghost snakes
    for (const ghost of ghostSnakes) {
      ctx.fillStyle = 'rgba(180, 120, 255, 0.55)';
      for (const c of ghost.cells) {
        ctx.fillRect(toPx(c.x), toPx(c.z), cellPx, cellPx);
      }
    }

    // Hunter drones
    ctx.fillStyle = '#ff2a9d';
    for (const d of drones) {
      ctx.beginPath();
      ctx.arc(toPx(d.x) + cellPx * 0.5, toPx(d.z) + cellPx * 0.5, cellPx * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    // Boss
    if (boss && boss.alive) {
      ctx.fillStyle = '#ff5500';
      for (const seg of boss.cells) {
        ctx.fillRect(toPx(seg.x), toPx(seg.z), cellPx * 1.1, cellPx * 1.1);
      }
    }

    // Player snake
    if (snake && snake.cells.length > 0) {
      for (let i = snake.cells.length - 1; i >= 0; i--) {
        const c = snake.cells[i];
        ctx.fillStyle = i === 0 ? '#ffffff' : '#00f0ff';
        ctx.fillRect(toPx(c.x) + 0.5, toPx(c.z) + 0.5, Math.max(2, cellPx - 1), Math.max(2, cellPx - 1));
      }
    }
  }
}
