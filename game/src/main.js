// Sunnypatch Garden: the game itself.
// One job: hold the state, connect the modules, and run the loop.
// The rules live in crops.js, season.js, garden.js and market.js; the
// drawing in render.js; the controls in input.js; the sounds in audio.js.
// This file only wires them together and advances the day.
import {
  VIEW_W, VIEW_H, POURS_PER_DAY, GARDENER, FAIR_TIERS, bedRect, clamp,
} from './config.js';
import { CROPS, CROP_ORDER, cropPrice } from './crops.js';
import {
  TOTAL_DAYS, seasonOf, seasonName, weatherOf, weatherLabel, describeDay,
  projectedHarvestDay,
} from './season.js';
import {
  newGarden, plantBed, waterBed, pickBed, clearBed, bedRipe, ripeCount,
  growthPreview, endNight, dawnRain,
} from './garden.js';
import {
  newMarket, addToBasket, sellBasket, buySeed, basketValue, fairResult,
} from './market.js';
import { SoundFX } from './audio.js';
import { createInput } from './input.js';
import { drawScene } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sfx = new SoundFX();

function newState() {
  const state = {
    ...newMarket(),
    beds: newGarden(),
    day: 1,
    poursLeft: POURS_PER_DAY,
    tool: 'can',
    seedSel: 'radish',
    cursor: 4,
    hoverBed: -1,
    phase: 'play',
    fair: null,
    help: false,
    muted: false,
    toast: null,
    fairWarned: false,
    particles: [],
    floaters: [],
    transition: null,
    pourAnim: null,
    shotHoldPour: false,
    shot: null,
    soldCounts: {},
    soldValues: {},
  };
  // The opening garden already demonstrates the game: one radish ripe,
  // one pea in flower, one sunflower young, and a rested rich bed.
  state.beds[0].crop = { type: 'radish', nights: 2, pickings: 0 };
  state.beds[0].moisture = 1;
  state.beds[4].crop = { type: 'pea', nights: 3, pickings: 0 };
  state.beds[4].moisture = 1;
  state.beds[8].crop = { type: 'sunflower', nights: 1, pickings: 0 };
  state.beds[8].moisture = 1;
  state.beds[1].rich = true;
  state.beds[1].emptyNights = 1;
  state.seeds = { radish: 3, pea: 2, sunflower: 2, squash: 1 };
  state.toast = { text: 'Welcome to Sunnypatch Garden — pick the ripe radish to begin!', until: Date.now() + 9000 };
  return state;
}

let S = newState();

function say(text, ms) {
  S.toast = { text, until: Date.now() + (ms || 5000) };
}

