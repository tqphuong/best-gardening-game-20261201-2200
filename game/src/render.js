// All canvas drawing for Sunny Hollow Garden: the garden beds, crops at every
// growth stage, the watering can in hand, the seed and harvest inventories,
// the season calendar, and the title / report / game-over screens.
import {
  CROPS, DAYS_PER_SEASON, GOAL_COINS, SEASON_COLORS, SEASONS, TOTAL_DAYS,
  cropById, dayInSeason, seasonOf, sellPrice,
} from './crops.js';
import {
  BED_COUNT, CAN_CAPACITY, MAX_ENERGY, PLOTS_PER_BED, SCREEN_OVER,
  SCREEN_PLAY, SCREEN_REPORT, SCREEN_TITLE, growthStage, harvestBasketCount,
  harvestBasketValue, isMature, plotBlockedByCold,
} from './state.js';
import { sounds } from './audio.js';
import { actOnPlot, buySeed, endDay, refillCan, sellHarvest } from './state.js';

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;

// Layout
const SIDE_X = 0;
const SIDE_W = 300;
const GARDEN_X = 316;
const GARDEN_W = 1280 - GARDEN_X - 16;
const PLOT_W = 172;
const PLOT_H = 118;
const PLOT_GAP_X = 18;
const PLOT_GAP_Y = 16;
const BEDS_TOP = 118;
const BOTTOM_Y = 748;

