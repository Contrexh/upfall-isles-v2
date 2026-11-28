// hud.js — the glass-and-gold readouts drawn over the canvas in DOM: the ascent counter, the tide
// ladder that shows how close the cloud sea is, the satchel, and the title, pause and ending screens.

import { BLOCKS, HOTBAR, RULES } from './config.js';
import { MODE } from './game.js';

const byId = (id) => document.getElementById(id);

function clock(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m + ':' + (s < 10 ? '0' + s : String(s));
}

export class Hud {
  constructor() {
    this.el = {
      hud: byId('hud'),
      hide: byId('hideHud'),
      alt: byId('altValue'),
      goal: byId('goalValue'),
      tide: byId('tideValue'),
      shards: byId('shardValue'),
      time: byId('timeValue'),
      ladderTide: byId('ladderTide'),
      ladderYou: byId('ladderYou'),
      ladderRing: byId('ladderRing'),
      hotbar: byId('hotbar'),
      hint: byId('hint'),
      toast: byId('toast'),
      title: byId('titleScreen'),
      end: byId('endScreen'),
      endKicker: byId('endKicker'),
      endTitle: byId('endTitle'),
      endText: byId('endText'),
      endStats: byId('endStats'),
      pause: byId('pauseScreen'),
      best: byId('bestValue'),
      soundBtn: byId('soundBtn'),
    };
    this.slots = [];
    this.toastTimer = 0;
    this.lastNotice = 0;
    this.buildHotbar();
  }

  buildHotbar() {
    this.el.hotbar.innerHTML = '';
    HOTBAR.forEach((type, index) => {
      const block = BLOCKS[type];
      const slot = document.createElement('button');
      slot.className = 'slot';
      slot.type = 'button';
      slot.dataset.type = type;
      slot.innerHTML =
        '<span class="key">' +
        (index + 1) +
        '</span>' +
        '<span class="swatch" style="--swatch:' +
        block.top +
        '"></span>' +
        '<span class="slot-text"><b>' +
        block.name +
        '</b><i>' +
        block.weight.toFixed(2) +
        ' t</i></span>' +
        '<span class="count">0</span>';
      slot.addEventListener('click', () => {
        if (this.onSelect) this.onSelect(index);
      });
      this.el.hotbar.appendChild(slot);
      this.slots.push({ root: slot, count: slot.querySelector('.count') });
    });
  }

  bind(handlers) {
    this.onSelect = handlers.onSelect;
    if (handlers.onMute) this.el.soundBtn.addEventListener('click', handlers.onMute);
  }

  setMode(mode, game) {
    const playing = mode === MODE.PLAY;
    this.el.title.classList.toggle('hidden', mode !== MODE.TITLE);
    this.el.pause.classList.toggle('hidden', mode !== MODE.PAUSED);
    this.el.end.classList.toggle('hidden', mode !== MODE.WIN && mode !== MODE.LOSE);
    this.el.hud.classList.toggle('is-dim', mode === MODE.TITLE);
    this.el.hint.classList.toggle('hidden', !playing);
    if (mode === MODE.TITLE && game) this.el.best.textContent = String(game.best);
  }

  toast(text, tone) {
    const el = this.el.toast;
    el.textContent = text;
    el.className = 'toast show tone-' + (tone || 'plain');
    this.toastTimer = 2.6;
  }

  update(game, dt) {
    const altitude = game.altitude;
    this.el.alt.textContent = String(Math.max(0, Math.round(altitude)));
    this.el.goal.textContent = 'ring at ' + RULES.ringAlt;
    this.el.tide.textContent = 'tide at ' + Math.round(game.tide);
    this.el.shards.textContent = String(game.shards);
    this.el.time.textContent = clock(game.time);

    const lo = RULES.seaStart - 3;
    const hi = RULES.ringAlt + 3;
    const place = (value) => Math.max(0, Math.min(1, (value - lo) / (hi - lo))) * 100;
    this.el.ladderYou.style.bottom = place(altitude) + '%';
    this.el.ladderRing.style.bottom = place(RULES.ringAlt) + '%';
    this.el.ladderTide.style.height = place(game.tide) + '%';

    const danger = game.tidePressure < RULES.warnGap;
    this.el.hud.classList.toggle('is-danger', danger && game.mode === MODE.PLAY);
    this.el.ladderTide.classList.toggle('is-close', danger);

    HOTBAR.forEach((type, index) => {
      const slot = this.slots[index];
      if (!slot) return;
      slot.count.textContent = '×' + (game.inv[type] || 0);
      slot.root.classList.toggle('is-selected', game.selected === index);
      slot.root.classList.toggle('is-empty', !(game.inv[type] > 0));
    });

    if (game.notice && game.notice.id !== this.lastNotice) {
      this.lastNotice = game.notice.id;
      this.toast(game.notice.text, game.notice.tone);
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.el.toast.classList.remove('show');
    }
  }

  showEnd(game) {
    const stats = game.stats;
    const tide = game.endReason === 'tide';
    if (game.mode === MODE.WIN) {
      this.el.endKicker.textContent = 'the lantern ring takes the weight of your isle';
      this.el.endTitle.textContent = 'ASCENDED';
      this.el.endText.textContent =
        'You lightened the world until it rose into the ring. ' + (tide ? '' : 'Somewhere below, the cloud sea keeps climbing without you.');
    } else if (tide) {
      this.el.endKicker.textContent = 'the cloud sea reached the keel';
      this.el.endTitle.textContent = 'SWALLOWED';
      this.el.endText.textContent = 'Every block you kept aboard pulled the isle under. Mine the heavy stone, and keep the tide behind you.';
    } else {
      this.el.endKicker.textContent = 'you stepped off the isle';
      this.el.endTitle.textContent = 'LOST TO THE VOID';
      this.el.endText.textContent = 'The rim is a long way down. Keep to the stone, or stack a bridge before you walk.';
    }
    const rows = [
      ['ascent', stats.ascent + ' fathoms'],
      ['emberglass', String(stats.shards)],
      ['blocks mined', String(stats.mined)],
      ['blocks placed', String(stats.placed)],
      ['time aloft', clock(stats.time)],
      ['best ascent', String(stats.best)],
    ];
    this.el.endStats.innerHTML = rows
      .map((row) => '<div class="end-stat"><span>' + row[0] + '</span><b>' + row[1] + '</b></div>')
      .join('');
  }
}
