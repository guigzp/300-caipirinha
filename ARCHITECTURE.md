# 300% Caipirinha: architecture

The game is plain ES modules, HTML strings, SVG and CSS. There is no build step and no framework.
`npm start` serves the folder, and `npm test` runs the Node test suites.

## Layers

```
data.js ──► engine.js ──► routes.js
   │            │
   ▼            ▼
art.js ◄── board.js, combat.js, dice.js, card-dialog.js, screens.js, title.js, lobby.js, juice.js
                │
                ▼
             app.js  (state of the UI, render loop, input) ──► sequencer.js (actions, animations, bot timing)
```

1. **Rules (no DOM).**
   - `data.js` holds the static content: characters, cards, orders, panel types and events, plus the current island (`BOARD`, `HOMES`, `DETOURS`), rebuilt in place by `useMap(id)`.
   - `characters.json` is the roster as data: each entry has an id, name, colour, stats, a sprite folder, and a passive and a signature picked by id (with parameters). `data.js` turns the entries into `CHARACTERS` with `makeCharacter`.
   - Sprites live in `src/img/characters/<folder>/<skin>/…_NN.png`: a `default` skin plus any `recolor_NN`, `alternative_NN` or `alternative_NN_recolor_NN` folders, with poses `_00` idle, `_01` attack, `_02` sad, `_03` happy, `_04` out, `_05` action. `scripts/sprites.mjs` (`npm run sprites`, also run by `npm run dev`) scans them into `src/sprites.json`, because a static host can't list folders. The manifest is compact (skin id, head offset, file prefix per skin); `skins.js` holds that format and rebuilds the paths. The lobby's skin row picks the player's skin; bots wear their default.
   - `enemies.json` is the bestiary: ids start with `enemy_` (never a character id), and each entry's `sprites` names a folder in the same `src/img/characters/` tree, which enemies and characters may share. Enemies wear the folder's default skin.
   - `abilities.js` is the only place character behaviour is coded: the `SIGNATURES` and `PASSIVES` registries. A signature has `run`, `botWants` and `text`; a passive has modifiers (`bonusStars`, `homeHeal`, `homeStars`) that the engine reads. To add a character, add a JSON entry and a sprite folder; write code only for a new kind of ability. `tests/roster.test.mjs` checks every entry.
   - `maps.js` defines the islands (shore loop and detours as compass moves, panel mix per map) and lays them out with `buildMap(id)`.
   - `engine.js` is a deterministic state machine. You call `createGame(id, seed)`, then `dispatch(game, action)` and `botAction(game)`. It owns every rule and the seeded RNG.
     A game is plain data: the random stream's position is `rngState`, and `s.rng()` is a hidden helper over it. `cloneGame(data)` makes a live game from a copy or from `JSON.parse` of a saved one, so matches can be saved, replayed or sent.
     The island's tables (`BOARD`, `HOMES`, `DETOURS`) are shared module state; `dispatch`, `botAction`, `finishBattle` and `cloneGame` select the game's own map first, so games on different islands can take turns.
   - `routes.js` projects legal movement paths for the route picker.
   - All three are covered by `tests/engine.test.mjs` and `tests/routes.test.mjs`.
2. **Templates (pure functions returning markup).**
   - `art.js`: characters (`portrait`, the full-body `figure`), card art and icons.
   - `board.js`: the isometric board, tiles, arrows, pawns, traps, the KO ghost and the warp spin.
   - `combat.js`: the battle band, with fighters, text stats, roll readouts, Roll/Card/Defend/Evade bubbles and the card picker.
   - `dice.js`: the 3D roll overlay.
   - `card-dialog.js`: card reveal and discard dialogs.
   - `card-preview.js`: the big centered preview of a hand card (hover, or press and hold on touch), v0.90.
     It also shows a rival's played card for a moment (`showPlayedCard`, v0.91).
   - `minigame.js`: the five mini-games (v0.92; everyone plays since v0.93), played with taps and clicks in their own layer, plus the results window. It is the one template module with its own timers and listeners; it reports only the human's final score to the engine, which simulates the bots' scores and ranks everyone (`startMinigame`, `botScore`, the `minigame` action).
   - `screens.js`: How to play (picture steps, panels, full rules folded away) and the victory screen.
   - `title.js`: the title screen (play locally, play online placeholder, settings), shown before the Lobby.
   - `lobby.js`: the Lobby (island, character, bots, events) and its saved picks.
   - `encounter-scene.js`: the beach backdrop behind battles.
3. **Presentation helpers.**
   - `juice.js`: banners, star bursts, awards. It reads state and never changes it.
   - `sound.js`: synthesized sound effects.
   - `camera.js`: board pan and zoom.
   - `pacing.js`: animation timing presets.
   - `dom.js`: attribute syncing so animations survive re-renders.
4. **`app.js` and `sequencer.js`**
   - `app.js` holds UI-only state (the selected character, open panels, pace, the battle card picker), renders, and handles input.
   - `sequencer.js` is the turn sequencer: `act(action)` dispatches, then plays out a rival's card, card draws, the warp and the dice before the new state shows; `schedule()` sets up the automatic steps (walking, bot turns, closing battles). It reaches the app's state through getters and setters passed to `createSequencer`.
   - Opening the page with `#qa` exposes `window.__qa` for browser checks.

## CSS

The stylesheets load in this order (see `index.html`). Later files override earlier ones.

| File | Covers |
| --- | --- |
| `style.css` | Base styles, top bar, shared buttons and modals |
| `board.css` | Isometric board, tiles, legend, pawns, traps, KO ghost, warp |
| `dice.css` | Roll overlay and its text tag |
| `hud.css` | Full-screen HUD: table bar, corner player cards, orders, log, hand |
| `combat.css` | Shared battle layer basics (backdrop, scenery) |
| `choices.css` | Centered choice dialogs and the turn prompt |
| `juice.css` | Banners, level-up, confetti, star bursts, awards (`juice.js`) |
| `tooltip.css` | Game-styled tooltips (`tooltip.js`) |
| `sealife.css` | Ambient sea creatures |
| `battle-band.css` | The battle band (fixed size in every phase) |
| `cards.css` | Hand card faces (full-width color header, playable glow) |
| `choice-cards.css` | Cards inside choice dialogs |
| `pastel.css` | The colour theme: palette variables and per-component colours, raised with `#app` so it wins without `!important` |
| `deck.css` | The deck builder |
| `lobby.css` | The Lobby: island, player and bot slots, events, Begin (v0.83) |
| `title.css` | The title screen: beach scene, logo, character lineup, menu and settings (v0.84) |
| `howto.css` | How to play (v0.85) |
| `card-frame.css` | The shared card frame |
| `minigame.css` | The mini-game layer and its five games (v0.92) |

## Conventions

- Display names are English. Internal ids stay short and stable (for example, the `bloco` order id is shown as "Party").
- Rules belong in `engine.js`. Templates only read state.
- Before a release:
  1. Run `npm test`.
  2. Do a bot play-through in the browser.
