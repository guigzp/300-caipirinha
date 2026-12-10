# MVP verification inventory

## Game rules

Automated engine tests: five characters, valid board graph, scaled bonus, home healing and selected Norma checks, home stopping, victory, costs/levels/one-card limit, recovery, strict evasion and KO rewards, minimum defense damage, trap KO, discard overflow, legal routes, and 40 seeded full matches with HP/star/card-conservation invariants.

## Browser controls and visible states

- Lobby (v0.83): step the island, your character, each bot and each event through every option and back to Random; no character or event appears twice; picks survive a reload; Begin starts the match with those picks.
- Roster (v0.104): clicking any slot's portrait opens a sheet of every character. Search (name, passive, move), the A–Z/HP/ATK/DEF/EVD sort and the trait chips narrow it; typing keeps focus in the search box. Clicking a tile fills the slot; a character another bot holds swaps with it; your own character is disabled for bots; bots get a Random tile. Enter picks the first match, arrow keys move across the grid, Escape or the backdrop closes it and focus returns to the slot. Checked with 124 characters at 800×600 and 375×812.
- Movement: roll, visible die, step animation, route controls and highlighted board destinations, home stopping, pass/challenge.
- Cards: affordable standby card, unaffordable/unavailable state, battle-card choice/skip, three-card discard.
- Battles: attack, defense and evade, visible HP/damage, battle exit; also defend during a bot's turn.
- Normas: goal choice, progress markers and target text; victory dialog and restart.
- Match controls: speed 1×/3×/1×, open/close rules pauses automation, new match and cancel, new match and start.
- Keyboard: Space to roll/end turn, Escape closes rules or cancels character selection, visible focus states.
- Visual checks: setup, live board/hand, battle and rules at desktop; setup and complete scrollable game layout on mobile. No horizontal page overflow or overlapping controls.

## Exploratory scenarios

- Rapid roll/end-turn input must not execute twice or leave a stuck turn.
- Open rules or character selection during a bot move; cancel/close and verify the existing match resumes.
- Run an entire browser match using normal controls; verify win screen and restart.

## Notes

The mobile game is intentionally scrollable; the board and turn actions appear consecutively, and the hand scrolls horizontally within its own row.

## Results

- `npm test`: all 13 tests passed, including 40 seeded complete matches and card-conservation checks.
- JavaScript syntax checks passed for the interface, engine, art module, and dev server.
- Chromium: a complete match reached the victory dialog at chapter 30, and restarting with a different character worked. Route, home, challenge, battle-card/skip, attack, defend/evade, recovery, Norma selection, card use, and end-turn controls were exercised through real button input. The browser clock accelerated animation timers without modifying game state.
- All five character selectors, speed toggle cycle, rules modal, new-match cancellation, and keyboard roll were exercised. Human and bot turns resumed after closing pause dialogs.
- Desktop at 1440×900: full board, status, action controls, and hand fit without page overflow. Checked initial, dense midgame, route selection, battle, rules, and victory states. A growing-log overflow was found and fixed.
- Mobile at 390×844: character carousel, selecting a character, starting a match, rolling, and canceling a new match worked. No horizontal document overflow. Character-carousel position is preserved across selection changes.
- No page JavaScript errors were recorded. Inspected screenshots showed no clipped desktop controls or overlapping modal controls. The mobile board is compact; routes and battle decisions also have dedicated full-size buttons.
- Browser QA sessions were closed. The local development server is intentionally left running for the user's preview.
- Intentional verification limits: no real multi-device testing or exhaustive browser coverage; no online play, audio, or persistence exists in this MVP.

Screenshots are in the ignored `artifacts/` directory.

## Island board v0.2 verification

- New inventory: raised/top-view toggle cycle, tile inspection and close, three route forks with contextual previews, Bloco risk/safe choices, coconut healing/card choices, ferry transport/traps, field-event banner, animated movement, outcome messages, desktop and mobile fit.
- Exploratory cases: inspect a non-destination tile during route selection; ferry arrival onto a lethal trap; repeated party-choice input after resolution; full hand when drawing at a coconut stall.
- All 20 engine tests pass, including the existing 40 complete seeded simulations. New tests cover strongly connected routes, every risk bracket and bounded losses, HP caps, stall overflow, ferry traps/no chaining, event cadence, bonus/movement modifiers, and healing without reviving KO players.
- A full Chromium match finished via actual UI controls using accelerated timers. Exercised route selection, raised/top-view cycle, tile inspection, party gambling, both coconut choices, original battle/card/home/Norma controls, and recovery. No JavaScript errors recorded. Dense midgame and victory remained within a 1440×900 viewport.
- Mobile at 390×844: inspected the new map and panel-detail overlay; document width remained within the viewport. The board remains compact on phones, with dedicated route/action buttons and tile descriptions for readability.
- The visual effect is SVG-based 2.5D perspective and extrusion; it does not use WebGL or a freely rotatable 3D camera.
- The safe Bloco payout was also verified through normal controls with a fixed clock seed. Inspection during a route choice preserved the available destinations. Compact desktop at 1280×800 kept the board and hand on screen.

## Dice animation verification

