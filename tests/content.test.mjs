// Content and markup checks that need no browser: English text, art for every card,
// and the pure UI templates rendering without throwing.
import test from 'node:test';
import assert from 'node:assert/strict';
import './fixture-map.mjs';
import './fixture-roster.mjs';
import { CHARACTERS, CARDS, ORDERS, PANEL, DETOURS, FIELD_EVENTS } from '../src/data.js';
import { cardArt, figure } from '../src/art.js';
import { createGame } from '../src/engine.js';
import { rulesModal, victoryModal } from '../src/screens.js';
import { lobbyModal, cleanLobby } from '../src/lobby.js';

const PORTUGUESE = /[ãáâàéêíóôõúç]/i;
const texts = [
  ...CHARACTERS.flatMap(c => [c.title, c.passive, c.description, c.move, c.moveText]),
  ...Object.values(CARDS).flatMap(c => [c.name, c.text]),
  ...Object.values(ORDERS).map(o => o.name),
  ...Object.values(PANEL).flatMap(p => [p.name, p.text]),
  ...Object.values(DETOURS).map(d => d.name),
  ...Object.values(FIELD_EVENTS).flatMap(e => [e.name, e.text]),
];

test('player-facing game text is English (no Portuguese accents)', () => {
  for (const t of texts) assert.ok(!PORTUGUESE.test(t), `non-English text: ${t}`);
});

test('every card has art and every character has a figure', () => {
  for (const id of Object.keys(CARDS)) assert.match(cardArt(id), /<svg/, `missing art for ${id}`);
  for (const c of CHARACTERS) assert.match(figure(c), /<svg class="figure/);
});

test('menu screens render for every character', () => {
  for (const c of CHARACTERS) assert.match(lobbyModal(cleanLobby({ character: c.id })), new RegExp(`as ${c.name}`));
  const picked = lobbyModal(cleanLobby({ character: 'abacaxi', map: 'reef', bots: ['cherry'], events: ['chest'] }));
  for (const text of ['Crab Reef', 'Cherry', 'Pirate Chest', 'Random']) assert.ok(picked.includes(text), text);
  assert.ok(!picked.includes('data-action="cancel-setup"'), 'no way back to an old match');
  assert.match(rulesModal(), /rules-modal/);
  const game = createGame('abacaxi', 3); game.phase = 'won'; game.winner = 0;
  assert.match(victoryModal(game), /takes the table/);
});

test('How to play shows pictures first, with the full rules folded away', () => {
  const html = rulesModal();
  assert.doesNotMatch(html, /data-action="demo"/);
  // A visible Back button returns to the title menu (or to the match it was opened from).
  assert.match(html, /class="how-back" data-action="rules" aria-label="Back to the title menu">.*<span>Back<\/span>/);
  assert.match(rulesModal({ inMatch: true }), /aria-label="Back to your match"/);
  assert.equal((html.match(/<li><div class="how-art">/g) || []).length, 4);
  assert.match(html, /<details class="how-details"><summary>All the rules<\/summary>/);
});
