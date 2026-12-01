// Sunnypatch Garden: coins, the harvest basket and the Summer Fair goal.
// One job: money in, money out, and what counts toward the fair.
// A picked crop locks its price into the basket at harvest time, so
// produce can sit in the basket and be sold later without losing value.
// The fair goal counts gross sales, so buying seeds never moves it back.
import { CROPS, CROP_ORDER } from './crops.js';
import { FAIR_GOAL_COINS, CENTURY_COINS, FAIR_TIERS } from './config.js';

export function newMarket() {
  return {
    coins: 10,
    soldTotal: 0,
    earnedTotal: 0,
    spent: 0,
    basket: {},
    harvestedTypes: [],
    ribbons: { allCrops: false, century: false },
  };
}

export function basketCount(market, cropId) {
  const entry = market.basket[cropId];
  return entry ? entry.count : 0;
}

export function basketValue(market) {
  let total = 0;
  for (const id of CROP_ORDER) {
    const entry = market.basket[id];
    if (entry) total += entry.value;
  }
  return total;
}

export function addToBasket(market, cropId, value) {
  const entry = market.basket[cropId] || { count: 0, value: 0 };
  entry.count += 1;
  entry.value += value;
  market.basket[cropId] = entry;
  if (!market.harvestedTypes.includes(cropId)) {
    market.harvestedTypes.push(cropId);
  }
  if (market.harvestedTypes.length >= CROP_ORDER.length) {
    market.ribbons.allCrops = true;
  }
}

// Sell everything in the basket. Returns the coins earned.
export function sellBasket(market) {
  const total = basketValue(market);
  if (total <= 0) return 0;
  market.coins += total;
  market.soldTotal += total;
  market.earnedTotal += total;
  market.basket = {};
  if (market.earnedTotal >= CENTURY_COINS) market.ribbons.century = true;
  return total;
}

export function buySeed(market, cropId) {
  const crop = CROPS[cropId];
  if (market.coins < crop.seedCost) return { ok: false, reason: 'Not enough coins for that seed.' };
  market.coins -= crop.seedCost;
  market.spent += crop.seedCost;
  return { ok: true };
}

export function fairResult(market) {
  const tiers = FAIR_TIERS;
  let tier = null;
  for (const t of tiers) if (market.soldTotal >= t.at) tier = t;
  let nextTier = null;
  for (const t of tiers) {
    if (market.soldTotal < t.at) { nextTier = t; break; }
  }
  return {
    sold: market.soldTotal,
    net: market.soldTotal - market.spent,
    spent: market.spent,
    goal: FAIR_GOAL_COINS,
    met: market.soldTotal >= FAIR_GOAL_COINS,
    tier: tier ? tier.name : null,
    tierAt: tier ? tier.at : 0,
    nextTier,
    ribbons: market.ribbons,
    harvestedTypes: market.harvestedTypes.slice(),
  };
}