- Inventory: tumble, landing bounce/result, all six faces, ordered rolls in combat, movement gating, 1×/3× pacing, input guard, mobile overlay, and reduced-motion result/continuation.
- All 21 engine tests pass. The added test checks exact attack/defense/evasion roll order, actor labels, and RNG-call count; the 40 seeded match simulations still finish.
- A complete Chromium match finished with dice animations enabled. Movement, attack, defense, evasion, recovery, bonus, and drop labels appeared; Bloco gamble animation was additionally exercised through a seeded normal play sequence.
- Inspected a tumbling desktop die and settled mobile result. Observed 188 landed rolls during part of the match: all six front faces were encountered, with zero mismatches between the front face and announced value.
- Board position stayed unchanged during the initial roll; progression resumed afterward. Background controls were inert, and pressing Space during a roll produced only one movement roll.
- The overlay fit a 390×844 viewport with no horizontal overflow. Reduced-motion emulation applied no cube animation and resumed gameplay after the brief static result.
- No page JavaScript errors recorded. Browser sessions closed; local preview server remains available.

## Fullscreen board and overlay HUD

- Inventory: viewport-sized board, corner player panels, floating action panel and hand, hand collapse/reopen, log open/close, legend open/close, zoom/reset, drag/pan, tile inspection after dragging, native fullscreen entry/exit, dice and battle overlays, responsive fit.
- Exploratory checks: dragging must not accidentally inspect/select a tile; cards must automatically reopen when a discard is required; open/cancel new-match selection preserves the live match.
- Chromium desktop: board bounds exactly matched 1440×900. All initial tile centers were accessible without HUD occlusion. Zoom/reset, drag, hand/log/legend toggle cycles worked. Dragging moved the map by the expected 80×30 pixels and did not open an inspector.
- Browser fullscreen entry returned an active fullscreen element, and the same control exited fullscreen. The button exposes its current pressed state and an entry/exit label.
- Played additional turns through movement, forks, party choices, dice rolls, battle-card/attack/defense controls, and end turns with the overlay HUD. No JavaScript errors recorded.
- At 1280×800, the board and page matched the viewport with no document overflow; three cards and the action panel were visible. At 390×844, the board and page also matched the viewport; mobile zoom/reset and hand toggles worked. Adjusted map-control spacing below the player row and reduced the initial phone zoom to keep edge tiles in view.
- All 21 existing tests still pass, including the 40 seeded match simulations. No new game rules were introduced.

## Automatic turn completion

- Removed the manual End turn button and Space-to-end shortcut. Resolved turns now pass after a brief speed-adjusted pause; completed battle summaries also dismiss automatically.
- Browser verified a bonus-panel turn passes from Abacaxi to Cherry without input. Opening rules during the end-of-turn pause held the turn, and closing rules resumed the handoff.
- A route prompt and a Bloco choice both remained waiting after several seconds; resolving the Bloco choice triggered the automatic handoff. Battle summary dismissal was exercised through normal combat controls.
- All 21 existing tests pass, with no browser JavaScript errors recorded. Browser QA closed; the preview server remains running.

## Visual encounter redesign

- Replaced the prose encounter panel and history recap with floating fighters on the board. The cube presentation now uses an actor portrait and roll-type icon; visible "Rolled" captions, slogans, and roll-count sentences were removed.
- Visual inventory: HP hearts, persistent attack/defense dice, nonzero modifiers and totals, attack-direction cue, damage bursts, evade chance markers, KO badge, icon/stat/cost battle cards, and short Roll/Defend/Evade controls. Detailed rules remain in tooltips, accessible labels, and the optional event log.
- Browser verified the human's settled attack stays visible while the opponent rolls. A seeded exchange showed attack 6 against defense 5−1=4, two lost HP hearts, then an incoming attack of 5 with a 1–4 defend-damage range and one successful evade face out of six.
- Exercised defend, failed evade/KO, and successful evade/no-damage paths through normal buttons. The opponent counterattack rolls automatically; no extra confirmation is needed. Combat still returns to the board automatically.
- Inspected desktop and 390×844 phone screenshots. No page overflow, clipped combat controls, or page JavaScript errors. Unrelated map/status/hand overlays are hidden during human combat to avoid visual clutter.
- All 22 tests pass, including a new exact structured combat-record check and the 40 seeded full-match simulations. Browser sessions closed; preview server remains running.

## Wheel and gesture camera controls

- Removed the on-screen zoom-in, zoom-out, and percentage/reset controls. Tiles still toggles the legend.
- Native mouse-wheel checks verified zooming toward the cursor, 0.75×/2× bounds, no map zoom when scrolling over the HUD, and camera persistence across UI renders. The cursor's world-coordinate drift after zoom was less than 0.001 map units.
- Double-clicking empty water reset zoom and pan. Keyboard +/0 zoomed/reset; map dragging still worked afterward without accidentally inspecting a tile. Tile inspection still worked after dragging.
- Native Chromium touch input verified a two-finger pinch enlarged the map to 1.8× on a 390×844 viewport, without horizontal page overflow.
- Syntax checks passed and no browser page errors were recorded. No game rules changed; browser QA closed and the preview server remains available.

