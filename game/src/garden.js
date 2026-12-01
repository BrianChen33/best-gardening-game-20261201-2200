// Sunnypatch Garden: the beds.
// One job: what a bed holds and what a night does to it.
// A bed has a crop (or none), a moisture level (0 dry, 1 damp, 2 soaked)
// and a rich-soil flag. One pour raises moisture one level. At dusk a damp
// or soaked crop grows one moist night, then the bed loses one level, so a
// soaked bed carries water into tomorrow. A bed left empty a whole night
// turns rich: its next harvest pays +2 coins, then it is ordinary again.
import { CROPS, cropPrice, cropStage, isRipe, nightsNeeded } from './crops.js';

export const BED_COUNT = 9;

export function newBed() {
  return { crop: null, moisture: 0, rich: false, emptyNights: 0 };
}

export function newGarden() {
  return Array.from({ length: BED_COUNT }, () => newBed());
}

export function bedCrop(bed) {
  return bed.crop ? CROPS[bed.crop.type] : null;
}

export function bedStage(bed) {
  if (!bed.crop) return -1;
  const crop = CROPS[bed.crop.type];
  return cropStage(crop, bed.crop.nights, bed.crop.pickings);
}

export function bedRipe(bed) {
  if (!bed.crop) return false;
  const crop = CROPS[bed.crop.type];
  return isRipe(crop, bed.crop.nights, bed.crop.pickings);
}

export function plantBed(bed, type) {
  if (bed.crop) return { ok: false, reason: 'That bed is already planted.' };
  bed.crop = { type, nights: 0, pickings: 0 };
  bed.emptyNights = 0;
  return { ok: true };
}

export function waterBed(bed) {
  if (bed.moisture >= 2) return { ok: false, reason: 'That bed is already soaked.' };
  bed.moisture += 1;
  return { ok: true };
}

export function clearBed(bed) {
  if (!bed.crop) return { ok: false, reason: 'Nothing to clear there.' };
  bed.crop = null;
  bed.emptyNights = 0;
  return { ok: true };
}

// Pick a ripe crop. Returns the locked-in value and the crop id, and
// leaves a pea vine standing for its second picking.
export function pickBed(bed, season) {
  if (!bed.crop) return { ok: false, reason: 'Nothing ripe there.' };
  const crop = CROPS[bed.crop.type];
  if (!isRipe(crop, bed.crop.nights, bed.crop.pickings)) {
    return { ok: false, reason: `${crop.name} is not ripe yet.` };
  }
  let value = cropPrice(crop, season);
  if (bed.rich) {
    value += 2;
    bed.rich = false;
  }
  const id = crop.id;
  const firstPeaPick = id === 'pea' && bed.crop.pickings === 0;
  if (firstPeaPick) {
    bed.crop.pickings = 1;
    bed.crop.nights = 0;
  } else {
    bed.crop = null;
    bed.emptyNights = 0;
  }
  return { ok: true, value, cropId: id, regrew: firstPeaPick };
}

// What the End Day button previews: how many crops that can still grow
// will grow tonight, and how many of those are dry. Ripe crops are left
// out: they have nothing left to grow.
export function growthPreview(beds) {
  let willGrow = 0;
  let dry = 0;
  for (const bed of beds) {
    if (!bed.crop || bedRipe(bed)) continue;
    if (bed.moisture >= 1) willGrow += 1;
    else dry += 1;
  }
  return { willGrow, dry };
}

// How many ripe crops sit unpicked in the beds.
export function ripeCount(beds) {
  let n = 0;
  for (const bed of beds) if (bedRipe(bed)) n += 1;
  return n;
}

// One night passes. Returns which beds grew, for the overnight sparkle.
// Rain is applied at dawn by the caller (see dawnRain), not here.
export function endNight(beds) {
  const grew = [];
  for (let i = 0; i < beds.length; i++) {
    const bed = beds[i];
    if (bed.crop) {
      if (bed.moisture >= 1) {
        bed.crop.nights += 1;
        grew.push(i);
      }
      bed.moisture = Math.max(0, bed.moisture - 1);
      bed.emptyNights = 0;
    } else {
      bed.emptyNights += 1;
      if (bed.emptyNights >= 1) bed.rich = true;
      bed.moisture = Math.max(0, bed.moisture - 1);
    }
  }
  return grew;
}

// Rain at dawn: one moisture level for every bed, capped at soaked.
export function dawnRain(beds) {
  for (const bed of beds) bed.moisture = Math.min(2, bed.moisture + 1);
}

// The nights one crop still needs in this bed (for the bed tooltip).
export function nightsLeft(bed) {
  if (!bed.crop) return 0;
  const crop = CROPS[bed.crop.type];
  return Math.max(0, nightsNeeded(crop, bed.crop.pickings) - bed.crop.nights);
}
