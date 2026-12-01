// Sunpatch Garden — the simulation: beds, crops, water, weeds, seasons and the economy.
// Pure rules over a plain state object; no drawing, no input, no sound here.

import {
  CROP_KEYS, CROPS, ENERGY_PER_DAY, START_COINS, START_SEEDS, TARGET_SCORE, TOTAL_DAYS,
  inSeasonCrop, seasonOfDay,
} from './config.js';
import { makeRng, pickRandom } from './random.js';

export const WEATHER_KINDS = ['sunny', 'cloudy', 'rainy'];
export const EVENT_NONE = 0;
export const EVENT_DAY_ENDED = 1;

/** A fresh garden. `seed` drives weather, weeds and aphids so scenes replay exactly. */
export function createGarden(seed) {
  const rng = makeRng(seed);
  const garden = {
    seed,
    rng,
    day: 1,
    weather: rollWeather(rng),
    coins: START_COINS,
    harvestIncome: 0,
    harvested: { radish: 0, tomato: 0, pumpkin: 0 },
    seeds: { ...START_SEEDS },
    energy: ENERGY_PER_DAY,
    beds: [],
    selectedTool: 'water',
    message: 'Welcome to Sunpatch Garden — plant something!',
    over: false,
    won: false,
    decor: makeDecor(rng),
  };
  for (let i = 0; i < 6; i += 1) garden.beds.push({ crop: null });
  return garden;
}

/** Fixed decorative scatter (soil speckles, grass tufts, stones) per bed, rolled once. */
function makeDecor(rng) {
  const decor = [];
  for (let bed = 0; bed < 6; bed += 1) {
    const speckles = [];
    for (let i = 0; i < 26; i += 1) {
      speckles.push({ x: rng(), y: rng(), r: 1 + rng() * 2.2, shade: rng() });
    }
    const tufts = [];
    for (let i = 0; i < 5; i += 1) tufts.push({ x: rng(), y: rng(), lean: (rng() - 0.5) * 10 });
    decor.push({ speckles, tufts });
  }
  return decor;
}

function rollWeather(rng) {
  const roll = rng();
  if (roll < 0.15) return 'rainy';
  if (roll < 0.4) return 'cloudy';
  return 'sunny';
}

export function seasonName(garden) {
  return seasonOfDay(garden.day).name;
}

export function sellPriceOf(cropKey, garden) {
  const crop = CROPS[cropKey];
  const price = inSeasonCrop(crop, garden.day) ? Math.round(crop.sellPrice * 1.5) : crop.sellPrice;
  return price;
}

function cropIsReady(crop, cropKey) {
  return crop.growth >= CROPS[cropKey].growDays;
}

export function bedStatus(bed) {
  if (!bed.crop) return 'empty';
  if (bed.crop.withered) return 'withered';
  // A ripe crop stays ripe even when weeds move in — it can still be picked.
  if (cropIsReady(bed.crop, bed.crop.type)) return 'ready';
  if (bed.crop.weedy) return 'weedy';
  return 'growing';
}

/** What the selected tool would do on this bed: a short label for the hint line. */
export function toolHintFor(garden, bedIndex) {
  const tool = garden.selectedTool;
  const bed = garden.beds[bedIndex];
  if (tool === 'water') return bed.crop ? (bed.crop.watered ? 'Already watered today' : 'Click to water this bed') : 'Nothing to water here';
  if (tool === 'trowel') return bed.crop?.withered ? 'Click to clear the withered plant' : bed.crop?.weedy ? 'Click to pull the weeds' : 'Nothing to clear here';
  if (tool === 'harvest') return bed.crop && cropIsReady(bed.crop, bed.crop.type) ? 'Click to harvest — ripe!' : 'Nothing ripe here yet';
  const crop = CROPS[tool];
  if (!bed.crop) return garden.seeds[tool] > 0 ? `Click to sow ${crop.name} (${crop.seedCost} coins of seed stock)` : `Out of ${crop.name} seed — buy more (+)`;
  return 'This bed is taken — pick another';
}

/** Spend one energy; false when the gardener is out of energy for today. */
function spendEnergy(garden) {
  if (garden.energy <= 0) {
    garden.message = 'Out of energy — end the day to rest and start fresh.';
    return false;
  }
  garden.energy -= 1;
  return true;
}

export function plantSeed(garden, bedIndex, cropKey) {
  const bed = garden.beds[bedIndex];
  const crop = CROPS[cropKey];
  if (bed.crop) { garden.message = 'That bed is already planted.'; return false; }
  if (garden.seeds[cropKey] <= 0) { garden.message = `No ${crop.name} seed left — buy more with the + button.`; return false; }
  if (!spendEnergy(garden)) return false;
  garden.seeds[cropKey] -= 1;
  bed.crop = {
    type: cropKey, growth: 0, watered: garden.weather === 'rainy',
    dryDays: 0, weedy: false, aphids: false, withered: false,
    plantedSeason: seasonName(garden),
  };
  garden.message = inSeasonCrop(crop, garden.day)
    ? `Sowed ${crop.name} — in season! It will grow fast and sell for more.`
    : `Sowed ${crop.name} — out of season, so it grows slower and sells for less.`;
  return true;
}