## Top view only

- Removed the view-toggle button, 3D view state/handler, angled tile transforms, and extruded tile sides. The board always renders flat, unrotated tiles.
- Browser checked all 31 tile transforms, absence of the toggle and tile sides, and working mouse-wheel zoom. Inspected the desktop board; no JavaScript errors recorded. Syntax checks passed.

## Sound effects

- Added 18 synthesized cue types, including animation-synchronized dice rattles/landings, movement, card play/draw/discard, rewards/losses, combat, healing, KOs, Normas, ferries, turn prompts, events, and victory. Audio uses its own noise generator, independent of gameplay RNG.
- Offline AudioContext rendered every cue to nonzero, finite audio without clipping. A muted render was exactly silent. No human listening evaluation was performed.
- Native browser input verified the audio context is absent before a gesture and running after starting a match. Normal play emitted start/roll/land/step/battle/hit cues.
- Muted during a dice roll: active/scheduled voices cleared and subsequent playback was blocked. Unmute, range-input volume adjustment, and M shortcut worked; 30% volume plus mute persisted across reload.
- Inspected desktop and 390×844 sound controls, with no page overflow. Mute and volume remain outside inert combat/dice panels; muting also worked with the rules dialog open. Settings do not rerender or delay gameplay.
- Existing 22 tests passed and JavaScript syntax checks passed. No page JavaScript errors recorded. Browser QA closed; the local preview server remains running.

## Encounter beach background

- Inventory: dedicated opaque beach backdrop, portrait/HP readability, shore and sand behind fighters, dice above scenery, usable combat controls, mobile framing, sound-control access, and automatic restoration of the map.
- Exploratory checks: attack and defense dice must layer above the arena; the background must disappear with the encounter rather than covering the next turn.
- Inspected initial combat at 1440×900 and 390×844, plus the phone defense state. Scenery filled the viewport without document overflow; unrelated board tiles and map pawns were covered. Dice results, HP hearts, attack direction, and both defense choices remained readable.
- Normal combat controls worked with the backdrop. The first die remained visible, the opponent counterattack proceeded, and completing defense automatically returned to the board. No page JavaScript errors recorded.
- JavaScript syntax checks passed. No game rules or turn timing changed. Browser QA closed; local preview remains running.

## Defend / Evade visibility

- Added persistent labeled stance badges, a large shield or feather, evasion afterimages, distinct matching result borders, and a visible action label beside the rolling die. No rules or turn timing changed.
- Browser verified bot Defend and Evade cues appear before their die settles. Human choices also appear immediately during their roll and remain through the result.
- A failed human evasion/KO retained the Evade label, rather than looking like a Defend result. Both fighters' choices remained visible after resolution, and automatic return to the board still worked.
- Inspected desktop and 390×844 phone states for both modes. Fixed the die's choice label to lay out inline; no document overflow or page JavaScript errors recorded. Syntax checks passed. Browser QA closed; preview remains running.

## Slower pacing and transitions

- Default pace is Slow, with Normal/Fast alternatives. Slow uses a 400ms action preview, 1000ms tumble, 1150ms settled-result hold, a short fade and gap between rolls, 1400ms before counterattacks/automatic turns, and 3000ms to review battle outcomes.
- Added encounter entry/exit fades, gentle control/result transitions, slower movement, and one-time damage/HP animations. Old hits no longer animate again during subsequent rolls. Required choices still wait for input; turns and battle exits remain automatic.
- Browser checked the three-preset cycle, intent preview, a settled movement die still visible at 2350ms with the pawn unmoved, the gap between attack and defense dice, and the persistent first die. Verified damage remained visible before the counterattack and was not reanimated during it.
- A human defense prompt waited through an extra five seconds. After resolving it, battle results stayed visible for over two seconds, exit faded, and the next turn followed the review pause automatically.
- Phone reduced-motion mode omitted tumbling while retaining the longer readable result hold. Inspected desktop combat and mobile dice views without document overflow or page JavaScript errors.
- All 22 existing tests pass, including 40 seeded matches. Syntax checks passed. Browser QA closed; preview server remains running.

## Compact battle overlay

- Moved the beach scenery inside the battle dialog and replaced the full-screen arena with a centered 760×560 desktop window. The board remains visible around its rounded border; phone and short-screen sizes adapt while retaining readable portraits and controls.
- Inventory: bounded scenery, visible surrounding board, stance badges and dice inside the frame, initial/card and defense controls, preserved pacing, sound-control placement, and automatic close.
- Inspected 1440×900 desktop and 390×844 phone screenshots. Also exercised a 320×568 phone with wrapped defense controls and an 844×500 landscape view; controls stayed inside the window and document width did not overflow.
- Normal attack/defense controls worked. Dice stayed within the frame, results remained visible for the existing review pause, and combat returned automatically to the board. No page JavaScript errors recorded; syntax check passed. No rules or timings changed. Browser QA closed; preview server remains running.

## Spectating other battles