export function plotRect(index) {
  const col = index % PLOTS_PER_BED;
  const row = Math.floor(index / PLOTS_PER_BED);
  return {
    x: GARDEN_X + col * (PLOT_W + PLOT_GAP_X),
    y: BEDS_TOP + row * (PLOT_H + PLOT_GAP_Y),
    w: PLOT_W,
    h: PLOT_H,
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = `${weight || '400'} ${size}px "Noto Sans", sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

/** Draw one crop plant at growth stage 0-4, centred at (cx, baseY). */
function drawPlant(ctx, crop, stage, cx, baseY, scale) {
  const s = scale || 1;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(s, s);
  if (stage === 0) {
    // Freshly sown seeds: three dots in the soil.
    ctx.fillStyle = '#5a3a1e';
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.arc(dx, -4, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 1) {
    // Sprout: two small leaves.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -14);
    ctx.stroke();
    ctx.fillStyle = crop.sprout;
    ctx.beginPath();
    ctx.ellipse(-8, -14, 9, 5, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(8, -14, 9, 5, 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 2) {
    // Growing: stem with several leaves.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4, -18, 0, -32);
    ctx.stroke();
    ctx.fillStyle = crop.sprout;
    for (const [dx, dy, rot] of [[-13, -16, -0.7], [13, -20, 0.7], [-10, -30, -0.4], [11, -32, 0.4]]) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, 11, 6, rot, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 3) {
    // Bushy, buds showing.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-4, -24, 0, -44);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, rot, rx] of [[-20, -18, -0.8, 15], [20, -22, 0.8, 15], [-16, -38, -0.5, 13], [17, -40, 0.5, 13], [0, -48, 0, 12]]) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, rx, 8, rot, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-10, -28], [12, -34], [0, -42]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Mature: full plant heavy with fruit, with a soft glow ring.
    ctx.strokeStyle = 'rgba(255, 215, 90, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -26, 40, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-5, -28, 2, -52);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, rot, rx] of [[-24, -22, -0.8, 17], [24, -26, 0.8, 17], [-19, -46, -0.5, 15], [20, -48, 0.5, 15], [0, -58, 0, 14]]) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, rx, 9, rot, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy, r] of [[-14, -30, 9], [14, -36, 9], [0, -50, 10], [-6, -44, 7], [10, -22, 7]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(dx - 3, dy - 3, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruit;
    }
  }
  ctx.restore();
}

/** Draw a weed tuft with a red badge, so it reads at a glance. */
function drawWeed(ctx, cx, baseY) {
  ctx.strokeStyle = '#57b25e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (const [dx, h] of [[-14, 26], [-6, 34], [0, 28], [7, 36], [15, 24]]) {
    ctx.moveTo(dx, baseY);
    ctx.quadraticCurveTo(dx + 3, baseY - h * 0.6, dx + 6, baseY - h);
  }
  ctx.stroke();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.arc(cx + 24, baseY - 34, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 15px "Noto Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', cx + 24, baseY - 33);
}

/** Draw a small watering can, used for the hand cursor and the can gauge. */
function drawWateringCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt || 0);
  ctx.scale(scale, scale);
  // Body
  ctx.fillStyle = '#3f8fbf';
  roundRect(ctx, -16, -12, 34, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#2f6f9f';
  roundRect(ctx, -16, 8, 34, 6, 3);
  ctx.fill();
  // Spout
  ctx.strokeStyle = '#3f8fbf';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(16, -4);
  ctx.lineTo(34, -16);
  ctx.stroke();
  ctx.fillStyle = '#2f6f9f';
  ctx.beginPath();
  ctx.arc(36, -17, 5, 0, Math.PI * 2);
  ctx.fill();
  // Handle
  ctx.strokeStyle = '#2f6f9f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-18, 0, 10, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();
  // Water drops from the spout
  ctx.fillStyle = '#7cc7f2';
  for (const [dx, dy, r] of [[40, -6, 3], [46, 2, 2.5], [38, 8, 2]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSidebar(ctx, state) {
  // Panel
  ctx.fillStyle = '#24401f';
  ctx.fillRect(SIDE_X, 0, SIDE_W, VIEW_HEIGHT);
  ctx.fillStyle = '#2e5228';
  ctx.fillRect(SIDE_X, 0, SIDE_W, 64);
  text(ctx, '🌻 SUNNY HOLLOW', 16, 26, 24, '#ffe9a8', '700');
  text(ctx, 'a little garden game', 16, 50, 13, '#b9d6a4', '400');

  let y = 84;
  // Coins + goal
  text(ctx, `🪙 ${state.coins} coins`, 16, y, 22, '#ffd94a', '700');
  text(ctx, `Goal: ${GOAL_COINS} by Day ${TOTAL_DAYS}`, 16, y + 22, 13, '#d7e8c8', '400');
  const goalRatio = Math.min(1, state.coins / GOAL_COINS);
  ctx.fillStyle = '#16280f';
  roundRect(ctx, 16, y + 34, SIDE_W - 32, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#ffd94a';
  roundRect(ctx, 16, y + 34, (SIDE_W - 32) * goalRatio, 12, 6);
  ctx.fill();
  y += 66;

  // Day / season / weather
  const season = seasonOf(state.day);
  text(ctx, `Day ${state.day} / ${TOTAL_DAYS}  •  ${season}`, 16, y, 17, '#ffffff', '700');
  text(ctx, `${state.weather.emoji} ${state.weather.name}   ⚡ ${state.energy}/${MAX_ENERGY}`, 16, y + 22, 14, '#d7e8c8', '400');
  ctx.fillStyle = SEASON_COLORS[season];
  roundRect(ctx, 16, y + 34, SIDE_W - 32, 6, 3);
  ctx.fill();
  y += 56;

  // Season calendar: 4 rows x 7 dots, current day ringed.
  text(ctx, "SEASON'S CALENDAR", 16, y, 13, '#ffe9a8', '700');
  y += 18;
  SEASONS.forEach((name, s) => {
    text(ctx, name.slice(0, 3), 16, y + s * 22, 12, name === season ? '#ffffff' : '#9dbb8d', '700');
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const dayNum = s * DAYS_PER_SEASON + d + 1;
      const cx = 62 + d * 32;
      const cy = y + s * 22;
      ctx.fillStyle = dayNum < state.day ? SEASON_COLORS[name] : '#3a5c33';
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
      if (dayNum === state.day) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 11, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (dayNum <= state.day) {
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 9px "Noto Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(d + 1), cx, cy + 0.5);
      }
    }
  });
  y += SEASONS.length * 22 + 12;

  // Seed inventory
  text(ctx, 'SEED POUCH — click to pick, + to buy', 16, y, 12, '#ffe9a8', '700');
  y += 8;
  state.seedRows = [];
  CROPS.forEach((crop, i) => {
    const rowY = y + i * 30;
    const inSeason = crop.best.includes(season);
    const selected = state.selectedCrop === crop.id;
    ctx.fillStyle = selected ? '#4a702f' : '#2a4a24';
    roundRect(ctx, 12, rowY, SIDE_W - 24, 26, 6);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffd94a';
      ctx.lineWidth = 2;
      roundRect(ctx, 12, rowY, SIDE_W - 24, 26, 6);
      ctx.stroke();
    }
    text(ctx, `${i + 1}`, 20, rowY + 13, 11, '#9dbb8d', '700');
    text(ctx, crop.emoji, 40, rowY + 13, 16, '#ffffff', '400');
    text(ctx, crop.name, 64, rowY + 13, 13, '#ffffff', '700');
    text(ctx, `×${state.seeds[crop.id]}`, 150, rowY + 13, 13, '#ffd94a', '700');
    text(ctx, `${crop.price}¢`, 196, rowY + 13, 12, '#d7e8c8', '400');
    if (inSeason) text(ctx, '★ BEST', 224, rowY + 13, 11, '#ffd94a', '700');
    // Buy button
    ctx.fillStyle = '#7a5a1e';
    roundRect(ctx, SIDE_W - 40, rowY + 3, 22, 20, 5);
    ctx.fill();
    text(ctx, '+', SIDE_W - 29, rowY + 14, 15, '#ffffff', '700', 'center');
    state.seedRows.push({ x: 12, y: rowY, w: SIDE_W - 24, h: 26, crop: crop.id, buyX: SIDE_W - 40, buyW: 22 });
  });
  y += CROPS.length * 30 + 10;

  // Harvest inventory + sell
  text(ctx, 'HARVEST BASKET', 16, y, 12, '#ffe9a8', '700');
  const basketCount = harvestBasketCount(state);
  const basketValue = harvestBasketValue(state);
  text(ctx, basketCount > 0 ? `worth ${basketValue}¢` : 'empty', 150, y, 12, '#d7e8c8', '400');
  y += 10;
  const perRow = 3;
  CROPS.forEach((crop, i) => {
    const col = i % perRow;
    const row = Math.floor(i / perRow);
    const bx = 16 + col * 92;
    const by = y + row * 30;
    ctx.fillStyle = '#2a4a24';
    roundRect(ctx, bx, by, 84, 26, 6);
    ctx.fill();
    text(ctx, crop.emoji, bx + 8, by + 13, 15, '#ffffff', '400');
    text(ctx, `×${state.harvest[crop.id]}`, bx + 32, by + 13, 13, '#ffffff', '700');
  });
  y += Math.ceil(CROPS.length / perRow) * 30 + 6;
  state.sellButton = { x: 16, y, w: SIDE_W - 32, h: 30 };
  ctx.fillStyle = basketCount > 0 ? '#c98a1b' : '#4a5a44';
  roundRect(ctx, state.sellButton.x, y, state.sellButton.w, 30, 7);
  ctx.fill();
  text(ctx, basketCount > 0 ? `SELL HARVEST  (+${basketValue}¢)  [V]` : 'SELL HARVEST  [V]', 150, y + 15, 14, '#ffffff', '700', 'center');
  y += 42;

  // Watering can gauge + pond
  drawWateringCan(ctx, 34, y + 12, 0.9, -0.15);
  text(ctx, `Watering can  ${state.can}/${CAN_CAPACITY}`, 62, y + 6, 14, '#ffffff', '700');
  text(ctx, 'Click the pond to refill (1⚡)', 62, y + 24, 12, '#9dbb8d', '400');
  for (let i = 0; i < CAN_CAPACITY; i += 1) {
    ctx.fillStyle = i < state.can ? '#7cc7f2' : '#3a5c33';
    ctx.beginPath();
    ctx.arc(66 + i * 16, y + 40, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  state.pondButton = { x: 210, y: y - 4, w: 74, h: 30 };
  ctx.fillStyle = '#2f6f9f';
  roundRect(ctx, 210, y - 4, 74, 30, 7);
  ctx.fill();
  text(ctx, '💧 Pond', 247, y + 11, 13, '#ffffff', '700', 'center');
}

function drawGarden(ctx, state, input) {
  // Sky + grass backdrop
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  sky.addColorStop(0, '#bfe6f2');
  sky.addColorStop(0.5, '#dff3d8');
  sky.addColorStop(1, '#cfe8b0');
  ctx.fillStyle = sky;
  ctx.fillRect(GARDEN_X, 0, GARDEN_W, VIEW_HEIGHT);

  // Header
  text(ctx, '🌱 Your Garden', GARDEN_X + 4, 30, 24, '#24401f', '700');
  const season = seasonOf(state.day);
  text(ctx, `${season} · Day ${dayInSeason(state.day)} of ${DAYS_PER_SEASON} · ${state.weather.emoji} ${state.weather.name}`, GARDEN_X + 4, 56, 14, '#4a6b3a', '400');
  text(ctx, 'Click a bed: plant · water · harvest · pull weeds', GARDEN_X + 4, 80, 13, '#5a7a4a', '400');

  // Tool indicator
  const toolLabel = state.tool === 'water' ? '💧 Watering can in hand' : state.tool === 'hand' ? '✋ Hand — tend & harvest' : `🌱 Planting: ${cropById(state.selectedCrop).name}`;
  ctx.fillStyle = '#24401f';
  roundRect(ctx, GARDEN_X + 640, 14, 300, 34, 8);
  ctx.fill();
  text(ctx, toolLabel, GARDEN_X + 655, 31, 14, '#ffe9a8', '700');

  // Beds
  for (let b = 0; b < BED_COUNT; b += 1) {
    const bedY = BEDS_TOP + b * (PLOT_H + PLOT_GAP_Y) - 8;
    ctx.fillStyle = '#8a5a30';
    roundRect(ctx, GARDEN_X - 6, bedY, PLOT_W * PLOTS_PER_BED + PLOT_GAP_X * (PLOTS_PER_BED - 1) + 12, PLOT_H + 16, 12);
    ctx.fill();
    ctx.fillStyle = '#a06b3a';
    roundRect(ctx, GARDEN_X - 6, bedY, PLOT_W * PLOTS_PER_BED + PLOT_GAP_X * (PLOTS_PER_BED - 1) + 12, 8, 6);
    ctx.fill();
  }

  // Plots
  state.plots.forEach((plot, i) => {
    const r = plotRect(i);
    const hovered = input && input.hoverPlot === i;
    const cursor = state.selectedPlot === i;
    ctx.fillStyle = plot.water > 0 ? '#6b4423' : '#7d4f27';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    // Soil furrows
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 2;
    for (const fy of [r.y + 30, r.y + 60, r.y + 90]) {
      ctx.beginPath();
      ctx.moveTo(r.x + 10, fy);
      ctx.lineTo(r.x + r.w - 10, fy);
      ctx.stroke();
    }
    const cx = r.x + r.w / 2;
    const baseY = r.y + r.h - 16;
    if (plot.weed) drawWeed(ctx, cx, baseY);
    if (plot.crop) {
      const crop = cropById(plot.crop);
      drawPlant(ctx, crop, growthStage(plot), cx, baseY, 1);
      if (plot.aphids) {
        ctx.fillStyle = '#c0392b';
        ctx.beginPath();
        ctx.arc(r.x + r.w - 18, r.y + 18, 11, 0, Math.PI * 2);
        ctx.fill();
        text(ctx, '!', r.x + r.w - 18, r.y + 19, 14, '#ffffff', '700', 'center');
        text(ctx, 'aphids!', cx, r.y + 16, 11, '#c0392b', '700', 'center');
      }
      if (isMature(plot)) {
        text(ctx, 'READY!', cx, r.y + 16, 13, '#ffd94a', '700', 'center');
      } else if (plotBlockedByCold(plot, season)) {
        text(ctx, '❄ too cold', cx, r.y + 16, 11, '#bfe3ff', '700', 'center');
      } else if (plot.water === 0) {
        text(ctx, '💧 thirsty', cx, r.y + 16, 11, '#9fd4ff', '700', 'center');
      }
    } else if (!plot.weed) {
      text(ctx, 'empty bed', cx, r.y + r.h / 2, 12, 'rgba(255,255,255,0.35)', '400', 'center');
    }
    if (cursor) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (hovered) {
      ctx.strokeStyle = '#ffd94a';
      ctx.lineWidth = 3;
      roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9);
      ctx.stroke();
    }
  });

  // Rain drops when rainy
  if (state.weather.id === 'rain' && state.screen === SCREEN_PLAY) {
    ctx.strokeStyle = 'rgba(120, 170, 220, 0.7)';
    ctx.lineWidth = 2;
    const t = Date.now() / 40;
    for (let i = 0; i < 40; i += 1) {
      const x = GARDEN_X + ((i * 97 + t * 3) % GARDEN_W);
      const y = ((i * 61 + t * 9) % 700) + 40;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 14);
      ctx.stroke();
    }
  }

  // Message line
  const msgColor = state.messageKind === 'bad' ? '#a93226' : state.messageKind === 'good' ? '#1e6b34' : '#24401f';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  roundRect(ctx, GARDEN_X, 668, GARDEN_W, 34, 8);
  ctx.fill();
  text(ctx, state.message, GARDEN_X + 14, 685, 15, msgColor, '600');

  // Bottom bar: hints + End Day
  text(ctx, 'Keys: 1–6 seeds · Space act · B buy seed · V sell · C can · Enter end day · P pause · M mute', GARDEN_X + 4, BOTTOM_Y + 14, 13, '#4a6b3a', '400');
  state.endDayButton = { x: 1090, y: BOTTOM_Y - 6, w: 170, h: 40 };
  ctx.fillStyle = '#2e7d32';
  roundRect(ctx, 1090, BOTTOM_Y - 6, 170, 40, 9);
  ctx.fill();
  text(ctx, '🌙 End Day [Enter]', 1175, BOTTOM_Y + 14, 15, '#ffffff', '700', 'center');
  state.pauseButton = { x: 1010, y: BOTTOM_Y - 6, w: 70, h: 40 };
  ctx.fillStyle = '#5a6b52';
  roundRect(ctx, 1010, BOTTOM_Y - 6, 70, 40, 9);
  ctx.fill();
  text(ctx, state.paused ? '▶ Play' : '⏸ Pause', 1045, BOTTOM_Y + 14, 13, '#ffffff', '700', 'center');
  state.muteButton = { x: 930, y: BOTTOM_Y - 6, w: 70, h: 40 };
  ctx.fillStyle = '#5a6b52';
  roundRect(ctx, 930, BOTTOM_Y - 6, 70, 40, 9);
  ctx.fill();
  text(ctx, state.muted ? '🔇 Muted' : '🔊 Sound', 965, BOTTOM_Y + 14, 13, '#ffffff', '700', 'center');

  // Watering can follows the mouse when the can is in hand or over a thirsty crop.
  if (input && input.mouseX > GARDEN_X && input.mouseY > 0 && input.mouseY < 720) {
    const hover = input.hoverPlot >= 0 ? state.plots[input.hoverPlot] : null;
    if (state.tool === 'water' || (hover && hover.crop && !isMature(hover) && hover.water < 2)) {
      drawWateringCan(ctx, input.mouseX + 18, input.mouseY - 8, 0.8, -0.25);
    }
  } else if (state.tool === 'water') {
    // Keyboard play (and screenshots): the can rests by the selected bed.
    const r = plotRect(state.selectedPlot);
    drawWateringCan(ctx, r.x + r.w - 30, r.y + r.h - 12, 0.65, -0.25);
  }
}

function drawOverlayPanel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20, 30, 16, 0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = '#fdf8e7';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#c98a1b';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();
}

function drawTitle(ctx, state) {
  drawGarden(ctx, state, null);
  drawOverlayPanel(ctx, 340, 130, 600, 480);
  text(ctx, '🌻', 640, 210, 64, '#000000', '400', 'center');
  text(ctx, 'SUNNY HOLLOW', 640, 275, 44, '#24401f', '700', 'center');
  text(ctx, 'Grow a little garden through four seasons.', 640, 315, 17, '#5a6b3a', '400', 'center');
  text(ctx, 'Plant seeds · water them · pull weeds · shoo aphids', 640, 350, 15, '#24401f', '600', 'center');
  text(ctx, 'Harvest, sell, and earn 200 coins before Winter ends!', 640, 376, 15, '#24401f', '600', 'center');
  text(ctx, 'In-season crops grow faster and sell for 1.5×.', 640, 402, 15, '#7a5a1e', '600', 'center');
  ctx.fillStyle = '#2e7d32';
  roundRect(ctx, 490, 440, 300, 54, 10);
  ctx.fill();
  text(ctx, '▶  Click or press Enter to play', 640, 467, 18, '#ffffff', '700', 'center');
  text(ctx, 'Mouse + keyboard: arrows move · Space acts · 1–6 pick seeds', 640, 530, 13, '#5a6b3a', '400', 'center');
  text(ctx, 'An original game made for the make.fun gardening bounty.', 640, 560, 12, '#8a9a7a', '400', 'center');
}

function drawReport(ctx, state) {
  drawGarden(ctx, state, null);
  const report = state.report;
  drawOverlayPanel(ctx, 390, 170, 500, 400);
  text(ctx, `☀️ Morning of Day ${report.day} — ${report.season}`, 640, 215, 22, '#24401f', '700', 'center');
  text(ctx, `${report.weather.emoji} ${report.weather.name} today`, 640, 248, 15, '#5a6b3a', '400', 'center');
  report.lines.forEach((line, i) => {
    text(ctx, `•  ${line}`, 430, 292 + i * 28, 15, '#24401f', '400');
  });
  ctx.fillStyle = '#2e7d32';
  roundRect(ctx, 520, 480, 240, 48, 10);
  ctx.fill();
  text(ctx, 'Start Day ' + report.day + '  [Enter]', 640, 504, 16, '#ffffff', '700', 'center');
}

function drawGameOver(ctx, state) {
  drawGarden(ctx, state, null);
  drawOverlayPanel(ctx, 340, 140, 600, 470);
  text(ctx, state.won ? '🏆' : '🥕', 640, 205, 56, '#000000', '400', 'center');
  text(ctx, state.won ? 'A Bountiful Year!' : 'The Year Is Over', 640, 265, 36, '#24401f', '700', 'center');
  text(ctx, state.won
    ? `You earned ${state.coins} coins — past the ${GOAL_COINS}-coin goal!`
    : `You earned ${state.coins} coins — the ${GOAL_COINS}-coin goal slipped away.`,
  640, 305, 16, '#5a6b3a', '400', 'center');
  const rows = [
    ['Coins earned selling crops', `${state.earned}¢`],
    ['Crops planted', String(state.plantedCount)],
    ['Crops harvested', String(state.harvestedCount)],
    ['Final purse', `${state.coins} coins`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 350 + i * 30;
    text(ctx, label, 430, y, 15, '#24401f', '400');
    text(ctx, value, 850, y, 15, '#24401f', '700', 'right');
  });
  text(ctx, 'Tip: plant in-season crops and keep every bed watered.', 640, 500, 14, '#7a5a1e', '600', 'center');
  text(ctx, 'Press Enter to play again', 640, 545, 15, '#2e7d32', '700', 'center');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20, 30, 16, 0.6)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  text(ctx, '⏸  Paused', 640, 380, 40, '#ffffff', '700', 'center');
  text(ctx, 'Press P to keep gardening', 640, 425, 16, '#ffe9a8', '400', 'center');
}

/** Draw the whole game for the current state. */
export function render(ctx, state, input) {
  ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  if (state.screen === SCREEN_TITLE) { drawTitle(ctx, state); return; }
  drawGarden(ctx, state, input);
  drawSidebar(ctx, state);
  if (state.screen === SCREEN_REPORT) drawReport(ctx, state);
  else if (state.screen === SCREEN_OVER) drawGameOver(ctx, state);
  else if (state.paused) drawPaused(ctx);
}

/** All clickable zones for the current screen, in priority order. */
export function clickZones(state) {
  const zones = [];
  if (state.screen !== SCREEN_PLAY || state.paused) return zones;
  // Plots
  state.plots.forEach((plot, i) => {
    const r = plotRect(i);
    zones.push({
      ...r,
      action() {
        state.selectedPlot = i;
        const wasWeed = plot.weed;
        const wasMature = plot.crop && isMature(plot);
        const wasAphids = plot.aphids;
        const hadCrop = !!plot.crop;
        if (actOnPlot(state, i)) {
          if (wasWeed || wasAphids) sounds.weed();
          else if (wasMature) sounds.harvest();
          else if (hadCrop) sounds.water();
          else sounds.plant();
        } else {
          sounds.error();
        }
      },
    });
  });
  // Seed rows: click selects, the + button buys.
  (state.seedRows || []).forEach((row) => {
    zones.push({
      x: row.buyX, y: row.y + 3, w: row.buyW, h: 20,
      action() { if (buySeed(state, row.crop)) sounds.coin(); else sounds.error(); },
    });
    zones.push({
      x: row.x, y: row.y, w: row.w, h: row.h,
      action() {
        state.selectedCrop = row.crop;
        state.tool = 'seed';
        const crop = cropById(row.crop);
        state.message = `${crop.name} ${crop.emoji} selected — ${crop.blurb}`;
        sounds.click();
      },
    });
  });
  if (state.sellButton) {
    zones.push({
      ...state.sellButton,
      action() { if (sellHarvest(state)) sounds.coin(); else sounds.error(); },
    });
  }
  if (state.pondButton) {
    zones.push({
      ...state.pondButton,
      action() { if (refillCan(state)) sounds.water(); else sounds.error(); },
    });
  }
  if (state.endDayButton) {
    zones.push({
      ...state.endDayButton,
      action() { endDay(state); sounds.day(); },
    });
  }
  if (state.pauseButton) {
    zones.push({
      ...state.pauseButton,
      action() { state.paused = true; state.message = 'Paused — press P to keep gardening.'; sounds.click(); },
    });
  }
  if (state.muteButton) {
    zones.push({
      ...state.muteButton,
      action() {
        state.muted = !state.muted;
        state.message = state.muted ? 'Sound off. Press M to unmute.' : 'Sound on.';
        sounds.click();
      },
    });
  }
  return zones;
}
