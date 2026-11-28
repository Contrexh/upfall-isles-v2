// world.js — the isle itself: a small sparse voxel world that grows from a seed, knows what every
// block weighs, and hands the renderer a far-to-near list of the blocks that actually show a face.

import { BLOCKS, WORLD } from './config.js';
import { makeRng, valueNoise } from './rng.js';

export class World {
  constructor(seed = 1) {
    this.seed = seed;
    this.sizeX = WORLD.sizeX;
    this.sizeZ = WORLD.sizeZ;
    this.sizeY = WORLD.sizeY;
    this.blocks = new Map();
    this.totalMass = 0;
    this.rev = 0;
    this._order = null;
    this.grow();
  }

  key(x, y, z) {
    return x + ',' + y + ',' + z;
  }

  inside(x, y, z) {
    return x >= 0 && z >= 0 && y >= 0 && x < this.sizeX && z < this.sizeZ && y < this.sizeY;
  }

  get(x, y, z) {
    if (!this.inside(x, y, z)) return null;
    return this.blocks.get(this.key(x, y, z)) || null;
  }

  isSolid(x, y, z) {
    return this.get(x, y, z) !== null;
  }

  set(x, y, z, type) {
    if (!this.inside(x, y, z)) return false;
    const k = this.key(x, y, z);
    const prev = this.blocks.get(k) || null;
    if (prev === type) return false;
    if (prev) this.totalMass -= BLOCKS[prev].weight;
    if (type) {
      this.blocks.set(k, type);
      this.totalMass += BLOCKS[type].weight;
    } else {
      this.blocks.delete(k);
    }
    this.rev += 1;
    this._order = null;
    return true;
  }

  /** Altitude of the top surface of a column (0 when the column is empty). */
  surfaceAt(x, z) {
    const bx = Math.floor(x);
    const bz = Math.floor(z);
    if (bx < 0 || bz < 0 || bx >= this.sizeX || bz >= this.sizeZ) return 0;
    for (let y = this.sizeY - 1; y >= 0; y -= 1) {
      if (this.blocks.get(this.key(bx, y, bz))) return y + 1;
    }
    return 0;
  }

  grow() {
    const rng = makeRng(this.seed * 7919 + 13);
    const cx = WORLD.centerX;
    const cz = WORLD.centerZ;

    for (let x = 0; x < this.sizeX; x += 1) {
      for (let z = 0; z < this.sizeZ; z += 1) {
        const nx = x + 0.5 - cx;
        const nz = z + 0.5 - cz;
        const wobble = (valueNoise(x * 0.5, z * 0.5, this.seed + 17) - 0.5) * 0.46;
        const d = Math.sqrt(nx * nx + nz * nz) / WORLD.radius + wobble;
        if (d > 1) continue;

        const hill = valueNoise(x * 0.3, z * 0.3, this.seed + 5);
        let h = 4 + Math.round(hill * 2);
        if (d < 0.46) h += 1;
        h = Math.max(3, Math.min(this.sizeY - 1, h));

        for (let y = 0; y < h; y += 1) {
          let type;
          if (y === 0) {
            type = 'keel';
          } else if (y === h - 1) {
            type = valueNoise(x * 0.42, z * 0.42, this.seed + 11) > 0.63 ? 'pumice' : 'loam';
          } else {
            const vein = valueNoise(x * 0.34 + 4.2, z * 0.34 + 1.7, this.seed + 31);
            if (vein > 0.6 && y <= h - 3) type = 'basalt';
            else if (vein < 0.34) type = 'chalk';
            else type = 'loam';
          }
          this.set(x, y, z, type);
        }
      }
    }

    // Emberglass: dense, glowing pockets buried a couple of blocks down. Worth hunting for.
    let placed = 0;
    let guard = 0;
    while (placed < 7 && guard < 500) {
      guard += 1;
      const angle = rng() * Math.PI * 2;
      const radius = 1.6 + rng() * (WORLD.radius - 2.6);
      const x = Math.floor(cx + Math.cos(angle) * radius);
      const z = Math.floor(cz + Math.sin(angle) * radius);
      const top = this.surfaceAt(x + 0.5, z + 0.5);
      if (top < 4) continue;
      const y = Math.max(1, top - 3);
      if (!this.get(x, y, z) || this.get(x, y, z) === 'keel') continue;
      this.set(x, y, z, 'emberglass');
      const extras = 1 + Math.floor(rng() * 2);
      for (let i = 0; i < extras; i += 1) {
        const ax = x + (rng() < 0.5 ? -1 : 1);
        const az = z + (rng() < 0.5 ? -1 : 1);
        const t = this.get(ax, y, az);
        if (t && t !== 'keel') this.set(ax, y, az, 'emberglass');
      }
      placed += 1;
    }

    this._order = null;
  }

  /** Solid blocks that show at least one face, sorted far to near. Cached until the world changes. */
  drawOrder() {
    if (this._order) return this._order;
    const list = [];
    this.blocks.forEach((type, key) => {
      const parts = key.split(',');
      const x = Number(parts[0]);
      const y = Number(parts[1]);
      const z = Number(parts[2]);
      const top = !this.isSolid(x, y + 1, z);
      const px = !this.isSolid(x + 1, y, z);
      const pz = !this.isSolid(x, y, z + 1);
      if (!top && !px && !pz) return;
      list.push({ x, y, z, type, depth: x + y + z, top, px, pz });
    });
    list.sort((a, b) => a.depth - b.depth);
    this._order = list;
    return list;
  }

  /** How many of each block kind the isle still holds (for the soil bar in the HUD). */
  census() {
    const counts = {};
    this.blocks.forEach((type) => {
      counts[type] = (counts[type] || 0) + 1;
    });
    return counts;
  }
}