- Inventory: bot-versus-bot and bot-versus-crab encounters open the compact beach window; a Watching badge identifies spectator mode. Fighter names, dice, defense choices, damage, and results remain visible. Spectators have no combat buttons; fights and the next turn advance automatically at the selected pace.
- Regression and exploratory coverage: human battle choices must still wait for input; spectator results must close without input; phone framing must retain the badge and both fighters without overflow.
- Natural seeded play verified Cherry versus Cranberry (seed 38) and Cherry versus Beach crab (175), with no spectator combat buttons. Both opened automatically and returned to the board without input. The first fight showed Cranberry's Evade, Cherry's Defend, and Cherry losing one HP; the result remained visible for the full Slow review pause.
- Inspected desktop combat/dice and a 390×844 phone spectator state. Watching, portraits, stance cues, and dice remained readable inside the beach window; no clipping or horizontal page overflow found.
- Human encounter regression (16): battle-card/roll controls remained available, both defense choices waited through an extra six seconds, and resolving defense closed the battle automatically. No page JavaScript errors recorded across these playthroughs.
- All 22 engine tests and JavaScript syntax checks passed. No game rules changed. Browser QA closed; preview server remains running.

## Trap feedback

- Inventory: replace the exclamation with a peel / −2 heart badge; keep the panel type and route markers readable; match the trap card art; describe the trap and its owner in hover/accessibility labels and tile inspection; explain the marker in Tiles.
- Functional checks: play the trap card and inspect/close its tile using normal controls. Exploratory checks: a ferry retains its boat icon and rules; removing a triggered trap removes its marker and inspector warning; a route marker can coexist with the trap; inspect desktop and phone framing.
- Browser fixtures staged a ferry location and trap card, then normal card and tile clicks verified placement, inspection, close, and legend toggling. The badge retained the boat icon, showed −2 hearts, and the details identified Abacaxi or Cherry as the owner as appropriate. No exclamation remains on trapped tiles.
- A staged one-step approach to the trapped ferry used the normal Roll control: HP fell from 5 to 3, the trap marker disappeared, and reopening tile details showed no trap warning. A trapped route destination displayed its peel/damage badge and route number separately.
- Reviewed desktop marker/inspector/route screenshots and the 390×844 phone inspector. No clipping, inspector overflow, or page JavaScript errors found. Changes are presentation only; no trap rules changed.

## Board destination selection

- Inventory: remove scenery place names and the place-name header; retain functional tile labels and chapter count. Route selection shows only final landing panels for the remaining movement, without the right-hand route dialog or numbered first-step choices. Click/tap or keyboard activation selects a highlighted endpoint and follows its full path.
- Checks: natural first-fork movement, a long roll crossing another fork, every fork and one-step movement, route prompts versus mandatory home/battle prompts, trap markers, ferries (preview arrival pier before transfer), keyboard selection, zoom/drag, and desktop/phone framing. Exploratory cases: pausing at a rival mid-route and changing the match must not execute a stale planned path.
- Natural seed 2 rolled six: four steps remained at the first fork, highlighting panels 7 and 14 rather than the first adjacent panels. Clicking the draw endpoint followed the shortcut to panel 14. No route dialog or scenery/header place-name labels remained.
- A staged nine-step move offered all four reachable endpoints. Selecting the path to panel 13 paused at Cherry for over five seconds; passing peacefully resumed through the later fork automatically and reached the chosen endpoint. All three forks also accepted one-step destination choices.
- Home regression: a planned route paused at the player's home; Keep moving reached its original endpoint, while Stop at home ended there. Starting a new match cleared the plan and waited for a fresh route selection.
- Keyboard Tab moved between landing choices and Enter selected the second endpoint. Dragging from a highlighted endpoint panned without selecting; wheel zoom still worked. A touch-emulated 390×844 phone tapped a trapped endpoint, reached it, and removed the triggered trap marker.
- Reviewed desktop and phone destination screenshots: no route dialog, unintended clipping, horizontal page overflow, or page JavaScript errors found. Destination outlines and chevrons remain above pawns; trap badges remain below the tile. All 26 tests pass, including the original engine suite and new movement-projection checks.

## Centered required choices

- Inventory: human coconut, Bloco, home, rival, Norma, and discard decisions appear in a centered dialog with relevant icon and buttons/cards. The right-hand prompt is omitted, the board remains visible under a light dim, and a choice is required before continuing. Route endpoints and combat keep their existing presentation.
- Checks: both coconut outcomes, both Bloco options including rolling, both home options, rival pass/fight, Norma goal selection, repeated discards down to three, keyboard focus/trapping, dialog transitions and automatic next turn. Exploratory cases: five-card discards on phones, three rival buttons, and no modal or blocked scheduling for bot decisions.
- Browser fixtures verified both coconut outcomes (including draw into discard), safe/risky Bloco outcomes, stopping/continuing at home, passing/challenging a rival, and both Norma goals. Coconut healing changed 2 HP to 4, dismissed the dialog, restored board input, and passed the turn automatically. Risking the Bloco handed off to the dice animation without retaining clickable choice controls.
- Five-card discard kept its dialog and keyboard focus through the first discard, then closed at three cards and restored the hand. Tab/Shift+Tab wrapped within the dialog. Escape/backdrop clicks did not dismiss mandatory decisions. Mute stayed usable, and its controls were moved below the dialogs to fix an observed phone overlap.
- Reviewed settled desktop coconut and phone coconut, Bloco, challenge, and discard screenshots. Five cards fit without internal scrolling at 390×844, 320×568, and 844×500; no horizontal overflow or sound-control overlap remained. Dialogs are centered in the viewport, with the surrounding board visible under a dim/blur.
- A route destination click opened the centered coconut decision without a side prompt. Route endpoints remained on-board, a rival challenge opened the existing battle window, and bot coconut decisions advanced automatically without showing a human dialog. No page JavaScript errors recorded. Browser QA closed; preview server remains running.

