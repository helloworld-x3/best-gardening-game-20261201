// Sunpatch Garden — keyboard and mouse state, translated into canvas coordinates.
// main.js asks this module what the player did; it never changes the garden itself.

import { LAYOUT, TOOL_KEYS, bedRect, seedBuyRect, toolButtonRect } from './config.js';

/** Pointer position in canvas pixels, or null before the first move. */
export function createPointer(canvas) {
  const pointer = { x: 0, y: 0, inside: false, down: false };
  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  };
  canvas.addEventListener('pointermove', (event) => {
    const pos = toCanvas(event);
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.inside = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const pos = toCanvas(event);
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.inside = true;
    pointer.down = true;
  });
  canvas.addEventListener('pointerup', () => { pointer.down = false; });
  canvas.addEventListener('pointerleave', () => { pointer.inside = false; });
  return pointer;
}

function insideRect(pos, rect) {
  return pos.x >= rect.x && pos.x <= rect.x + rect.w && pos.y >= rect.y && pos.y <= rect.y + rect.h;
}

/** Which clickable thing sits under `pos`: a bed, a tool, a buy button, End Day, or nothing. */
export function hitTest(pos) {
  if (insideRect(pos, LAYOUT.endDayButton)) return { kind: 'endDay' };
  for (let i = 0; i < 6; i += 1) {
    if (insideRect(pos, bedRect(i))) return { kind: 'bed', index: i };
  }
  for (let i = 0; i < 3; i += 1) {
    if (insideRect(pos, seedBuyRect(i))) return { kind: 'buy', cropIndex: i };
  }
  for (let i = 0; i < 6; i += 1) {
    if (insideRect(pos, toolButtonRect(i))) return { kind: 'tool', toolIndex: i };
  }
  return { kind: 'none' };
}

/**
 * Wire the keyboard: number keys pick tools, Enter/Space ends the day, P pauses,
 * M mutes, R restarts from game over. Each key calls back into main.js.
 */
export function bindKeys(actions) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (TOOL_KEYS[event.key]) {
      actions.onTool(TOOL_KEYS[event.key]);
      event.preventDefault();
    } else if (event.key === 'Enter' || event.key === ' ') {
      actions.onEndDay();
      event.preventDefault();
    } else if (key === 'p' || key === 'escape') {
      actions.onPause();
    } else if (key === 'm') {
      actions.onMute();
    } else if (key === 'r') {
      actions.onRestart();
    }
  });
}