export function waterBed(garden, bedIndex) {
  const bed = garden.beds[bedIndex];
  if (!bed.crop) { garden.message = 'Nothing planted here to water.'; return false; }
  if (bed.crop.withered) { garden.message = 'That plant has withered — clear it with the trowel.'; return false; }
  if (bed.crop.watered) { garden.message = 'Already watered today.'; return false; }
  if (!spendEnergy(garden)) return false;
  bed.crop.watered = true;
  bed.crop.dryDays = 0;
  garden.message = 'Splish — watered. The soil drinks it in.';
  return true;
}

export function clearBed(garden, bedIndex) {
  const bed = garden.beds[bedIndex];
  if (!bed.crop) { garden.message = 'Nothing to clear here.'; return false; }
  if (bed.crop.withered) {
    if (!spendEnergy(garden)) return false;
    bed.crop = null;
    garden.message = 'Cleared the withered plant. The bed is ready again.';
    return true;
  }
  if (bed.crop.weedy || bed.crop.aphids) {
    if (!spendEnergy(garden)) return false;
    const hadWeeds = bed.crop.weedy;
    bed.crop.weedy = false;
    bed.crop.aphids = false;
    garden.message = hadWeeds ? 'Weeds pulled — the crop can breathe again.' : 'Aphids brushed off — the leaves are safe.';
    return true;
  }
  garden.message = 'This bed needs nothing right now.';
  return false;
}

export function harvestBed(garden, bedIndex) {
  const bed = garden.beds[bedIndex];
  if (!bed.crop) { garden.message = 'Nothing planted here.'; return false; }
  if (!cropIsReady(bed.crop, bed.crop.type)) { garden.message = 'Not ripe yet — give it another day or two.'; return false; }
  if (!spendEnergy(garden)) return false;
  let price = sellPriceOf(bed.crop.type, garden);
  const hadAphids = bed.crop.aphids;
  if (hadAphids) price = Math.max(1, Math.floor(price / 2));
  garden.coins += price;
  garden.harvestIncome += price;
  garden.harvested[bed.crop.type] += 1;
  const name = CROPS[bed.crop.type].name;
  bed.crop = null;
  garden.message = hadAphids
    ? `Harvested ${name} for ${price} coins — aphids halved the price.`
    : `Harvested ${name} for ${price} coins!`;
  return true;
}

export function buySeed(garden, cropKey) {
  const crop = CROPS[cropKey];
  if (garden.coins < crop.seedCost) {
    garden.message = `Not enough coins for ${crop.name} seed (${crop.seedCost} coins).`;
    return false;
  }
  garden.coins -= crop.seedCost;
  garden.seeds[cropKey] += 1;
  garden.message = `Bought one ${crop.name} seed for ${crop.seedCost} coins.`;
  return true;
}

/** One overnight step per crop: growth, thirst, weeds and aphids, then a new day. */
function growOvernight(garden) {
  for (const bed of garden.beds) {
    const crop = bed.crop;
    if (!crop || crop.withered) continue;
    if (crop.weedy) {
      crop.dryDays += 1;
    } else if (crop.watered) {
      crop.growth += inSeasonCrop(CROPS[crop.type], garden.day) ? 2 : 1;
      crop.dryDays = 0;
    } else {
      crop.dryDays += 1;
    }
    crop.watered = false;
    if (crop.dryDays >= 2) crop.withered = true;
  }
}

function overnightPests(garden) {
  for (const bed of garden.beds) {
    const crop = bed.crop;
    if (!crop || crop.withered) continue;
    if (!crop.weedy && garden.rng() < 0.22) crop.weedy = true;
    else if (!crop.aphids && crop.growth >= 1 && garden.rng() < 0.18) crop.aphids = true;
  }
}

/** End the day: crops grow overnight, pests may arrive, and a new day dawns. */
export function endDay(garden) {
  if (garden.over) return EVENT_NONE;
  growOvernight(garden);
  overnightPests(garden);
  garden.day += 1;
  if (garden.day > TOTAL_DAYS) {
    garden.over = true;
    garden.won = finalScore(garden) >= TARGET_SCORE;
    garden.message = garden.won
      ? 'The season is done — a bumper harvest! You beat the goal.'
      : 'Winter has come and the season is done.';
    return EVENT_DAY_ENDED;
  }
  garden.energy = ENERGY_PER_DAY;
  garden.weather = rollWeather(garden.rng);
  if (garden.weather === 'rainy') {
    for (const bed of garden.beds) if (bed.crop && !bed.crop.withered) bed.crop.watered = true;
    garden.message = `Day ${garden.day} — rain! The sky waters every bed for free.`;
  } else {
    garden.message = `Day ${garden.day} of ${TOTAL_DAYS} — ${seasonName(garden)}, ${garden.weather}. Time to tend the beds.`;
  }
  return EVENT_DAY_ENDED;
}

export function finalScore(garden) {
  // The score is the purse: what the garden is worth at the end of the season.
  return garden.coins;
}

export function totalHarvested(garden) {
  return CROP_KEYS.reduce((sum, key) => sum + garden.harvested[key], 0);
}