## Battle exchange cleanup

- Inventory: retain the first exchange during its result pause; clear its Defend/Evade badge, shield/feather, dodge trail, damage/miss burst, lost-HP highlights, and dice when the counterattack starts. Keep actual HP and battle-card stat bonuses. Display only the current exchange through defense and the final result, including spectated fights.
- Checks: bot Defend and Evade first exchanges, counterattack intent before dice land, settled attack/defense results, human defense prompts, automatic completion, and a first-attack KO without a counterattack.
- Natural bot fights (seeds 56 and 38) verified first-exchange Defend and Evade. Their review pause retained the result; the counterattack intent had zero stance badges, dodge echoes, damage bursts, lost-HP highlights, or settled dice. Cranberry's remaining HP and Cherry's card-boosted defense stayed correct.
- Counterattack dice appeared progressively: one attack readout, then only the new defender's cue, then two readouts in the final result. The first defender's badge and dice did not return. Combat still closed automatically.
- Human encounter (16) kept both defense choices usable after a clean counterattack. Choosing Evade showed the new human cue and retained it on a failed evasion/KO. A first-attack crab KO (175) correctly kept its original result because no counterattack followed. Initial battle-card and spectator entries also rendered successfully.
- Reviewed desktop counterattack-intent/final screenshots and the 390×844 human defense prompt. No stale first-exchange effects, layout clipping, or page JavaScript errors remained. No engine rules or timings changed. Browser QA closed; preview server remains running.

## Automatic incoming attacks

- Inventory: a bot challenging the human opens combat in its attack phase; the existing scheduler rolls the NPC attack automatically. The human waits for Defend/Evade, may optionally play one battle card there, and still rolls their own counterattack. Human-initiated fights retain their opening card/attack controls.
- Checks: incoming attack without input, defense waits for input, optional card updates defense without rerolling the NPC, one-card/cost/level restrictions, no-card defense, human counterattack, and compact desktop/phone layouts.
- Engine regressions verify that a bot challenge enters attack directly, bot battle cards apply, and one human defensive card can be played after the incoming roll. Card play consumes no extra randomness, preserves the strike, enforces timing/type/cost/level/once-per-battle restrictions, and leaves defending without a card available. All 28 tests pass, including 40 full seeded matches.
- Browser staged an NPC challenge: combat opened with no Roll button, the NPC attack animated without input, and Defend/Evade then waited for five extra seconds. Playing Corpo fechado changed the displayed damage range from 1–3 to 1–1 without changing the NPC readout or starting another roll. Defending returned control to the human's own Roll button; finishing the counterattack closed combat automatically.
- Also verified no-card defense and the original human-initiated opening prompt. Reviewed 390×844, 320×568, and 844×500 combat layouts. Removed unused dice-row spacing while optional defense cards are present and adjusted small-screen padding to keep cards inside the window and clear of sound controls. No remaining clipping, horizontal overflow, or page JavaScript errors recorded. Browser QA closed; preview server remains running.

## Bounded map panning

- Inventory: dragging/pinching stops at island bounds rather than viewport-sized offsets into empty ocean. Normal/zoomed-out views permit only a small nudge; enlarged views allow more framing room to reach the island edges. Zooming out, resizing, resetting, and rerendering keep the camera within bounds, including phone framing.
- Checks: repeated drags in all directions at normal/minimum/maximum zoom, stationary limits, reverse movement from an edge, wheel and keyboard zoom, reset, camera persistence across UI renders, resized windows, touch dragging/pinching, and no accidental panel selection after dragging.
- Mouse input at 1440×900 verified repeated normal/minimum-zoom drags stop at a 48px nudge (or a closer island edge). At 2×, both axes stopped with the relevant island boundary at the 24px screen margin. Further dragging stayed within subpixel tolerance, and reversing direction moved back normally. Zooming out to 0.75× recovered the whole island.
- Keyboard zoom/reset, double-click reset, Log rerender persistence, and normal panel inspection remained usable. Dragging did not open panel details. Resize checks covered 2560×1346 and 390×844, including a strongly offset 2× camera; the limits recalculated using SVG letterboxing and responsive CSS framing.
- Native touch input verified bounded repeated drags, pinch zoom to 2×, reverse movement, and pinch zoom back to 0.75×. Reviewed normal/wide desktop, zoomed-edge, and phone screenshots. Removed the moving SVG focus rectangle while retaining a keyboard focus indicator on the fixed map container. No page JavaScript errors recorded. Browser QA closed; preview server remains running.

## Continuous ambient scenery

