# 300% Caipirinha

A browser board game with an original Brazilian beach setting, five illustrated characters with signature moves, beach orders (Pedidos) instead of a fixed goal ladder, a shifting tide, and 31 original cards with deck building. One human plays against three local bots. No account, backend, or paid services required.

## Run

Requires Node.js 20+.

```sh
npm install
npm run dev
```

Open **http://127.0.0.1:3000**. `npm test` runs the game-engine tests. There is no build step or runtime dependency; the app is native HTML, CSS, SVG, and JavaScript modules. The optional Google Fonts stylesheet has local sans-serif fallbacks.

## What's new in v0.3 (Pedidos)

- **Pedidos (orders).** Everyone starts with a random order. Finish it, then stop at any home to deliver it and pick your next order from two choices. Deliver five to win. Orders: *Cofrinho cheio* (hold N stars), *Briga de praia* (earn N battle wins), *Ida e volta* (ride the ferry), *Rei do bloco* (pass through or stop on Bloco panels), *Turistando* (land on N different panel kinds), *Mão aberta* (play N cards). Targets grow with your level; progress counts from the moment you take the order (stars count your total).
- **Signature moves.** Once charged, each character can use a move before rolling; it recharges over 3 chapters and does not use the card slot. Bia buys a round (everyone heals 1, Bia +1 star per healed rival). Zeca pitches a tent (the next rival to reach it must stop). Luma catches a wave to a random ferry pier. Duda steals 2 stars from every rival within 1 panel. Tito sneaks a random card from the rival holding the most.
- **Tide.** Every three chapters the tide changes: high tide floods the entrance of one detour (Trilha do Morro, Feirinha, Píer Velho, in turn), then everything opens again. The table bar shows the tide and when it turns; flooded entrances show water on the board.
- **Board cards.** *Barraquinha* turns your panel into a Coconut stall for the rest of the match. *Troca-troca* swaps you with the nearest rival. *Ressaca* is a trap: the next player to land loses 3 × their level in stars.
- **Catch-up.** A KO'd player gets a consolation card. Players below the leader's level get +2 stars each chapter.
- **Panel pictures (v0.6).** Each lime-slice panel carries an upright picture badge (Fluent Emoji 3D, MIT; see `CREDITS.md`) and a label pill: +STARS, −STARS, CARD, CRAB, BLOCO, COCO, FERRY, or the owner's name on homes. The Tiles legend uses the same pictures. Images are stored locally in `src/img/panels/`.
- **Isometric tile board (v0.7).** The track is now a diamond of raised square tiles on a grid, each touching the next: saturated tops with a sun-ray glow, a pearl ring and a bright rim, over a tropical-sea backdrop with sun shafts and floating light. White chevrons on the seams show the direction of travel (yellow at forks); a flooded detour shows water on its tiles and a blue gate at its entrance. To fit a square grid, Trilha do Morro gained a +STARS panel (31) and Feirinha a CARD panel (32), so the board has 33 panels.
- **Game-feel pass (v0.17).** Hover or focus a destination to light up the exact panels you'd walk through; destinations are numbered and the number keys 1–9 pick them. A steps-left bubble floats over the moving pawn, and each panel gives a small thump when stepped on. Performance: the scrolling sea texture was repainting the whole board every frame, so it now stays still, and the tile layer is only rebuilt when it changes. A profiled match went from about 30 fps to a steady 60 fps.
- **Party-game polish (v0.19).** Turn banners slide in for every player. The chapter number and running events stay in the table bar (v0.87 dropped the centered chapter card). Stars burst from the pawn and fly into the player's chip, whose counter rolls up (or shakes on a loss). Delivering an order gets a LEVEL UP card with confetti and a fanfare, and the win gets confetti too. The results screen hands out awards: Beach Brawler, Stargazer, Ferry Captain, Bloco Royalty and Card Shark (just for fun, they don't change who wins). New synth sounds: whoosh, coin and fanfare. All of this lives in `src/juice.js`, which only reads game state.
- **Board (v0.5).** Angled island view with lime-slice panels, calçadão-wave walkways, upright props and pieces, and stat pop-ups. Same panels and routes as before. Board layout and the tilt live in `data.js` (`project()`).
- **Layout.** One table bar across the top holds the chapter, a compact chip per player (HP, stars, wins, order progress and delivered orders), the beach event, and the tide. Tiles legend and sound sit together bottom-left. Each panel kind has its own silhouette and tint; detours have a coloured ground band.
- **Pace.** Normal is the default and your pace choice is remembered. Bot-vs-bot fights play in a small corner window with **Skip** and **Skip all**; the top bar toggles between watching and skipping bot fights.
- **Cards.** Every card has an illustration, in your hand and in the reveal. Drawing a card shows it on a small panel instead of blurring the whole board.

