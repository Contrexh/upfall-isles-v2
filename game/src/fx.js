// fx.js — block chips, dust and ember sparks. Particles live in world space so they stay with the
// block they came from while the isle climbs.

import { BLOCKS } from './config.js';

export class Fx {
  constructor() {
    this.items = [];
  }

  clear() {
    this.items.length = 0;
  }

  spawn(x, y, z, color, count, power) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const up = Math.random() * power;
      const spread = Math.random() * power * 0.7;
      this.items.push({
        x,
        y,
        z,
        vx: Math.cos(angle) * spread,
        vy: up,
        vz: Math.sin(angle) * spread,
        life: 0.5 + Math.random() * 0.7,
        max: 1.2,
        size: 1.4 + Math.random() * 2.2,
        color,
      });
    }
  }

  chips(x, y, z, type, count = 6) {
    const block = BLOCKS[type] || BLOCKS.loam;
    this.spawn(x, y, z, block.top, count, 2.2);
  }

  burst(x, y, z, type, count = 16) {
    const block = BLOCKS[type] || BLOCKS.loam;
    this.spawn(x, y, z, block.top, count, 3.4);
    if (block.glow) this.spawn(x, y, z, '#c9fff4', Math.round(count * 0.4), 4.2);
  }

  puff(x, y, z, type) {
    const block = BLOCKS[type] || BLOCKS.loam;
    this.spawn(x, y - 0.3, z, block.left, 5, 1.4);
  }

  update(dt) {
    const items = this.items;
    for (let i = items.length - 1; i >= 0; i -= 1) {
      const p = items[i];
      p.life -= dt;
      if (p.life <= 0) {
        items.splice(i, 1);
        continue;
      }
      p.vy -= 11 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vx *= 0.99;
      p.vz *= 0.99;
    }
  }
}
