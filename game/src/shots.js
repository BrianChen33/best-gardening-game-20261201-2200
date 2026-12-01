// Sunnypatch Garden: screenshot scenes.
// One job: stage the game for its four screenshots, deterministically.
// Each scene is the game's own state, set through the same fields play
// uses — no special rendering path, so every screenshot is a real render
// of the game. ?shot=cover|plant|harvest|fair picks one; ?seed= is ignored
// by the fixed weather sequence, which is already deterministic.
import { CROP_ORDER } from './crops.js';

function setBed(S, index, type, nights, moisture, rich, pickings) {
  S.beds[index] = {
    crop: type ? { type, nights, pickings: pickings || 0 } : null,
    moisture,
    rich: !!rich,
    emptyNights: rich ? 1 : 0,
  };
}

function setSeeds(S, radish, pea, sunflower, squash) {
  S.seeds = { radish, pea, sunflower, squash };
}

function setBasket(S, entries) {
  S.basket = {};
  for (const [id, count, value] of entries) S.basket[id] = { count, value };
}

// The cover: the complete garden. Mixed stages everywhere, the blue can
// in hand mid-pour, seed and harvest trays stocked, calendar on screen.
function shotCover(S) {
  S.day = 6;
  S.coins = 34;
  S.soldTotal = 12;
  S.earnedTotal = 12;
  setSeeds(S, 3, 2, 2, 1);
  setBasket(S, [['radish', 1, 8]]);
  setBed(S, 0, 'radish', 2, 1, false, 0);
  setBed(S, 1, 'pea', 3, 2, false, 0);
  setBed(S, 2, 'sunflower', 2, 1, false, 0);
  setBed(S, 3, 'squash', 1, 0, false, 0);
  setBed(S, 4, 'radish', 0, 2, false, 0);
  setBed(S, 5, null, 0, 0, true, 0);
  setBed(S, 6, 'pea', 4, 1, false, 0);
  setBed(S, 7, 'sunflower', 4, 1, false, 0);
  setBed(S, 8, 'squash', 3, 2, false, 0);
  S.tool = 'can';
  S.poursLeft = 3;
  S.cursor = 0;
  S.shotHoldPour = true;
  S.harvestedTypes = ['radish'];
  S.toast = { text: 'Spring 6 — rain watered the beds this morning; sun tomorrow.', until: Date.now() + 60000 };
}

// The planting decision: Spring 5, a rich empty bed selected, seed cards
// showing what each choice ripens into and what it pays at peak.
function shotPlant(S) {
  S.day = 5;
  S.coins = 28;
  S.soldTotal = 8;
  S.earnedTotal = 8;
  setSeeds(S, 4, 3, 2, 1);
  setBasket(S, []);
  setBed(S, 0, 'radish', 1, 1, false, 0);
  setBed(S, 1, 'pea', 1, 1, false, 0);
  setBed(S, 2, null, 0, 0, false, 0);
  setBed(S, 3, 'sunflower', 1, 2, false, 0);
  setBed(S, 4, null, 0, 0, true, 0);
  setBed(S, 5, null, 0, 1, false, 0);
  setBed(S, 6, 'radish', 2, 1, false, 0);
  setBed(S, 7, null, 0, 0, false, 0);
  setBed(S, 8, 'pea', 2, 1, false, 0);
  S.tool = 'seed';
  S.seedSel = 'radish';
  S.poursLeft = 4;
  S.cursor = 4;
  S.toast = { text: 'Spring 5 — radish sown today ripens Spring 7 at the peak price; sunflower waits for Summer 3.', until: Date.now() + 60000 };
}

// The payoff: Summer 3, the sunflower from the planting decision in full
// gold, peas with pods and squash in blossom beside it, basket filling.
function shotHarvest(S) {
  S.day = 10;
  S.coins = 41;
  S.soldTotal = 36;
  S.earnedTotal = 36;
  setSeeds(S, 2, 1, 1, 1);
  setBasket(S, [['sunflower', 2, 38], ['radish', 1, 5], ['pea', 1, 9]]);
  setBed(S, 0, 'pea', 4, 1, false, 0);
  setBed(S, 1, 'squash', 3, 1, false, 0);
  setBed(S, 2, 'sunflower', 4, 1, false, 0);
  setBed(S, 3, 'radish', 2, 2, false, 0);
  setBed(S, 4, 'sunflower', 5, 1, false, 0);
  setBed(S, 5, 'squash', 2, 1, false, 0);
  setBed(S, 6, 'pea', 3, 2, false, 0);
  setBed(S, 7, 'radish', 1, 0, false, 0);
  setBed(S, 8, 'sunflower', 3, 1, false, 0);
  S.tool = 'can';
  S.poursLeft = 2;
  S.cursor = 4;
  S.harvestedTypes = ['radish', 'pea', 'sunflower'];
  S.toast = { text: 'Summer 3 — the sunflower is ripe at its peak price. Click it to pick.', until: Date.now() + 60000 };
}

// The finished fair: the market receipt beside the garden, with real
// sales against the 60-coin goal, ribbons and Play again.
function shotFair(S) {
  S.day = 14;
  S.coins = 91;
  S.soldTotal = 77;
  S.earnedTotal = 77;
  setSeeds(S, 1, 0, 1, 0);
  setBasket(S, []);
  setBed(S, 0, 'radish', 1, 1, false, 0);
  setBed(S, 1, 'pea', 2, 1, false, 0);
  setBed(S, 2, 'sunflower', 2, 0, false, 0);
  setBed(S, 3, null, 0, 1, true, 0);
  setBed(S, 4, 'squash', 3, 1, false, 0);
  setBed(S, 5, null, 0, 0, false, 0);
  setBed(S, 6, 'radish', 0, 2, false, 0);
  setBed(S, 7, 'pea', 1, 1, false, 0);
  setBed(S, 8, null, 0, 0, false, 0);
  S.harvestedTypes = CROP_ORDER.slice();
  S.ribbons = { allCrops: true, century: false };
  S.phase = 'fair';
  S.fair = {
    sold: 77,
    net: 65,
    spent: 12,
    goal: 60,
    met: true,
    tier: 'Market Stall',
    tierAt: 60,
    nextTier: { at: 85, name: 'Harvest Ribbon' },
    soldCounts: { radish: 3, pea: 2, sunflower: 1, squash: 1 },
    soldValues: { radish: 21, pea: 22, sunflower: 19, squash: 15 },
    ribbonNames: ['All four crops picked'],
    harvestedTypes: CROP_ORDER.slice(),
    unpickedRipe: 0,
  };
  S.toast = { text: 'Summer Fair — 77 coins sold against a 60-coin goal.', until: Date.now() + 60000 };
}

export const SHOTS = { cover: shotCover, plant: shotPlant, harvest: shotHarvest, fair: shotFair };

export function applyShot(S, name) {
  const shot = SHOTS[name];
  if (!shot) return false;
  shot(S);
  S.shot = name;
  return true;
}
