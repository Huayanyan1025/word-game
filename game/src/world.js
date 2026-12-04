// Wordfall Alchemy: the whole game state and its rules.
// A rack of 8 letter tiles. The player clicks tiles (or types) to build a
// word, then submits it. Any word in the dictionary scores, and words in
// a row build a combo that multiplies the score, up to x5. A word that
// starts with the chain letter (the last letter of the previous word) is
// a LINK and pays its base points again on top.
// A quest card pays a bonus for one special word at a time. Invalid words
// cost a life.
import {
  BAG_COUNTS, GAME_SECONDS, LETTER_POINTS, LIVES, QUESTS, QUEST_BONUS,
  RACK_SIZE, STEP, lengthBonus,
} from './config.js';
import { WORDS, WORD_SET } from './words.js';
import { makeRng, shuffle } from './random.js';

export const EVENT_OVER = 1;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

let nextTileId = 1;

function buildBag(rng) {
  const letters = [];
  for (const [letter, count] of Object.entries(BAG_COUNTS)) {
    for (let i = 0; i < count; i += 1) letters.push(letter);
  }
  return shuffle(rng, letters);
}

export function newState(seed) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    screen: SCREEN_TITLE,
    score: 0,
    lives: LIVES,
    combo: 0,
    bestCombo: 0,
    chainLetter: null,
    chain: [],
    timeLeft: GAME_SECONDS,
    elapsed: 0,
    bag: buildBag(rng),
    rack: [],
    current: [],
    questIndex: 0,
    questsDone: 0,
    wordsFound: 0,
    bestWord: null,
    bestPoints: 0,
    message: { text: 'Click tiles to spell a word, then ENTER.', kind: 'info', ttl: 0 },
    flash: 0,
    over: false,
    won: false,
  };
  refillRack(state);
  return state;
}

function drawLetter(state) {
  if (state.bag.length === 0) state.bag = buildBag(state.rng);
  return state.bag.pop();
}

function refillRack(state) {
  while (state.rack.length < RACK_SIZE) {
    state.rack.push({ letter: drawLetter(state), id: nextTileId, fall: -140 });
    nextTileId += 1;
  }
}

/** Letters currently in the rack, as a plain string. */
export function rackLetters(state) {
  return state.rack.map((t) => t.letter).join('');
}

/** The word the player is building right now. */
export function currentWord(state) {
  return state.current.map((i) => state.rack[i].letter).join('');
}

export function startGame(state) {
  state.screen = SCREEN_PLAY;
  state.message = { text: 'First word is free — any word in the dictionary!', kind: 'info', ttl: 3 };
}

/** Toggle a rack tile into / out of the word being built. */
export function pickTile(state, index) {
  if (state.screen !== SCREEN_PLAY || state.over) return;
  const at = state.current.indexOf(index);
  if (at !== -1) state.current.splice(at, 1);
  else if (state.current.length < RACK_SIZE) state.current.push(index);
}

export function backspace(state) {
  state.current.pop();
}

export function clearCurrent(state) {
  state.current = [];
}

/** Replace three rack tiles with fresh letters from the bag. */
export function swapTiles(state) {
  if (state.screen !== SCREEN_PLAY || state.over) return;
  const free = [];
  for (let i = 0; i < state.rack.length; i += 1) {
    if (!state.current.includes(i)) free.push(i);
  }
  const shuffled = shuffle(state.rng, free).slice(0, 3);
  for (const i of shuffled) {
    state.rack[i] = { letter: drawLetter(state), id: nextTileId, fall: -140 };
    nextTileId += 1;
  }
  state.message = { text: 'Fresh letters dealt.', kind: 'info', ttl: 1.5 };
}

function wordPoints(word) {
  let points = 0;
  for (const ch of word) points += LETTER_POINTS[ch] ?? 1;
  return points + lengthBonus(word.length);
}

