# Release checklist

The old per-feature verification log (MVP through v0.87) lives in git history: `git log -p -- QA.md`.

## Automated

- `npm test`: rules, cards, events, wild creatures and the boss, mini-games, maps and routes, the roster and sprite
  manifest, the Lobby and title settings. Rule and UI tests run on the fixed roster in `tests/fixture-roster.json`,
  so roster changes don't break them; `tests/roster.test.mjs` and `tests/sprites.test.mjs` check the real roster.

## In the browser (`npm run dev`, open `/#qa` for `window.__qa`)

- **Title:** Play locally, How to play, Settings (sound, music, pace, bot fights, Pick my roll); settings survive a reload.
- **Lobby:** step the island, character, skin, each bot and each event through every option and back to Random;
  the roster sheet's search, sort, trait chips and keyboard navigation; picks survive a reload; Begin starts the match.
- **Deck builder:** add and remove cards, copy limits, save, and the saved deck is used in the next match.
- **Turn:** play a card, roll (button and Space), pick a fork destination on the board, stop or pass at home,
  deliver an order and pick the next one.
- **Panels:** bonus, drop, draw, kiosk, party, warp/ferry, sprint, encounter (wild creature), boss, mini-game,
  and the field-event panels (seaweed, quicksand).
- **Battles:** your attack, a bot's attack on you (Defend / Evade, optional card), a spectated bot fight,
  skipping bot fights, a KO.
- **Mini-games:** each of the five, the results window, and the turn continuing afterwards.
- **Match end:** the victory screen and starting a new match.
- **Layouts:** 1440×900, 1280×800, 390×844 and 844×500; no horizontal overflow or clipped controls.
- **Console:** no JavaScript errors during a full bot play-through.
