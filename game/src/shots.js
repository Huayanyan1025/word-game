// The screenshot scenes behind ?shot=start|play|chain|end. Each one plays
// the real rules forward from a fresh world for a fixed number of seconds,
// steered by a simple autopilot (find the best word the rack can spell,
// click its tiles, submit; deal fresh letters when no word fits), so every
// frame is what a short game really looks like and the same seed always
// gives the same frame.
import { STEP } from './config.js';
import {
  findBestWord, pickTile, startGame, submit, swapTiles,
} from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 25;
const CHAIN_SECONDS = 45;
const END_LIMIT_SECONDS = 30;
const PICK_GAP = 0.12;
const MAX_SWAPS = 8;

/**
 * Set `world` to the named scene (start, play, chain or end; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset(1);
  const state = world.state;
  if (name !== 'play' && name !== 'chain' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  startGame(state);
  if (name === 'end') state.elapsed = 84;
  const limit = name === 'play' ? PLAY_SECONDS : name === 'chain' ? CHAIN_SECONDS : END_LIMIT_SECONDS;
  let queue = [];
  let pickTimer = 0;
  let swaps = 0;
  for (let index = 0; index < limit / STEP; index += 1) {
    if (state.over) break;
    pickTimer -= STEP;
    if (queue.length === 0 && pickTimer <= 0) {
      const found = findBestWord(state);
      if (found !== null) {
        queue = found.indices.slice();
      } else if (swaps < MAX_SWAPS) {
        swapTiles(state);
        swaps += 1;
        pickTimer = 0.5;
      } else {
        pickTimer = 0.5;
      }
    }
    if (queue.length > 0 && pickTimer <= 0) {
      pickTile(state, queue.shift());
      pickTimer = PICK_GAP;
      if (queue.length === 0) {
        submit(state);
        pickTimer = 0.3;
      }
    }
    world.step(STEP);
  }
  return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
}