/** Submit the word being built. Returns 'ok' or a reason it failed. */
export function submit(state) {
  if (state.screen !== SCREEN_PLAY || state.over) return 'not-playing';
  const word = currentWord(state);
  if (word.length < 3) {
    return reject(state, 'TOO SHORT — words need 3+ letters');
  }
  if (!WORD_SET.has(word)) {
    return reject(state, `${word} IS NOT IN THE DICTIONARY`);
  }
  // Every valid word in a row builds the combo (up to x5); a word that
  // starts with the chain letter is a LINK and pays its base points again
  // on top. A wrong word resets the combo.
  const linked = state.chainLetter === null || word[0] === state.chainLetter;
  const base = wordPoints(word);
  state.combo += 1;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  const mult = Math.min(state.combo, 5);
  let gained = base * mult;
  let note = `+${gained}`;
  if (linked) {
    gained += base;
    note = `LINK! x${mult}  +${gained}`;
  }
  const quest = QUESTS[state.questIndex % QUESTS.length];
  if (quest.check(word)) {
    gained += QUEST_BONUS;
    state.questsDone += 1;
    state.questIndex += 1;
    note = `QUEST DONE! +${QUEST_BONUS} — ${quest.text}`;
  }
  state.score += gained;
  state.wordsFound += 1;
  if (gained > state.bestPoints) {
    state.bestPoints = gained;
    state.bestWord = word;
  }
  state.chain.push(word);
  state.chainLetter = word[word.length - 1];
  // Consume the used tiles and deal fresh ones in their place.
  const used = new Set(state.current);
  state.rack = state.rack.filter((_, i) => !used.has(i));
  state.current = [];
  refillRack(state);
  state.message = { text: `${word} — ${note}`, kind: 'good', ttl: 2.5 };
  return 'ok';
}

function reject(state, text) {
  state.lives -= 1;
  state.combo = 0;
  state.current = [];
  state.flash = 0.4;
  state.message = { text, kind: 'bad', ttl: 2.5 };
  if (state.lives <= 0) endGame(state);
  return 'rejected';
}

function endGame(state) {
  state.over = true;
  state.screen = SCREEN_OVER;
}

/**
 * Find the best playable word from the rack. It prefers a LINKED word — one
 * starting with the chain letter — and falls back to any word the rack can
 * spell, so play never stalls waiting for one letter. Prefers the longest
 * word, then the most points. Returns { word, indices } or null.
 */
export function findBestWord(state) {
  const rack = state.rack.map((t) => t.letter);
  const counts = {};
  for (const ch of rack) counts[ch] = (counts[ch] ?? 0) + 1;
  const fits = (word) => {
    if (word.length < 3 || word.length > rack.length) return false;
    const need = {};
    for (const ch of word) {
      need[ch] = (need[ch] ?? 0) + 1;
      if (need[ch] > (counts[ch] ?? 0)) return false;
    }
    return true;
  };
  let best = null;
  let bestLinked = null;
  // A word ending in a common letter keeps the chain alive, so the pilot
  // (and a thinking player) prefers one: it makes the next link findable.
  const COMMON_END = 'ETSRNALOID';
  for (const word of WORDS) {
    if (!fits(word)) continue;
    const points = wordPoints(word) + (COMMON_END.includes(word[word.length - 1]) ? 5 : 0);
    const cand = { word, points };
    const better = (a, b) => b === null || a.word.length > b.word.length ||
      (a.word.length === b.word.length && a.points > b.points);
    if (better(cand, best)) best = cand;
    if (state.chainLetter === null || word[0] === state.chainLetter) {
      if (better(cand, bestLinked)) bestLinked = cand;
    }
  }
  best = bestLinked ?? best;
  if (best === null) return null;
  const used = new Set();
  const indices = [];
  for (const ch of best.word) {
    for (let i = 0; i < rack.length; i += 1) {
      if (!used.has(i) && rack[i] === ch) { used.add(i); indices.push(i); break; }
    }
  }
  return { word: best.word, indices, points: best.points };
}

/** Advance the world one fixed step. Returns EVENT_OVER when the game ends. */
export function step(state, dt) {
  if (state.screen === SCREEN_PLAY && !state.over) {
    state.elapsed += dt;
    state.timeLeft = Math.max(0, GAME_SECONDS - state.elapsed);
    if (state.elapsed >= GAME_SECONDS) {
      endGame(state);
      return EVENT_OVER;
    }
  }
  for (const tile of state.rack) {
    if (tile.fall < 0) tile.fall = Math.min(0, tile.fall + 420 * dt);
  }
  if (state.message.ttl > 0) state.message.ttl -= dt;
  if (state.flash > 0) state.flash -= dt;
  return state.over && state.screen === SCREEN_OVER ? EVENT_OVER : 0;
}

export { STEP };
