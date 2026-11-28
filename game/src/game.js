// game.js — the rules of levity. The isle's altitude is only ever set by the mass it still carries:
// take weight off and it climbs, put weight back and it sinks toward the cloud sea, which is rising
// on its own clock. Everything else here is mining, stacking, and the two ways a run ends.

import { BLOCKS, HOTBAR, RULES, WORLD } from './config.js';
import { Fx } from './fx.js';
import { Player } from './player.js';
import { World } from './world.js';

export const MODE = { TITLE: 'title', PLAY: 'play', PAUSED: 'paused', WIN: 'win', LOSE: 'lose' };

export class Game {
  constructor(seed = 1, sound = null) {
    this.seed = seed;
    this.sound = sound;
    this.fx = new Fx();
    this.world = new World(seed);
    this.player = new Player();
    this.best = this.loadBest();
    this.reset(seed);
  }

  loadBest() {
    try {
      return Number(window.localStorage.getItem('levity.best') || 0) || 0;
    } catch {
      return 0;
    }
  }

  saveBest(value) {
    try {
      window.localStorage.setItem('levity.best', String(Math.round(value)));
    } catch {
      /* a private window simply has no memory */
    }
  }

  reset(seed = this.seed) {
    this.seed = seed;
    this.world = new World(seed);
    this.startMass = this.world.totalMass;
    this.fx.clear();
    this.player.reset(this.world);
    this.lift = 0;
    this.tide = RULES.seaStart;
    this.time = 0;
    this.shards = 0;
    this.mined = 0;
    this.placed = 0;
    this.peak = this.altitude;
    this.inv = { loam: 0, chalk: 3, pumice: 0, basalt: 0 };
    this.selected = 1;
    this.target = null;
    this.mining = null;
    this.hitTimer = 0;
    this.shake = 0;
    this.mode = MODE.TITLE;
    this.endReason = '';
    this.notice = null;
    this.noticeId = 0;
    this.warnTimer = 0;
  }

  get altitude() {
    return this.player.y + this.lift;
  }

  get selectedType() {
    return HOTBAR[this.selected];
  }

  get tidePressure() {
    return this.altitude - this.tide;
  }

  begin() {
    if (this.mode !== MODE.TITLE) return;
    this.mode = MODE.PLAY;
    this.time = 0;
    this.pushNotice('Mine the heavy stone — the isle climbs as it lightens', 'gold');
    if (this.sound) this.sound.start();
  }

  pushNotice(text, tone = 'plain') {
    this.noticeId += 1;
    this.notice = { text, tone, id: this.noticeId, at: this.time };
  }

  inReach(block) {
    const dx = block.x + 0.5 - this.player.x;
    const dz = block.z + 0.5 - this.player.z;
    const dy = block.y + 0.5 - this.player.y;
    return Math.sqrt(dx * dx + dy * dy + dz * dz) <= RULES.reach;
  }

  recomputeLift() {
    const next = (this.startMass - this.world.totalMass) * RULES.liftPerWeight;
    if (Math.abs(next - this.lift) > 0.35) this.shake = Math.max(this.shake, 0.28);
    this.lift = next;
  }

  breakBlock(x, y, z) {
    const type = this.world.get(x, y, z);
    if (!type) return false;
    const block = BLOCKS[type];
    if (!block.breakable) {
      this.pushNotice('Keelstone holds the isle together', 'warn');
      if (this.sound) this.sound.deny();
      this.mining = null;
      return false;
    }
    this.world.set(x, y, z, null);
    this.mining = null;
    this.mined += 1;
    this.inv[type] = Math.min(RULES.carryCap, (this.inv[type] || 0) + 1);
    this.fx.burst(x + 0.5, y + 0.5, z + 0.5, type, 14);
    if (this.sound) this.sound.breakBlock(type);
    this.recomputeLift();
    if (type === 'emberglass') {
      this.shards += 1;
      this.shake = Math.max(this.shake, 0.45);
      this.pushNotice('Emberglass — dense and bright, the isle leaps', 'ember');
    }
    return true;
  }