function bedCenter(index) {
  const r = bedRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

function spawnWater(index) {
  const c = bedCenter(index);
  for (let i = 0; i < 12; i++) {
    S.particles.push({
      x: c.x - 30 + Math.random() * 60,
      y: c.y - 50 + Math.random() * 20,
      vx: (Math.random() - 0.5) * 30,
      vy: 60 + Math.random() * 60,
      life: 0.5, maxLife: 0.5,
      size: 2.5 + Math.random() * 2.5,
      color: '#5b8fd6',
    });
  }
}

function spawnSparkles(index) {
  const c = bedCenter(index);
  for (let i = 0; i < 8; i++) {
    S.particles.push({
      x: c.x - 40 + Math.random() * 80,
      y: c.y - 40 + Math.random() * 60,
      vx: (Math.random() - 0.5) * 20,
      vy: -20 - Math.random() * 30,
      life: 0.9, maxLife: 0.9,
      size: 2 + Math.random() * 2,
      color: '#f2b705',
    });
  }
}

function spawnFloater(text, x, y, color) {
  S.floaters.push({ text, x, y, color: color || '#fff8e7', life: 1.4, maxLife: 1.4 });
}

function pickCrop(index) {
  const bed = S.beds[index];
  const result = pickBed(bed, seasonOf(S.day));
  if (!result.ok) {
    sfx.error();
    say(result.reason);
    return;
  }
  const crop = CROPS[result.cropId];
  addToBasket(S, result.cropId, result.value);
  S.fairWarned = false;
  const c = bedCenter(index);
  spawnFloater(`+${result.value}`, c.x, c.y - 50, '#f2b705');
  for (let i = 0; i < 6; i++) {
    S.particles.push({
      x: c.x, y: c.y - 20,
      vx: (Math.random() - 0.5) * 40, vy: -40 - Math.random() * 40,
      life: 0.7, maxLife: 0.7, size: 3, color: crop.bulb,
    });
  }
  sfx.pick();
  say(result.regrew
    ? `${crop.name} picked for ${result.value} coins — the vine grows back for a second picking.`
    : `${crop.name} picked for ${result.value} coins — sell it from the basket (B).`);
}

function actOnBed(index) {
  if (S.phase !== 'play' || S.transition || S.help) return;
  const bed = S.beds[index];
  if (bed.crop && bedRipe(bed)) {
    pickCrop(index);
    return;
  }
  if (S.tool === 'seed') {
    const crop = CROPS[S.seedSel];
    if ((S.seeds[S.seedSel] || 0) <= 0) {
      sfx.error();
      say(`No ${crop.name} seeds — buy some from the seed tray first.`);
      return;
    }
    const result = plantBed(bed, S.seedSel);
    if (!result.ok) {
      sfx.error();
      say(result.reason);
      return;
    }
    S.seeds[S.seedSel] -= 1;
    sfx.plant();
    // no floater here: the seedling itself plus the toast confirm the
    // planting, and a floating "planted" reads as stray text in a still
    say(`${crop.name} planted — keep its bed moist and it ripens ${describeDay(Math.min(TOTAL_DAYS, S.day + crop.nights))}.`);
    return;
  }
  if (S.tool === 'can') {
    if (S.poursLeft <= 0) {
      sfx.error();
      say('The can is empty for today — end the day to refill it.');
      return;
    }
    const result = waterBed(bed);
    if (!result.ok) {
      sfx.error();
      say(result.reason);
      return;
    }
    S.poursLeft -= 1;
    S.pourAnim = { at: Date.now(), bed: index };
    spawnWater(index);
    sfx.water();
    say(`Watered — ${S.poursLeft} pour${S.poursLeft === 1 ? '' : 's'} left today.`);
    return;
  }
  if (S.tool === 'hoe') {
    const result = clearBed(bed);
    if (!result.ok) {
      sfx.error();
      say(result.reason);
      return;
    }
    sfx.click();
    const c = bedCenter(index);
    spawnFloater('cleared', c.x, c.y - 40, '#fff8e7');
    say('Bed cleared — ready for something new.');
  }
}

function sellAll() {
  if (S.phase !== 'play' || S.transition || S.help) return;
  const value = basketValue(S);
  if (value <= 0) {
    sfx.error();
    say('The basket is empty — pick something ripe first.');
    return;
  }
  for (const id of CROP_ORDER) {
    const entry = S.basket[id];
    if (entry && entry.count > 0) {
      S.soldCounts[id] = (S.soldCounts[id] || 0) + entry.count;
      S.soldValues[id] = (S.soldValues[id] || 0) + entry.value;
    }
  }
  const earned = sellBasket(S);
  S.fairWarned = false;
  sfx.coin();
  let tierName = null;
  for (const t of FAIR_TIERS) if (S.soldTotal >= t.at) tierName = t.name;
  say(`Sold the basket for ${earned} coins — fair total now ${S.soldTotal} coins${tierName ? ` (${tierName})` : ' (Market Stall at 60)'}.`);
}

function closeFair() {
  const result = fairResult(S);
  result.soldCounts = S.soldCounts;
  result.soldValues = S.soldValues;
  result.unpickedRipe = ripeCount(S.beds);
  result.ribbonNames = [];
  if (result.ribbons.allCrops) result.ribbonNames.push('All four crops picked');
  if (result.ribbons.century) result.ribbonNames.push('100 coins earned');
  S.fair = result;
  S.phase = 'fair';
  sfx.fair();
}

function endDay() {
  if (S.phase !== 'play' || S.transition || S.help) return;
  const lastDay = S.day === TOTAL_DAYS;
  const ripe = ripeCount(S.beds);
  // On the last day, ripe crops left in the beds are lost when the fair
  // closes: warn once and wait for a confirming second press.
  if (lastDay && ripe > 0 && !S.fairWarned) {
    S.fairWarned = true;
    sfx.error();
    say(`${ripe} ripe crop${ripe === 1 ? '' : 's'} still in the beds — press End day again to close the fair without ${ripe === 1 ? 'it' : 'them'}, or pick and sell first.`);
    return;
  }
  if (ripe > 0) {
    say(`${ripe} ripe crop${ripe === 1 ? '' : 's'} waiting — they keep until you pick ${ripe === 1 ? 'it' : 'them'}.`);
  }
  S.transition = {
    t: 0,
    applied: false,
    grew: [],
    label: lastDay ? 'Closing the fair…' : 'Night falls over Sunnypatch…',
  };
  sfx.dayEnd();
}

function applyNight() {
  const grew = endNight(S.beds);
  S.transition.grew = grew;
  if (S.day === TOTAL_DAYS) {
    sellAllQuiet();
    closeFair();
    return;
  }
  S.day += 1;
  S.poursLeft = POURS_PER_DAY;
  const weather = weatherOf(S.day);
  if (weather === 'rain') {
    dawnRain(S.beds);
    say(`Day ${S.day} — rain at dawn watered every bed.`);
  } else {
    say(`Day ${S.day} — ${seasonName(S.day)} ${weatherLabel(weather).toLowerCase()} morning. ${growthPreview(S.beds).willGrow} crops growing.`);
  }
}

function sellAllQuiet() {
  for (const id of CROP_ORDER) {
    const entry = S.basket[id];
    if (entry && entry.count > 0) {
      S.soldCounts[id] = (S.soldCounts[id] || 0) + entry.count;
      S.soldValues[id] = (S.soldValues[id] || 0) + entry.value;
    }
  }
  sellBasket(S);
}

const handlers = {
  onPointer() {
    sfx.ensure();
  },
  overlayOpen() {
    if (S.phase === 'fair') return 'fair';
    if (S.help) return 'help';
    return null;
  },
  onBed(index) {
    actOnBed(index);
  },
  onSeed(type) {
    if (S.phase !== 'play' || S.transition) return;
    S.tool = 'seed';
    S.seedSel = type;
    sfx.click();
    const crop = CROPS[type];
    say((S.seeds[type] || 0) > 0
      ? `${crop.name} selected — click an empty bed to plant.`
      : `${crop.name} selected — none in stock, buy one from the seed tray.`);
  },
  onBuySeed(type) {
    if (S.phase !== 'play' || S.transition) return;
    const crop = CROPS[type];
    if (projectedHarvestDay(S.day, crop.nights) > TOTAL_DAYS) {
      sfx.error();
      say(`${crop.name} cannot ripen before the fair — no use buying it now.`);
      return;
    }
    const result = buySeed(S, type);
    if (!result.ok) {
      sfx.error();
      say(result.reason);
      return;
    }
    S.seeds[type] = (S.seeds[type] || 0) + 1;
    sfx.coin();
    say(`${CROPS[type].name} seed bought — ${S.coins} coins left.`);
  },
  onCan() {
    if (S.phase !== 'play' || S.transition) return;
    S.tool = 'can';
    sfx.click();
    say(`Watering can in hand — ${S.poursLeft} pours left today.`);
  },
  onHoe() {
    if (S.phase !== 'play' || S.transition) return;
    S.tool = 'hoe';
    sfx.click();
    say('Hoe in hand — click a planted bed to clear it.');
  },
  onEndDay() {
    endDay();
  },
  onSell() {
    sellAll();
  },
  onHelp() {
    S.help = !S.help;
    sfx.click();
  },
  onCloseHelp() {
    S.help = false;
  },
  onSound() {
    sfx.ensure();
    S.muted = sfx.toggleMute();
    say(S.muted ? 'Sound off.' : 'Sound on.');
  },
  onFairAgain() {
    S = newState();
    say('A fresh garden — Spring 1, three crops waiting, and the fair 14 days away.');
  },
};

const ui = createInput(canvas, handlers);

// Read-only handle for local play-testing (lets a test script inspect the
// live state without touching it): window.__game always returns the
// current state object.
Object.defineProperty(window, '__game', { get: () => S });

// Screenshot scenes: ?shot=cover|plant|harvest|fair stages the game.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) applyShot(S, shot);

// --- loop ------------------------------------------------------------------
let last = performance.now();
let frames = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  S.hoverBed = ui.hoverBed;
  S.cursor = ui.cursor;
  if (S.transition) {
    S.transition.t += dt / 0.9;
    if (!S.transition.applied && S.transition.t >= 0.5) {
      S.transition.applied = true;
      applyNight();
    }
    if (S.transition.t >= 1) {
      const grew = S.transition.grew || [];
      S.transition = null;
      for (const index of grew) spawnSparkles(index);
    }
  }
  for (const p of S.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  S.particles = S.particles.filter((p) => p.life > 0);
  for (const f of S.floaters) {
    f.y -= 28 * dt;
    f.life -= dt;
  }
  S.floaters = S.floaters.filter((f) => f.life > 0);
  drawScene(ctx, S, ui, Date.now());
  frames += 1;
  if (frames === 2) window.__shotReady = true;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
