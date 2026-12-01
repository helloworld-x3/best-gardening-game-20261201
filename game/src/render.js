// Sunpatch Garden — everything the player sees, drawn on one canvas.
// Palette: warm soil, terracotta, leaf green and a sky that changes with the season.
// render.js never changes the garden; main.js owns state and hands it over each frame.

import {
  CANVAS_HEIGHT, CANVAS_WIDTH, CROP_KEYS, CROPS, DAYS_PER_SEASON, ENERGY_PER_DAY,
  LAYOUT, SEASONS, TARGET_SCORE, TOTAL_DAYS, TOOL_LABELS, TOOLS,
  bedRect, inSeasonCrop, seasonOfDay, seedBuyRect, toolButtonRect,
} from './config.js';
import { bedStatus, finalScore, sellPriceOf, totalHarvested } from './garden.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill, stroke) {
  roundRectPath(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '600', font = 'system-ui, sans-serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

/** The whole frame: sky, garden, HUD, panels, overlays and the cursor tool. */
export function drawFrame(ctx, garden, ui) {
  const season = seasonOfDay(garden.day);
  drawSky(ctx, garden, season, ui.time);
  drawGardenGround(ctx, garden, season);
  for (let i = 0; i < 6; i += 1) drawBed(ctx, garden, i, ui);
  drawLeftPanel(ctx, garden, ui);
  drawHud(ctx, garden, season);
  drawBottomBar(ctx, garden, ui);
  if (ui.screen === SCREEN_TITLE) drawTitleOverlay(ctx, garden);
  else if (ui.screen === SCREEN_PAUSE) drawPauseOverlay(ctx);
  else if (ui.screen === SCREEN_OVER) drawGameOverOverlay(ctx, garden);
  if (ui.screen === SCREEN_PLAY && ui.pointer.inside) drawCursorTool(ctx, garden, ui);
}

function drawSky(ctx, garden, season, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, 420);
  grad.addColorStop(0, season.skyTop);
  grad.addColorStop(1, season.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, 420);
  // Sun with a soft halo, drifting slowly with the animation clock.
  const sunX = 1140 + Math.sin(time / 2600) * 12;
  const sunY = 92 + Math.cos(time / 3400) * 6;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 74);
  halo.addColorStop(0, 'rgba(255, 214, 120, 0.85)');
  halo.addColorStop(1, 'rgba(255, 214, 120, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 80, sunY - 80, 160, 160);
  ctx.fillStyle = '#ffcf5e';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 176, 32, 0.7)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + time / 9000;
    ctx.beginPath();
    ctx.moveTo(sunX + Math.cos(a) * 38, sunY + Math.sin(a) * 38);
    ctx.lineTo(sunX + Math.cos(a) * 50, sunY + Math.sin(a) * 50);
    ctx.stroke();
  }
  drawCloud(ctx, 300 + Math.sin(time / 5200) * 14, 84, 1);
  drawCloud(ctx, 640, 56 + Math.cos(time / 6100) * 6, 0.7);
  drawCloud(ctx, 900, 110, 0.85);
  if (garden.weather === 'rainy') drawRain(ctx, time);
}

function drawCloud(ctx, x, y, scale) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.arc(x, y, 20 * scale, 0, Math.PI * 2);
  ctx.arc(x + 22 * scale, y - 8 * scale, 24 * scale, 0, Math.PI * 2);
  ctx.arc(x + 48 * scale, y, 20 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawRain(ctx, time) {
  ctx.strokeStyle = 'rgba(90, 130, 180, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 40; i += 1) {
    const x = ((i * 173 + time / 6) % 1300) - 10;
    const y = (i * 97 + time / 3) % 700;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + 16);
    ctx.stroke();
  }
}

