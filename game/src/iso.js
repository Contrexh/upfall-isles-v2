// iso.js — the isometric projection, shared by the renderer and the mouse picker so that what the
// keeper clicks is exactly what the keeper sees.
//
// A block at grid (x, y, z) sits with its top face at altitude y+1. screenX runs along +x to the
// right and +z to the left; screenY grows with x+z (nearer the viewer) and shrinks with altitude,
// so the camera looks down the (1,1,1) diagonal.

import { VIEW } from './config.js';

export function makeCamera(width, height) {
  return {
    cx: Math.round(width * 0.5),
    cy: Math.round(height * 0.47),
    width,
    height,
  };
}

export function screenX(cam, x, z) {
  return cam.cx + (x - z) * (VIEW.tileW * 0.5);
}

export function screenY(cam, x, y, z) {
  return cam.cy + (x + z) * (VIEW.tileH * 0.5) - y * VIEW.blockH;
}

/** The three visible faces of a cube as flat [x0,y0,x1,y1,...] quads. `y` is the cube's base altitude. */
export function blockFaces(cam, x, y, z) {
  const top = [
    screenX(cam, x, z), screenY(cam, x, y + 1, z),
    screenX(cam, x + 1, z), screenY(cam, x + 1, y + 1, z),
    screenX(cam, x + 1, z + 1), screenY(cam, x + 1, y + 1, z + 1),
    screenX(cam, x, z + 1), screenY(cam, x, y + 1, z + 1),
  ];
  const right = [
    screenX(cam, x + 1, z), screenY(cam, x + 1, y, z),
    screenX(cam, x + 1, z), screenY(cam, x + 1, y + 1, z),
    screenX(cam, x + 1, z + 1), screenY(cam, x + 1, y + 1, z + 1),
    screenX(cam, x + 1, z + 1), screenY(cam, x + 1, y, z + 1),
  ];
  const left = [
    screenX(cam, x, z + 1), screenY(cam, x, y, z + 1),
    screenX(cam, x + 1, z + 1), screenY(cam, x + 1, y, z + 1),
    screenX(cam, x + 1, z + 1), screenY(cam, x + 1, y + 1, z + 1),
    screenX(cam, x, z + 1), screenY(cam, x, y + 1, z + 1),
  ];
  return { top, right, left };
}

export function pointInQuad(px, py, q) {
  let inside = false;
  for (let i = 0, j = 6; i < 8; j = i, i += 2) {
    const xi = q[i];
    const yi = q[i + 1];
    const xj = q[j];
    const yj = q[j + 1];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * The block under a screen point, front-most first. `order` is World#drawOrder() (sorted far to
 * near) and `lift` is the isle's current altitude, which the renderer applies as a translation.
 */
export function pickBlock(cam, order, px, py, lift) {
  const reachPad = 2;
  for (let i = order.length - 1; i >= 0; i -= 1) {
    const b = order[i];
    const y = b.y + lift;
    const cx = screenX(cam, b.x + 0.5, b.z + 0.5);
    const cy = screenY(cam, b.x + 0.5, y, b.z + 0.5);
    if (px < cx - VIEW.tileW - reachPad || px > cx + VIEW.tileW + reachPad) continue;
    if (py < cy - VIEW.blockH * 2 - reachPad || py > cy + VIEW.tileH * 2 + reachPad) continue;
    const faces = blockFaces(cam, b.x, y, b.z);
    if (b.top && pointInQuad(px, py, faces.top)) return b;
    if (b.px && pointInQuad(px, py, faces.right)) return b;
    if (b.pz && pointInQuad(px, py, faces.left)) return b;
  }
  return null;
}
