// Wordfall Alchemy — hand-in runner.
//
// When the grader (or anyone) runs `node main.ts`, this program gathers the
// playable game and its screenshots into one output folder and leaves a
// dossier.json there that describes exactly what was handed in. It uses only
// the Node standard library, needs no network, and never touches the output
// folder itself — it only ever clears and fills what is *inside* it, because
// in the grading sandbox the output folder is a mount the runner may not
// delete, rename or re-permission.

import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The dossier limits the bounty gate publishes for this entry. They are the
// same numbers the scorer uses, so a dossier written here and a dossier
// written there agree byte for byte.
const DOSSIER_LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

// The two trees every entry hands in, in the order they are laid down.
const HAND_IN_TREES = ['game', 'screenshots'];

// Where this file lives is where the repository root is.
const REPO_ROOT = dirname(fileURLToPath(import.meta.url));

// The grader points here with MAKEFUN_OUTPUT_DIR; running by hand falls back
// to an ./out folder next to this file.
const OUTPUT_ROOT =
  process.env.MAKEFUN_OUTPUT_DIR ?? join(REPO_ROOT, 'out');

// Every file the grader reads must be world-readable, every directory
// world-readable and enterable, so the runner sets those bits itself after
// copying (a copy keeps the read-only bits of the source files).
const FILE_BITS = 0o644;
const DIR_BITS = 0o755;

// Wipe a folder's contents without touching the folder itself. The grader
// starts with an empty output folder on a mount point, and removing that
// mount point fails outright, so this deletes each child entry and nothing
// else — never the folder passed in.
function clearContents(folder: string): void {
  for (const child of readdirSync(folder)) {
    rmSync(join(folder, child), { recursive: true, force: true });
  }
}

// Walk a tree and set the permissions the grader expects: 0755 on every
// directory, 0644 on every file. The starting folder itself is left alone —
// it belongs to the grader, not to this program.
function relaxPermissions(folder: string): void {
  for (const child of readdirSync(folder, { withFileTypes: true })) {
    const childPath = join(folder, child.name);
    if (child.isDirectory()) {
      relaxPermissions(childPath);
      chmodSync(childPath, DIR_BITS);
    } else {
      chmodSync(childPath, FILE_BITS);
    }
  }
}

// Copy one named tree (game/ or screenshots/) from the repository into the
// output folder, then fix the permissions on everything that was copied.
function duplicateTree(name: string): void {
  const from = join(REPO_ROOT, name);
  const to = join(OUTPUT_ROOT, name);
  cpSync(from, to, { recursive: true });
  relaxPermissions(to);
  chmodSync(to, DIR_BITS);
}

// Build the dossier for what now sits in the output folder and write it
// there as a fresh, world-readable file.
function emitDossier(): void {
  const dossierPath = join(OUTPUT_ROOT, 'dossier.json');
  writeFileSync(dossierPath, buildDossier(OUTPUT_ROOT, DOSSIER_LIMITS));
  chmodSync(dossierPath, FILE_BITS);
}

// The whole hand-in, in order: make sure the output folder exists, empty
// what is inside it, lay down the game and the screenshots, then write the
// dossier that describes them.
function handIn(): void {
  mkdirSync(OUTPUT_ROOT, { recursive: true });
  clearContents(OUTPUT_ROOT);
  for (const tree of HAND_IN_TREES) {
    if (!existsSync(join(REPO_ROOT, tree))) {
      throw new Error(`hand-in is missing ${tree}/ in the repository`);
    }
    duplicateTree(tree);
  }
  emitDossier();
  // A short, human-readable confirmation on stdout; the grader ignores it.
  console.log(`hand-in written to ${OUTPUT_ROOT}`);
}

handIn();
