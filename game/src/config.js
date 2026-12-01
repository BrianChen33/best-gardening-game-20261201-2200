// Sunnypatch Garden: shared constants and screen layout.
// One job: the numbers every other module agrees on (view size, bed grid,
// panel rectangles, palette). No game logic lives here.
export const VIEW_W = 1280;
export const VIEW_H = 800;

export const FAIR_GOAL_COINS = 60;
export const CENTURY_COINS = 100;
export const POURS_PER_DAY = 5;
export const START_COINS = 10;

// Fair achievement tiers: 60 completes the fair, higher tiers reward
// running the whole garden well. The goal bar is scaled to the top tier.
export const FAIR_TIERS = [
  { at: 60, name: 'Market Stall' },
  { at: 85, name: 'Harvest Ribbon' },
  { at: 110, name: 'Golden Harvest' },
];
export const FAIR_BAR_MAX = 110;

export const PALETTE = {
  skySpringTop: '#bfe6f2',
  skySpringBottom: '#fdf6d8',
  skySummerTop: '#9fd8f0',
  skySummerBottom: '#fff3c4',
  grass: '#8fbf6a',
  grassDark: '#79a95a',
  soilDry: '#c98d5f',
  soilDamp: '#a96f42',
  soilSoaked: '#8a5427',
  soilRich: '#6f4526',
  bedEdge: '#8a5a34',
  cream: '#fff8e7',
  creamDark: '#f3e3c2',
  plum: '#6b4a5e',
  plumDark: '#4e3445',
  terracotta: '#c96f4a',
  gold: '#f2b705',
  leaf: '#4da34d',
  ink: '#3a2e2a',
};

// Top bar (y 0..70), main area (y 78..756), hint bar (y 760..796).
export const TOP_BAR = { x: 0, y: 0, w: VIEW_W, h: 70 };
export const HINT_BAR = { x: 0, y: 760, w: VIEW_W, h: 40 };

// 3x3 beds, each 200x170 with a 16px gap.
export const GARDEN = { x: 232, y: 86, bedW: 200, bedH: 170, gap: 16, cols: 3, rows: 3 };
export function bedRect(index) {
  const col = index % GARDEN.cols;
  const row = Math.floor(index / GARDEN.cols);
  return {
    x: GARDEN.x + col * (GARDEN.bedW + GARDEN.gap),
    y: GARDEN.y + row * (GARDEN.bedH + GARDEN.gap),
    w: GARDEN.bedW,
    h: GARDEN.bedH,
  };
}

// Left rail: tools and help.
export const LEFT_RAIL = { x: 16, y: 86, w: 196, h: 670 };
export const TOOL_CAN = { x: 28, y: 130, w: 172, h: 64 };
export const TOOL_HOE = { x: 28, y: 202, w: 172, h: 64 };

// Right rail: seed tray, harvest tray, goal panel.
export const RIGHT_RAIL = { x: 896, y: 86, w: 368, h: 670 };
export const SEED_TRAY = { x: 896, y: 112, w: 368, h: 288 };
export const HARVEST_TRAY = { x: 896, y: 428, w: 368, h: 176 };
export const GOAL_PANEL = { x: 896, y: 620, w: 368, h: 136 };
export const SELL_BUTTON = { x: 1064, y: 568, w: 188, h: 32 };

// Top bar: coins, calendar strip, end-day button.
export const COINS_BADGE = { x: 268, y: 14, w: 150, h: 42 };
export const CALENDAR = { x: 440, y: 10, w: 520, h: 50 };
export const END_DAY_BUTTON = { x: 1000, y: 12, w: 264, h: 46 };

// Gardener stands below the beds.
export const GARDENER = { x: 300, y: 648, w: 120, h: 104 };

// Fair receipt overlay and help overlay.
export const FAIR_PANEL = { x: 380, y: 120, w: 520, h: 520 };
export const FAIR_AGAIN_BUTTON = { x: 520, y: 570, w: 240, h: 48 };
export const HELP_PANEL = { x: 290, y: 110, w: 700, h: 540 };
export const HELP_CLOSE = { x: 900, y: 596, w: 70, h: 36 };

// Seed cards inside the seed tray: four stacked cards.
export function seedCardRect(index) {
  return {
    x: SEED_TRAY.x + 8,
    y: SEED_TRAY.y + 8 + index * (66 + 6),
    w: SEED_TRAY.w - 16,
    h: 66,
  };
}

// Basket rows inside the harvest tray, one per crop.
export function basketRowRect(index) {
  return {
    x: HARVEST_TRAY.x + 12,
    y: HARVEST_TRAY.y + 36 + index * 24,
    w: HARVEST_TRAY.w - 24,
    h: 22,
  };
}

// Help and sound rows at the bottom of the left rail.
export const HELP_ROW = { x: 28, y: 640, w: 172, h: 26 };
export const SOUND_ROW = { x: 28, y: 668, w: 172, h: 26 };

// The small Buy pill at the right end of a seed card.
export function buyPillRect(index) {
  const card = seedCardRect(index);
  return { x: card.x + card.w - 66, y: card.y + 8, w: 58, h: 24 };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// Deterministic RNG (mulberry32) for anything that must repeat per seed.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
