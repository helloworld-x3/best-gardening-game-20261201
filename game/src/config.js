// Sunpatch Garden — all tuning in one place: canvas size, layout, crops, seasons, economy.
// Nothing here touches the DOM or the canvas; garden.js owns the rules, render.js owns drawing.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const TOTAL_DAYS = 12;
export const DAYS_PER_SEASON = 4;
export const TARGET_SCORE = 150;
export const START_COINS = 24;
export const ENERGY_PER_DAY = 10;

export const SEASONS = [
  { name: 'Spring', color: '#7fb069', skyTop: '#bfe3f0', skyBottom: '#eaf6d8', ground: '#8fbf6a' },
  { name: 'Summer', color: '#e9a13b', skyTop: '#a8d8f0', skyBottom: '#fdf3c8', ground: '#79a94b' },
  { name: 'Autumn', color: '#c96f3f', skyTop: '#e8c9a0', skyBottom: '#f7e3c2', ground: '#b98a4e' },
];

/** Crops: different schedules, costs and payoffs — the choice is what to plant now. */
export const CROPS = {
  radish: {
    key: 'radish', name: 'Cherry Radish', season: 'Spring',
    growDays: 2, seedCost: 2, sellPrice: 6,
    leaf: '#4e9b47', fruit: '#d94f5c', blurb: 'Fast and cheap. Loves spring.',
  },
  tomato: {
    key: 'tomato', name: 'Sun Tomato', season: 'Summer',
    growDays: 3, seedCost: 4, sellPrice: 12,
    leaf: '#3f8f3a', fruit: '#e2483d', blurb: 'Steady earner. Loves summer.',
  },
  pumpkin: {
    key: 'pumpkin', name: 'Moon Pumpkin', season: 'Autumn',
    growDays: 4, seedCost: 6, sellPrice: 22,
    leaf: '#5a8f3e', fruit: '#e8862e', blurb: 'Slow, heavy, worth the wait.',
  },
};
export const CROP_KEYS = ['radish', 'tomato', 'pumpkin'];

export const START_SEEDS = { radish: 4, tomato: 2, pumpkin: 1 };

/** Tool ids, in the order the left panel shows them. */
export const TOOLS = ['radish', 'tomato', 'pumpkin', 'water', 'trowel', 'harvest'];
export const TOOL_LABELS = {
  radish: 'Radish seed', tomato: 'Tomato seed', pumpkin: 'Pumpkin seed',
  water: 'Watering can', trowel: 'Trowel', harvest: 'Harvest basket',
};
export const TOOL_KEYS = { 1: 'radish', 2: 'tomato', 3: 'pumpkin', 4: 'water', 5: 'trowel', 6: 'harvest' };

/** Layout of the one screen, in canvas pixels. render.js and input.js both read this. */
export const LAYOUT = {
  hud: { x: 0, y: 0, w: 1280, h: 62 },
  panel: { x: 0, y: 62, w: 232, h: 658 },
  garden: { x: 232, y: 62, w: 1048, h: 596 },
  beds: {
    cols: 3, rows: 2, x: 262, y: 108, w: 312, h: 238, gapX: 28, gapY: 26,
  },
  bottomBar: { x: 232, y: 658, w: 1048, h: 62 },
  endDayButton: { x: 1080, y: 668, w: 176, h: 42 },
  toolButton: { x: 14, y: 296, w: 204, h: 42, gap: 6 },
  seedBuyButton: { w: 30, h: 26 },
};

/** Bed rectangles, computed from LAYOUT so clicks and drawing always agree. */
export function bedRect(index) {
  const b = LAYOUT.beds;
  const col = index % b.cols;
  const row = Math.floor(index / b.cols);
  return {
    x: b.x + col * (b.w + b.gapX),
    y: b.y + row * (b.h + b.gapY),
    w: b.w, h: b.h,
  };
}

/** Tool button rectangle for the tool at `position` (0-based) in the left panel. */
export function toolButtonRect(position) {
  const t = LAYOUT.toolButton;
  return { x: t.x, y: t.y + position * (t.h + t.gap), w: t.w, h: t.h };
}

/** The small "+" buy button beside a seed row, for the crop at `position` (0..2). */
export function seedBuyRect(position) {
  const r = toolButtonRect(position);
  return { x: r.x + r.w - LAYOUT.seedBuyButton.w - 6, y: r.y + 10, w: LAYOUT.seedBuyButton.w, h: LAYOUT.seedBuyButton.h };
}

export function seasonOfDay(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function inSeasonCrop(crop, day) {
  return crop.season === seasonOfDay(day).name;
}