- Cause: replacing the entire app HTML on every render recreated the waves, shoreline, boat, and arena scenery, restarting CSS animation timelines.
- Inventory: keep the board SVG/scenery/paths connected while updating tiles, pawns, route choices, and HUD. Preserve unchanged idle pawns and battle arena scenery across combat phases. Keep camera controls bound once; retain modal input blocking, fresh control handlers, phase transitions, and automatic progression.
- Checks: animation element/Animation identities and advancing currentTime across controls, decisions, dice stages, bot turns, and battle phases; route/tile/card interactions; camera state after rerenders; phone/desktop layering; disabled background input while dialogs/rolls are active; reduced-motion rendering.
- Browser confirmed the board SVG, waves, boat, shoreline, and unchanged idle pawn remained the same connected nodes through repeated Log/Tiles toggles and dice phases. Their CSS Animation objects were unchanged and their currentTime advanced. Route endpoint selection still reached the correct tile.
- Coconut-to-discard decisions retained the boat/wave nodes and timelines, resolved normally, and restored board input. Background camera input stayed blocked during the dialog. Repeated HUD renders did not duplicate camera handlers: one keyboard zoom produced exactly 1.2×. Numeric pan/zoom values survived rerendering unchanged; tile inspection and rules blocking also worked.
- Human and incoming-NPC battles preserved the arena/surf nodes and animation objects through attack rolls, defense/card choices, counterattacks, and results. Optional card cost applied once. Required choices stayed usable, battle results closed automatically, and board input resumed. A spectated Cherry–Cranberry fight also played and closed without input.
- Reviewed desktop board and settled 390×844 battle screenshots with the same layout and layering. Reduced-motion mode still disabled ambient animations. No page JavaScript errors recorded. Browser QA closed; preview server remains running.

## Landing before Bonus / Drop dice

