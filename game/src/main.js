// Wordfall Alchemy: boot, fixed-step loop, and screenshot staging.
import { FIELD, STEP, BEST_KEY } from './config.js';
import { newState, step } from './world.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale);
  canvas.height = Math.round(FIELD.height * scale);
  canvas.style.width = `${canvas.width}px`;
  canvas.style.height = `${canvas.height}px`;
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;

const world = {
  state: newState(seed),
  reset(nextSeed) {
    this.state = newState(nextSeed);
  },
  step(dt) {
    return step(this.state, dt);
  },
};

let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY) ?? '0') || 0;
} catch {
  best = 0;
}

function saveBest() {
  if (world.state.score > best) {
    best = world.state.score;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch {
      // Storage may be unavailable; the game plays on regardless.
    }
  }
}

if (shot !== null) {
  fitCanvas();
  const staged = stageShot(shot, world);
  saveBest();
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  render(ctx, world.state, staged.best);
  window.__shotReady = true;
} else {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  bindInput(canvas, world.state, {
    restart() {
      saveBest();
      world.reset(seed);
    },
  });
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      step(world.state, STEP);
      acc -= STEP;
    }
    if (world.state.screen === 'over') saveBest();
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
    render(ctx, world.state, best);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
