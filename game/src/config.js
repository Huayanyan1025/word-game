// Wordfall Alchemy: every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** One full game, in seconds. */
export const GAME_SECONDS = 90;

/** Lives lost on an invalid word. */
export const LIVES = 3;

/** Letters in the rack. */
export const RACK_SIZE = 8;

/** Letter point values (Scrabble-style). */
export const LETTER_POINTS = {
  A: 1, E: 1, I: 1, O: 1, U: 1, L: 1, N: 1, S: 1, T: 1, R: 1,
  D: 2, G: 2,
  B: 3, C: 3, M: 3, P: 3,
  F: 4, H: 4, V: 4, W: 4, Y: 4,
  K: 5,
  J: 8, X: 8,
  Q: 10, Z: 10,
};

/** How many copies of each letter go in the bag (weighted by frequency). */
export const BAG_COUNTS = {
  A: 9, B: 2, C: 2, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9, J: 1, K: 1,
  L: 4, M: 2, N: 6, O: 8, P: 2, Q: 1, R: 6, S: 4, T: 6, U: 4, V: 2,
  W: 2, X: 1, Y: 2, Z: 1,
};

/** Length bonus added to a word's letter points. */
export function lengthBonus(len) {
  if (len >= 7) return 35;
  if (len === 6) return 20;
  if (len === 5) return 10;
  return 0;
}

/** Quest bonus, in points. */
export const QUEST_BONUS = 50;

/** Quests, shown one at a time, in order. */
export const QUESTS = [
  { id: 'long5', text: 'Spell a 5-letter word', check: (word) => word.length >= 5 },
  { id: 'letter-a', text: 'Spell a word with A', check: (word) => word.includes('A') },
  { id: 'long6', text: 'Spell a 6-letter word', check: (word) => word.length >= 6 },
  { id: 'letter-e', text: 'Spell a word with E', check: (word) => word.includes('E') },
  { id: 'long7', text: 'Spell a 7-letter word', check: (word) => word.length >= 7 },
  { id: 'rare', text: 'Spell a word with J, Q, X or Z', check: (word) => /[JQXZ]/.test(word) },
];

/** Rack geometry, in logical pixels. */
export const RACK = { x: 240, y: 560, tile: 84, gap: 12 };

export const PALETTE = {
  backdrop: '#141021',
  panel: '#221a38',
  panel2: '#2d2348',
  gold: '#f2c94c',
  goldDark: '#c9a227',
  text: '#f4eefc',
  muted: '#a89cc4',
  tile: '#f7f3e8',
  tileText: '#241a3d',
  tileUsed: '#5b5178',
  link: '#7ee787',
  bad: '#ff6b6b',
  accent: '#b78cff',
  quest: '#ffd166',
  chain: '#8fd3ff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'wordfall-alchemy.best';
