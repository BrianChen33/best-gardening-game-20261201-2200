// Sunnypatch Garden: the calendar, the seasons and the weather.
// One job: which day it is, which season that is, and what the sky does.
// Two seven-day seasons: Spring (days 1-7), then Summer (days 8-14).
// The weather is one fixed sequence, shown on the calendar a day ahead,
// so watering before rain is a real decision instead of a gamble.
export const TOTAL_DAYS = 14;
export const SEASON_LENGTH = 7;
export const FAIR_DAY = 14;

export const SEASONS = {
  spring: { id: 'spring', name: 'Spring', color: '#8fbf6a', dark: '#5d8f46' },
  summer: { id: 'summer', name: 'Summer', color: '#f2b705', dark: '#c98a12' },
};

// Fixed weather per day (index day - 1): sun, cloud or rain.
// Rain at dawn adds one moisture level to every bed, capped at soaked.
export const WEATHER = [
  'sun', 'sun', 'rain', 'sun', 'cloud', 'rain', 'sun',
  'sun', 'rain', 'sun', 'cloud', 'sun', 'rain', 'sun',
];

export function seasonOf(day) {
  return day <= SEASON_LENGTH ? 'spring' : 'summer';
}

export function seasonDay(day) {
  return day <= SEASON_LENGTH ? day : day - SEASON_LENGTH;
}

export function seasonName(day) {
  return SEASONS[seasonOf(day)].name;
}

export function weatherOf(day) {
  if (day < 1 || day > TOTAL_DAYS) return 'sun';
  return WEATHER[day - 1];
}

export function weatherLabel(weather) {
  if (weather === 'rain') return 'Rain';
  if (weather === 'cloud') return 'Cloud';
  return 'Sun';
}

// The day a seed planted on `fromDay` is ready, assuming it is watered
// every night: planting day + nights needed. Used on the seed cards so
// the calendar is part of the planting decision.
export function projectedHarvestDay(fromDay, nights) {
  return fromDay + nights;
}

export function describeDay(day) {
  return `${seasonName(day)} ${seasonDay(day)}`;
}