- Inventory: after the final step, display the pawn moving onto its Bonus/Drop panel, wait for movement plus the pace's inter-roll pause, then show the panel die. Keep stars unchanged until the roll resolves; block other input and automatic turn progression throughout. Use one movement cue and one panel-roll/result sequence. Reduced motion places the pawn immediately, then retains the short pause.
- Checks: Bonus and Drop destination clicks, multi-step routes, bot landings, all pace settings, reduced motion, unchanged die results/star amounts, automatic next turn, and continued scenery animations. Movement and battle dice retain their existing timing.
- A one-step Bonus destination click first moved the pawn to panel 9 with no die visible and 20 stars unchanged. Its animated SVG transform reached the destination before the roll appeared. After the landing pause, Bonus rolled 3, Abacaxi received 4 stars, and the next turn followed automatically. Instrumented sound calls were exactly step → roll → land → gain; the boat node stayed mounted.
- Verified Slow Drop, Normal Bonus, Fast Drop, and reduced-motion Bonus. Each had no die before the arrival pause ended and retained the correct star totals (20→17 for Drop; 20→24 for Abacaxi's Bonus). Reduced motion generated no pawn movement animation and completed the static die/result sequence normally.
- A five-step route passed a Bonus panel without rolling, then reached its final Bonus destination before starting the die. A bot selecting the Drop detour also landed before rolling; its five-star loss changed 8 stars to 3.
- Reviewed desktop Bonus and 390×844 phone Drop landing screenshots. Space/input remained blocked during arrival, the phone's stars updated correctly after the result, and board input resumed. Movement and battle attack dice still appeared immediately when requested. No page JavaScript errors recorded. No engine rules or RNG changed. Browser QA closed; preview server remains running.

## Clear defense outcomes

- Inventory: Defend says Take X damage (or an explicit range) and explains its minimum; Evade shows a percentage, labeled success/failure damage, and six dice faces with a winning-roll caption. Impossible/certain evasion shows only the achievable damage outcome. Use the existing attack-die readout for incoming attack context rather than an extra unlabeled number beside the buttons.
- Checks: the reported attack-3/Abacaxi scenario, exact winning dice, fixed/ranged Defend damage, 0%/100%/single-winning-roll evasion, optional card recalculation without rerolling, working defense buttons, desktop/phone/short-screen layout, and no change to combat rules.
- Reproduced Abacaxi defending against Cherry's attack 3: Defend showed Take 1–2 damage and Minimum 1 damage; Evade showed 50%, Success / No damage, Fail / 3 damage, and Roll 4–6 to evade. Exactly dice 4, 5, and 6 were highlighted.
- An evasion card changed the preview to 83% (five winning rolls, 2–6) without changing the attack die; choosing Evade avoided all damage. A defense card changed the preview to Take 1 damage; choosing Defend dealt exactly one HP. The player's counterattack stayed available.
- Verified 0% (Take 7 damage / No roll can evade), 100% (No damage / Every roll evades), and a single winning die (17% / Roll 6 to evade). Impossible success/failure rows were omitted in the certain cases. Engine calculations were not changed.
- Reviewed 1440×900, 390×844, 320×568, and 844×500 screenshots, including three optional battle cards. Both choices, captions, six dice, and card costs remained inside the window and clear of audio controls; no horizontal overflow or page JavaScript errors recorded. Browser QA closed; preview server remains running.


## Ferry travel transition

- Coverage: boarding pause, departure spin, visible boat crossing, marked departure/arrival piers, traveler/route announcements, arrival pause, pace presets, reduced motion, input locking, and audio controls during travel.
- Browser checks: a human route selected through a highlighted destination reaches the departure pier before boarding; human and bot trips keep the current turn through arrival. Normal/Fast bot rides preserve destination trap KOs and discard state. A human destination trap applies after arrival, then the discard dialog accepts a card. Passing through a ferry does not start a ride. Repeated Space/Enter during boarding cannot advance the turn; mute remains usable.
- Visual review: desktop 1440×900 departure/sailing/arrival, phone 390×844 boarding/sailing, and small phone 320×740 boarding. Ferry labels and banner fit without clipping or horizontal document overflow. The banner remains outside inert content for assistive technology. The field-event card is hidden during the trip to avoid overlapping announcements.
- Reduced motion: no pawn spin or SVG translation is created; the boarding, sailing, and arrival announcements and pauses remain, and the trip completes normally.
- Validation: all 29 engine/route tests pass, including trip metadata, one RNG call per trip, departure trap KO prevention, no ferry chaining, and destination traps. JavaScript syntax checks pass; final browser checks recorded no runtime errors.
- Screenshots: artifacts/ferry-boarding-desktop.png, ferry-spin-desktop.png, ferry-sailing-desktop.png, ferry-arrival-desktop.png, ferry-boarding-phone.png, ferry-sailing-phone.png, ferry-small-phone.png.
- Scope: focused Chromium browser checks with deterministic setup and clock control; no new full-match or cross-browser pass. QA browsers closed; the development server remains running.


## Centered draw reveals

- Inventory: human card-panel/coconut/Mais uma! draws, duplicate cards, sequential reveals, reading timer at each pace, Keep reading/Add to hand, flight into the dock, movement before revealing a landing draw, hand overflow afterward, and blocked turn/input during the reveal. Exploratory cases: empty draw pile, duplicate draws, bot draws, and a paused reveal.
- Results: card-panel movement finishes before revealing; coconut draws appear before entering the hand; both identical cards from Mais uma! reveal separately and enter the hand one at a time. Slow/Normal/Fast reading and exit durations were exercised. Keep reading holds beyond the automatic timeout; Add to hand completes the flight and restores normal progression. Empty piles show no invented card. Bot draws show no human-facing reveal.
- Visual review: full centered face on desktop 1440×900 and phone 390×844; flight inspected partway to the hand. Short landscape 844×390 uses a side-by-side card and reading controls, fixing clipped controls found during QA. Reduced motion retains the reading time and disables entrance/flight animation. Sound controls remain accessible.
- Evidence: artifacts/card-draw-desktop.png, card-draw-phone.png, card-flight-phone.png, card-draw-landscape.png.

## Centered discard cards

- Inventory: large readable card faces, select/highlight/confirm, chosen card centered during exit, repeated discards until three remain, keyboard focus and confirmation, scrollable overflow, and no duplicate discard from rapid keys.
- Results: selecting never removes a card; confirmation holds the selected face in the center before removing it. Multiple discards return to selection until three remain. Five-card selection works on a small phone by scrolling the card grid; confirm stays visible. Space selects, Shift+Tab reaches confirm, and Enter confirms. Rapid Enter/Space during the exit does not remove an extra card.
- Visual review: desktop 1440×900, phone 390×844, small phone 320×740 with five cards, and landscape 844×390. Card contents do not clip inside their faces; long descriptions size the grid rows. Overflow stays within the card list, while titles and confirmation controls remain accessible. Landscape uses a horizontal card list. Reduced motion shows the selected card without the exit motion.
- Evidence: artifacts/card-discard-desktop.png, card-discard-phone.png, card-discard-exit-phone.png, card-discard-small-phone.png, card-discard-landscape.png.
- Validation for both changes: all 31 engine/route tests pass; new engine checks cover draw ordering/duplicates, per-action clearing, recycled/empty piles and bot ownership. Syntax checks pass. The unmodified app starts normally and the final browser checks recorded no runtime errors. Focused Chromium QA used deterministic state setup and clock control; no new full-match or cross-browser pass. QA browsers closed; development server remains running.

## v0.3 Pedidos, signature moves, tide, board cards, layout

- Engine: Norma ladder replaced by order cards (`ORDERS` in `data.js`); progress counted from when an order is taken; two distinct offers per delivery, never repeating the delivered type. Signature moves with a 3-chapter recharge. Tide floods one detour entrance per three chapters (`edgesFrom`, route previews and bot routing respect it). Three new cards; deck is 44. KO consolation card and +2 chapter stars below the leader's level.
- `npm test`: 39 tests pass, including new tests for order progress, delivery, signatures, tents, tide, board cards and catch-up, plus 40 seeded bot matches with card conservation.
- Bot balance over 500 seeded matches: win rate per appearance Cherry 22%, Abacaxi 29%, Cranberry 23%, plus two since-removed characters at 27% and 22% (v0.2: Cherry 42%, Cranberry 13%). Median match length 37 chapters with bots only (v0.2: 30).
- Browser checks (Chrome, 1440×900 and 390×844): table bar and chips, order choice dialog, compact spectator fight with Skip/Skip all, lighter draw reveal, illustrated hand cards, flooded detour, tent/undertow/stall markers. No console errors. An automated play-through clicking the human's actions at Fast pace ran without errors.

## v0.4 board revamp

- Board re-laid on a grid (same 31 panels, same types and connections; engine tests unchanged and passing). Raised panels with side, bevel, gloss and outlined glyphs; homes take the owner's colour with a flag. New diorama scenery. Larger standee pawns with outline, bigger turn pointer and a KO badge. Stat pop-ups over pawns (hidden under reduced motion).
- Checked in Chrome at 1440×900 and 390×844: fresh board, midgame with traps/tent/stall/flood, route destinations across a fork. Automated play-through with no console errors.

## v0.5 angled board

- Ground coordinates are projected with `project()` (vertical squash 0.56, far side 80% width/size). Panels are drawn back-to-front; pieces and props stay upright. Lime-slice panels replace the square blocks; calçadão walkways replace planks. Winding island path restored.
- 39 engine tests pass. Chrome checks at 1440×900 and 390×844 (fresh board, midgame, route destinations); automated play-through with no console errors.

## v0.6 panel pictures

- Panel badges use local Fluent Emoji 3D PNGs (MIT, credited in CREDITS.md); dev server now serves .png. Label pills on every panel; picture legend and inspector. 39 tests pass; Chrome checks at 1440×900 and 390×844 with no console errors.


## v0.7 isometric tile board
- Tests: 39/39 pass (engine 35, routes 4). Board count assertions updated to 33 panels; route expectations updated for the 4-panel Trilha do Morro and Feirinha detours.
- Checked: every connection joins grid neighbours, no two panels share a cell.
- Screens: desktop board, mid-game (flooded Feirinha, traps, tent, KO), route choice, legend; phone 390×844.
- Bot play-through: no console errors. Balance sim: median 37 chapters (unchanged).
- Fixed: the board KO badge reused the combat `.ko-badge` class and was pushed off the board by its CSS; renamed to `.pawn-ko`.

## v0.82 field events

- `npm test`: 97 tests pass, including a new `tests/events.test.mjs` with one test per field event, the beat schedule, two events at once, card conservation with the Pirate Chest and tide traps, and bot matches with every event on short beats.
- Chromium 1440×900: event chips and the "Next" chip in the table bar, a chapter with several events at once, Sea Fog hiding card faces in the card picker and hand, firework crate with fuse, shells and pirate chest markers, Quicksand/Seaweed tiles, Backwash prompt, and a Tailwind roll. A fast-pace match driven through the UI reached chapter 9 with every event on short beats and no page errors.

## v0.85 How to play and the guided demo

- `npm test`: 113 tests pass, including a new `tests/demo.test.mjs`: the demo match is the same every time, shows all six core captions by chapter 2, plays itself to a winner with the human seat driven by bots, and How to play leads with the demo button.
- Chromium 1440×900 and 390×844: How to play page, the full demo from the title (8 captions, finale after about 90 seconds), Exit back to the title. 820×1180: two-column steps. No console errors.
- From a running match (Crab Reef): open How to play, start the demo (Lime Island), press Escape: the match, island and your pending choice come back as they were.
- Back buttons: Lobby, Settings, Credits, How to play and the demo each show a visible Back control at 1440×900 and 390×844, and each returns to the title menu.

## v0.86 Back always in view

- Each title menu option (Play locally, How to play, Settings, Credits, and the demo from How to play) checked at 1440×900, 1280×600, 768×1024, 375×667, 740×360 and 667×375: Back is on screen when the page opens and still on screen after scrolling to the bottom, and it returns to the title menu.
- Before the fix, the Lobby could open part-scrolled on short screens (it kept the title's scroll), and Back scrolled away in the Lobby, How to play and the title panels. The Lobby bar, How to play header and Settings/Credits header now stay pinned, and the Lobby opens at its top.
- Phones (700px and narrower) now show a small "CH 01" counter at the left of the event row under the player cards, where the chapter used to be hidden. Checked at 390×844, 375×667 and 320×740: no horizontal overflow, the event chips still fit on one row. Desktop and tablet bars are unchanged (1440×900, 900×1100, 740×360).
- `npm test`: 113 tests pass.

## v0.87 No centered chapter card

- The CHAPTER card that popped up in the middle of the screen at each new chapter is gone. The chapter number and the running and next beach events stay in the table bar. The turn banner now always plays the whoosh, since the chapter card no longer did.
- Demo match from How to play at 1440×900 and 390×844 through chapter 3: no chapter card appears, the turn banner and demo captions show as before, no console errors.
- Phones (700px and narrower) now show a small "CH 01" counter at the left of the event row under the player cards, where the chapter used to be hidden. Checked at 390×844, 375×667 and 320×740: no horizontal overflow, the event chips still fit on one row. Desktop and tablet bars are unchanged (1440×900, 900×1100, 740×360).
- `npm test`: 113 tests pass.
