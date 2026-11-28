export class SnakeController {
  constructor() {
    this.direction = { x: 1, z: 0 };
    this.inputQueue = [];
    this.reversedControls = false;
    this.reversedTimer = 0;
  }

  reset(dir = { x: 1, z: 0 }) {
    this.direction = { x: dir.x, z: dir.z };
    this.inputQueue = [];
    this.reversedControls = false;
    this.reversedTimer = 0;
  }

  setReversed(duration) {
    this.reversedControls = true;
    this.reversedTimer = Math.max(this.reversedTimer, duration);
  }

  update(dt) {
    if (this.reversedControls) {
      this.reversedTimer -= dt;
      if (this.reversedTimer <= 0) {
        this.reversedControls = false;
        this.reversedTimer = 0;
      }
    }
  }

  enqueueDirection(nx, nz) {
    let dx = nx;
    let dz = nz;
    if (this.reversedControls) {
      dx = -dx;
      dz = -dz;
    }

    const last = this.inputQueue.length > 0
      ? this.inputQueue[this.inputQueue.length - 1]
      : this.direction;

    // Prevent same direction or direct 180-degree reversal
    if (dx === last.x && dz === last.z) return false;
    if (dx === -last.x && dz === -last.z) return false;

    if (this.inputQueue.length < 2) {
      this.inputQueue.push({ x: dx, z: dz });
      return true;
    }
    return false;
  }

  consumeNextDirection() {
    if (this.inputQueue.length > 0) {
      const next = this.inputQueue.shift();
      // Safety double-check against immediate reversal
      if (next.x !== -this.direction.x || next.z !== -this.direction.z) {
        this.direction = next;
      }
    }
    return this.direction;
  }
}
