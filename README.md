# Wordfall Alchemy — a word game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Huayanyan1025/word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Huayanyan1025/word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A complete word game for the make.fun word-game bounty. Letters fall into
a rack of eight tiles; you spell words from them, and every word must start
with the **chain letter** — the last letter of the word before it. Words in
a row build a combo up to x5, and a quest card pays +50 for one special word
at a time. 90 seconds, 3 lives.

## How to play

- **Spell:** click tiles (or type letters) to build a word, then press Enter.
- **Chain:** after your first word, a word that starts with the last
  letter of the previous word is a LINK — it pays its base points again
  on top of the combo.
- **Combo:** valid words in a row multiply the score, up to x5. A word that
  is not in the dictionary or is too short costs a life and resets the combo.
- **Quest:** finish the quest card (for example, spell a 6-letter word) for
  +50 points, then the next quest appears.
- **New letters:** press S (or the NEW LETTERS button) to deal three fresh
  tiles into the rack.
- **End:** the game ends when the 90 seconds run out or you lose all 3
  lives. Press R to play again.

## Run locally

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/` is plain static files, and the
dictionary lives in `game/src/words.js`.

## Screenshots

The screenshots in `screenshots/` are real renders of the game in a
browser, staged with `?shot=start|play|chain|end&seed=1` (see `shots.json`).

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
