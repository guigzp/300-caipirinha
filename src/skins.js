// The sprite manifest's format, shared by the game (src/data.js) and its generator (scripts/sprites.mjs).
//
// src/sprites.json is compact: {character: [[skinId, top, filePrefix, poseCodes?, ext?], …]}. Every pose of a skin
// lives at src/img/characters/<character>/<skinId>/<filePrefix>_NN.<ext>, so the paths are rebuilt here instead
// of being stored. poseCodes lists which _NN pictures exist (left out when all six do); ext defaults to png.
// top is the first visible row of the idle picture (portraits use it to find the head), or null if unknown.
export const POSE_CODES = ['idle', 'attack', 'sad', 'happy', 'out', 'action'];
export const SPRITE_BASE = 'src/img/characters';
// Enemies use the same layout and format under their own folder, listed in src/enemy-sprites.json.
export const ENEMY_SPRITE_BASE = 'src/img/enemies';
const ALL = POSE_CODES.map((_, i) => i).join('');

export function skinName(id) {
  if (id === 'default') return 'Default';
  const alt = /alternative_(\d+)/.exec(id), rec = /recolor_(\d+)/.exec(id);
  if (alt || rec) return [alt && `Alternative ${+alt[1]}`, rec && `Recolor ${+rec[1]}`].filter(Boolean).join(' · ');
  return id.replace(/[_-]+/g, ' ').replace(/^\w/, c => c.toUpperCase());
}

// Compact entry → {id, name, top, poses:{idle, attack, …}}.
export function expandSkin(character, [id, top, prefix, codes = ALL, ext = 'png'], base = SPRITE_BASE) {
  const poses = {};
  for (const c of codes) poses[POSE_CODES[c]] = `${base}/${character}/${id}/${prefix}_0${c}.${ext}`;
  return { id, name: skinName(id), top: top ?? undefined, poses };
}
export const expandSprites = (compact, base = SPRITE_BASE) => Object.fromEntries(Object.entries(compact).map(([c, skins]) => [c, skins.map(k => expandSkin(c, k, base))]));

// The inverse, for the generator. Every pose of one skin must share a prefix and extension.
export function compactSprites(full) {
  return Object.fromEntries(Object.entries(full).map(([c, skins]) => [c, skins.map(({ id, top, poses }) => {
    const files = Object.entries(poses).map(([pose, path]) => ({ code: POSE_CODES.indexOf(pose), m: /\/([^/]+)_\d\d\.(\w+)$/.exec(path) }));
    const [{ m: [, prefix, ext] }] = files;
    if (files.some(f => f.m[1] !== prefix || f.m[2] !== ext)) throw new Error(`${c}/${id}: poses must share one file prefix and extension`);
    const codes = files.map(f => f.code).sort().join(''), entry = [id, top ?? null, prefix];
    if (codes !== ALL || ext !== 'png') entry.push(codes);
    if (ext !== 'png') entry.push(ext);
    return entry;
  })]));
}
