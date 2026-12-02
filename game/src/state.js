// Game state and rules for Sunny Hollow Garden: planting, watering, growth,
// weeds, aphids, harvest, selling, days and seasons.
import {
  CROPS, GOAL_COINS, TOTAL_DAYS, cropById, nightlyGrowth,
  rollWeather, seasonOf, sellPrice,
} from './crops.js';
import { intBetween, makeRng } from './random.js';

export const PLOTS_PER_BED = 5;
export const BED_COUNT = 4;
export const MAX_ENERGY = 24;
export const CAN_CAPACITY = 6;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_REPORT = 'report';
export const SCREEN_OVER = 'over';

/** A fresh plot: nothing planted, damp soil, no weed. */
function freshPlot() {
  return { crop: null, progress: 0, water: 0, weed: false, aphids: false };
}

export function createState(seed) {
  const rng = makeRng(seed);
  const plots = [];
  for (let i = 0; i < BED_COUNT * PLOTS_PER_BED; i += 1) plots.push(freshPlot());
  return {
    seed,
    rng,
    screen: SCREEN_TITLE,
    day: 1,
    coins: 30,
    energy: MAX_ENERGY,
    can: CAN_CAPACITY,
    weather: rollWeather(rng),
    seeds: { lettuce: 3, carrot: 2, sunflower: 2, tomato: 1, strawberry: 1, pumpkin: 0 },
    harvest: { lettuce: 0, carrot: 0, sunflower: 0, tomato: 0, strawberry: 0, pumpkin: 0 },
    plots,
    selectedCrop: 'tomato',
    selectedPlot: 6,
    tool: 'seed', // 'seed' | 'water' | 'hand'
    paused: false,
    muted: false,
    message: 'Welcome to Sunny Hollow! Plant a seed to begin.',
    messageKind: 'info',
    report: null,
    earned: 0,
    harvestedCount: 0,
    plantedCount: 0,
    won: false,
    dayLog: [],
  };
}

export function growthStage(plot) {
  if (!plot.crop) return -1;
  const crop = cropById(plot.crop);
  const need = crop.growNights * 2;
  const ratio = Math.min(1, plot.progress / need);
  if (ratio >= 1) return 4; // mature
  if (ratio >= 0.66) return 3;
  if (ratio >= 0.33) return 2;
  if (ratio > 0) return 1;
  return 0; // just sown
}

export function isMature(plot) {
  return plot.crop !== null && growthStage(plot) === 4;
}

export function plotBlockedByCold(plot, season) {
  if (!plot.crop) return false;
  const crop = cropById(plot.crop);
  return season === 'Winter' && !crop.hardy;
}

function setMessage(state, text, kind) {
  state.message = text;
  state.messageKind = kind || 'info';
}

function spendEnergy(state, amount) {
  if (state.energy < amount) {
    setMessage(state, 'Out of energy! End the day to rest.', 'bad');
    return false;
  }
  state.energy -= amount;
  return true;
}

/** Plant the selected seed in plot `i`. Returns true when something happened. */
export function plantSeed(state, i) {
  const plot = state.plots[i];
  if (plot.crop) { setMessage(state, 'Something already grows here.', 'bad'); return false; }
  if (plot.weed) { setMessage(state, 'Pull the weed first!', 'bad'); return false; }
  const crop = cropById(state.selectedCrop);
  if (state.seeds[crop.id] <= 0) {
    setMessage(state, `No ${crop.name} seeds left — buy more in the seed box.`, 'bad');
    return false;
  }
  if (!spendEnergy(state, 1)) return false;
  state.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.progress = 0;
  plot.water = 0;
  state.plantedCount += 1;
  setMessage(state, `Planted ${crop.name} ${crop.emoji}. Water it so it grows tonight!`, 'good');
  return true;
}

