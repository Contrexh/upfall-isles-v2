// main.js — boots the game: builds the canvas renderer, the HUD and the input, then runs the loop
// that turns the mouse and keys into a target block and an intent. It also handles the title, the
// pause, the two endings, and the ?shot= scenes the screenshots are taken from.

import { BLOCKS, HOTBAR, WORLD } from './config.js';
import { Game, MODE } from './game.js';
import { Hud } from './hud.js';
import { Input } from './input.js';
import { pickBlock } from './iso.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { Sound } from './sound.js';

const canvas = document.getElementById('scene');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 1) || 1;

const sound = new Sound();
const game = new Game(seed, sound);
const hud = new Hud();
const renderer = createRenderer(canvas);
const input = new Input(canvas);
const camera = renderer.camera;

let prevMode = null;

function resize() {
  renderer.resize();
  if (shotName) drawOnce();
}

function playable() {
  return game.mode === MODE.PLAY;
}

function begin() {
  sound.boot();
  game.begin();
  hud.setMode(game.mode, game);
}

function restart() {
  sound.boot();
  game.reset(seed);
  game.begin();
  hud.setMode(game.mode, game);
}

function togglePause() {
  if (game.mode === MODE.PLAY) {
    game.mode = MODE.PAUSED;
    hud.setMode(game.mode, game);
  } else if (game.mode === MODE.PAUSED) {
    game.mode = MODE.PLAY;
    hud.setMode(game.mode, game);
  }
}

function toggleMute() {
  sound.boot();
  const muted = sound.toggle();
  hud.el.soundBtn.classList.toggle('is-muted', muted);
  hud.el.soundBtn.textContent = muted ? '♪̸' : '♪';
}

function handleKeys() {
  if (input.pressed('KeyM')) toggleMute();
  if (input.pressed('Escape')) togglePause();

  if (input.pressed('Space') || input.pressed('Enter')) {
    if (game.mode === MODE.TITLE) begin();
    else if (game.mode === MODE.WIN || game.mode === MODE.LOSE) restart();
  }
  if (input.pressed('KeyR') && game.mode !== MODE.TITLE) restart();

  for (let i = 0; i < HOTBAR.length; i += 1) {
    if (input.pressed('Digit' + (i + 1)) || input.pressed('Numpad' + (i + 1))) game.select(i);
  }
}

function drawOnce() {
  hud.update(game, 0);
  hud.setMode(game.mode, game);
  renderer.draw(game);
}

function loadShot(name) {
  stageShot(name, game);
  hud.setMode(game.mode, game);
  hud.update(game, 0);
  renderer.resize();
  renderer.draw(game);
  window.__shotReady = true;
  if (game.mode === MODE.WIN || game.mode === MODE.LOSE) hud.showEnd(game);
}

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - frame.last) / 1000));
  frame.last = now;

  handleKeys();

  const dir = input.direction();
  let target = null;
  if (playable() && input.mouse.inside) {
    target = pickBlock(camera, game.world.drawOrder(), input.mouse.x, input.mouse.y, game.lift);
  }
  game.target = target;

  if (playable()) {
    game.update(dt, {
      dirX: dir.x,
      dirZ: dir.z,
      mining: input.mouse.down,
    });
    if (input.rightPressed) game.place(game.selectedType);
  } else {
    game.update(dt, {});
  }

  if (game.mode !== prevMode) {
    prevMode = game.mode;
    hud.setMode(game.mode, game);
    if (game.mode === MODE.WIN || game.mode === MODE.LOSE) hud.showEnd(game);
  }

  hud.update(game, dt);
  renderer.draw(game);
  input.endFrame();
  window.requestAnimationFrame(frame);
}
frame.last = 0;

hud.bind({
  onSelect: (index) => game.select(index),
  onMute: toggleMute,
});

document.getElementById('startBtn').addEventListener('click', begin);
document.getElementById('againBtn').addEventListener('click', restart);
document.getElementById('resumeBtn').addEventListener('click', togglePause);

window.addEventListener('resize', resize);
window.addEventListener('blur', () => {
  if (game.mode === MODE.PLAY) togglePause();
});

window.__game = game;
window.__view = { camera, renderer };

renderer.resize();
hud.setMode(game.mode, game);
hud.update(game, 0);

if (shotName) {
  loadShot(shotName);
} else {
  canvas.addEventListener('pointerdown', () => {
    sound.boot();
    if (game.mode === MODE.TITLE) begin();
  });
  window.requestAnimationFrame(frame);
}

// A small convenience for anyone holding a controller-style keyboard: expose the guide text.
window.__controls = {
  mine: 'hold the left mouse button on a block',
  stack: 'right-click a block to set one on top of it',
  keys: ['WASD / arrows', '1-4 satchel', 'M mute', 'R restart', 'Esc pause'],
  blocks: Object.keys(BLOCKS).filter((key) => key !== 'keel'),
  world: WORLD,
};
