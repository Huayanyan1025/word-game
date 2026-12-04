// Wordfall Alchemy: mouse and keyboard input.
// Clicks are hit-tested against the rack tiles and the buttons the renderer
// draws; keys type letters, submit, undo and restart.
import { FIELD } from './config.js';
import { BUTTONS, tileRect } from './render.js';
import {
  backspace, clearCurrent, pickTile, startGame, submit, swapTiles,
} from './world.js';

function inside(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

function toLogical(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (FIELD.width / rect.width),
    y: (event.clientY - rect.top) * (FIELD.height / rect.height),
  };
}

/** Wire input. `hooks` gives the game a way to restart and to read keys. */
export function bindInput(canvas, state, hooks) {
  canvas.addEventListener('click', (event) => {
    const { x, y } = toLogical(event, canvas);
    if (state.screen === 'title') { startGame(state); return; }
    if (state.screen === 'over') { hooks.restart(); return; }
    for (let i = 0; i < state.rack.length; i += 1) {
      if (inside(x, y, tileRect(i))) { pickTile(state, i); return; }
    }
    if (inside(x, y, BUTTONS.submit)) { submit(state); return; }
    if (inside(x, y, BUTTONS.clear)) { clearCurrent(state); return; }
    if (inside(x, y, BUTTONS.swap)) { swapTiles(state); return; }
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (state.screen === 'title' && (key === 'Enter' || key === ' ')) {
      startGame(state);
      return;
    }
    if (state.screen === 'over') {
      if (key === 'r' || key === 'R' || key === 'Enter') hooks.restart();
      return;
    }
    if (key === 'Enter') { submit(state); return; }
    if (key === 'Backspace') { backspace(state); return; }
    if (key === 'Escape') { clearCurrent(state); return; }
    if (key === 's' || key === 'S') { swapTiles(state); return; }
    if (/^[a-zA-Z]$/.test(key)) {
      const letter = key.toUpperCase();
      const index = state.rack.findIndex((t, i) => t.letter === letter && !state.current.includes(i));
      if (index !== -1) pickTile(state, index);
    }
  });
}
