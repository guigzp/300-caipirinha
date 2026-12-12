// Scans src/img/characters/ (characters and enemies alike) and writes src/sprites.json, the sprite manifest the game reads
// (a browser can't list folders on a static host). Run with `npm run sprites`; `npm run dev` runs it too.
//
// Layout: src/img/characters/<character>/<skin>/<anything>_NN.png
//   skins:  default, recolor_NN, alternative_NN, alternative_NN_recolor_NN (any other folder with an
//           idle picture is a skin too, listed last). A folder without an _00 picture (e.g. extras) is skipped,
//           and so is portraits/ (face pictures, not a skin).
//   poses:  _00 idle, _01 attack, _02 sad (damage taken), _03 happy (evaded), _04 out (KO), _05 action (dice roll).
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { POSE_CODES, SPRITE_BASE as BASE, skinName, compactSprites } from '../src/skins.js';

export { POSE_CODES, skinName };
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const IMAGE = /_(\d\d)\.(png|webp)$/i;

// First row of a PNG with a visible pixel (8-bit RGBA, non-interlaced; anything else gives undefined).
// Characters share one canvas size but short ones stand lower on it, so portraits use this to find the head.
export function pngTop(file) {
  const b = readFileSync(file);
  if (b.length < 33 || b.toString('latin1', 12, 16) !== 'IHDR') return undefined;
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
  if (b[24] !== 8 || b[25] !== 6 || b[28] !== 0) return undefined;
  const idat = [];
  for (let o = 8; o < b.length; o += b.readUInt32BE(o) + 12) if (b.toString('latin1', o + 4, o + 8) === 'IDAT') idat.push(b.subarray(o + 8, o + 8 + b.readUInt32BE(o)));
  const raw = inflateSync(Buffer.concat(idat)), row = w * 4, prev = Buffer.alloc(row), cur = Buffer.alloc(row);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (row + 1)], src = raw.subarray(y * (row + 1) + 1, (y + 1) * (row + 1));
    for (let i = 0; i < row; i++) {
      const a = i >= 4 ? cur[i - 4] : 0, up = prev[i], c = i >= 4 ? prev[i - 4] : 0;
      const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c);
      cur[i] = src[i] + [0, a, up, (a + up) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? up : c][f];
    }
    for (let i = 3; i < row; i += 4) if (cur[i]) return y;
    cur.copy(prev);
  }
  return undefined;
}

const dirs = path => readdirSync(path).filter(n => statSync(join(path, n)).isDirectory()).sort();
const num = (re, s) => Number(re.exec(s)?.[1] || 0);
// Order: default, its recolors, then each alternative followed by its recolors; anything else after.
function skinKey(id) {
  const known = id === 'default' || /^(alternative_\d+)?(_?recolor_\d+)?$/.test(id);
  return [known ? 0 : 1, num(/alternative_(\d+)/, id), num(/recolor_(\d+)/, id), id];
}
export const byKey = (a, b) => { const x = skinKey(a), y = skinKey(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return x[3].localeCompare(y[3]); };

// {character: [{id, name, top, poses:{idle, attack, …}}]} with default first. top: first visible row of idle.
// This is the expanded form; src/sprites.json stores it compacted (see src/skins.js).
export function scanSprites(root = ROOT, BASE_DIR = BASE) {
  const out = {}, base = join(root, BASE_DIR);
  for (const character of dirs(base)) {
    const skins = [];
    for (const id of dirs(join(base, character)).filter(d => d !== 'portraits').sort(byKey)) {
      const poses = {};
      for (const file of readdirSync(join(base, character, id)).sort()) {
        const m = IMAGE.exec(file), pose = m && POSE_CODES[+m[1]];
        if (pose && !poses[pose]) poses[pose] = `${BASE_DIR}/${character}/${id}/${file}`;
      }
      if (poses.idle) skins.push({ id, name: skinName(id), top: pngTop(join(root, poses.idle)), poses: Object.fromEntries(POSE_CODES.filter(p => poses[p]).map(p => [p, poses[p]])) });
    }
    if (skins.length) out[character] = skins;
  }
  return out;
}

// Face pictures: src/img/characters/<character>/portraits/portrait_1.png, portrait_2.png, … → {character: count}.
// Written to src/portraits.json; the roster grid shows portrait_1 and flips to portrait_2 on hover.
export function scanPortraits(root = ROOT, BASE_DIR = BASE) {
  const out = {}, base = join(root, BASE_DIR);
  for (const character of dirs(base)) {
    const dir = join(base, character, 'portraits');
    let n = 0;
    try { while (statSync(join(dir, `portrait_${n + 1}.png`)).isFile()) n++; } catch {}
    if (n) out[character] = n;
  }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const manifest = scanSprites(ROOT), compact = compactSprites(manifest);
  // One character per line keeps the file small and its diffs readable.
  writeFileSync(join(ROOT, 'src/sprites.json'), '{\n' + Object.entries(compact).map(([c, skins]) => ` ${JSON.stringify(c)}: ${JSON.stringify(skins)}`).join(',\n') + '\n}\n');
  const n = Object.values(manifest).reduce((t, s) => t + s.length, 0);
  console.log(`src/sprites.json: ${Object.keys(manifest).length} sprite folders, ${n} skins`);
  const portraits = scanPortraits(ROOT);
  writeFileSync(join(ROOT, 'src/portraits.json'), JSON.stringify(portraits, null, 1) + '\n');
  console.log(`src/portraits.json: ${Object.keys(portraits).length} folders with portraits`);
}
