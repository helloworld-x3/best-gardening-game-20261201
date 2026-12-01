// Sunpatch Garden — the game loop: screens, clicks, keys and the frame clock.
// Wires garden.js (rules), render.js (drawing), input.js (controls) and audio.js
// (synth sounds) together. A ?shot= scene renders one deterministic frame for
// screenshots; without it, the game runs live from a fresh garden.

import { CANVAS_HEIGHT, CANVAS_WIDTH, CROP_KEYS, CROPS, TOOLS } from './config.js';
import {
  buySeed, clearBed, createGarden, endDay, harvestBed, plantSeed, waterBed,
} from './garden.js';
import { bindKeys, createPointer, hitTest } from './input.js';
import { drawFrame, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { gardenForShot, stageShot } from './shots.js';
import {
  ensureAudio, isMuted, playClickSound, playCoinSound, playDaySound,
  playErrorSound, playHarvestSound, playPlantSound, playWaterSound, toggleMute,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? Date.now() % 2147483647) || 7;

const garden = shotName ? gardenForShot(seed) : createGarden(seed);
const staged = shotName ? stageShot(shotName, garden) : { screen: SCREEN_TITLE };

const ui = {
  screen: staged.screen,
  pointer: createPointer(canvas),
  hoverBed: null,
  time: 0,
};

function announce() {
  statusLine.textContent = `Sunpatch Garden. Day ${garden.day}. Coins ${garden.coins}. Harvest income ${garden.harvestIncome}. Energy ${garden.energy}. ${garden.message}`;
}

function useToolOnBed(index) {
  const tool = garden.selectedTool;
  let ok = false;
  if (CROP_KEYS.includes(tool)) {
    ok = plantSeed(garden, index, tool);
    if (ok) playPlantSound();
  } else if (tool === 'water') {
    ok = waterBed(garden, index);
    if (ok) playWaterSound();
  } else if (tool === 'trowel') {
    ok = clearBed(garden, index);
    if (ok) playClickSound();
  } else if (tool === 'harvest') {
    ok = harvestBed(garden, index);
    if (ok) { playHarvestSound(); playCoinSound(); }
  }
  if (!ok) playErrorSound();
  announce();
}

function handleClick(pos) {
  ensureAudio();
  if (ui.screen === SCREEN_TITLE) {
    ui.screen = SCREEN_PLAY;
    playClickSound();
    announce();
    return;
  }
  if (ui.screen === SCREEN_OVER) return;
  if (ui.screen === SCREEN_PAUSE) {
    ui.screen = SCREEN_PLAY;
    return;
  }
  const hit = hitTest(pos);
  if (hit.kind === 'tool') {
    garden.selectedTool = TOOLS[hit.toolIndex];
    playClickSound();
  } else if (hit.kind === 'buy') {
    const key = CROP_KEYS[hit.cropIndex];
    if (buySeed(garden, key)) playCoinSound();
    else playErrorSound();
  } else if (hit.kind === 'bed') {
    useToolOnBed(hit.index);
  } else if (hit.kind === 'endDay') {
    endDayAction();
  }
  announce();
}

function endDayAction() {
  if (ui.screen !== SCREEN_PLAY || garden.over) return;
  endDay(garden);
  playDaySound();
  if (garden.over) ui.screen = SCREEN_OVER;
  announce();
}

function restart() {
  const fresh = createGarden((Date.now() % 2147483647) || 7);
  Object.assign(garden, fresh);
  garden.selectedTool = 'water';
  ui.screen = SCREEN_TITLE;
  announce();
}

canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();
  handleClick({
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  });
});

canvas.addEventListener('pointermove', (event) => {
  const rect = canvas.getBoundingClientRect();
  const pos = {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
  const hit = hitTest(pos);
  ui.hoverBed = hit.kind === 'bed' ? hit.index : null;
});

bindKeys({
  onTool: (tool) => {
    if (ui.screen === SCREEN_PLAY) {
      garden.selectedTool = tool;
      playClickSound();
    }
  },
  onEndDay: () => {
    if (ui.screen === SCREEN_TITLE) { ui.screen = SCREEN_PLAY; playClickSound(); }
    else endDayAction();
  },
  onPause: () => {
    if (ui.screen === SCREEN_PLAY) ui.screen = SCREEN_PAUSE;
    else if (ui.screen === SCREEN_PAUSE) ui.screen = SCREEN_PLAY;
  },
  onMute: () => { toggleMute(); },
  onRestart: () => { if (ui.screen === SCREEN_OVER) restart(); },
});

function frame(now) {
  ui.time = now;
  drawFrame(ctx, garden, ui);
  if (!shotName) requestAnimationFrame(frame);
}

if (shotName) {
  // One deterministic frame, then signal the screenshot script.
  drawFrame(ctx, garden, ui);
  announce();
  window.__shotReady = true;
} else {
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  announce();
  requestAnimationFrame(frame);
}
