// A fixed enemy roster for rule tests (tests/fixture-enemies.json): three wild creatures and one boss with known
// stats, so tests can name them and count on their numbers however src/enemies.json changes. Importing this
// replaces the enemy tables in place, the way fixture-roster.mjs swaps in its characters.
// They borrow sprites from the shared src/img/characters folders. tests/enemies.test.mjs checks the real src/enemies.json.
import { ENEMIES, WILD, WILD_IDS, BOSSES, BOSS_IDS, makeEnemy } from '../src/data.js';
import FIXTURE_ENEMIES from './fixture-enemies.json' with { type: 'json' };

const all = FIXTURE_ENEMIES.map(makeEnemy), wild = all.filter(e => !e.isBoss), bosses = all.filter(e => e.isBoss);
ENEMIES.splice(0, ENEMIES.length, ...all);
for (const k of Object.keys(WILD)) delete WILD[k];
for (const k of Object.keys(BOSSES)) delete BOSSES[k];
for (const e of wild) WILD[e.id] = e;
for (const e of bosses) BOSSES[e.id] = e;
WILD_IDS.splice(0, WILD_IDS.length, ...wild.map(e => e.id));
BOSS_IDS.splice(0, BOSS_IDS.length, ...bosses.map(e => e.id));
