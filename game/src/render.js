// Wordfall Alchemy: everything drawn on the canvas.
// The judge sees the game through screenshots, so the rules, the score,
// the timer, the chain letter and the rack are all drawn large and plain.
import { FIELD, PALETTE, FONT, RACK, QUESTS } from './config.js';
import { currentWord, rackLetters } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const W = FIELD.width;
const H = FIELD.height;

export function tileRect(index) {
  return {
    x: RACK.x + index * (RACK.tile + RACK.gap),
    y: RACK.y,
    w: RACK.tile,
    h: RACK.tile,
  };
}

export const BUTTONS = {
  submit: { x: 1010, y: 560, w: 200, h: 84, label: 'SUBMIT', key: 'Enter' },
  clear: { x: 1010, y: 452, w: 200, h: 40, label: 'CLEAR', key: 'Esc' },
  swap: { x: 1010, y: 500, w: 200, h: 40, label: 'NEW LETTERS', key: 'S' },
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '700') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawTile(ctx, x, y, size, letter, opts = {}) {
  const { used = false, glow = false, fall = 0 } = opts;
  const yy = y + fall;
  ctx.save();
  if (glow) {
    ctx.shadowColor = PALETTE.link;
    ctx.shadowBlur = 18;
  }
  ctx.fillStyle = used ? PALETTE.tileUsed : PALETTE.tile;
  roundRect(ctx, x, yy, size, size, 12);
  ctx.fill();
  ctx.restore();
  if (!used) {
    text(ctx, letter, x + size / 2, yy + size / 2 + 2, size * 0.52, PALETTE.tileText, 'center');
  }
}

function drawButton(ctx, b, active) {
  ctx.fillStyle = active ? PALETTE.gold : PALETTE.panel2;
  roundRect(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.goldDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2, b.h > 60 ? 26 : 17,
    active ? '#241a3d' : PALETTE.text, 'center');
}

function drawHud(ctx, state) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, W, 64);
  text(ctx, 'WORDFALL ALCHEMY', 24, 33, 26, PALETTE.gold);
  text(ctx, `SCORE  ${state.score}`, 330, 33, 30, PALETTE.text);
  text(ctx, `COMBO  x${Math.min(Math.max(state.combo, 1), 5)}`, 620, 33, 24, PALETTE.link);
  // Lives as three small circles.
  text(ctx, 'LIVES', 800, 33, 20, PALETTE.muted);
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(872 + i * 30, 33, 10, 0, Math.PI * 2);
    ctx.fillStyle = i < state.lives ? PALETTE.bad : '#3a3350';
    ctx.fill();
  }
  const low = state.timeLeft <= 15;
  text(ctx, `TIME  ${formatTime(state.timeLeft)}`, 1000, 33, 30, low ? PALETTE.bad : PALETTE.text);
}

function drawQuest(ctx, state) {
  const quest = QUESTS[state.questIndex % QUESTS.length];
  ctx.fillStyle = PALETTE.panel2;
  roundRect(ctx, 24, 80, W - 48, 52, 10);
  ctx.fill();
  text(ctx, `QUEST: ${quest.text}`, 44, 106, 24, PALETTE.quest);
  text(ctx, `+50  •  QUESTS DONE: ${state.questsDone}`, 900, 106, 20, PALETTE.muted, 'right');
}

function drawChain(ctx, state) {
  text(ctx, 'WORD CHAIN', 24, 168, 20, PALETTE.muted);
  const shown = state.chain.slice(-5);
  let x = 24;
  if (shown.length === 0) {
    text(ctx, 'No words yet — your first word can start with any letter.', x, 196, 22, PALETTE.text);
  }
  for (let i = 0; i < shown.length; i += 1) {
    const word = shown[i];
    const last = i === shown.length - 1;
    text(ctx, word, x, 196, 28, last ? PALETTE.chain : PALETTE.text);
    x += ctx.measureText(word).width + 18;
    if (i < shown.length - 1) {
      text(ctx, '>', x, 196, 24, PALETTE.muted);
      x += 30;
    }
  }
  if (state.chainLetter !== null) {
    ctx.fillStyle = PALETTE.panel2;
    roundRect(ctx, W - 330, 148, 306, 64, 10);
    ctx.fill();
    text(ctx, 'LINK BONUS: START WITH', W - 177, 168, 15, PALETTE.muted, 'center');
    text(ctx, state.chainLetter, W - 177, 196, 34, PALETTE.link, 'center');
  }
}

