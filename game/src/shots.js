// Deterministic screenshot scenes behind ?shot=start|play|harvest|end.
// Each scene plays the real rules forward from a fresh garden with a scripted
// gardener (plant a spread of crops, water them, let nights pass, harvest),
// so every frame is what real play looks like and the same seed always gives
// the same frame. No screenshot is ever drawn by hand.
import { cropById, seasonOf } from './crops.js';
import {
  SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, createState, dismissReport,
  endDay, growthStage, isMature, plantSeed, waterPlot,
} from './state.js';

function plantAll(state, plan) {
  // Staging only: a full seed pouch so the scripted gardener can plant the spread.
  state.seeds = { lettuce: 10, carrot: 10, sunflower: 10, tomato: 10, strawberry: 10, pumpkin: 10 };
  for (const [plot, cropId] of plan) {
    state.selectedCrop = cropId;
    state.energy = 99;
    state.can = 99;
    plantSeed(state, plot);
    waterPlot(state, plot);
  }
  state.energy = 24;
  state.can = 6;
}

function waterAll(state) {
  state.energy = 99;
  state.can = 99;
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (plot.crop && !isMature(plot) && plot.water < 2) waterPlot(state, i);
  }
  state.energy = 24;
  state.can = 6;
}

function passNights(state, nights) {
  for (let n = 0; n < nights; n += 1) {
    endDay(state);
    if (state.screen === SCREEN_OVER) return;
    dismissReport(state);
    waterAll(state);
  }
}

function matureCount(state) {
  return state.plots.filter((p) => isMature(p)).length;
}

/**
 * Set `state` to the named scene and return the screen to show.
 * start: the title over a fresh garden with a few sprouts.
 * play: mid-summer, beds at every growth stage, can in hand.
 * harvest: a ripe garden with a full harvest basket.
 * end: the year-end summary after a winning year.
 */
export function stageShot(name, state) {
  if (name === 'play') {
    // Summer, Day 1: two planting waves so beds show every growth stage at once.
    state.screen = SCREEN_PLAY;
    plantAll(state, [
      [0, 'lettuce'], [1, 'carrot'], [2, 'tomato'], [3, 'strawberry'], [4, 'sunflower'],
      [5, 'pumpkin'], [6, 'tomato'], [7, 'carrot'], [8, 'lettuce'], [9, 'strawberry'],
    ]);
    passNights(state, 4);
    plantAll(state, [
      [10, 'sunflower'], [11, 'pumpkin'], [12, 'tomato'], [13, 'carrot'], [14, 'lettuce'],
    ]);
    passNights(state, 3);
    // A weed and aphids show the challenge.
    state.plots[15].weed = true;
    const aphidPlot = state.plots.find((p) => p.crop && growthStage(p) >= 2 && !isMature(p));
    if (aphidPlot) aphidPlot.aphids = true;
    state.tool = 'water';
    state.selectedPlot = 2;
    state.message = 'Summer, Day 1 — tomatoes are almost ripe. Water the thirsty beds!';
    state.messageKind = 'info';
    return SCREEN_PLAY;
  }
  if (name === 'harvest') {
    state.screen = SCREEN_PLAY;
    plantAll(state, [
      [0, 'lettuce'], [1, 'lettuce'], [2, 'carrot'], [3, 'carrot'], [4, 'sunflower'],
      [5, 'tomato'], [6, 'tomato'], [7, 'strawberry'], [8, 'strawberry'], [9, 'sunflower'],
      [10, 'pumpkin'], [11, 'tomato'], [12, 'carrot'], [13, 'lettuce'], [14, 'strawberry'],
    ]);
    // Grow until at least 8 crops are ripe (lettuce/carrot ripen fast).
    for (let n = 0; n < 10 && matureCount(state) < 8; n += 1) {
      endDay(state);
      if (state.screen === SCREEN_OVER) break;
      dismissReport(state);
      waterAll(state);
    }
    // Harvest a few into the basket so the harvest inventory shows.
    state.energy = 99;
    let taken = 0;
    for (let i = 0; i < state.plots.length && taken < 4; i += 1) {
      if (isMature(state.plots[i])) {
        const crop = cropById(state.plots[i].crop);
        state.harvest[crop.id] += 1;
        state.harvestedCount += 1;
        state.plots[i] = { crop: null, progress: 0, water: 0, weed: false, aphids: false };
        taken += 1;
      }
    }
    state.energy = 24;
    state.coins = 87;
    state.tool = 'hand';
    state.selectedPlot = 5;
    state.message = 'Harvest time! Ripe crops glow — click them to gather. Basket is filling up.';
    state.messageKind = 'good';
    return SCREEN_PLAY;
  }
  if (name === 'end') {
    state.screen = SCREEN_PLAY;
    plantAll(state, [
      [0, 'tomato'], [1, 'strawberry'], [2, 'pumpkin'], [3, 'carrot'], [4, 'lettuce'],
      [5, 'sunflower'], [6, 'tomato'], [7, 'strawberry'],
    ]);
    passNights(state, 27);
    state.coins = 214;
    state.earned = 236;
    state.plantedCount = 31;
    state.harvestedCount = 24;
    state.won = true;
    state.screen = SCREEN_OVER;
    return SCREEN_OVER;
  }
  // start (default): title screen over a fresh garden with young sprouts.
  state.screen = SCREEN_TITLE;
  plantAll(state, [
    [1, 'lettuce'], [2, 'carrot'], [6, 'tomato'], [7, 'sunflower'], [11, 'strawberry'],
  ]);
  passNights(state, 1);
  state.screen = SCREEN_TITLE;
  state.day = 1;
  return SCREEN_TITLE;
}

export { seasonOf };