/** Water plot `i` from the can. */
export function waterPlot(state, i) {
  const plot = state.plots[i];
  if (!plot.crop) { setMessage(state, 'Nothing planted here to water.', 'bad'); return false; }
  if (plot.water >= 2) { setMessage(state, 'This soil is soaked already.', 'bad'); return false; }
  if (state.can <= 0) { setMessage(state, 'The can is empty! Click the pond to refill.', 'bad'); return false; }
  if (!spendEnergy(state, 1)) return false;
  state.can -= 1;
  plot.water += 1;
  setMessage(state, 'Splish splash — watered! 💧', 'good');
  return true;
}

/** Harvest a mature crop from plot `i`. */
export function harvestPlot(state, i) {
  const plot = state.plots[i];
  if (!plot.crop) { setMessage(state, 'Nothing to harvest here.', 'bad'); return false; }
  if (!isMature(plot)) { setMessage(state, 'Not ripe yet — wait for it to grow.', 'bad'); return false; }
  if (!spendEnergy(state, 1)) return false;
  const crop = cropById(plot.crop);
  const season = seasonOf(state.day);
  let value = sellPrice(crop, season);
  if (plot.aphids) value = Math.max(1, Math.floor(value / 2));
  state.harvest[crop.id] += 1;
  state.harvestedCount += 1;
  state.plots[i] = freshPlot();
  setMessage(
    state,
    `Harvested ${crop.name} ${crop.emoji} — worth ${value} coins at the stall. Sell it in the harvest box!`,
    'good',
  );
  return true;
}

/** Pull a weed or shoo aphids off plot `i`. */
export function tendPlot(state, i) {
  const plot = state.plots[i];
  if (plot.weed) {
    if (!spendEnergy(state, 1)) return false;
    plot.weed = false;
    setMessage(state, 'Weed pulled. The bed is clear again.', 'good');
    return true;
  }
  if (plot.aphids) {
    if (!spendEnergy(state, 1)) return false;
    plot.aphids = false;
    setMessage(state, 'Aphids shooed away!', 'good');
    return true;
  }
  return false;
}

/** The smart click: weed first, then harvest, then water, then plant. */
export function actOnPlot(state, i) {
  const plot = state.plots[i];
  if (plot.weed || plot.aphids) return tendPlot(state, i);
  if (plot.crop && isMature(plot)) return harvestPlot(state, i);
  if (plot.crop && plot.water < 2 && state.can > 0) return waterPlot(state, i);
  if (!plot.crop) return plantSeed(state, i);
  if (plot.crop && plot.water >= 2) {
    setMessage(state, 'Already watered. It will grow tonight.', 'info');
    return false;
  }
  return waterPlot(state, i);
}

/** Buy one seed of crop `id` with coins. */
export function buySeed(state, id) {
  const crop = cropById(id);
  if (state.coins < crop.price) {
    setMessage(state, `Not enough coins for ${crop.name} seeds (${crop.price}¢).`, 'bad');
    return false;
  }
  state.coins -= crop.price;
  state.seeds[id] += 1;
  setMessage(state, `Bought 1 ${crop.name} seed for ${crop.price}¢.`, 'good');
  return true;
}

/** Sell the whole harvest basket for coins. */
export function sellHarvest(state) {
  const season = seasonOf(state.day);
  let total = 0;
  let count = 0;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id];
    if (n > 0) {
      total += n * sellPrice(crop, season);
      count += n;
      state.harvest[crop.id] = 0;
    }
  }
  if (count === 0) {
    setMessage(state, 'Harvest basket is empty — nothing to sell.', 'bad');
    return false;
  }
  state.coins += total;
  state.earned += total;
  setMessage(state, `Sold ${count} crops for ${total} coins! 🪙`, 'good');
  return true;
}

/** Refill the watering can at the pond (free, costs 1 energy). */
export function refillCan(state) {
  if (state.can >= CAN_CAPACITY) {
    setMessage(state, 'The can is already full.', 'info');
    return false;
  }
  if (!spendEnergy(state, 1)) return false;
  state.can = CAN_CAPACITY;
  setMessage(state, 'Can refilled at the pond. 💧', 'good');
  return true;
}

