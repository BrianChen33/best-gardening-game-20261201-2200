// Sunnypatch Garden: the crop roster.
// One job: what can grow, what it costs, what it pays, and when it peaks.
// Prices are coins per crop; a crop picked in its peak season pays peakPrice.
export const CROP_ORDER = ['radish', 'pea', 'sunflower', 'squash'];

export const CROPS = {
  radish: {
    id: 'radish',
    name: 'Radish',
    nights: 2,
    seedCost: 2,
    price: 5,
    peakPrice: 8,
    peakSeason: 'spring',
    blurb: '2 nights · quick spring cash',
    bulb: '#e05252',
    leaf: '#57a857',
  },
  pea: {
    id: 'pea',
    name: 'Snap Pea',
    nights: 4,
    seedCost: 3,
    price: 9,
    peakPrice: 13,
    peakSeason: 'spring',
    // After the first picking the vine grows back: two more moist nights
    // earn a second picking from the same plant.
    secondPickNights: 2,
    blurb: '4 nights, picks twice (+2 to regrow)',
    bulb: '#7cc24a',
    leaf: '#3f8f3f',
  },
  sunflower: {
    id: 'sunflower',
    name: 'Sunflower',
    nights: 5,
    seedCost: 4,
    price: 12,
    peakPrice: 19,
    peakSeason: 'summer',
    blurb: '5 nights · tall summer gold',
    bulb: '#f2b705',
    leaf: '#4da34d',
  },
  squash: {
    id: 'squash',
    name: 'Striped Squash',
    nights: 6,
    seedCost: 5,
    price: 15,
    peakPrice: 24,
    peakSeason: 'summer',
    blurb: '6 nights · the big one',
    bulb: '#7fae4c',
    leaf: '#5d9c46',
  },
};

// The price a crop locks in when it is picked: peak in its peak season.
export function cropPrice(crop, season) {
  return season === crop.peakSeason ? crop.peakPrice : crop.price;
}

// How many moist nights one picking needs: the first planting, or the
// regrowth after a pea's first picking.
export function nightsNeeded(crop, pickings) {
  if (crop.id === 'pea' && pickings > 0) return crop.secondPickNights;
  return crop.nights;
}

// Growth stage 0..4 from moist nights completed: 0 seed, 1 sprout,
// 2 growing, 3 budding, 4 ripe and ready to pick.
export function cropStage(crop, nights, pickings) {
  const need = nightsNeeded(crop, pickings);
  const stage = Math.floor((nights / need) * 5);
  return stage > 4 ? 4 : stage;
}

export function isRipe(crop, nights, pickings) {
  return nights >= nightsNeeded(crop, pickings);
}
