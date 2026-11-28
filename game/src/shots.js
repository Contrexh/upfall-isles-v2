// shots.js — the scenes behind ?shot=title|quarry|tide|ring. Each one starts from the seed's island
// and plays the real rules forward (the keeper mines, the mass comes off, the isle climbs), so the
// same query always gives the same frame. main.js sets window.__shotReady when a scene is staged.

import { BLOCKS, WORLD } from './config.js';
import { MODE } from './game.js';

function stand(game) {
  const player = game.player;
  player.x = WORLD.centerX;
  player.z = WORLD.centerZ;
  player.y = Math.max(1, game.world.surfaceAt(player.x, player.z));
  player.vy = 0;
  player.onGround = true;
  player.alive = true;
}

/** Mine blocks of one kind, nearest the heart first, until the isle has taken off `weight` mass. */
function quarry(world, kind, weight) {
  let taken = 0;
  const order = world.drawOrder().slice().reverse();
  for (let i = 0; i < order.length && taken < weight; i += 1) {
    const b = order[i];
    if (b.type !== kind) continue;
    world.set(b.x, b.y, b.z, null);
    taken += BLOCKS[kind].weight;
  }
  return taken;
}

/** Look for something the keeper could be working on right now. */
function aim(game) {
  const order = game.world.drawOrder();
  let best = null;
  let bestScore = Infinity;
  for (let i = 0; i < order.length; i += 1) {
    const b = order[i];
    if (b.type === 'keel' || !game.inReach(b)) continue;
    const score = Math.abs(b.x + 0.5 - game.player.x) + Math.abs(b.z + 0.5 - game.player.z) + Math.abs(b.y + 0.5 - game.player.y) * 0.5;
    if (score < bestScore) {
      bestScore = score;
      best = b;
    }
  }
  game.target = best;
  return best;
}

export function stageShot(name, game) {
  game.reset(game.seed);
  game.time = 3.2;
  stand(game);

  if (name === 'title') {
    game.mode = MODE.TITLE;
    game.time = 9.4;
    return { name, ready: true };
  }

  if (name === 'quarry') {
    game.mode = MODE.PLAY;
    game.time = 21.5;
    quarry(game.world, 'basalt', 11);
    quarry(game.world, 'loam', 6);
    game.lift = (game.startMass - game.world.totalMass) * 0.62;
    stand(game);
    // stack a couple of chalk steps on a ledge, and one pumice cap: the isle dips as they go on
    const px = Math.floor(game.player.x) + 2;
    const pz = Math.floor(game.player.z) - 1;
    const top = game.world.surfaceAt(px + 0.5, pz + 0.5);
    if (top > 0 && !game.world.isSolid(px, top, pz)) game.world.set(px, top, pz, 'chalk');
    if (top > 0 && !game.world.isSolid(px, top + 1, pz)) game.world.set(px, top + 1, pz, 'pumice');
    game.lift = (game.startMass - game.world.totalMass) * 0.62;
    game.tide = game.lift - 12.5;
    game.inv = { loam: 12, chalk: 6, pumice: 4, basalt: 3 };
    game.shards = 2;
    game.mined = 26;
    game.placed = 2;
    const target = aim(game);
    if (target) game.mining = { x: target.x, y: target.y, z: target.z, t: BLOCKS[target.type].hardness * 0.62 };
    return { name, ready: true };
  }

  if (name === 'tide') {
    game.mode = MODE.PLAY;
    game.time = 63.4;
    quarry(game.world, 'basalt', 20);
    quarry(game.world, 'loam', 9);
    game.lift = (game.startMass - game.world.totalMass) * 0.62;
    stand(game);
    game.tide = game.lift - 4.1;
    game.inv = { loam: 21, chalk: 4, pumice: 7, basalt: 6 };
    game.shards = 3;
    game.mined = 41;
    game.placed = 1;
    game.shake = 0.22;
    const target = aim(game);
    if (target) game.mining = { x: target.x, y: target.y, z: target.z, t: BLOCKS[target.type].hardness * 0.4 };
    return { name, ready: true };
  }

  if (name === 'ring') {
    game.mode = MODE.PLAY;
    game.time = 44.7;
    game.lift = 15.2;
    stand(game);
    game.tide = game.lift - 13;
    game.target = null;
    game.inv = { loam: 14, chalk: 9, pumice: 3, basalt: 5 };
    game.shards = 4;
    game.mined = 34;
    game.placed = 6;
    return { name, ready: true };
  }

  game.mode = MODE.TITLE;
  return { name: 'title', ready: true };
}