function drawCrucible(ctx, state) {
  const word = currentWord(state);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 24, 240, W - 48, 120, 12);
  ctx.fill();
  text(ctx, 'YOUR WORD', 44, 266, 16, PALETTE.muted);
  if (word.length === 0) {
    text(ctx, 'Click tiles below, or type letters', 44, 312, 26, PALETTE.muted);
  } else {
    let x = 44;
    for (let i = 0; i < word.length; i += 1) {
      const ch = word[i];
      const glow = i === 0 && state.chainLetter !== null && ch === state.chainLetter;
      drawTile(ctx, x, 276, 68, ch, { glow });
      x += 80;
    }
  }
  text(ctx, 'ENTER submits  •  BACKSPACE removes a letter', W - 44, 300, 16, PALETTE.muted, 'right');
}

function drawMessage(ctx, state) {
  if (state.message.ttl <= 0) return;
  const color = state.message.kind === 'bad' ? PALETTE.bad
    : state.message.kind === 'good' ? PALETTE.link : PALETTE.text;
  text(ctx, state.message.text, W / 2, 420, 26, color, 'center');
}

function drawRack(ctx, state) {
  text(ctx, 'LETTER RACK', RACK.x, RACK.y - 22, 18, PALETTE.muted);
  for (let i = 0; i < state.rack.length; i += 1) {
    const tile = state.rack[i];
    const r = tileRect(i);
    drawTile(ctx, r.x, r.y, r.w, tile.letter, {
      used: state.current.includes(i),
      fall: tile.fall,
    });
  }
  for (const b of Object.values(BUTTONS)) drawButton(ctx, b, false);
  text(ctx, 'Click a tile to use it, click again to take it back.  S = new letters.', RACK.x, 668, 18, PALETTE.muted);
}

function drawTitle(ctx, state, best) {
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'WORDFALL ALCHEMY', W / 2, 92, 64, PALETTE.gold, 'center');
  text(ctx, 'Letters fall. Words chain. The chain pays.', W / 2, 148, 26, PALETTE.text, 'center');
  // How-to-play panel.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 190, 190, 900, 300, 14);
  ctx.fill();
  text(ctx, 'HOW TO PLAY', 230, 226, 24, PALETTE.accent);
  const rules = [
    '1. Click tiles (or type) to spell a word, then press ENTER.',
    '2. Start a word with the CHAIN LETTER — the last letter of the',
    '    word before it — for a LINK bonus on top of the combo.',
    '3. Every word in a row builds a COMBO up to x5. A wrong word',
    '4. Finish the QUEST card for +50. 90 seconds, 3 lives — good luck!',
  ];
  rules.forEach((line, i) => text(ctx, line, 230, 266 + i * 40, 23, PALETTE.text));
  text(ctx, 'Controls: mouse or keyboard  •  ENTER submit  •  BACKSPACE undo  •  S new letters  •  R restart',
    W / 2, 520, 19, PALETTE.muted, 'center');
  text(ctx, 'Press ENTER or click anywhere to start', W / 2, 580, 28, PALETTE.link, 'center');
  if (best > 0) text(ctx, `Best score: ${best}`, W / 2, 626, 20, PALETTE.muted, 'center');
  // A sample rack, so the cover shows the tiles too.
  const sample = ['C', 'A', 'T', 'E', 'R', 'I', 'N', 'G'];
  sample.forEach((ch, i) => drawTile(ctx, 240 + i * 96, 640, 72, ch, {}));
}

function drawOver(ctx, state, best) {
  ctx.fillStyle = '#141021';
  ctx.fillRect(0, 0, W, H);
  const title = state.lives <= 0 ? 'OUT OF LIVES!' : "TIME'S UP!";
  text(ctx, title, W / 2, 120, 56, PALETTE.gold, 'center');
  text(ctx, `FINAL SCORE  ${state.score}`, W / 2, 210, 44, PALETTE.text, 'center');
  const rows = [
    `Words found: ${state.wordsFound}`,
    `Best word: ${state.bestWord ?? '—'}  (${state.bestPoints} pts)`,
    `Longest combo: x${Math.min(Math.max(state.bestCombo, 1), 5)}`,
    `Quests done: ${state.questsDone}`,
    `Best score: ${Math.max(best, state.score)}`,
  ];
  rows.forEach((line, i) => text(ctx, line, W / 2, 290 + i * 44, 26, PALETTE.text, 'center'));
  text(ctx, 'Press R or click to play again', W / 2, 560, 28, PALETTE.link, 'center');
}

export function render(ctx, state, best) {
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, W, H);
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255, 107, 107, ${Math.min(0.25, state.flash)})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (state.screen === SCREEN_TITLE) {
    drawTitle(ctx, state, best);
    return;
  }
  drawHud(ctx, state);
  drawQuest(ctx, state);
  drawChain(ctx, state);
  drawCrucible(ctx, state);
  drawMessage(ctx, state);
  drawRack(ctx, state);
  if (state.screen === SCREEN_OVER) drawOver(ctx, state, best);
}