function overnightGrowth(state) {
  const season = seasonOf(state.day);
  const lines = [];
  let grew = 0;
  let stalled = 0;
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    const crop = cropById(plot.crop);
    if (plot.aphids) { stalled += 1; continue; }
    if (plot.water <= 0) { stalled += 1; continue; }
    const gain = nightlyGrowth(crop, season);
    if (gain === 0) { stalled += 1; continue; }
    plot.progress = Math.min(crop.growNights * 2, plot.progress + gain);
    plot.water -= 1;
    grew += 1;
  }
  if (grew > 0) lines.push(`${grew} crop${grew > 1 ? 's' : ''} grew overnight.`);
  if (stalled > 0) lines.push(`${stalled} crop${stalled > 1 ? 's' : ''} stalled — dry soil, aphids, or winter cold.`);
  return lines;
}

function morningWeedsAndPests(state) {
  const lines = [];
  const empty = state.plots.map((p, i) => i).filter((i) => !state.plots[i].crop && !state.plots[i].weed);
  const weedCount = intBetween(state.rng, 0, 2);
  for (let n = 0; n < weedCount && empty.length > 0; n += 1) {
    const pickIndex = Math.floor(state.rng() * empty.length);
    state.plots[empty.splice(pickIndex, 1)[0]].weed = true;
  }
  if (weedCount > 0) lines.push(`${weedCount} weed${weedCount > 1 ? 's' : ''} sprouted in empty beds.`);
  const growing = state.plots.map((p, i) => i).filter((i) => state.plots[i].crop && !isMature(state.plots[i]) && !state.plots[i].aphids);
  if (growing.length > 0 && state.rng() < 0.35) {
    const target = growing[Math.floor(state.rng() * growing.length)];
    state.plots[target].aphids = true;
    lines.push(`Aphids found a ${cropById(state.plots[target].crop).name}! Click the plot to shoo them.`);
  }
  return lines;
}

/** End the day: grow crops, roll tomorrow's weather, spawn weeds/pests. */
export function endDay(state) {
  if (state.screen === SCREEN_OVER) return;
  const lines = overnightGrowth(state);
  state.day += 1;
  if (state.day > TOTAL_DAYS) {
    state.won = state.coins >= GOAL_COINS;
    state.screen = SCREEN_OVER;
    setMessage(state, state.won ? 'You did it!' : 'The year is over.', state.won ? 'good' : 'bad');
    return;
  }
  state.weather = rollWeather(state.rng);
  if (state.weather.id === 'rain') {
    for (const plot of state.plots) if (plot.crop) plot.water = Math.min(2, plot.water + 1);
    lines.push('Rain watered every planted bed. 🌧️');
  }
  lines.push(...morningWeedsAndPests(state));
  const newSeason = state.day % 7 === 1;
  if (newSeason) lines.push(`A new season begins: ${seasonOf(state.day)}! In-season crops grow faster and sell for more.`);
  state.energy = MAX_ENERGY;
  state.report = {
    day: state.day,
    season: seasonOf(state.day),
    weather: state.weather,
    lines: lines.length > 0 ? lines : ['A quiet night. Nothing changed in the garden.'],
  };
  state.screen = SCREEN_REPORT;
  setMessage(state, `Day ${state.day} — ${seasonOf(state.day)}. ${state.weather.name} today.`, 'info');
}

/** Close the morning report and start playing the new day. */
export function dismissReport(state) {
  state.report = null;
  state.screen = SCREEN_PLAY;
}

export function harvestBasketValue(state) {
  const season = seasonOf(state.day);
  return CROPS.reduce((sum, c) => sum + state.harvest[c.id] * sellPrice(c, season), 0);
}

export function harvestBasketCount(state) {
  return CROPS.reduce((sum, c) => sum + state.harvest[c.id], 0);
}
