// Scans src/img/characters/ and writes src/sprites.json, the sprite manifest the game reads
// (a browser can't list folders on a static host). Run with `npm run sprites`; `npm run dev` runs it too.
//
// Layout: src/img/characters/<character>/<skin>/<anything>_NN.png
//   skins:  default, recolor_NN, alternative_NN, alternative_NN_recolor_NN (any other folder with an
//           idle picture is a skin too, listed last). A folder without an _00 picture (e.g. extras) is skipped.
//   poses:  _00 idle, _01 attack, _02 hit (damage taken), _03 evaded, _04 ko, _05 rolled (dice).
import { readdirSync, writeFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

export const POSE_CODES = ['idle', 'attack', 'hit', 'evaded', 'ko', 'rolled'];
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const BASE = 'src/img/characters';
const IMAGE = /_(\d\d)\.(png|webp)$/i;

const dirs = path => readdirSync(path).filter(n => statSync(join(path, n)).isDirectory()).sort();
const num = (re, s) => Number(re.exec(s)?.[1] || 0);
// Order: default, its recolors, then each alternative followed by its recolors; anything else after.
function skinKey(id) {
  const known = id === 'default' || /^(alternative_\d+)?(_?recolor_\d+)?$/.test(id);
  return [known ? 0 : 1, num(/alternative_(\d+)/, id), num(/recolor_(\d+)/, id), id];
}
export const byKey = (a, b) => { const x = skinKey(a), y = skinKey(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return x[3].localeCompare(y[3]); };
export function skinName(id) {
  if (id === 'default') return 'Default';
  const alt = /alternative_(\d+)/.exec(id), rec = /recolor_(\d+)/.exec(id);
  if (alt || rec) return [alt && `Alternative ${+alt[1]}`, rec && `Recolor ${+rec[1]}`].filter(Boolean).join(' · ');
  return id.replace(/[_-]+/g, ' ').replace(/^\w/, c => c.toUpperCase());
}

// {character: [{id, name, poses:{idle, attack, …}}]} with default first.
export function scanSprites(root = ROOT) {
  const out = {}, base = join(root, BASE);
  for (const character of dirs(base)) {
    const skins = [];
    for (const id of dirs(join(base, character)).sort(byKey)) {
      const poses = {};
      for (const file of readdirSync(join(base, character, id)).sort()) {
        const m = IMAGE.exec(file), pose = m && POSE_CODES[+m[1]];
        if (pose && !poses[pose]) poses[pose] = `${BASE}/${character}/${id}/${file}`;
      }
      if (poses.idle) skins.push({ id, name: skinName(id), poses: Object.fromEntries(POSE_CODES.filter(p => poses[p]).map(p => [p, poses[p]])) });
    }
    if (skins.length) out[character] = skins;
  }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const manifest = scanSprites();
  writeFileSync(join(ROOT, 'src/sprites.json'), JSON.stringify(manifest, null, 1) + '\n');
  const n = Object.values(manifest).reduce((t, s) => t + s.length, 0);
  console.log(`src/sprites.json: ${Object.keys(manifest).length} characters, ${n} skins`);
}
