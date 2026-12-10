// The lobby (v0.83): the island on top, your character and three bot
// slots on a band across the middle, your abilities, deck and the three field events below. The island,
// every bot and every event can be left on Random. Pure state helpers plus one template function.
import { CHARACTERS,MAP_IDS,EVENT_IDS,RANDOM,lobbySlots } from './engine.js';
import { PANEL,MAPS,FIELD_EVENTS,project } from './data.js';
import { buildMap } from './maps.js';
import { icon,figure } from './art.js';
import { deckStrip } from './deck-builder.js';
import { STARTER_DECK } from './data.js';

const KEY='caipirinha-lobby';
const signed=n=>n>0?'+'+n:String(n);
const char=id=>CHARACTERS.find(c=>c.id===id);

// Lobby state: {character, map ('random' or a map id), bots:[id|null ×3], events:[id|null ×3], pool:[event ids]}.
// null = Random. pool (v0.96): the events a Random event slot may draw.
export function cleanLobby(l={}){const character=char(l.character)?l.character:CHARACTERS[0].id;
 return {character,map:l.map===RANDOM||MAP_IDS.includes(l.map)?l.map:RANDOM,
  bots:lobbySlots(l.bots,CHARACTERS.map(c=>c.id).filter(id=>id!==character),3),events:lobbySlots(l.events,EVENT_IDS,3),
  pool:cleanPool(l.pool)};}
// The Random pool keeps at least POOL_MIN events, so the Random slots always have enough to draw.
export const POOL_MIN=3;
function cleanPool(pool){const p=Array.isArray(pool)?EVENT_IDS.filter(id=>pool.includes(id)):[];return p.length>=POOL_MIN?p:[...EVENT_IDS];}
// Add or take one event out of the Random pool ('all' fills it). An event can't leave a pool already at the minimum.
export function togglePool(l,id){l=cleanLobby(l);
 if(id==='all')return {...l,pool:[...EVENT_IDS]};if(!EVENT_IDS.includes(id))return l;
 if(l.pool.includes(id))return l.pool.length>POOL_MIN?{...l,pool:l.pool.filter(x=>x!==id)}:l;
 return {...l,pool:EVENT_IDS.filter(x=>x===id||l.pool.includes(x))};}
export function loadLobby(storage){let saved={};try{saved=JSON.parse(storage.getItem(KEY))||{};}catch{}
 // Before v0.83 only the island was saved, under its own key.
 if(!saved.map&&MAP_IDS.includes(storage.getItem('caipirinha-map')))saved.map=storage.getItem('caipirinha-map');
 return cleanLobby(saved);}
export function saveLobby(storage,l){storage.setItem(KEY,JSON.stringify(l));}

// Step one slot to its next (dir 1) or previous (dir -1) option, skipping what another slot already holds.
// slot: 'map', 'you', 'bot0'..'bot2' or 'event0'..'event2'. Returns a new lobby.
export function cycleLobby(l,slot,dir=1){l=cleanLobby(l);const next=(options,current,taken=[])=>{const open=options.filter(o=>o===current||!taken.includes(o));return open[(open.indexOf(current)+dir+open.length)%open.length];};
 if(slot==='map')return {...l,map:next([RANDOM,...MAP_IDS],l.map)};
 if(slot==='you'){const character=next(CHARACTERS.map(c=>c.id),l.character);
  // A bot already playing your new pick takes your old character instead.
  return {...l,character,bots:l.bots.map(b=>b===character?l.character:b)};}
 const m=/^(bot|event)([0-2])$/.exec(slot);if(!m)return l;const i=+m[2],key=m[1]+'s',list=l[key];
 const options=m[1]==='bot'?[null,...CHARACTERS.map(c=>c.id).filter(id=>id!==l.character)]:[null,...EVENT_IDS];
 const taken=list.filter((x,j)=>j!==i&&x);
 return {...l,[key]:list.map((x,j)=>j===i?next(options,x,taken):x)};}
// A small top-down-ish preview of a map: one diamond per panel in its panel colour.
function mapPreview(id){const {cells}=buildMap(id),pts=cells.map(c=>project(c.gx,c.gy)),xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),x0=Math.min(...xs)-70,y0=Math.min(...ys)-45,w=Math.max(...xs)-x0+70,h=Math.max(...ys)-y0+45;
 return `<svg class="lb-map-art" viewBox="${x0} ${y0} ${w} ${h}" aria-hidden="true">${cells.map((c,i)=>`<path transform="translate(${pts[i].x} ${pts[i].y})" d="M-58 0L0-33L58 0L0 33Z" fill="${c.type==='home'?'#fff3d6':PANEL[c.type].color}" stroke="#123c3a" stroke-width="6"/>`).join('')}</svg>`;}

const arrow=(slot,dir,label)=>`<button class="lb-arrow ${dir<0?'is-prev':'is-next'}" data-action="lobby" data-slot="${slot}" data-dir="${dir}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${dir<0?'M15 5 8 12l7 7':'M9 5l7 7-7 7'}"/></svg></button>`;
const cycler=(slot,label,body)=>`<div class="lb-cycler">${arrow(slot,-1,'Previous '+label)}<div class="lb-cycler-value" aria-live="polite">${body}</div>${arrow(slot,1,'Next '+label)}</div>`;
const stats=c=>`<div class="lb-stats">${[['HP',c.hp,0],['ATK',signed(c.atk),c.atk],['DEF',signed(c.def),c.def],['EVD',signed(c.evd),c.evd]].map(([k,v,raw])=>`<span class="${raw>0?'is-up':raw<0?'is-down':''}"><small>${k}</small><b>${v}</b></span>`).join('')}</div>`;
const mystery=`<div class="lb-mystery" aria-hidden="true"><span>?</span></div>`;

