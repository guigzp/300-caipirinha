// The title screen (v0.84): the first thing you see, before the Lobby. Play locally opens the Lobby;
// Play online is a placeholder for now. Settings reuse the switches from the top bar (sound, music,
// pace, bot fights), and How to play opens the rules. Pure template: it reads only its arguments.
import { CHARACTERS } from './engine.js';
import { PACES } from './pacing.js';
import { icon,figure } from './art.js';

export const VERSION='v0.104';
export const TITLE_VIEWS=['menu','settings','credits'];

const back=`<button class="ts-back" data-action="title-menu" aria-label="Back to the title menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg></button>`;
const toggle=(action,on,label,hint,iconOn,iconOff=iconOn)=>`<div class="ts-row"><span class="ts-row-icon">${icon(on?iconOn:iconOff)}</span><span class="ts-row-text"><b id="ts-${action}">${label}</b><small>${hint}</small></span>
 <button class="ts-switch" role="switch" aria-checked="${on}" aria-labelledby="ts-${action}" data-action="${action}"><span>${on?'On':'Off'}</span></button></div>`;

function logo(){return `<div class="ts-logo"><span class="ts-slice" aria-hidden="true"></span><h1 id="title-heading"><span class="ts-300">300<i>%</i></span><span class="ts-name">Caipirinha</span></h1></div>
 <p class="ts-tagline">A little luck. A lot of lime.</p>`;}
// Everyone on the beach, standing along the waterline.
// Only the first few fit on the shore, however big the roster grows (v0.104).
function lineup(){return `<div class="ts-lineup" aria-hidden="true">${CHARACTERS.slice(0,6).map((c,i)=>`<span class="ts-pal" style="--player:${c.color};--i:${i}"><span class="ts-shadow"></span>${figure(c)}</span>`).join('')}</div>`;}

function menu(){return `<div class="ts-card ts-menu">
 <button class="primary ts-play" data-action="title-play">${icon('dice')}<span><b>Play locally</b><small>You and 3 bots on this device</small></span></button>
 <button class="ts-online" data-action="title-online" disabled aria-describedby="ts-soon">${icon('globe')}<span><b>Play online</b><small>Match up with friends</small></span><em id="ts-soon">Coming soon</em></button>
 <div class="ts-minor">
  <button class="ts-chip" data-action="rules">${icon('help')}<span>How to play</span></button>
  <button class="ts-chip" data-action="title-settings">${icon('gear')}<span>Settings</span></button>
  <button class="ts-chip" data-action="title-credits">${icon('info')}<span>Credits</span></button>
 </div></div>`;}

function settings(s){return `<div class="ts-card ts-panel" role="group" aria-labelledby="ts-settings-title"><header>${back}<h2 id="ts-settings-title">Settings</h2></header>
 ${toggle('sound',s.sound,'Sound effects','Press M any time to mute everything.','speaker','speaker-off')}
 ${toggle('music',s.music,'Music','A laid-back bossa loop.','music','music-off')}
 <div class="ts-row"><span class="ts-row-icon">${icon('wave')}</span><span class="ts-row-text"><b id="ts-pace">Game pace</b><small>How fast dice, moves and bots play out.</small></span>
  <div class="ts-seg" role="radiogroup" aria-labelledby="ts-pace">${PACES.map((p,i)=>`<button role="radio" aria-checked="${i===s.pace}" data-action="pace-set" data-index="${i}">${p.label}</button>`).join('')}</div></div>
 ${toggle('toggle-fights',!s.skipFights,'Watch bot fights','Off skips fights between bots.','eye','skip')}
 ${toggle('toggle-pick-roll',!!s.pickRoll,'Pick my roll','For testing: choose your movement die instead of rolling.','dice')}
 <p class="ts-note">Settings save on this device. Most can change during a match from the top bar too.</p></div>`;}

function credits(){return `<div class="ts-card ts-panel" role="group" aria-labelledby="ts-credits-title"><header>${back}<h2 id="ts-credits-title">Credits</h2></header>
 <dl class="ts-credits">
  <div><dt>Game</dt><dd>An independent dice-and-cards board game, inspired by the party board games we love. Not an official port of anything.</dd></div>
  <div><dt>Characters</dt><dd>Original sprite art made for this game.</dd></div>
  <div><dt>Island, cards and icons</dt><dd>Original art, drawn in SVG for this game.</dd></div>
  <div><dt>Music and sound</dt><dd>Original, synthesized live in your browser. No samples.</dd></div>
  <div><dt>Panel pictures</dt><dd>Fluent Emoji by Microsoft, MIT License.</dd></div>
  <div><dt>Fonts</dt><dd>Outfit and DM Sans, SIL Open Font License.</dd></div>
 </dl>
 <p class="ts-note">300% Caipirinha ${VERSION} · Island Mix</p></div>`;}

// s: {view, sound, music, pace (index), skipFights, pickRoll, hidden (true while the rules sit on top)}
export function titleScreen(s){const view=TITLE_VIEWS.includes(s.view)?s.view:'menu';
 return `<div class="${s.hidden?'':'modal-backdrop '}title-backdrop is-${view}" ${s.hidden?'inert':''}><section class="title-screen" role="dialog" aria-modal="true" aria-labelledby="title-heading">
 <div class="ts-sky" aria-hidden="true"><span class="ts-sun"></span><span class="ts-cloud is-a"></span><span class="ts-cloud is-b"></span></div>
 <header class="ts-head">${logo()}</header>
 <div class="ts-shore">${lineup()}</div>
 <div class="ts-sand">${view==='settings'?settings(s):view==='credits'?credits():menu()}
 <footer class="ts-foot"><span>${VERSION} · Island Mix</span><span>Made for a laid-back, luck-filled little rivalry.</span></footer></div>
 </section></div>`;}