## Play

The game opens on the **title screen** (v0.84): **Play locally** goes to the Lobby, **Play online** is marked Coming soon, and **How to play**, **Settings** (sound effects, music, game pace, bot fights, and **Pick my roll**) and **Credits** sit underneath. The Lobby's back arrow returns to the title. **Pick my roll** (v0.94) is a testing switch, off by default and saved on this device: when it is on, your turn prompt adds a row of numbered buttons (1–6, or the two-dice total 2–12 under Tailwind) so you choose your movement die instead of rolling. Boosts, Double and urchin slowdowns still apply; the normal Roll button and Space still roll at random, and bots always roll. Since v0.95 it covers **Sprint** panels too: when you land on one, you pick how far you dash (1–6, doubled by Street Party) or press Roll it.

**How to play** (v0.85) leads with **Watch a demo match**: a fixed, seeded match where all four seats are bots. Short captions pause it the first time each idea shows up (rolling, forks, stars, battles, cards, levelling up) and outline the part of the screen they mean; Next skips ahead and **Back to menu** (or **Back to my match**, or Escape) returns you to the title or to your match, untouched. Every page reached from the title menu (Lobby, How to play, the demo, Settings, Credits) has a visible Back button. Below the demo button are four picture steps, the panels at a glance, and the full rules folded under **All the rules**.

The Lobby (v0.83) has the island on top, your character and three bot slots on a band across the middle, and your passive, special move, deck and the three field events below. Step through any slot with its arrows. The island, each bot and each event can stay on **Random**: a Random bot is any character not already taken, and a Random event is any event you didn't pick. Picked events still get a random beat (every 3 to 7 chapters). Nobody plays the same character twice, and no event is picked twice; if you switch to a character a bot holds, that bot takes your old one. The lobby remembers your picks. **Begin** starts the match.

Set up the match in the **Lobby** (v0.83), then play one boost/trap or roll to move. At a fork, click or tap a highlighted landing panel on the board. Highlights use all your remaining steps, including any later forks; your pawn follows the selected path automatically. Tab and Enter/Space also select a destination. Homes and rival encounters still pause for your choice. Ferry highlights indicate the arrival pier before its random transfer. Challenge players you pass, or continue peacefully. Home panels heal and check your chosen goal. You may stop early when passing your own home, or any home once your goal is done (v0.88).

The board is an angled island diorama: the ground is seen at a tilt (foreshortened, with the far side slightly smaller), while characters, palms, huts and the lighthouse stand upright. Panels are lime slices: a thick citrus disc whose rind carries the panel colour, with pith, juicy segments and a white glyph. Homes are larger slices in the owner's colour with a flag. Walkways use the black-and-white wave pattern of a Brazilian calçadão. Floating “+5 ★” and “−2 ♥” pops appear whenever a player's stars or HP change. Tap any panel to inspect it outside route selection; at a fork, only the final landing panels are highlighted.

The island scenery stays mounted while dice, decisions, and turn controls update, keeping the waves, shoreline, and boat animations continuous. Battle surf also retains its animation timeline throughout an encounter. Unchanged idle pawns keep their animations between updates.

The board fills the viewport, with player status, cards, and turn actions floating over the scene. Drag the map to pan and scroll the mouse wheel to zoom toward the cursor. Touchscreens support pinch zoom. Double-click empty water to reset the view; with the map focused, **+ / − / 0** also zoom or reset. **Your hand** collapses the card dock, **Log** toggles the event log, and **Tiles** opens the legend. Cards reopen automatically if you must discard. **Fullscreen** enters browser fullscreen; click it again or press Escape to exit. Phone layouts keep the board and essential actions in one viewport.

Map dragging is bounded to the island. Normal and zoomed-out views allow a small nudge; enlarged views allow more movement to reach the island edges. Limits follow the actual zoom and screen size, and reapply after zooming out or resizing so the board cannot drift away into empty ocean.

New island spaces:

