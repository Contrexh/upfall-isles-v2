// render.js — the whole look of the isle with canvas 2D and no images: a dusk sky, a cloud sea that
// climbs, the voxel isle drawn far-to-near, the keeper with a lantern, and the Lantern Ring above.
// Block faces are flat-filled with a per-block shade nudge, so the stone reads as stone without any
// texture files.

import { BLOCKS, PALETTE, RULES, VIEW } from './config.js';
import { blockFaces, makeCamera, screenX, screenY } from './iso.js';
import { hash2, makeRng } from './rng.js';

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

function shadeHex(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(Math.round(((n >> 16) & 255) * factor), 0, 255);
  const g = clamp(Math.round(((n >> 8) & 255) * factor), 0, 255);
  const b = clamp(Math.round((n & 255) * factor), 0, 255);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const camera = makeCamera(1280, 800);

  let width = 1280;
  let height = 800;
  let dpr = 1;
  let skyGrad = null;

  const stars = [];
  const puffs = [];
  const drifting = [];
  const colorCache = new Map();

  function faceColor(type, face, q) {
    const key = type + '|' + face + '|' + q;
    let value = colorCache.get(key);
    if (!value) {
      const block = BLOCKS[type] || BLOCKS.loam;
      const base = face === 'top' ? block.top : face === 'right' ? block.left : block.right;
      value = shadeHex(base, 0.9 + q * 0.025);
      colorCache.set(key, value);
    }
    return value;
  }

  function buildScenery() {
    stars.length = 0;
    puffs.length = 0;
    drifting.length = 0;
    const rng = makeRng(90210);
    for (let i = 0; i < 130; i += 1) {
      stars.push({
        x: rng(),
        y: rng() * 0.72,
        r: 0.5 + rng() * 1.5,
        phase: rng() * TAU,
        warm: rng() > 0.72,
      });
    }
    for (let i = 0; i < 30; i += 1) {
      puffs.push({
        x: rng() * 1.3 - 0.15,
        y: rng(),
        r: 0.05 + rng() * 0.13,
        speed: 0.004 + rng() * 0.012,
        alpha: 0.16 + rng() * 0.3,
        warm: rng() > 0.5,
      });
    }
    for (let i = 0; i < 7; i += 1) {
      drifting.push({
        x: rng() * 1.1 - 0.05,
        y: 0.12 + rng() * 0.4,
        size: 0.5 + rng() * 1.1,
        speed: 0.006 + rng() * 0.014,
        phase: rng() * TAU,
      });
    }
  }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    camera.width = width;
    camera.height = height;
    camera.cx = Math.round(width * 0.5);
    camera.cy = Math.round(height * 0.47);
    skyGrad = null;
    buildScenery();
  }

  function drawSky(time) {
    if (!skyGrad) {
      skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, PALETTE.skyTop);
      skyGrad.addColorStop(0.34, PALETTE.skyMid);
      skyGrad.addColorStop(0.62, PALETTE.skyLow);
      skyGrad.addColorStop(0.86, PALETTE.horizon);
      skyGrad.addColorStop(1, '#3a2547');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    for (let i = 0; i < stars.length; i += 1) {
      const star = stars[i];
      const alpha = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(time * 0.8 + star.phase));
      ctx.fillStyle = star.warm ? 'rgba(255,226,178,' + alpha + ')' : 'rgba(214,226,255,' + alpha + ')';
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height, star.r, 0, TAU);
      ctx.fill();
    }

    const halo = ctx.createRadialGradient(width * 0.72, height * 0.52, 0, width * 0.72, height * 0.52, height * 0.55);
    halo.addColorStop(0, 'rgba(255,186,124,0.26)');
    halo.addColorStop(0.5, 'rgba(214,120,120,0.08)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);
  }

  function tideLine(tide) {
    return camera.cy + 16 * VIEW.tileH * 0.5 - tide * VIEW.blockH;
  }

  function drawDistantRocks(time) {
    for (let i = 0; i < drifting.length; i += 1) {
      const rock = drifting[i];
      const x = ((rock.x + time * rock.speed) % 1.15) * width;
      const y = rock.y * height + Math.sin(time * 0.5 + rock.phase) * 7;
      const s = rock.size * 9;
      ctx.fillStyle = 'rgba(52,42,80,0.75)';
      ctx.beginPath();
      ctx.moveTo(x, y - s * 0.5);
      ctx.lineTo(x + s, y);
      ctx.lineTo(x, y + s * 0.55);
      ctx.lineTo(x - s, y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(120,98,150,0.35)';
      ctx.beginPath();
      ctx.moveTo(x, y - s * 0.5);
      ctx.lineTo(x + s, y);
      ctx.lineTo(x - s, y);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawCloudSea(tide, time) {
    const line = tideLine(tide);
    const top = clamp(line, -height, height + 40);

    const body = ctx.createLinearGradient(0, top - 30, 0, height + 20);
    body.addColorStop(0, 'rgba(255,196,138,0.0)');
    body.addColorStop(0.1, 'rgba(240,160,124,0.42)');
    body.addColorStop(0.32, 'rgba(120,92,164,0.82)');
    body.addColorStop(0.7, 'rgba(56,42,96,0.94)');
    body.addColorStop(1, PALETTE.seaDeep);
    ctx.fillStyle = body;
    ctx.fillRect(0, top - 30, width, height - top + 50);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, top - 30, width, height - top + 50);
    ctx.clip();
    for (let i = 0; i < puffs.length; i += 1) {
      const puff = puffs[i];
      const px = ((puff.x + time * puff.speed) % 1.3) * width;
      const py = top + 18 + puff.y * (height - top + 40);
      const radius = puff.r * Math.max(width, 900);
      const glow = ctx.createRadialGradient(px, py, 0, px, py, radius);
      const tint = puff.warm ? '255,222,184' : '198,196,240';
      glow.addColorStop(0, 'rgba(' + tint + ',' + puff.alpha + ')');
      glow.addColorStop(0.55, 'rgba(' + tint + ',' + puff.alpha * 0.35 + ')');
      glow.addColorStop(1, 'rgba(' + tint + ',0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // the crest: a bright wavy edge where the cloud sea meets the sky
    ctx.strokeStyle = 'rgba(255,214,166,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = -20; x <= width + 20; x += 14) {
      const y = top + Math.sin(x * 0.013 + time * 1.1) * 5 + Math.sin(x * 0.031 - time * 0.7) * 3;
      if (x < 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,246,214,0.28)';
    ctx.lineWidth = 6;
    ctx.stroke();
  }

  function drawRing(time) {
    const cx = screenX(camera, 7.5, 7.5);
    const cy = screenY(camera, 7.5, RULES.ringAlt, 7.5);
    const a = 2.6 * VIEW.tileW * 0.5 * Math.SQRT2;
    const b = 2.6 * VIEW.tileH * 0.5 * Math.SQRT2;

    const beam = ctx.createLinearGradient(cx, cy, cx, cy + 320);
    beam.addColorStop(0, 'rgba(255,224,160,0.20)');
    beam.addColorStop(1, 'rgba(255,224,160,0)');
    ctx.fillStyle = beam;
    ctx.fillRect(cx - a * 0.75, cy, a * 1.5, 320);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, a * 1.35);
    glow.addColorStop(0, 'rgba(255,236,190,0.5)');
    glow.addColorStop(0.4, 'rgba(255,196,120,0.22)');
    glow.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(cx, cy, a * 1.35, b * 1.9, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(255,226,166,0.92)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, cy, a, b, 0, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,246,214,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, a * 1.14, b * 1.14, 0, 0, TAU);
    ctx.stroke();

    const spin = time * 0.7;
    for (let i = 0; i < 6; i += 1) {
      const angle = spin + (i / 6) * TAU;
      const px = cx + Math.cos(angle) * a;
      const py = cy + Math.sin(angle) * b;
      ctx.fillStyle = 'rgba(255,240,200,0.85)';
      ctx.beginPath();
      ctx.arc(px, py, i % 2 === 0 ? 2.6 : 1.6, 0, TAU);
      ctx.fill();
    }

    // the lantern hanging at the ring's heart
    const bob = Math.sin(time * 1.6) * 3;
    const ly = cy + 26 + bob;
    ctx.strokeStyle = 'rgba(255,214,150,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, ly - 12);
    ctx.stroke();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const lamp = ctx.createRadialGradient(cx, ly, 0, cx, ly, 42);
    lamp.addColorStop(0, 'rgba(255,252,232,0.95)');
    lamp.addColorStop(0.22, 'rgba(255,214,132,0.62)');
    lamp.addColorStop(1, 'rgba(255,180,90,0)');
    ctx.fillStyle = lamp;
    ctx.beginPath();
    ctx.arc(cx, ly, 42, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = PALETTE.ringCore;
    ctx.beginPath();
    ctx.moveTo(cx, ly - 11);
    ctx.lineTo(cx + 8, ly);
    ctx.lineTo(cx, ly + 11);
    ctx.lineTo(cx - 8, ly);
    ctx.closePath();
    ctx.fill();
  }

  function drawIsland(game) {
    const world = game.world;
    const order = world.drawOrder();
    const player = game.player;
    const playerDepth = player.x + player.z + player.y + game.lift;
    let playerDrawn = false;

    for (let i = 0; i < order.length; i += 1) {
      const entry = order[i];
      if (!playerDrawn && player.alive && entry.depth + game.lift >= playerDepth) {
        drawKeeper(game);
        playerDrawn = true;
      }
      drawBlock(entry, game.time);
    }
    if (!playerDrawn && player.alive) drawKeeper(game);
  }

  function drawBlock(entry, time) {
    const block = BLOCKS[entry.type];
    if (!block) return;
    const faces = blockFaces(camera, entry.x, entry.y, entry.z);
    const q = Math.floor(hash2(entry.x, entry.z, 991) * 8);

    if (entry.pz) {
      ctx.fillStyle = faceColor(entry.type, 'left', q);
      ctx.beginPath();
      ctx.moveTo(faces.left[0], faces.left[1]);
      ctx.lineTo(faces.left[2], faces.left[3]);
      ctx.lineTo(faces.left[4], faces.left[5]);
      ctx.lineTo(faces.left[6], faces.left[7]);
      ctx.closePath();
      ctx.fill();
    }
    if (entry.px) {
      ctx.fillStyle = faceColor(entry.type, 'right', q);
      ctx.beginPath();
      ctx.moveTo(faces.right[0], faces.right[1]);
      ctx.lineTo(faces.right[2], faces.right[3]);
      ctx.lineTo(faces.right[4], faces.right[5]);
      ctx.lineTo(faces.right[6], faces.right[7]);
      ctx.closePath();
      ctx.fill();
    }
    if (entry.top) {
      ctx.fillStyle = faceColor(entry.type, 'top', q);
      ctx.beginPath();
      ctx.moveTo(faces.top[0], faces.top[1]);
      ctx.lineTo(faces.top[2], faces.top[3]);
      ctx.lineTo(faces.top[4], faces.top[5]);
      ctx.lineTo(faces.top[6], faces.top[7]);
      ctx.closePath();
      ctx.fill();

      if (entry.type === 'pumice') {
        ctx.fillStyle = 'rgba(120,104,88,0.30)';
        const mx = (faces.top[0] + faces.top[4]) / 2;
        const my = (faces.top[1] + faces.top[5]) / 2;
        ctx.beginPath();
        ctx.arc(mx - 4, my + 1, 1.6, 0, TAU);
        ctx.arc(mx + 5, my - 2, 1.2, 0, TAU);
        ctx.fill();
      }
      if (block.glow) {
        const mx = (faces.top[0] + faces.top[4]) / 2;
        const my = (faces.top[1] + faces.top[5]) / 2;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const pulse = 0.5 + 0.5 * Math.sin(time * 2.4 + entry.x + entry.z);
        const glow = ctx.createRadialGradient(mx, my, 0, mx, my, 34);
        glow.addColorStop(0, 'rgba(150,255,232,' + (0.3 + pulse * 0.22) + ')');
        glow.addColorStop(1, 'rgba(80,220,200,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(mx, my, 34, 0, TAU);
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = 'rgba(224,255,246,0.9)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(mx, my - 4);
        ctx.lineTo(mx + 3.4, my);
        ctx.lineTo(mx, my + 4);
        ctx.lineTo(mx - 3.4, my);
        ctx.closePath();
        ctx.stroke();
      }
    }
  }

  function drawKeeper(game) {
    const player = game.player;
    const fx = screenX(camera, player.x, player.z);
    const fy = screenY(camera, player.x, player.y, player.z) + Math.sin(game.time * 1.8) * 0.6;
    const swing = player.moving ? Math.sin(player.walkPhase) * 3.4 : 0;
    const face = player.facing;

    ctx.save();
    ctx.fillStyle = 'rgba(10,8,22,0.32)';
    ctx.beginPath();
    ctx.ellipse(fx, fy, 10, 5, 0, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = '#171232';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';

    // legs
    ctx.strokeStyle = '#2a2050';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(fx - 2.6, fy - 12);
    ctx.lineTo(fx - 3.4 + swing, fy);
    ctx.moveTo(fx + 2.6, fy - 12);
    ctx.lineTo(fx + 3.4 - swing, fy);
    ctx.stroke();

    // cloak
    const hemY = fy - 9;
    const shoulderY = fy - 27;
    ctx.fillStyle = '#2f6b62';
    ctx.strokeStyle = '#16302f';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(fx - 8.5, shoulderY + 2);
    ctx.quadraticCurveTo(fx - 10.5, hemY - 4, fx - 7.4, hemY);
    ctx.lineTo(fx + 7.4, hemY);
    ctx.quadraticCurveTo(fx + 10.5, hemY - 4, fx + 8.5, shoulderY + 2);
    ctx.quadraticCurveTo(fx, shoulderY - 4, fx - 8.5, shoulderY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#3d8a7d';
    ctx.beginPath();
    ctx.moveTo(fx - 6, shoulderY + 3);
    ctx.lineTo(fx, shoulderY + 12);
    ctx.lineTo(fx - 7.5, hemY - 2);
    ctx.closePath();
    ctx.fill();

    // head and hood
    ctx.fillStyle = '#f0d6b0';
    ctx.beginPath();
    ctx.arc(fx, shoulderY - 6, 6.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#25534d';
    ctx.beginPath();
    ctx.arc(fx, shoulderY - 7.5, 7.1, Math.PI * 0.98, Math.PI * 2.02);
    ctx.fill();
    ctx.fillStyle = '#1b3b38';
    ctx.fillRect(fx - 7.1, shoulderY - 7.2, 14.2, 2.6);
    ctx.fillStyle = '#2b1f3a';
    ctx.beginPath();
    ctx.arc(fx - 2.1, shoulderY - 4.4, 1.1, 0, TAU);
    ctx.arc(fx + 2.1, shoulderY - 4.4, 1.1, 0, TAU);
    ctx.fill();

    // lantern
    const lx = fx + face * 9;
    const ly = fy - 18 + Math.sin(game.time * 2.2) * 1.2;
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 9);
    ctx.lineTo(lx, ly - 5);
    ctx.stroke();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, 22);
    glow.addColorStop(0, 'rgba(255,238,196,0.8)');
    glow.addColorStop(0.35, 'rgba(255,196,120,0.34)');
    glow.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 22, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(lx - 2.4, ly - 4, 4.8, 6);
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 1;
    ctx.strokeRect(lx - 2.4, ly - 4, 4.8, 6);
    ctx.restore();
  }

  function drawTarget(game) {
    const target = game.target;
    if (!target) return;
    const inReach = game.inReach(target);
    const y = target.y + game.lift;
    const faces = blockFaces(camera, target.x, y, target.z);
    const pulse = 0.55 + 0.45 * Math.sin(game.time * 6);

    ctx.save();
    ctx.lineWidth = inReach ? 2 : 1.4;
    ctx.strokeStyle = inReach ? 'rgba(255,226,160,' + (0.55 + pulse * 0.4) + ')' : 'rgba(255,120,120,0.55)';
    ctx.beginPath();
    ctx.moveTo(faces.top[0], faces.top[1]);
    ctx.lineTo(faces.top[2], faces.top[3]);
    ctx.lineTo(faces.top[4], faces.top[5]);
    ctx.lineTo(faces.top[6], faces.top[7]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    if (game.mining && game.mining.x === target.x && game.mining.y === target.y && game.mining.z === target.z) {
      const type = target.type;
      const hardness = BLOCKS[type] ? BLOCKS[type].hardness : 1;
      const progress = clamp(game.mining.t / hardness, 0, 1);
      const mx = (faces.top[0] + faces.top[4]) / 2;
      const my = (faces.top[1] + faces.top[5]) / 2 - VIEW.blockH * 0.9;
      ctx.strokeStyle = 'rgba(20,14,34,0.55)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(mx, my, 9, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = '#ffd98a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(mx, my, 9, -Math.PI / 2, -Math.PI / 2 + TAU * progress);
      ctx.stroke();
    }
  }

  function drawParticles(items, lift) {
    for (let i = 0; i < items.length; i += 1) {
      const p = items[i];
      const px = screenX(camera, p.x, p.z);
      const py = screenY(camera, p.x, p.y + lift, p.z);
      const alpha = clamp(p.life / p.max, 0, 1);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(px - p.size / 2, py - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function draw(game) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const shake = game.shake > 0 ? game.shake : 0;
    const sx = shake ? (Math.random() * 2 - 1) * shake * 6 : 0;
    const sy = shake ? (Math.random() * 2 - 1) * shake * 6 : 0;

    drawSky(game.time);
    drawDistantRocks(game.time);
    drawCloudSea(game.tide, game.time);
    drawParticles(game.fx.items, game.lift);

    ctx.save();
    ctx.translate(sx, sy - game.lift * VIEW.blockH + Math.sin(game.time * 1.4) * 1.1);
    drawIsland(game);
    ctx.restore();

    ctx.save();
    ctx.translate(sx, sy);
    drawRing(game.time);
    drawTarget(game);
    ctx.restore();
  }

  return { camera, resize, draw };
}
