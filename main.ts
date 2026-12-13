// Gear & Garden — The Clockwork Conservatory: entrypoint.
// Copies game/ and screenshots/ byte-identical into $MAKEFUN_OUTPUT_DIR (or ./out),
// writes dossier.json with the vendored make.fun library, and prints how to play.
// Runs with no arguments: `node main.ts` (Node 22+, standard library only).

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? join(here, 'out');

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));

console.log(`Gear & Garden — The Clockwork Conservatory
Handed in to ${out} (game/, screenshots/, dossier.json).

HOW TO PLAY
  Open game/index.html in a desktop browser (or serve game/ with any static server).
  No network, no build step — everything is plain HTML/CSS/JS.
  1. Press START RUN on the title screen (optionally type a seed first).
  2. On the map, click a glowing room: fight / elite / rest / shop / event,
     branching up 12 floors to the boss, the Ever-Winding Keeper.
  3. In combat you draw 5 cards with 3 Energy per turn. Click a card (or press
     1-9) to play it; click an enemy to target it. Enemy badges telegraph their
     next move — Weak cuts damage, Vulnerable amplifies it, Poison ticks each turn.
  4. Win fights to draft 1 of 3 cards from a 40-card pool (common/uncommon/rare,
     all upgradable), earn gold for shops, heal or upgrade at rests, and collect
     relics from elites and events.
  Keys: E/Space end turn, D view deck, M mute, Esc close.
  Tip: append ?seed=7 for a repeatable run, or ?bot=1,2,3 to watch the built-in
  autopilot playtest whole runs headlessly.`);