function drawGardenGround(ctx, garden, season) {
  ctx.fillStyle = season.ground;
  ctx.fillRect(LAYOUT.garden.x, LAYOUT.garden.y, LAYOUT.garden.w, LAYOUT.garden.h);
  // Mown-grass stripes for texture.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  for (let i = 0; i < 6; i += 1) {
    if (i % 2 === 0) ctx.fillRect(LAYOUT.garden.x, LAYOUT.garden.y + i * 100, LAYOUT.garden.w, 50);
  }
  // Stone path along the bottom of the garden.
  ctx.fillStyle = '#cbb89a';
  ctx.fillRect(LAYOUT.garden.x, 636, LAYOUT.garden.w, 22);
  ctx.strokeStyle = 'rgba(120, 100, 70, 0.5)';
  ctx.lineWidth = 1.5;
  for (let x = LAYOUT.garden.x + 8; x < LAYOUT.garden.x + LAYOUT.garden.w; x += 74) {
    ctx.beginPath();
    ctx.moveTo(x, 636);
    ctx.lineTo(x, 658);
    ctx.stroke();
  }
  // Wooden fence across the top of the garden.
  ctx.fillStyle = '#8b5e34';
  ctx.fillRect(LAYOUT.garden.x, 66, LAYOUT.garden.w, 8);
  ctx.fillStyle = '#a4713f';
  for (let x = LAYOUT.garden.x + 14; x < LAYOUT.garden.x + LAYOUT.garden.w; x += 52) {
    roundRectPath(ctx, x, 58, 14, 34, 4);
    ctx.fill();
  }
  // A butterfly drifting over the beds.
  const bx = 420 + Math.sin(Date.now() / 1400) * 30;
  drawButterfly(ctx, bx, 150 + Math.cos(Date.now() / 1100) * 12, Date.now());
}

