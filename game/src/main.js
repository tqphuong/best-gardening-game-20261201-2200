// Bootstrap for Sunny Hollow Garden: canvas setup, the game loop, and the
// ?shot= scene mode used to take the entry's screenshots.
import { createState } from './state.js';
import { render, VIEW_WIDTH, VIEW_HEIGHT } from './render.js';
import { createInput } from './input.js';
import { setMuted } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_WIDTH, window.innerHeight / VIEW_HEIGHT);
  canvas.style.width = `${Math.floor(VIEW_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_HEIGHT * scale)}px`;
}

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : 7;
const shot = params.get('shot');

const state = createState(seed);
const input = createInput(canvas, state);
setMuted(state.muted);

// In screenshot mode the scene is staged once and drawn still — no loop needed
// beyond a few frames to let fonts settle.
if (shot) {
  stageShot(shot, state);
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  render(ctx, state, input);
  document.fonts.ready.then(() => render(ctx, state, input));
  // Re-render a few times so emoji and web fonts land before the screenshot.
  let frames = 0;
  const timer = setInterval(() => {
    render(ctx, state, input);
    frames += 1;
    if (frames >= 5) clearInterval(timer);
  }, 120);
  document.title = `Sunny Hollow — shot ${shot}`;
} else {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  // The loop only redraws; the game is turn-based, so 30 fps is plenty.
  setInterval(() => {
    // Keep the hovered plot fresh for the watering-can cursor.
    render(ctx, state, input);
  }, 1000 / 30);
  render(ctx, state, input);
}
