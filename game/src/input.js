// Keyboard and mouse input for Sunny Hollow Garden.
// Mouse: click plots, seed rows, buttons. Keyboard: arrows move the plot cursor,
// 1-6 pick a seed, Space acts on the cursor plot, Enter ends the day,
// P pause, M mute, B buy a seed, S sell the harvest.
import { CROPS } from './crops.js';
import {
  BED_COUNT, PLOTS_PER_BED, SCREEN_OVER, SCREEN_PLAY, SCREEN_REPORT,
  SCREEN_TITLE, actOnPlot, buySeed, dismissReport, endDay, refillCan,
  sellHarvest,
} from './state.js';
import { setMuted, sounds } from './audio.js';

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;

export function createInput(canvas, state) {
  const input = {
    mouseX: -1,
    mouseY: -1,
    hoverPlot: -1,
    hoverSeed: null,
    hoverButton: null,
  };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = VIEW_WIDTH / rect.width;
    const scaleY = VIEW_HEIGHT / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.hoverPlot = -1;
    for (let i = 0; i < BED_COUNT * PLOTS_PER_BED; i += 1) {
      const r = plotRect(i);
      if (p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h) {
        input.hoverPlot = i;
        break;
      }
    }
  });
  canvas.addEventListener('mouseleave', () => {
    input.mouseX = -1;
    input.mouseY = -1;
    input.hoverPlot = -1;
  });

  canvas.addEventListener('click', (event) => {
    const p = canvasPoint(event);
    handleClick(state, p.x, p.y);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    handleKey(state, event);
  });

  return input;
}

function moveCursor(state, dx, dy) {
  const col = state.selectedPlot % PLOTS_PER_BED;
  const row = Math.floor(state.selectedPlot / PLOTS_PER_BED);
  const nextCol = Math.min(PLOTS_PER_BED - 1, Math.max(0, col + dx));
  const nextRow = Math.min(BED_COUNT - 1, Math.max(0, row + dy));
  state.selectedPlot = nextRow * PLOTS_PER_BED + nextCol;
}

function handleKey(state, event) {
  const key = event.key.toLowerCase();
  if (key === 'm') {
    state.muted = !state.muted;
    setMuted(state.muted);
    state.message = state.muted ? 'Sound off. Press M to unmute.' : 'Sound on.';
    return;
  }
  if (key === 'p' && state.screen === SCREEN_PLAY) {
    state.paused = !state.paused;
    state.message = state.paused ? 'Paused — press P to keep gardening.' : 'Back to the garden!';
    return;
  }
  if (state.screen === SCREEN_TITLE) {
    if (key === 'enter' || key === ' ') {
      state.screen = SCREEN_PLAY;
      sounds.day();
    }
    return;
  }
  if (state.screen === SCREEN_REPORT) {
    if (key === 'enter' || key === ' ') dismissReport(state);
    return;
  }
  if (state.screen === SCREEN_OVER) {
    if (key === 'enter' || key === 'r') {
      const seed = state.seed;
      const fresh = state;
      Object.assign(fresh, { seed });
      window.location.reload();
    }
    return;
  }
  if (state.paused) return;
  if (key === 'arrowleft' || key === 'a') { moveCursor(state, -1, 0); event.preventDefault(); }
  else if (key === 'arrowright' || key === 'd') { moveCursor(state, 1, 0); event.preventDefault(); }
  else if (key === 'arrowup' || key === 'w') { moveCursor(state, 0, -1); event.preventDefault(); }
  else if (key === 'arrowdown' || key === 's') { moveCursor(state, 0, 1); event.preventDefault(); }
  else if (key >= '1' && key <= '6') {
    const crop = CROPS[Number(key) - 1];
    if (crop) {
      state.selectedCrop = crop.id;
      state.tool = 'seed';
      state.message = `${crop.name} ${crop.emoji} selected — ${crop.blurb}`;
      sounds.click();
    }
  } else if (key === ' ') {
    if (actOnPlot(state, state.selectedPlot)) sounds.plant();
    event.preventDefault();
  } else if (key === 'enter') {
    endDay(state);
    sounds.day();
  } else if (key === 'b') {
    if (buySeed(state, state.selectedCrop)) sounds.coin();
  } else if (key === 'v') {
    if (sellHarvest(state)) sounds.coin();
  } else if (key === 'c') {
    state.tool = state.tool === 'water' ? 'seed' : 'water';
    state.message = state.tool === 'water'
      ? 'Watering can in hand — click a thirsty crop.'
      : 'Seed pouch in hand — click an empty bed.';
  }
}

// Click zones are defined in render.js and exported here through the layout table.
import { clickZones, plotRect } from './render.js';

function handleClick(state, x, y) {
  if (state.screen === SCREEN_TITLE) {
    state.screen = SCREEN_PLAY;
    sounds.day();
    return;
  }
  if (state.screen === SCREEN_REPORT) {
    dismissReport(state);
    sounds.click();
    return;
  }
  if (state.screen === SCREEN_OVER) return;
  if (state.paused) {
    state.paused = false;
    return;
  }
  const zones = clickZones(state);
  for (const zone of zones) {
    if (x >= zone.x && x < zone.x + zone.w && y >= zone.y && y < zone.y + zone.h) {
      zone.action();
      return;
    }
  }
}