- **Bloco:** take `3 × level` stars safely, or roll: 1–2 lose `3×`, 3–4 gain `5×`, 5–6 gain `8×`. Losses never exceed your current stars.
- **Coconut:** choose a free 2-HP heal or draw one card.
- **Mini-game (v0.93):** when anyone stops here, **everyone** plays one of five beach skill games, picked at random. No dice: you tap or click (mouse or touch), whoever landed, while the bots' scores tick up beside yours. Best score wins 3 stars × level and second place 1 star × level (ties share the place; a score of 0 wins nothing). Each island's shore Rest panels are Mini-game panels (3 on Lime Coast, 2 on Crab Reef and Carnival Bay).
  - **Gone Fishing:** tap the moment the bobber dips. Tap early and the fish swims off. 3 casts.
  - **Crab Bonk:** tap crabs as they pop out of the sand for 15 seconds, but not the jellyfish (−2).
  - **Shell Match:** a memory game: find 6 pairs among 12 shells in 40 seconds.
  - **Sandcastle Slide:** a 3 × 3 sliding puzzle in 60 seconds; the score is the seconds left.
  - **Lime Squeeze:** hold to pour juice, release on the line, 3 glasses, up to 3 points a glass.
  Bots get a simulated score (a skill band, then a score inside it). The results window ranks all four players and waits for you to close it. In the demo match the results show for a few seconds.
- **Ferry:** jump to a random different ferry panel. Destination traps trigger, but ferries do not chain.

Ferry rides pause at the departure pier, spin the character into a boat, show the crossing between marked piers, and pause again on arrival. A banner names the traveler and both piers. Slow / Normal / Fast adjusts the trip duration; reduced motion keeps the announcements and pauses without spinning or gliding. Turn progression and destination effects wait until the ride finishes.

Field events (v0.82): each match draws three beach events at random, and each repeats on its own beat (every 3 to 7 chapters, so an event on chapter 4 returns on 8, 12...). Two can start on the same chapter and run together. The table bar shows what's running and what's next; hover it for this match's beats. Most last one chapter.

| Event | Effect |
| --- | --- |
| Street Party! | Bonus, Drop, Draw, Coconut, Party, Sprint and Encounter bounties pay double. |
| Tailwind | Roll two dice to move, and both count. |
| Coconut Round | Everyone still standing heals 1 HP. |
| Falling Coconuts | Everyone takes 1 damage. It can KO. |
| Beach Workout | Each player gets +1 ATK, DEF or EVD at random for 2 chapters. |
| Backwash | Everyone moves backwards this chapter. |
| Crab Migration | Bonus and Drop panels are Encounter panels for 3 chapters. |
| Firework Crate | A crate lands on a random panel and goes off in 1–4 chapters: 2 damage to anyone up to 3 panels away in a straight line. Crates in the blast go off too. |
| Bonfire Night | Everyone draws a card. |
| Sea Fog | Card faces are hidden this chapter; you can still play them, blind. |
| Fishing Contest | Everyone rolls: 1 an old boot, 2–5 that many × level stars, 6 is 6 × level stars plus a card. |
| Slick Seaweed | A third of the panels: sliding onto one costs no movement (up to 6 slides a turn). |
| Quicksand | A third of the panels: step on one and your move ends there. |
| Beach House Shuffle | Homes swap owners at random. |
| Washed Ashore | A Banana Peel, Undertow or Sea Urchin appears on a random panel (it belongs to nobody). |
| Beach Games | Five panels become Party panels this chapter. |
| Rip Current | Everyone is swept to a random panel. |
| Shell Hunt | Shells wash up on 3 panels; stop on one to draw a card. |
| Pirate Chest | Stop on it for stars equal to the chapter, or a Golden Shell from the deck. |
| Mystery Bottle | Sets off a random other event. |

The tide keeps its three-chapter clock. Kingfin's Boss Encounter still arrives when someone first reaches level 4. Bonfire Stories, Gusty Wind and Summer Storm used to be event cards; they are now ordinary boost cards with the same effects.

Deliver five orders to win. Stars are kept when you deliver an order. Defend reduces incoming damage with a minimum of 1. Evade avoids all damage only if your roll plus EVA strictly beats the incoming attack. Both fighters attack once. A defeated rival loses half their stars and awards two wins; a wild creature awards one win. KO recovery takes the recovering player's turn.

Turns pass automatically after panel effects, recovery, and any required choices are resolved. Battle results stay visible before a gentle transition returns to the board. Use **Space** to roll. **Slow / Normal / Fast** changes the pace of rolls, movement, bots, and automatic turns. Normal is the default, and your choice is remembered. **How to play** pauses play while open. **New match** opens character selection; canceling returns to the current match.

