// The roster is data (src/characters.json): every entry must point at real abilities and real sprites.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import './fixture-map.mjs';
import ROSTER from '../src/characters.json' with { type: 'json' };
import { CHARACTERS, makeCharacter } from '../src/data.js';
import { SIGNATURES, PASSIVES, passiveMod } from '../src/abilities.js';
import { createGame, dispatch } from '../src/engine.js';

const STATS = ['hp', 'atk', 'def', 'evd', 'rec'];
const DISPLAY = ['id', 'name', 'icon', 'text'];

test('every roster entry is complete and valid', () => {
  const ids = new Set();
  for (const e of ROSTER) {
    assert.match(e.id, /^[a-z0-9_-]+$/, `bad id ${e.id}`);
    assert.ok(!ids.has(e.id), `duplicate id ${e.id}`); ids.add(e.id);
    assert.ok(e.name, `${e.id}: name`);
    assert.match(e.color, /^#[0-9a-f]{6}$/i, `${e.id}: color`);
    for (const k of STATS) assert.ok(Number.isInteger(e.stats?.[k]), `${e.id}: stats.${k}`);
    assert.ok(e.stats.hp >= 1 && e.stats.rec >= 1 && e.stats.rec <= 6, `${e.id}: hp/rec range`);
    for (const [slot, registry] of [['passive', PASSIVES], ['signature', SIGNATURES]]) {
      const a = e[slot], def = registry[a?.id];
      assert.ok(def, `${e.id}: unknown ${slot} "${a?.id}"`);
      assert.ok(a.name, `${e.id}: ${slot} needs a name`);
      for (const [k, v] of Object.entries(a)) if (!DISPLAY.includes(k)) {
        assert.ok(k in def.params, `${e.id}: ${slot} ${a.id} has no parameter "${k}"`);
        assert.equal(typeof v, typeof def.params[k], `${e.id}: ${slot}.${k} type`);
      }
    }
    assert.ok(e.signature.icon, `${e.id}: signature icon`);
    const c = CHARACTERS.find(c => c.id === e.id);
    assert.ok(c.description, `${e.id}: passive text (give "text" for a passive with no rules)`);
    assert.ok(c.moveText, `${e.id}: signature text`);
  }
});

test('every skin of every character has its sprites on disk, and idle is always there', () => {
  for (const c of CHARACTERS) {
    assert.ok(c.skins.length, `${c.id}: no sprite folder src/img/characters/${c.id}/default (run npm run sprites)`);
    for (const k of c.skins) {
      assert.ok(k.sprites.idle, `${c.id}/${k.id}: idle pose`);
      for (const [pose, src] of Object.entries(k.sprites)) assert.ok(existsSync(new URL('../' + src, import.meta.url)), `${c.id}/${k.id}: missing ${pose} sprite ${src}`);
    }
  }
});

test('rules text is written from the parameters, and JSON text overrides it', () => {
  const abacate = CHARACTERS.find(c => c.id === 'abacate');
  assert.equal(abacate.moveText, 'Every rival within 2 panels loses 1 HP (never below 1).');
  assert.equal(abacate.description, 'Gain 2 stars when stopping at home.');
  assert.equal(CHARACTERS.find(c => c.id === 'abacaxi').moveText, 'Everyone alive heals 1 HP. Abacaxi gains 1 star for each rival who healed.');
  assert.equal(CHARACTERS.find(c => c.id === 'cherry').description, '7 HP and sturdy defense. Recovery starts at 6.');
  assert.throws(() => makeCharacter({ ...ROSTER[0], signature: { id: 'nope', name: 'X' } }), /unknown ability "nope"/);
});

test('a JSON-only character works with new parameters and no engine code', () => {
  const c = makeCharacter({ id: 'test', name: 'Testfruit', sprites: 'abacate', color: '#aabbcc',
    stats: { hp: 6, atk: 0, def: 0, evd: 0, rec: 5 },
    passive: { id: 'home_heal', amount: 3, name: 'Spa day' },
    signature: { id: 'area_damage', radius: 30, amount: 2, name: 'Juice Blast', icon: 'drop' } });
  assert.equal(c.moveText, 'Every rival within 30 panels loses 2 HP (never below 1).');
  assert.equal(passiveMod(c, 'homeHeal'), 3);
  assert.equal(passiveMod(c, 'homeStars'), 0);
  const s = createGame('abacaxi', 3), p = s.players[0];
  Object.assign(p, c, { maxHp: c.hp });
  s.players[1].hp = 4; s.players[2].hp = 2; s.players[3].hp = 1;
  p.hand = ['special']; dispatch(s, { type: 'card', index: 0 });
  assert.deepEqual(s.players.slice(1).map(q => q.hp), [2, 1, 1]);
});
