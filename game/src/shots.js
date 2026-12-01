// The screenshot scenes behind ?shot=title|play|harvest|end. Each one plays the real
// rules forward from a fresh garden with a fixed seed, steered by a simple autopilot
// (harvest what is ripe, clear weeds, water everything, sow in-season crops), so the
// frame is what a real game looks like and the same seed always gives the same frame.
import { CROP_KEYS, CROPS, TOTAL_DAYS, seasonOfDay } from './config.js';
import {
  buySeed, clearBed, createGarden, endDay, harvestBed, plantSeed, waterBed,
} from './garden.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** One day of sensible gardening: harvest, clear, water, then sow in empty beds. */
function playOneDay(garden) {
  for (let i = 0; i < 6; i += 1) {
    const bed = garden.beds[i];
    if (bed.crop && bed.crop.growth >= CROPS[bed.crop.type].growDays) harvestBed(garden, i);
  }
  for (let i = 0; i < 6; i += 1) {
    const bed = garden.beds[i];
    if (bed.crop && (bed.crop.weedy || bed.crop.aphids || bed.crop.withered)) clearBed(garden, i);
  }
  for (let i = 0; i < 6; i += 1) {
    const bed = garden.beds[i];
    if (bed.crop && !bed.crop.watered) waterBed(garden, i);
  }
  for (let i = 0; i < 6; i += 1) {
    if (garden.beds[i].crop) continue;
    const thisSeason = seasonOfDay(garden.day).name;
    const inSeason = CROP_KEYS.filter((k) => CROPS[k].season === thisSeason);
    const pick = inSeason.find((k) => garden.seeds[k] > 0) ?? CROP_KEYS.find((k) => garden.seeds[k] > 0);
    if (!pick) break;
    if (!plantSeed(garden, i, pick)) break;
    // Keep a seed in reserve when the purse is thin.
    if (garden.coins < 12) break;
  }
  // Top up seed stock when there is spare coin.
  for (const key of CROP_KEYS) {
    if (garden.seeds[key] === 0 && garden.coins >= CROPS[key].seedCost + 6) buySeed(garden, key);
  }
}

function playDays(garden, days) {
  for (let d = 0; d < days; d += 1) {
    if (garden.over) break;
    playOneDay(garden);
    endDay(garden);
  }
}

/**
 * Set `garden` to the named scene and return the screen to draw over it.
 * title: a fresh garden behind the title card. play: mid-season, beds at several
 * stages, watering can in hand. harvest: ripe crops and a full basket.
 * end: the season played out to the game-over screen with a final score.
 */
export function stageShot(name, garden) {
  if (name === 'play') {
    playDays(garden, 4);
    garden.selectedTool = 'water';
    return { screen: SCREEN_PLAY };
  }
  if (name === 'harvest') {
    playDays(garden, 6);
    garden.selectedTool = 'harvest';
    garden.message = 'The tomatoes are ripe — harvest them before the birds do!';
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    playDays(garden, TOTAL_DAYS);
    if (!garden.over) endDay(garden);
    return { screen: SCREEN_OVER };
  }
  return { screen: SCREEN_TITLE };
}

/** A fresh garden for a scene, with the seed the query string names. */
export function gardenForShot(seed) {
  return createGarden(seed);
}