Required coconut, Bloco, home, rival, and order choices open a centered dialog over the board. Discard decisions open a centered card selection. Choices wait for input, support keyboard navigation, and close when resolved. Sound controls remain accessible below the dialog. Route choices continue to use highlighted destinations on the board; combat uses its battle window.

Cards you draw appear as large, readable cards in the center before sliding into your hand. Each card is revealed separately, including both cards from Mais uma!; Slow / Normal / Fast controls the reading time. **Keep reading** holds a card open until you choose **Add to hand**. Draw panels wait for your pawn to arrive first. If you exceed the hand limit, the reveal finishes before the discard screen opens. Discarding shows large card faces in the center: select a card, confirm it, then watch it leave before choosing another if needed. Reduced motion keeps the reading pauses without the card flight or exit animation. Bots’ drawn cards remain private.

Every dice check has a 3D tumble, bounce, and face reveal: movement, attack, defense/evasion, recovery, bonus/drop panels, and Bloco gambles. Rolls in one combat action play in sequence. Input and game progression wait until the dice settle. Each action is announced before its roll; settled dice remain visible for over a second at Slow pace, with gaps between rolls and a pause before counterattacks. The pace setting adjusts these intervals; the browser's reduced-motion setting replaces tumbling with a brief static result. Animation uses the engine's actual rolls and never generates new gameplay randomness.

Bonus and Drop dice wait until the pawn reaches the landing panel, followed by a short pause. Stars update after the die resolves. This also applies to selected routes and bot movement; passing over a panel does not trigger its die. Reduced motion places the pawn immediately before the pause and roll.

Encounters use a visual overlay on the island rather than a text recap. Hearts show remaining HP, settled dice stay beside each fighter, and nonzero modifiers show the resulting total. Attack direction, damage bursts, evasion chances, and KO markers explain the exchange. Choose **Defend** or **Evade** with the shield/feather controls; battle-card buttons show their stat bonus and star cost. Hover/focus labels and accessible names provide details. Opponents roll automatically, and completed battles return to the board automatically. The optional log keeps the written history.

Defense choices spell out their outcomes. **Defend** shows “Take X damage” or a damage range and explains the one-damage minimum. **Evade** shows a rounded success percentage, labeled success/failure damage, and all six die faces with the winning rolls highlighted and captioned. At 0% or 100%, it shows only the possible outcome. Battle cards update these previews immediately; hover/focus details give the exact count of successful rolls.

Fights take place in a compact, centered overlay with the illustrated beach arena, sea, surf, sand, and framing palms. The surrounding board stays visible behind a light dim, while the beach background stays inside the battle window. The window adapts to phone and desktop screens and closes automatically after combat.

Other players' fights open this window too, including bot-versus-bot and bot-versus-crab encounters. A **Watching** badge marks spectator mode. Their attacks, Defend/Evade choices, dice, and results play automatically at the selected pace before returning to the board.

Lime-peel traps use a peel and **−2 ♥** badge below the panel instead of an exclamation mark. Inspect the tile for its owner and trigger details; the same peel appears on the trap card and in the Tiles legend. The marker disappears when the trap triggers.

Chosen defenses are visible as labeled stance badges: **Defend** uses a blue shield, and **Evade** uses a purple feather and dodge trail. The badge appears when that fighter starts their defense roll, including bots, and remains with the result. The rolling die also shows the selected action. Failed evasion keeps its Evade label so damage cannot be mistaken for a Defend choice.

When the counterattack begins, the previous exchange's stance effects, damage/miss burst, lost-HP highlights, and dice clear. Only the current attack and defense remain visible through its result. Actual HP and battle-card bonuses carry through the entire fight.

NPCs challenging you roll their opening attack automatically. You may play one optional battle card beside the Defend/Evade choices before defending; the NPC's roll stays fixed. Your own attacks and counterattacks keep their Roll control. When you initiate a fight, the opening card/attack prompt remains available.

Short synthesized sound effects accompany dice rattles/landings, footsteps, cards, stars, healing, encounters, hits, dodges, KOs, ferries, order deliveries, field events, and victories. The speaker button and volume slider remain accessible during combat and rolls. Press **M** to mute/unmute; volume and mute settings are remembered locally. Audio starts only after an interaction, silences when the tab is hidden, and uses no downloaded sound assets. No background music is included.

## MVP scope and deliberate simplifications

