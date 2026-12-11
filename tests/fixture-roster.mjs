// A fixed, fully specified roster for rule and UI tests (tests/fixture-roster.json): one character per signature, with known
// stats, so tests can name them and count on their numbers however the real roster (src/characters.json)
// changes. Importing this replaces CHARACTERS in place, the way fixture-map.mjs swaps in its island.
// The fruit have no sprite folders of their own: each wears Alicianrone's default skin, and Cherry has
// only that one skin (for the single-skin lobby checks). Alicianrone stays as itself, with every skin.
import { CHARACTERS, makeCharacter } from '../src/data.js';
import SPRITES from '../src/sprites.json' with { type: 'json' };
import FIXTURE_ROSTER from './fixture-roster.json' with { type: 'json' };

const borrowed = SPRITES.alicianrone.find(k => k.id === 'default');
for (const { id } of FIXTURE_ROSTER.slice(0, 4)) SPRITES[id] ??= id === 'cherry' ? [borrowed] : SPRITES.alicianrone;
CHARACTERS.splice(0, CHARACTERS.length, ...FIXTURE_ROSTER.map(makeCharacter));
