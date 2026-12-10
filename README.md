# 300% Caipirinha

A browser board game on a Brazilian beach. You play against three bots: roll to move around the island, collect stars, fight rivals and wild creatures, play cards, and deliver orders (Pedidos). The first player to deliver five orders wins.

No account, backend or build step: just HTML, CSS, SVG and JavaScript modules.

## Run

Requires Node.js 20+.

```sh
npm install
npm run dev
```

Open **http://127.0.0.1:3000**. Run the tests with `npm test`.

## How to play

- **Title screen:** Play locally, How to play (with a guided demo match), and Settings (sound, music, pace, bot fights, Pick my roll).
- **Lobby:** pick your island, character, bots and field events, or leave them on Random, then press **Begin**.
- **Your turn:** play one card if you like, then roll (or press **Space**). At a fork, click a highlighted panel.
- **Panels:** gain or lose stars, draw cards, fight crabs, ride the ferry, play mini-games and more. Tap any panel to inspect it.
- **Orders:** finish your current order, then stop at a home to deliver it and pick the next one.
- **Battles:** choose **Defend** or **Evade** and optionally play one battle card.
- **Controls:** drag to pan, scroll or pinch to zoom, **M** to mute.

The full rules are in the game under **How to play**.

## Project layout

- `src/engine.js` — game rules and state, independent of the UI.
- `src/data.js` — characters, cards, orders, panels and boards.
- `src/app.js` — the interface and turn scheduler.
- `src/*.css` — styles.
- `src/img/` — character sprites, field textures and panel pictures.
- `tests/` — rule and UI tests (`npm test`).

See [ARCHITECTURE.md](ARCHITECTURE.md) for details and [QA.md](QA.md) for what has been checked.