- One 31-panel directed island board, with three detours, three ferry panels, and four homes.
- Five characters: Bia, Zeca, Luma, Duda, Tito. You pick your three bots in the Lobby, or leave them Random (v0.83).
- Deck building (v0.63): each player brings a 10-card deck (max 3 copies, fewer for a few strong cards). The four decks plus one Golden Shell per player form the shared 44-card center deck. Everyone starts with no cards; each draw takes the next card off the top of the shared deck.
- 31 cards: boosts, battle cards and traps, plus the Golden Shell hyper card that trades itself for your special card.
- Special card (v0.79): each character's signature move is a card in the hand, not a button. You pick it up only by stopping at your own home: the first one is free if you hold fewer than 3 cards, and each later one costs one other card from your hand (you choose which, or keep your hand). Since v0.80 there is no limit on how many you hold, and a Golden Shell trades itself for one without using the turn's card slot. Playing it uses the turn's one card slot, before you roll, at 0 stars and no cooldown. Played or discarded, it is gone; it never enters the shared deck.
- Field events (v0.82): three beach events per match (picked in the Lobby or Random since v0.83), each on its own beat, from a pool of 20. Event cards are gone; the three old ones are boosts now. See **Play** for the list.
- Shared deck recycling, one standby card per turn, one battle card per fighter, three-card hand limit at turn end.
- Chapter income uses `1 + floor(chapter / 5)` (v0.88; it was `level + floor(chapter / 5)`), plus 2 for anyone below the leader's level; chapter 1 begins with one star per player.
- Bounties (v0.88): beating a wild creature pays a flat 10 stars, plus any stars it took from players. (v0.77 to v0.87 paid 10 × creatures beaten this match, which snowballed into four-digit star counts in long matches.)
- Wild creatures: Encounter panels pick one of three at random: Beach crab (3 HP, ATK 0, DEF -1, EVD -1), Seagull (3 HP, ATK +1, DEF -1, EVD +1) and Pufferfish (4 HP, ATK -1, DEF +1, EVD -1). Each creature keeps its damage between fights and pockets the stars it takes from players it KOs. Whoever defeats it gets 1 win plus its stars, and a fresh one (full HP, 3 stars) takes its place. The Hidden Crab trap always calls the crab.
- The boss (v0.75): the turn after anyone first reaches level 4, Kingfin the shark (10 HP, ATK +3, DEF +2, EVD -1) arrives and every Encounter panel becomes a Boss panel. Kingfin never heals between fights and pockets the stars of players it KOs. Beating it pays 3 wins plus a flat 100 stars (and any stars it took), and the panels turn back into Encounters. A fresh Kingfin returns 10 chapters after each defeat (v0.78), and the chip in the table bar counts down. The table bar shows its HP while it is out.
- No campaign, online multiplayer, or saved matches. Refreshing resets the session.
- Bots compare expected damage for defense/evasion and use simple heuristics for routes, challenges, cards, order selection, and when to use signature moves.

This is an independent prototype with original characters and card art.

## Structure

- `src/data.js` — characters and signature moves, cards and deck, orders, panel types, board graph, detours and tide schedule.
- `src/engine.js` — renderer-independent state machine and seeded randomness.
- `src/app.js` — interface and paced bot/movement scheduler.
- `src/demo.js` / `src/howto.css` — the guided demo (seeded all-bot match and its captions) and the How to play page (v0.85).
- `src/title.js` / `src/title.css` — the title screen shown before the Lobby: play locally, play online (coming soon), how to play, settings and credits (v0.84).
- `src/lobby.js` / `src/lobby.css` — the Lobby: island, character, bot and event slots, each steppable or Random (v0.83).
- `src/pacing.js` — Slow, Normal, and Fast presentation timings.
- `src/routes.js` — remaining-movement destination previews and planned fork validation.
- `src/art.js` — original SVG portraits, icons, and board illustration.
- `src/board.js` — layered island scenery, flat tiles, animated pawns, field-event banner, and tile inspector.
- `src/dom.js` — attribute updates for persistent board and arena elements.
- `src/board.css` — map animation, tile styling, and responsive tabletop layout.
- `src/dice.js` / `src/dice.css` — six-sided CSS 3D die, tumble/bounce, landing reveal, and reduced-motion presentation.
- `src/camera.js` — wheel/pinch zoom, island-bounded dragging, resize reframing, and keyboard/reset gestures.
- `src/hud.css` — viewport scene, floating controls, card dock, and responsive HUD.
- `src/v3.css` — table bar and player chips, order and signature controls, panel silhouettes, tide, compact bot fights, card illustrations.
- `src/choices.css` — centered decision dialogs and responsive discard-card selection.
- `src/combat.js` / `src/combat.css` — visual encounters, persistent dice, HP pips, damage/evasion cues, and combat choices.
- `src/encounter-scene.js` — responsive SVG beach arena used behind encounters.
- `src/sound.js` — Web Audio sound effects, mute/volume settings, gesture activation, and local audio preferences.
- `src/style.css` — desktop and mobile layouts.
- `tests/engine.test.mjs` — deterministic rules and complete-match simulations.
- `tests/routes.test.mjs` — landing predictions, multiple forks, and planned movement guards.
- `tests/lobby.test.mjs` — Lobby picks: bots, events and island, Random fills, and no repeats.