  place(type) {
    const target = this.target;
    if (!target) return false;
    const x = target.x;
    const y = target.y + 1;
    const z = target.z;
    if (!this.world.inside(x, y, z) || this.world.isSolid(x, y, z)) return false;
    if (!(this.inv[type] > 0)) {
      this.pushNotice('No ' + BLOCKS[type].name + ' in the satchel — mine some first', 'warn');
      if (this.sound) this.sound.deny();
      return false;
    }
    const spot = { x: x, y: y, z: z };
    if (!this.inReach(spot)) {
      this.pushNotice('Too far to reach', 'warn');
      if (this.sound) this.sound.deny();
      return false;
    }
    const dx = this.player.x - (x + 0.5);
    const dz = this.player.z - (z + 0.5);
    const near = Math.hypot(dx, dz) < 0.85;
    const underFoot = near && Math.abs(this.player.y - target.y - 1) < 0.3;
    if (near && !underFoot && y < this.player.y + 1.4 && y + 1 > this.player.y + 0.1) {
      return false; // never bury the keeper
    }
    this.inv[type] -= 1;
    this.world.set(x, y, z, type);
    this.placed += 1;
    this.fx.puff(x + 0.5, y + 1, z + 0.5, type);
    if (this.sound) this.sound.place(type);
    this.recomputeLift();
    if (underFoot) {
      this.player.y = y + 1;
      this.player.vy = 0;
    }
    return true;
  }

  updateMining(dt, intent) {
    const target = this.target;
    if (!intent.mining || !target || !this.inReach(target)) {
      this.mining = null;
      return;
    }
    const block = BLOCKS[target.type];
    if (!block || !block.breakable) {
      this.mining = null;
      if (intent.mining && !this.warnedKeel) {
        this.warnedKeel = true;
        this.pushNotice('Keelstone will not break', 'warn');
      }
      return;
    }
    this.warnedKeel = false;
    if (!this.mining || this.mining.x !== target.x || this.mining.y !== target.y || this.mining.z !== target.z) {
      this.mining = { x: target.x, y: target.y, z: target.z, t: 0 };
      if (this.sound) this.sound.hit(target.type);
    }
    this.mining.t += dt;
    this.hitTimer -= dt;
    if (this.hitTimer <= 0) {
      this.hitTimer = 0.19;
      this.fx.chips(target.x + 0.5, target.y + 1, target.z + 0.5, target.type, 2);
      if (this.sound) this.sound.hit(target.type);
    }
    if (this.mining.t >= block.hardness) this.breakBlock(target.x, target.y, target.z);
  }

  update(dt, intent = {}) {
    this.fx.update(dt);
    this.shake = Math.max(0, this.shake - dt * 2.2);
    if (this.mode !== MODE.PLAY) return;

    this.time += dt;
    this.tide += (RULES.seaRate + this.time * RULES.seaAccel) * dt;

    this.player.update(dt, intent.dirX || 0, intent.dirZ || 0, this.world, () => {
      if (this.sound) this.sound.step();
    });
    this.peak = Math.max(this.peak, this.altitude);
    this.updateMining(dt, intent);

    if (this.altitude >= RULES.ringAlt) {
      const heart = Math.hypot(this.player.x - WORLD.centerX, this.player.z - WORLD.centerZ);
      if (heart <= RULES.winRadius) {
        this.finish(true, 'ring');
        return;
      }
      if (!this.nearRingWarned) {
        this.nearRingWarned = true;
        this.pushNotice('The ring is overhead — climb at the isle’s heart', 'gold');
      }
    } else {
      this.nearRingWarned = false;
    }

    if (this.tide >= this.lift - 0.15) {
      this.finish(false, 'tide');
      return;
    }
    if (!this.player.alive) {
      this.finish(false, 'void');
      return;
    }

    if (this.tidePressure < RULES.warnGap) {
      this.warnTimer -= dt;
      if (this.warnTimer <= 0) {
        this.warnTimer = 1.1;
        if (this.sound) this.sound.warn();
        this.shake = Math.max(this.shake, 0.18);
      }
    } else {
      this.warnTimer = 0.4;
    }
  }

  finish(win, reason) {
    if (this.mode === MODE.WIN || this.mode === MODE.LOSE) return;
    this.mode = win ? MODE.WIN : MODE.LOSE;
    this.endReason = reason;
    this.mining = null;
    this.target = null;
    if (win) {
      this.player.y = Math.max(this.player.y, RULES.ringAlt - this.lift);
      this.shake = 0.8;
      if (this.sound) this.sound.win();
      this.saveBest(this.peak);
    } else {
      if (this.sound) this.sound.lose();
      this.shake = 0.9;
    }
  }

  select(index) {
    if (index < 0 || index >= HOTBAR.length) return;
    this.selected = index;
  }

  get stats() {
    return {
      ascent: Math.round(this.peak),
      shards: this.shards,
      time: this.time,
      mined: this.mined,
      placed: this.placed,
      best: this.best,
    };
  }
}