function youSlot(c){return `<article class="lb-slot is-you" style="--player:${c.color}"><header><span class="lb-badge">P1</span><b>You</b></header>
 <div class="lb-art"><span class="lb-ring"></span>${figure(c)}</div>${stats(c)}${cycler('you','character',`<b>${c.name}</b>`)}</article>`;}
function botSlot(id,i){const c=char(id);return `<article class="lb-slot ${c?'':'is-random'}" style="--player:${c?.color||'#c9d6cf'}"><header><span class="lb-badge">P${i+2}</span><b>Bot ${i+1}</b></header>
 <div class="lb-art">${c?`<span class="lb-ring"></span>${figure(c)}`:mystery}</div>${c?stats(c):'<div class="lb-stats is-empty"><small>Any character left</small></div>'}${cycler('bot'+i,`bot ${i+1}`,`<b>${c?c.name:'Random'}</b>`)}</article>`;}
function eventRow(id,i){const e=FIELD_EVENTS[id];return `<li class="lb-event ${e?'':'is-random'}" style="--event:${e?.color||'#e8e2d2'}">${arrow('event'+i,-1,`Previous event ${i+1}`)}
 <div class="lb-event-body" title="${e?e.text:'Any event from the Random pool you did not pick. Each event repeats every 3 to 7 chapters.'}"><span class="lb-event-icon">${e?icon(e.icon):'?'}</span><span><b>${e?e.name:'Random'}</b><small>${e?e.text:'Any event from the Random pool.'}</small></span></div>${arrow('event'+i,1,`Next event ${i+1}`)}</li>`;}

// Which events Random slots may draw, as toggle chips. Picked slots don't need to be in the pool.
function poolPicker(l){const n=l.pool.length,atMin=n<=POOL_MIN;
 return `<div class="lb-pool"><div class="lb-pool-head"><b>Random pool</b><small>${n===EVENT_IDS.length?'All '+n+' events':n+' of '+EVENT_IDS.length+' events'}${atMin?' · minimum '+POOL_MIN:''}</small>
  <span class="lb-pool-quick"><button class="lb-chip-btn" data-action="lobby-pool" data-event="all" ${n===EVENT_IDS.length?'disabled':''}>All</button></span></div>
  <div class="lb-pool-chips" role="group" aria-label="Events Random slots may draw">${EVENT_IDS.map(id=>{const e=FIELD_EVENTS[id],on=l.pool.includes(id);return `<button class="lb-pool-chip ${on?'is-on':''}" style="--event:${e.color}" data-action="lobby-pool" data-event="${id}" aria-pressed="${on}" ${on&&atMin?'disabled':''} title="${on&&atMin?'Keep at least '+POOL_MIN+' events in the pool':e.text}">${icon(e.icon)}<span>${e.name}</span></button>`;}).join('')}</div></div>`;}

export function lobbyModal(l,deck=STARTER_DECK){const c=char(l.character)||CHARACTERS[0],m=MAPS[l.map];
 const map=`<div class="lb-map ${m?'':'is-random'}" style="--map:${m?.color||'#c9d6cf'}">${m?mapPreview(l.map):'<div class="lb-map-art lb-map-q" aria-hidden="true">?</div>'}<span><b>${m?m.name:'Random island'}</b><small>${m?m.tagline:'Any of the '+MAP_IDS.length+' islands.'}</small></span></div>`;
 return `<div class="modal-backdrop setup-backdrop lobby-backdrop"><section class="lobby" role="dialog" aria-modal="true" aria-labelledby="lobby-title" style="--player:${c.color}">
 <header class="lb-bar"><button class="lb-home" data-action="title" aria-label="Back to the title screen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg></button><h2 id="lobby-title">Lobby</h2><span class="lb-sub">1 player · 3 bots</span></header>
 <div class="lb-top"><span class="lb-label">Island</span>${cycler('map','island',map)}</div>
 <div class="lb-band" role="group" aria-label="Players">${youSlot(c)}${l.bots.map(botSlot).join('')}</div>
 <div class="lb-bottom">
  <div class="lb-panel lb-you"><div class="cs-ability is-passive"><div class="cs-ab-head"><em>${c.name.toUpperCase()} · PASSIVE</em><span class="cs-tag">Always on</span></div><b>${c.passive}</b><p>${c.description}</p></div>
   <div class="cs-ability is-special"><div class="cs-ab-head"><em>SPECIAL MOVE</em><span class="cs-tag">Card · 0★</span><span class="cs-tag">Pick up at your home</span></div><b>${c.move}</b><p>${c.moveText}</p></div>${deckStrip(deck)}</div>
  <div class="lb-panel lb-events"><header><b>Events</b><small>Each repeats every 3 to 7 chapters</small><button class="lb-chip-btn" data-action="lobby-random" data-slot="events" ${l.events.some(Boolean)?'':'disabled'}>All random</button></header><ol>${l.events.map(eventRow).join('')}</ol>${poolPicker(l)}</div>
 </div>
 <footer class="lb-foot"><button class="primary start-button lb-begin" data-action="start">Begin<small>as ${c.name} · ${m?m.name:'random island'}</small></button></footer>
 </section></div>`;}
