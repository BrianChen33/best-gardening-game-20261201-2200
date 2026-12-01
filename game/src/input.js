// Sunnypatch Garden: controls.
// One job: turn mouse and keyboard into game actions.
// Mouse: click a seed card or the can, then click a bed. Clicking ripe
// produce always picks it, even with the can equipped. Keyboard: WASD or
// arrows move the gardener's bed cursor, 1-4 pick a seed, 5 the can,
// 6 the hoe, Space acts on the cursor bed, E ends the day, S sells the
// basket, H opens help, M mutes, R starts again after the fair.
import {
  GARDEN, TOOL_CAN, TOOL_HOE, END_DAY_BUTTON, SELL_BUTTON,
  HELP_ROW, SOUND_ROW, FAIR_AGAIN_BUTTON, HELP_CLOSE, HELP_PANEL,
  seedCardRect, buyPillRect, bedRect, clamp,
} from './config.js';
import { CROP_ORDER } from './crops.js';

function inside(p, r) {
  return p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
}

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

export function bedAtPoint(p) {
  for (let i = 0; i < 9; i++) {
    if (inside(p, bedRect(i))) return i;
  }
  return -1;
}

export function createInput(canvas, handlers) {
  const ui = { hoverBed: -1, hover: null, cursor: 4 };

  function onMove(event) {
    const p = canvasPoint(canvas, event);
    ui.hoverBed = bedAtPoint(p);
    ui.hover = p;
  }

  function onClick(event) {
    const p = canvasPoint(canvas, event);
    handlers.onPointer();
    if (handlers.overlayOpen && handlers.overlayOpen() === 'fair') {
      if (inside(p, FAIR_AGAIN_BUTTON)) handlers.onFairAgain();
      return;
    }
    if (handlers.overlayOpen && handlers.overlayOpen() === 'help') {
      if (inside(p, HELP_CLOSE) || !inside(p, HELP_PANEL)) handlers.onCloseHelp();
      return;
    }
    if (inside(p, END_DAY_BUTTON)) { handlers.onEndDay(); return; }
    if (inside(p, SELL_BUTTON)) { handlers.onSell(); return; }
    if (inside(p, TOOL_CAN)) { handlers.onCan(); return; }
    if (inside(p, TOOL_HOE)) { handlers.onHoe(); return; }
    if (inside(p, HELP_ROW)) { handlers.onHelp(); return; }
    if (inside(p, SOUND_ROW)) { handlers.onSound(); return; }
    for (let i = 0; i < CROP_ORDER.length; i++) {
      if (inside(p, buyPillRect(i))) { handlers.onBuySeed(CROP_ORDER[i]); return; }
      if (inside(p, seedCardRect(i))) { handlers.onSeed(CROP_ORDER[i]); return; }
    }
    const bed = bedAtPoint(p);
    if (bed >= 0) {
      ui.cursor = bed;
      handlers.onBed(bed);
    }
  }

  function onKey(event) {
    handlers.onPointer();
    const k = event.key.toLowerCase();
    // Holding a key must not repeat an action: movement keys may repeat,
    // but End day, act, sell, buy and tool keys fire once per press.
    const movement = ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'w', 'a', 's', 'd'];
    if (event.repeat && !movement.includes(k)) return;
    if (k === ' ' || k === 'enter') event.preventDefault();
    if (k === 'm') { handlers.onSound(); return; }
    if (k === 'h') { handlers.onHelp(); return; }
    if (handlers.overlayOpen && handlers.overlayOpen() === 'fair') {
      if (k === 'r' || k === 'enter') handlers.onFairAgain();
      return;
    }
    if (handlers.overlayOpen && handlers.overlayOpen() === 'help') {
      if (k === 'escape' || k === 'h' || k === 'enter') handlers.onCloseHelp();
      return;
    }
    if (k >= '1' && k <= '4') { handlers.onSeed(CROP_ORDER[Number(k) - 1]); return; }
    if (k === '5') { handlers.onCan(); return; }
    if (k === '6') { handlers.onHoe(); return; }
    if (k === 'e') { handlers.onEndDay(); return; }
    if (k === 'b') { handlers.onSell(); return; }
    const col = ui.cursor % GARDEN.cols;
    const row = Math.floor(ui.cursor / GARDEN.cols);
    let next = ui.cursor;
    if (k === 'arrowleft' || k === 'a') next = row * GARDEN.cols + Math.max(0, col - 1);
    else if (k === 'arrowright' || k === 'd') next = row * GARDEN.cols + Math.min(GARDEN.cols - 1, col + 1);
    else if (k === 'arrowup' || k === 'w') next = Math.max(0, row - 1) * GARDEN.cols + col;
    else if (k === 'arrowdown' || k === 's') next = Math.min(GARDEN.rows - 1, row + 1) * GARDEN.cols + col;
    else if (k === ' ' || k === 'enter') { handlers.onBed(ui.cursor); return; }
    else return;
    ui.cursor = clamp(next, 0, 8);
    event.preventDefault();
  }

  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onClick);
  window.addEventListener('keydown', onKey);
  return ui;
}