Runtime game state is held in memory. Opening the game with `#qa` exposes `window.__qa` for browser checks. Playwright is a development dependency used only for browser verification.

## Cards and deck building (v0.63)

Before a match, open **Build deck** on the character screen and pack 10 cards (up to 3 copies, or the lower limit a card shows). Bots bring a random legal deck. Each player also adds one Golden Shell, and all four decks are shuffled into one shared center deck, so you can draw your rivals' cards. One boost, trap or Golden Shell per turn before you roll; one battle card per battle; hand limit 3 at turn end.

| Card | Cost | Level | Effect |
| --- | --- | --- | --- | --- |
| Coconut Water | 3 | 1 | Restore 2 HP. Hydration is a strategy. |
| Beach Sprint | 3 | 1 | Add 2 to your movement roll this turn. |
| Keep the Change | 0 | 1 | Gain 5 stars. A little pocket sunshine. (max 2) |
| One More! | 2 | 1 | Draw 2 cards. Discard down to 3 at turn end. |
| Sour Strike | 4 | 2 | Gain +2 attack for this battle. |
| Iron Body | 3 | 1 | Gain +2 defense for this battle. |
| Smooth Moves | 3 | 1 | Gain +2 evasion for this battle. |
| Banana Peel | 2 | 1 | Place a trap here. The next player to land loses 2 HP. |
| Snack Stall | 3 | 2 | Turn this panel into a Coconut stall for the rest of the match. |
| Switcheroo | 2 | 1 | Swap places with the nearest rival. |
| Undertow | 3 | 2 | Place an undertow here. The next player to land loses 3 × their level in stars. |
| SPF 50 | 2 | 1 | +1 defense and +1 evasion in every battle until your next turn. |
| Flip-Flop Dash | 1 | 1 | Roll two dice to move this turn and keep the higher one. |
| Popsicle Break | 0 | 1 | Heal 1 HP and gain 2 stars. Brain freeze not included. |
| Lucky Shell | 1 | 1 | Roll a die and gain twice that many stars. |
| Floatie | 2 | 2 | Don’t roll. Bob in place and trigger your current panel again. (max 2) |
| Surfboard | 4 | 2 | Double your movement roll this turn. (max 2) |
| Beach Gossip | 1 | 1 | Take 3 stars from the rival holding the most stars. |
| Jellyfish Sting | 3 | 2 | +1 attack. Your rival loses 1 HP as the fight begins (never a KO). |
| Beach Umbrella | 2 | 1 | +1 defense and +1 evasion for this battle. |
| Double Shot | 5 | 3 | +3 attack for this battle, but −1 defense. (max 1) |
| Sand in the Eyes | 2 | 1 | Your rival gets −2 attack for this battle. |
| Hammock Nap | 2 | 1 | Heal 2 HP before the first strike. |
| Tidal Rush | 3 | 2 | +1 attack and +1 evasion for this battle. |
| Sandcastle Toll | 2 | 1 | Place a trap here. The next player to land pays its owner 2 × their level in stars. |
| Hidden Crab | 3 | 2 | Place a trap here. The next player to land fights a beach crab instead of the panel. |
| Seagull Raid | 2 | 1 | Place a trap here. The next player to land loses a random card. |
| Sea Urchin | 2 | 1 | Place a trap here. The next player to land loses 1 HP and moves 2 less next roll. |
| Bonfire Stories | 2 | 1 | Everyone gathers round the fire. Every player draws a card. |
| Gusty Wind | 2 | 2 | Blow every trap and tent off the board. Gain 2 stars for each one. |
| Summer Storm | 4 | 3 | Every rival loses 1 HP. The rain never KOs anyone. (max 1) |
| Golden Shell | 0 | 1 | Trade this card for your special card. Doesn't use up your card for the turn. (v0.80) |
| Special card | 0 | 1 | Fire your signature move. Pick it up by stopping at your own home. Not part of any deck. |
