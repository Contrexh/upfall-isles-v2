// player.js — the keeper who walks the isle: screen-relative movement, one-block step-ups, gravity
// into the pits you dig, and a fall that never ends if you walk off the rim.

import { RULES, WORLD } from './config.js';

export class Player {
  constructor() {
    this.x = WORLD.centerX;
    this.z = WORLD.centerZ;
    this.y = 6;
    this.vy = 0;
    this.onGround = true;
    this.alive = true;
    this.moving = false;
    this.facing = 1;
    this.walkPhase = 0;
    this.stepTimer = 0;
  }

  reset(world) {
    this.x = WORLD.centerX;
    this.z = WORLD.centerZ;
    this.y = Math.max(1, world.surfaceAt(this.x, this.z));
    this.vy = 0;
    this.onGround = true;
    this.alive = true;
    this.moving = false;
    this.facing = 1;
    this.walkPhase = 0;
    this.stepTimer = 0;
  }

  canStand(world, x, z) {
    const ground = world.surfaceAt(x, z);
    if (ground === 0) return true; // an empty column is not a wall: you step off and fall
    return ground <= this.y + 1.02;
  }

  update(dt, dirX, dirZ, world, onStep) {
    if (!this.alive) return;
    const len = Math.hypot(dirX, dirZ);
    this.moving = len > 0.001;

    if (this.moving) {
      const speed = RULES.moveSpeed;
      const vx = (dirX / len) * speed * dt;
      const vz = (dirZ / len) * speed * dt;
      const nx = this.x + vx;
      const nz = this.z + vz;
      if (this.canStand(world, nx, nz)) {
        this.x = nx;
        this.z = nz;
      } else if (this.canStand(world, nx, this.z)) {
        this.x = nx;
      } else if (this.canStand(world, this.x, nz)) {
        this.z = nz;
      }
      this.walkPhase += dt * 9.5;
      this.stepTimer -= dt;
      if (this.stepTimer <= 0 && this.onGround) {
        this.stepTimer = 0.27;
        if (onStep) onStep();
      }
      if (vx > 0.001) this.facing = 1;
      else if (vx < -0.001) this.facing = -1;
    }

    const ground = world.surfaceAt(this.x, this.z);
    if (this.y <= ground + 0.02 && this.vy <= 0) {
      this.y = ground;
      this.vy = 0;
      this.onGround = true;
    } else {
      this.vy -= RULES.gravity * dt;
      this.y += this.vy * dt;
      this.onGround = false;
      if (this.y <= ground) {
        this.y = ground;
        this.vy = 0;
        this.onGround = true;
      }
    }

    if (this.y < -6) this.alive = false;
  }

  get depth() {
    return this.x + this.z + this.y;
  }
}
