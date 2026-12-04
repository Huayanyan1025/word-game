// Word-chain game hand-in: assemble the submission folder for make.fun.
//
// Running `node main.ts` (Node 22, standard library only) takes the two
// folders that make up the entry — the playable game and its screenshots —
// and lays them out in a fresh output folder next to a freshly computed
// dossier.json. The dossier is built by the kit's own library, so the
// scorer sees exactly the same summary we do.
//
// Output location: MAKEFUN_OUTPUT_DIR when set, otherwise ./out beside
// this file. Nothing is fetched from the network and nothing outside the
// repository is read.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The dossier caps the bounty gate uses. They come from the kit's
// gate.json: the text budget, at most four screenshots of at most
// 256 KiB each, and the game tree limits (993 entries, 48 MiB total).
const dossierLimits = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

// The two folders that belong in every hand-in, in the order we copy them.
const handInFolders = ['game', 'screenshots'] as const;

// Where this file lives is the repository root; the output goes either
// where the caller points it or into ./out under that root.
const repoRoot = dirname(fileURLToPath(import.meta.url));
const outRoot = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : join(repoRoot, 'out');

// Empty a folder completely, then recreate it, so a stale file from an
// earlier run can never leak into the new hand-in.
function freshFolder(path: string): void {
  if (existsSync(path)) rmSync(path, { recursive: true, force: true });
  mkdirSync(path, { recursive: true });
}

// Copy one hand-in folder from the repository into the output folder,
// keeping its whole tree (subfolders included) exactly as it stands.
function mirrorTree(name: (typeof handInFolders)[number]): void {
  cpSync(join(repoRoot, name), join(outRoot, name), { recursive: true });
}

// Ask the kit library to summarise the assembled output folder and
// save that summary as dossier.json inside it.
function writeDossierFile(): void {
  const dossierBytes = buildDossier(outRoot, dossierLimits);
  writeFileSync(join(outRoot, 'dossier.json'), dossierBytes);
}

// Assemble the hand-in, in order: clear the output, mirror the two
// folders, then write the dossier over the finished layout.
function assemble(): void {
  freshFolder(outRoot);
  for (const name of handInFolders) mirrorTree(name);
  writeDossierFile();
  console.log(`hand-in ready: ${outRoot}`);
  console.log(`folders copied: ${handInFolders.join(', ')}`);
  console.log('dossier.json written');
}

assemble();