function drawButterfly(ctx, x, y, time) {
  const flap = Math.sin(time / 90) * 0.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#f2a541';
  ctx.beginPath();
  ctx.ellipse(-6, -flap * 6, 8, 5 + flap * 4, -0.5, 0, Math.PI * 2);
  ctx.ellipse(6, flap * 6, 8, 5 + flap * 4, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a4a2b';
  ctx.fillRect(-1.5, -6, 3, 12);
  ctx.restore();
}

function drawBed(ctx, garden, index, ui) {
  const r = bedRect(index);
  const bed = garden.beds[index];
  const status = bedStatus(bed);
  const hovered = ui.hoverBed === index && ui.screen === SCREEN_PLAY;
  // Wooden frame.
  roundRectPath(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 12);
  ctx.fillStyle = '#8b5e34';
  ctx.fill();
  ctx.fillStyle = '#a4713f';
  ctx.fillRect(r.x - 6, r.y - 6, r.w + 12, 7);
  // Soil: watered beds are dark and damp, dry beds pale and cracked.
  const watered = bed.crop?.watered;
  const soil = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
  if (watered) { soil.addColorStop(0, '#5d3a22'); soil.addColorStop(1, '#4a2c17'); }
  else { soil.addColorStop(0, '#7a4a2b'); soil.addColorStop(1, '#64401f'); }
  roundRectPath(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fillStyle = soil;
  ctx.fill();
  // Soil speckles and grass tufts, rolled once per garden.
  const decor = garden.decor[index];
  for (const s of decor.speckles) {
    ctx.fillStyle = s.shade > 0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(255,235,200,0.14)';
    ctx.beginPath();
    ctx.arc(r.x + s.x * r.w, r.y + s.y * r.h, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const t of decor.tufts) {
    ctx.strokeStyle = '#5d8a3c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r.x + t.x * r.w, r.y + t.y * r.h);
    ctx.lineTo(r.x + t.x * r.w + t.lean, r.y + t.y * r.h - 12);
    ctx.stroke();
  }
  if (hovered) {
    roundRectPath(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  if (!bed.crop) {
    text(ctx, 'empty bed', r.x + r.w / 2, r.y + r.h / 2, 15, 'rgba(255, 240, 210, 0.55)', 'center', '500', 'Georgia, serif');
    text(ctx, 'sow a seed', r.x + r.w / 2, r.y + r.h / 2 + 22, 12, 'rgba(255, 240, 210, 0.4)', 'center');
    return;
  }
  const crop = bed.crop;
  const need = CROPS[crop.type].growDays;
  const frac = Math.min(1, crop.growth / need);
  // Three plants in a row, each at the crop's growth stage.
  const xs = [r.x + r.w * 0.22, r.x + r.w * 0.5, r.x + r.w * 0.78];
  for (const x of xs) drawCropPlant(ctx, crop.type, frac, x, r.y + r.h - 58, crop);
  // Weeds choke the bed; aphids speckle the leaves.
  if (crop.weedy) drawWeeds(ctx, r);
  if (crop.aphids) drawAphids(ctx, r);
  if (crop.withered) {
    ctx.fillStyle = 'rgba(60, 40, 20, 0.35)';
    roundRectPath(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    text(ctx, 'withered', r.x + r.w / 2, r.y + 26, 15, '#f3d9a8', 'center', '700');
    text(ctx, 'clear with the trowel', r.x + r.w / 2, r.y + 48, 12, '#f3d9a8', 'center');
  } else if (status === 'ready') {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    roundRectPath(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 8);
    ctx.stroke();
    text(ctx, 'READY TO HARVEST', r.x + r.w / 2, r.y + 24, 14, '#ffe27a', 'center', '800');
  }
  // Bed label: crop name, growth pips and water state.
  const pips = '●'.repeat(Math.min(need, Math.floor(crop.growth))) + '○'.repeat(Math.max(0, need - Math.floor(crop.growth)));
  text(ctx, `${CROPS[crop.type].name}  ${pips}`, r.x + 12, r.y + r.h - 12, 13, '#ffe9c4', 'left', '700');
  text(ctx, crop.watered ? '💧 watered' : '💧 dry', r.x + r.w - 12, r.y + r.h - 12, 13, crop.watered ? '#a8d8f0' : '#e8b48a', 'right');
}

function drawCropPlant(ctx, type, frac, x, baseY, crop) {
  const cropDef = CROPS[type];
  ctx.save();
  ctx.translate(x, baseY);
  if (crop.withered) {
    ctx.strokeStyle = '#8a6a45';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-14, -22, -26, -30);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(10, -26, 22, -34);
    ctx.stroke();
    ctx.restore();
    return;
  }
  const height = 18 + frac * 52;
  // Stem.
  ctx.strokeStyle = cropDef.leaf;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(4, -height / 2, 0, -height);
  ctx.stroke();
  // Leaves grow with the plant: sprout, then full leaves.
  const leafCount = frac < 0.34 ? 2 : frac < 0.67 ? 4 : 6;
  ctx.fillStyle = cropDef.leaf;
  for (let i = 0; i < leafCount; i += 1) {
    const angle = -Math.PI / 2 + (i - (leafCount - 1) / 2) * 0.55;
    const len = 14 + frac * 16;
    const lx = Math.cos(angle) * len;
    const ly = -height * (0.45 + (i % 2) * 0.25) + Math.sin(angle) * len * 0.5;
    ctx.beginPath();
    ctx.ellipse(lx * 0.7, ly, 11, 5.5, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  if (frac >= 0.34 && type === 'radish') {
    // Radish shoulders push out of the soil as it ripens.
    ctx.fillStyle = cropDef.fruit;
    ctx.beginPath();
    ctx.arc(-8, -6, 7 + frac * 4, 0, Math.PI * 2);
    ctx.arc(9, -4, 6 + frac * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(-10, -9, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (frac >= 0.67 && type === 'tomato') {
    ctx.fillStyle = cropDef.fruit;
    for (const [dx, dy, r] of [[-13, -height + 8, 8], [11, -height + 14, 9], [0, -height - 2, 8]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath();
      ctx.arc(dx - 2.5, dy - 2.5, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = cropDef.fruit;
    }
  }
  if (frac >= 0.67 && type === 'pumpkin') {
    const pr = 13 + frac * 9;
    ctx.fillStyle = cropDef.fruit;
    ctx.beginPath();
    ctx.ellipse(0, -10, pr, pr * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c96a1e';
    ctx.lineWidth = 2;
    for (const dx of [-pr * 0.45, 0, pr * 0.45]) {
      ctx.beginPath();
      ctx.ellipse(dx, -10, pr * 0.3, pr * 0.8, 0, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#5a8f3e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -10 - pr * 0.8);
    ctx.quadraticCurveTo(4, -10 - pr * 0.8 - 10, 10, -10 - pr * 0.8 - 8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWeeds(ctx, r) {
  ctx.strokeStyle = '#3d5a26';
  ctx.lineWidth = 2.5;
  for (const [x, y] of [[0.12, 0.3], [0.85, 0.25], [0.5, 0.55], [0.3, 0.75], [0.7, 0.8]]) {
    const bx = r.x + r.w * x;
    const by = r.y + r.h * y;
    for (const lean of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + lean, by - 20);
      ctx.stroke();
    }
  }
}

function drawAphids(ctx, r) {
  ctx.fillStyle = '#2e2e2e';
  for (let i = 0; i < 14; i += 1) {
    const x = r.x + r.w * (0.2 + ((i * 37) % 60) / 100);
    const y = r.y + r.h * (0.25 + ((i * 53) % 50) / 100);
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLeftPanel(ctx, garden, ui) {
  const p = LAYOUT.panel;
  ctx.fillStyle = '#f3e6c8';
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = '#e2cda0';
  ctx.fillRect(p.x + p.w - 2, p.y, 2, p.h);
  drawGardener(ctx, garden);
  text(ctx, 'TOOLS', 16, 288, 13, '#7a5a34', 'left', '800');
  for (let i = 0; i < TOOLS.length; i += 1) drawToolButton(ctx, garden, i, ui);
  // Harvest basket: what the season has paid out so far.
  const lastTool = toolButtonRect(TOOLS.length - 1);
  const by = lastTool.y + lastTool.h + 14;
  panel(ctx, 14, by, 204, 92, '#fff8e6', '#d9c08a');
  text(ctx, '🧺  Harvest basket', 26, by + 18, 14, '#6b4a22', 'left', '700');
  text(ctx, `Radish ×${garden.harvested.radish}  ·  Tomato ×${garden.harvested.tomato}`, 26, by + 42, 13, '#5a4630', 'left');
  text(ctx, `Pumpkin ×${garden.harvested.pumpkin}`, 26, by + 60, 13, '#5a4630', 'left');
  text(ctx, `Harvest income: ${garden.harvestIncome} coins`, 26, by + 80, 13, '#5a4630', 'left');
  text(ctx, 'Keys 1–6 tools · Enter ends day', 16, 700, 11, '#8a6f4d', 'left');
}

function drawGardener(ctx, garden) {
  // The gardener, watering can in hand, standing at the head of the beds.
  const cx = 116;
  const cy = 182;
  ctx.fillStyle = '#dceef5';
  roundRectPath(ctx, 14, 74, 204, 196, 12);
  ctx.fill();
  ctx.fillStyle = '#bfe3f0';
  ctx.fillRect(14, 74, 204, 46);
  text(ctx, '🌞  Your gardener', 116, 97, 16, '#3a5a6b', 'center', '800', 'Georgia, serif');
  // Straw hat.
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 42, 52, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy - 46, 30, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#c96f3f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy - 46, 30, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // Face and smile.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(cx, cy - 18, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath();
  ctx.arc(cx - 9, cy - 22, 2.4, 0, Math.PI * 2);
  ctx.arc(cx + 9, cy - 22, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a05a3a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy - 12, 8, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // Apron and shirt.
  ctx.fillStyle = '#5a8f3e';
  roundRectPath(ctx, cx - 30, cy + 8, 60, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#c96f3f';
  ctx.fillRect(cx - 30, cy + 8, 60, 10);
  // Arm out to the watering can.
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(cx + 26, cy + 20);
  ctx.lineTo(cx + 52, cy + 34);
  ctx.stroke();
  drawWateringCan(ctx, cx + 58, cy + 52, 1);
  text(ctx, `Day ${Math.min(garden.day, TOTAL_DAYS)} · ${garden.weather}`, 116, 254, 13, '#5a4630', 'center');
}

function drawWateringCan(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Galvanised can: body, spout, rose head and handle.
  ctx.fillStyle = '#7fa3b0';
  roundRectPath(ctx, -16, -12, 32, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#6b93a1';
  ctx.fillRect(-16, -12, 32, 7);
  ctx.strokeStyle = '#5d8593';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(14, -4);
  ctx.lineTo(30, -14);
  ctx.stroke();
  ctx.fillStyle = '#8fb4c0';
  ctx.beginPath();
  ctx.arc(32, -15, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5d8593';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-14, -10);
  ctx.quadraticCurveTo(-28, -18, -26, -2);
  ctx.stroke();
  ctx.fillStyle = '#a8d8f0';
  for (const [dx, dy] of [[36, -8], [40, -4], [34, -2]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawToolButton(ctx, garden, position, ui) {
  const tool = TOOLS[position];
  const r = toolButtonRect(position);
  const selected = garden.selectedTool === tool;
  const isSeed = CROP_KEYS.includes(tool);
  const crop = isSeed ? CROPS[tool] : null;
  const disabled = isSeed && garden.seeds[tool] <= 0;
  panel(ctx, r.x, r.y, r.w, r.h, selected ? '#ffe9b8' : '#fff8e6', selected ? '#c96f3f' : '#d9c08a');
  if (selected) {
    ctx.strokeStyle = '#c96f3f';
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.stroke();
  }
  const key = position + 1;
  text(ctx, `${key}`, r.x + 12, r.y + r.h / 2, 12, '#a08a68', 'left', '700');
  if (isSeed) {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(r.x + 34, r.y + r.h / 2, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(r.x + 34, r.y + r.h / 2 - 10, 7, 3.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool === 'water') {
    drawWateringCan(ctx, r.x + 30, r.y + r.h / 2 + 4, 0.45);
  } else if (tool === 'trowel') {
    ctx.strokeStyle = '#8a6f4d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(r.x + 28, r.y + r.h / 2 + 8);
    ctx.lineTo(r.x + 40, r.y + r.h / 2 - 8);
    ctx.stroke();
    ctx.fillStyle = '#b9c4c9';
    ctx.beginPath();
    ctx.moveTo(r.x + 40, r.y + r.h / 2 - 8);
    ctx.lineTo(r.x + 48, r.y + r.h / 2 - 2);
    ctx.lineTo(r.x + 42, r.y + r.h / 2 + 2);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#b98a4e';
    ctx.beginPath();
    ctx.ellipse(r.x + 34, r.y + r.h / 2 + 2, 11, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8b5e34';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(r.x + 34, r.y + r.h / 2 - 2, 11, Math.PI, 0);
    ctx.stroke();
  }
  const label = TOOL_LABELS[tool];
  text(ctx, label, r.x + 52, r.y + r.h / 2 - (isSeed ? 7 : 0), 13.5, disabled ? '#b09a7a' : '#4a3520', 'left', '700');
  if (isSeed) {
    const inSeason = inSeasonCrop(crop, garden.day);
    const price = sellPriceOf(tool, garden);
    text(ctx, `×${garden.seeds[tool]} · ${price} coins${inSeason ? ' ★' : ''}`, r.x + 52, r.y + r.h / 2 + 12, 11, inSeason ? '#b4761e' : '#8a6f4d', 'left');
    const buy = seedBuyRect(position);
    panel(ctx, buy.x, buy.y, buy.w, buy.h, garden.coins >= crop.seedCost ? '#e8f0d8' : '#efe8da', '#b9a06a');
    text(ctx, '+', buy.x + buy.w / 2, buy.y + buy.h / 2 + 1, 16, '#5a7a3a', 'center', '800');
  } else if (tool === 'harvest') {
    text(ctx, 'pick what is ripe', r.x + 52, r.y + r.h / 2 + 12, 11, '#8a6f4d', 'left');
  }
}

function drawHud(ctx, garden, season) {
  const h = LAYOUT.hud;
  ctx.fillStyle = '#3d2b1a';
  ctx.fillRect(h.x, h.y, h.w, h.h);
  ctx.fillStyle = '#5a4026';
  ctx.fillRect(h.x, h.y + h.h - 3, h.w, 3);
  text(ctx, 'Sunpatch Garden', 18, 31, 21, '#ffe9b8', 'left', '800', 'Georgia, serif');
  // Harvest income and coins, top centre-left.
  text(ctx, 'EARNED', 268, 20, 11, '#c9a86a', 'left', '700');
  text(ctx, String(garden.harvestIncome), 268, 44, 22, '#fff3d0', 'left', '800');
  text(ctx, 'COINS', 372, 20, 11, '#c9a86a', 'left', '700');
  text(ctx, `◉ ${garden.coins}`, 372, 44, 22, '#ffd94d', 'left', '800');
  text(ctx, `GOAL ${TARGET_SCORE}`, 486, 20, 11, '#c9a86a', 'left', '700');
  const goalFrac = Math.min(1, finalScore(garden) / TARGET_SCORE);
  ctx.fillStyle = '#5a4026';
  roundRectPath(ctx, 486, 34, 120, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#e9a13b';
  if (goalFrac > 0) {
    roundRectPath(ctx, 486, 34, 120 * goalFrac, 12, 6);
    ctx.fill();
  }
  // Season calendar: twelve day dots, coloured by season, today ringed.
  const shownDay = Math.min(garden.day, TOTAL_DAYS);
  text(ctx, `DAY ${shownDay} / ${TOTAL_DAYS}`, 648, 20, 11, '#c9a86a', 'left', '700');
  text(ctx, `${season.name}  ·  ${garden.weather}`, 648, 44, 16, '#fff3d0', 'left', '700');
  const calX = 880;
  for (let d = 1; d <= TOTAL_DAYS; d += 1) {
    const cx = calX + (d - 1) * 22;
    const s = SEASONS[Math.floor((d - 1) / DAYS_PER_SEASON)];
    ctx.fillStyle = d < shownDay ? '#6b543a' : s.color;
    ctx.beginPath();
    ctx.arc(cx, 31, d === shownDay ? 9 : 7, 0, Math.PI * 2);
    ctx.fill();
    if (d === shownDay) {
      ctx.strokeStyle = '#fff3d0';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, 31, 11, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (d % DAYS_PER_SEASON === 1) text(ctx, s.name.slice(0, 2), cx - 2, 52, 9, '#c9a86a', 'center', '700');
  }
  // Energy hearts, top right.
  const heartsX = 1136;
  text(ctx, 'ENERGY', heartsX - 58, 20, 11, '#c9a86a', 'left', '700');
  for (let i = 0; i < ENERGY_PER_DAY; i += 1) {
    drawHeart(ctx, heartsX + i * 10, 42, 4.5, i < garden.energy ? '#e85d75' : '#5a4026');
  }
}

function drawHeart(ctx, x, y, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.9);
  ctx.bezierCurveTo(x - size * 1.3, y, x - size * 0.6, y - size, x, y - size * 0.3);
  ctx.bezierCurveTo(x + size * 0.6, y - size, x + size * 1.3, y, x, y + size * 0.9);
  ctx.fill();
}

function drawBottomBar(ctx, garden, ui) {
  const b = LAYOUT.bottomBar;
  ctx.fillStyle = '#f3e6c8';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = '#d9c08a';
  ctx.fillRect(b.x, b.y, b.w, 2);
  const hint = ui.hoverBed !== null && ui.screen === SCREEN_PLAY
    ? `${garden.message}  —  ${hintFor(garden, ui.hoverBed)}`
    : garden.message;
  text(ctx, hint, b.x + 16, b.y + 20, 14, '#4a3520', 'left');
  const sel = garden.selectedTool;
  const selText = CROP_KEYS.includes(sel)
    ? `Holding: ${CROPS[sel].name} seed — click an empty bed to sow.`
    : `Holding: ${TOOL_LABELS[sel]} — click a bed to use it.`;
  text(ctx, selText, b.x + 16, b.y + 44, 12, '#8a6f4d', 'left');
  const btn = LAYOUT.endDayButton;
  const disabled = garden.over;
  panel(ctx, btn.x, btn.y, btn.w, btn.h, disabled ? '#d8cbb2' : '#c96f3f', '#8a4a22');
  text(ctx, '🌙  End Day  ⏎', btn.x + btn.w / 2, btn.y + btn.h / 2 + 1, 16, '#fff8e6', 'center', '800');
}

function hintFor(garden, bedIndex) {
  const bed = garden.beds[bedIndex];
  const tool = garden.selectedTool;
  if (tool === 'water') return bed.crop ? (bed.crop.watered ? 'already watered' : 'click to water') : 'nothing to water';
  if (tool === 'trowel') return bed.crop?.withered ? 'click to clear' : bed.crop?.weedy ? 'click to weed' : 'nothing to clear';
  if (tool === 'harvest') return bed.crop && bed.crop.growth >= CROPS[bed.crop.type].growDays ? 'click to harvest' : 'not ripe yet';
  return bed.crop ? 'bed is taken' : `sow ${CROPS[tool].name}`;
}

function drawCursorTool(ctx, garden, ui) {
  const { x, y } = ui.pointer;
  if (garden.selectedTool === 'water') {
    drawWateringCan(ctx, x + 18, y + 6, 0.8);
  } else if (CROP_KEYS.includes(garden.selectedTool)) {
    const crop = CROPS[garden.selectedTool];
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(x + 16, y + 8, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(x + 16, y - 1, 6, 3, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (garden.selectedTool === 'trowel') {
    ctx.strokeStyle = '#5a4630';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 16);
    ctx.lineTo(x + 20, y + 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#b98a4e';
    ctx.beginPath();
    ctx.ellipse(x + 16, y + 10, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTitleOverlay(ctx, garden) {
  ctx.fillStyle = 'rgba(40, 26, 12, 0.55)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  panel(ctx, 340, 130, 600, 430, '#fff8e6', '#c96f3f');
  text(ctx, 'Sunpatch Garden', 640, 186, 46, '#5a3a1a', 'center', '800', 'Georgia, serif');
  text(ctx, 'A small garden, a whole season, and twelve days to make it pay.', 640, 228, 16, '#7a5a34', 'center');
  text(ctx, 'Sow seeds, water them daily, pull the weeds,', 640, 286, 15, '#4a3520', 'center');
  text(ctx, 'and harvest before winter comes. In-season crops', 640, 310, 15, '#4a3520', 'center');
  text(ctx, 'grow twice as fast and sell for half as much again.', 640, 334, 15, '#4a3520', 'center');
  text(ctx, 'Radish loves Spring · Tomato loves Summer · Pumpkin loves Autumn', 640, 372, 14, '#b4761e', 'center', '700');
  text(ctx, 'Rain waters every bed for free — a cloudy day is a gift.', 640, 398, 14, '#5a7a9b', 'center');
  text(ctx, 'Click or press Enter to start', 640, 462, 18, '#c96f3f', 'center', '800');
  text(ctx, '1–6 tools · mouse to tend the beds · Enter ends the day · P pauses · M mutes', 640, 500, 12.5, '#8a6f4d', 'center');
  text(ctx, `Goal: finish with ${TARGET_SCORE} coins by the end of Day ${TOTAL_DAYS}.`, 640, 530, 13, '#4a3520', 'center', '700');
}

function drawPauseOverlay(ctx) {
  ctx.fillStyle = 'rgba(40, 26, 12, 0.6)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  panel(ctx, 440, 280, 400, 160, '#fff8e6', '#c96f3f');
  text(ctx, 'Paused', 640, 330, 34, '#5a3a1a', 'center', '800', 'Georgia, serif');
  text(ctx, 'Press P or Esc to keep gardening', 640, 380, 15, '#7a5a34', 'center');
}

function drawGameOverOverlay(ctx, garden) {
  ctx.fillStyle = 'rgba(40, 26, 12, 0.62)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  panel(ctx, 340, 120, 600, 460, '#fff8e6', '#c96f3f');
  text(ctx, garden.won ? '🌻  A Bumper Harvest!' : '❄️  Winter Has Come', 640, 178, 38, '#5a3a1a', 'center', '800', 'Georgia, serif');
  text(ctx, garden.won
    ? `You beat the goal of ${TARGET_SCORE} — the garden paid for itself.`
    : `The season ended short of the ${TARGET_SCORE} goal — but the soil remembers.`,
  640, 220, 15, '#7a5a34', 'center');
  text(ctx, 'FINAL SCORE', 640, 282, 13, '#a08a68', 'center', '800');
  text(ctx, String(finalScore(garden)), 640, 330, 56, '#c96f3f', 'center', '800', 'Georgia, serif');
  text(ctx, `Coins in the purse — harvest income ${garden.harvestIncome} along the way`, 640, 372, 14, '#4a3520', 'center');
  const parts = CROP_KEYS.map((k) => `${CROPS[k].name.split(' ')[1]} ×${garden.harvested[k]}`);
  text(ctx, `Harvested: ${parts.join('   ')}  ·  ${totalHarvested(garden)} crops in all`, 640, 402, 14, '#4a3520', 'center');
  text(ctx, `Twelve days, three seasons, one small garden — thanks for playing.`, 640, 446, 14, '#7a5a34', 'center');
  text(ctx, 'Press R to plant a new season', 640, 506, 16, '#c96f3f', 'center', '800');
}
