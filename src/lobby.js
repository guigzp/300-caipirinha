// The lobby (v0.83): the island on top, your character and three bot
// slots on a band across the middle, your abilities, deck and the three field events below. The island,
// every bot and every event can be left on Random. Pure state helpers plus one template function.
import { CHARACTERS,MAP_IDS,EVENT_IDS,RANDOM,lobbySlots } from './engine.js';
import { PANEL,MAPS,FIELD_EVENTS,SEAT_COLORS,project,withSkin } from './data.js';
import { buildMap } from './maps.js';
import { icon,figure,spriteFor,headLift } from './art.js';
import { deckStrip } from './deck-builder.js';
import { STARTER_DECK } from './data.js';

const KEY='caipirinha-lobby';
const signed=n=>n>0?'+'+n:String(n);
const char=id=>CHARACTERS.find(c=>c.id===id);

// Lobby state: {character, skin (one of the character's skin ids), botSkins:[skin id|null ×3], map ('random' or a map id), bots:[id|null ×3], events:[id|null ×3], pool:[event ids]}.
// null = Random. pool (v0.96): the events a Random event slot may draw.
export function cleanLobby(l={}){const character=char(l.character)?l.character:CHARACTERS[0].id,skins=char(character).skins||[];
 const out={character,skin:skins.some(k=>k.id===l.skin)?l.skin:skins[0]?.id??'default',map:l.map===RANDOM||MAP_IDS.includes(l.map)?l.map:RANDOM,
  bots:lobbySlots(l.bots,CHARACTERS.map(c=>c.id).filter(id=>id!==character),3),events:lobbySlots(l.events,EVENT_IDS,3),
  pool:cleanPool(l.pool)};
 // A picked bot wears one of its own skins (default when unset or unknown); a Random bot has none.
 return {...out,botSkins:out.bots.map((b,i)=>{const skins=char(b)?.skins||[];const k=l.botSkins?.[i];return b?(skins.some(s=>s.id===k)?k:skins[0]?.id??null):null;})};}
// A bot slot whose character changed starts over in that character's default skin.
const reskin=(old,l)=>cleanLobby({...l,botSkins:l.bots.map((b,i)=>b===old.bots[i]?l.botSkins[i]:null)});
const skinIds=id=>(char(id)?.skins||[]).map(k=>k.id);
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
// slot: 'map', 'you', 'skin', 'bot0'..'bot2', 'skin0'..'skin2' or 'event0'..'event2'. Returns a new lobby.
export function cycleLobby(l,slot,dir=1){l=cleanLobby(l);return reskin(l,cycleRaw(l,slot,dir));}
function cycleRaw(l,slot,dir){const next=(options,current,taken=[])=>{const open=options.filter(o=>o===current||!taken.includes(o));return open[(open.indexOf(current)+dir+open.length)%open.length];};
 if(slot==='map')return {...l,map:next([RANDOM,...MAP_IDS],l.map)};
 if(slot==='skin')return {...l,skin:next(skinIds(l.character),l.skin)};
 const s=/^skin([0-2])$/.exec(slot);if(s){const i=+s[1],ids=skinIds(l.bots[i]);return ids.length?{...l,botSkins:l.botSkins.map((k,j)=>j===i?next(ids,k):k)}:l;}
 if(slot==='you'){const character=next(CHARACTERS.map(c=>c.id),l.character);
  // A bot already playing your new pick takes your old character instead. A new character starts in its default skin.
  return {...l,character,skin:char(character).skins?.[0]?.id,bots:l.bots.map(b=>b===character?l.character:b)};}
 const m=/^(bot|event)([0-2])$/.exec(slot);if(!m)return l;const i=+m[2],key=m[1]+'s',list=l[key];
 const options=m[1]==='bot'?[null,...CHARACTERS.map(c=>c.id).filter(id=>id!==l.character)]:[null,...EVENT_IDS];
 const taken=list.filter((x,j)=>j!==i&&x);
 return {...l,[key]:list.map((x,j)=>j===i?next(options,x,taken):x)};}
// The roster (v0.104): built for 100+ characters. Each lobby slot opens a searchable, sortable grid;
// the arrows still step one by one. Traits are read from the stats, so new characters sort themselves in.
export const ROSTER_SORTS=[['name','A–Z'],['hp','HP'],['atk','ATK'],['def','DEF'],['evd','EVD']];
export const ROSTER_TRAITS={sturdy:{label:'Sturdy',hint:'6+ HP',test:c=>c.hp>=6},hitter:{label:'Hard hitter',hint:'ATK above 0',test:c=>c.atk>0},
 guard:{label:'Guard',hint:'DEF above 0',test:c=>c.def>0},nimble:{label:'Nimble',hint:'EVD above 0',test:c=>c.evd>0}};
const byName=(a,b)=>a.name.localeCompare(b.name);
// The characters matching a search (name, passive or move), an optional trait, in the chosen order.
export function rosterList({query='',sort='name',trait=null}={}){const q=query.trim().toLowerCase(),t=ROSTER_TRAITS[trait];
 const list=CHARACTERS.filter(c=>(!q||[c.name,c.passive,c.move].some(s=>String(s).toLowerCase().includes(q)))&&(!t||t.test(c)));
 return list.sort(sort==='name'||!ROSTER_SORTS.some(([k])=>k===sort)?byName:(a,b)=>b[sort]-a[sort]||byName(a,b));}
// Put a character (or null = Random, bots only) straight into a slot. Taking one another slot holds swaps the two;
// a bot can't take your character.
export function pickLobby(l,slot,id){l=cleanLobby(l);return reskin(l,pickRaw(l,slot,id));}
function pickRaw(l,slot,id){
 if(slot==='you'){if(!char(id))return l;if(id===l.character)return l;return {...l,character:id,skin:char(id).skins?.[0]?.id,bots:l.bots.map(b=>b===id?l.character:b)};}
 const m=/^bot([0-2])$/.exec(slot);if(!m||(id!==null&&!char(id))||id===l.character)return l;const i=+m[1],old=l.bots[i];
 return {...l,bots:l.bots.map((b,j)=>j===i?id:id&&b===id?old:b)};}
// Who holds each character right now, as a short badge: {id:'P1'|'P3'…}.
function holders(l){const h={[l.character]:'P1'};l.bots.forEach((b,i)=>{if(b)h[b]='P'+(i+2);});return h;}
const slotName=slot=>slot==='you'?'you':'Bot '+(+slot.slice(3)+1);

// A small top-down-ish preview of a map: one diamond per panel in its panel colour.
function mapPreview(id){const {cells}=buildMap(id),pts=cells.map(c=>project(c.gx,c.gy)),xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),x0=Math.min(...xs)-70,y0=Math.min(...ys)-45,w=Math.max(...xs)-x0+70,h=Math.max(...ys)-y0+45;
 return `<svg class="lb-map-art" viewBox="${x0} ${y0} ${w} ${h}" aria-hidden="true">${cells.map((c,i)=>`<path transform="translate(${pts[i].x} ${pts[i].y})" d="M-58 0L0-33L58 0L0 33Z" fill="${c.type==='home'?'#fff3d6':PANEL[c.type].color}" stroke="#123c3a" stroke-width="6"/>`).join('')}</svg>`;}

const arrow=(slot,dir,label,off=false)=>`<button class="lb-arrow ${dir<0?'is-prev':'is-next'}" data-action="lobby" data-slot="${slot}" data-dir="${dir}" aria-label="${label}"${off?' disabled':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${dir<0?'M15 5 8 12l7 7':'M9 5l7 7-7 7'}"/></svg></button>`;
const cycler=(slot,label,body,off=false)=>`<div class="lb-cycler">${arrow(slot,-1,'Previous '+label,off)}<div class="lb-cycler-value" aria-live="polite">${body}</div>${arrow(slot,1,'Next '+label,off)}</div>`;
const stats=c=>`<div class="lb-stats">${[['HP',c.hp,0],['ATK',signed(c.atk),c.atk],['DEF',signed(c.def),c.def],['EVD',signed(c.evd),c.evd]].map(([k,v,raw])=>`<span class="${raw>0?'is-up':raw<0?'is-down':''}"><small>${k}</small><b>${v}</b></span>`).join('')}</div>`;
const mystery=`<div class="lb-mystery" aria-hidden="true"><span>?</span></div>`;

const browse=()=>`<span class="lb-browse" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg>All ${CHARACTERS.length}</span>`;
const artButton=(slot,label,body)=>`<button class="lb-art" data-action="roster-open" data-slot="${slot}" aria-label="Choose ${label} from all ${CHARACTERS.length} characters">${body}${browse()}</button>`;
// Skins: under each picked character's name its recolors and alternatives cycle. The picker always shows;
// with a single skin (or a Random bot) it reads Default and its arrows are disabled.
function skinCycler(slot,c,skinId,label){const skins=c?.skins||[],i=Math.max(0,skins.findIndex(k=>k.id===skinId)),off=skins.length<2;
 return `<div class="lb-skin ${off?'is-locked':''}">${cycler(slot,label,`<small>${skins[i]?.name??'Default'}</small><small class="lb-skin-n">${skins.length?`${i+1}/${skins.length}`:'1/1'}</small>`,off)}</div>`;}
function youSlot(c,l){const worn=withSkin(c,l.skin);return `<article class="lb-slot is-you" style="--player:${SEAT_COLORS[0]}"><header><span class="lb-badge">P1</span><b>You</b></header>
 ${artButton('you','your character',`<span class="lb-ring"></span>${figure(worn)}`)}${stats(c)}${cycler('you','character',`<b>${c.name}</b>`)}${skinCycler('skin',c,l.skin,'skin')}</article>`;}
function botSlot(id,i,l){const c=char(id),worn=withSkin(c,l.botSkins[i]);return `<article class="lb-slot ${c?'':'is-random'}" style="--player:${SEAT_COLORS[i+1]}"><header><span class="lb-badge">P${i+2}</span><b>Bot ${i+1}</b></header>
 ${artButton('bot'+i,`bot ${i+1}`,c?`<span class="lb-ring"></span>${figure(worn)}`:mystery)}${c?stats(c):'<div class="lb-stats is-empty"><small>Any character left</small></div>'}${cycler('bot'+i,`bot ${i+1}`,`<b>${c?c.name:'Random'}</b>`)}${skinCycler('skin'+i,c,l.botSkins[i],`bot ${i+1} skin`)}</article>`;}

// The roster sheet. r: {slot, query, sort, trait, peek}. Tiles pick on click; hovering or focusing one
// shows it in the side panel. Faces are lazy <img>s so a 100+ roster only loads what scrolls into view.
// The roster wears the colour of the seat being chosen for: P1 for you, P2–P4 for bots 0–2.
const seatColor=slot=>SEAT_COLORS[slot==='you'?0:+slot.slice(3)+1];
// A character with portraits shows portrait_1 and flips to portrait_2 on hover or focus; without, the idle sprite's head.
const img=(src,cls='')=>`<img${cls?` class="${cls}"`:''} src="${src}" alt="" loading="lazy" decoding="async">`;
const face=c=>c.portraits?.length?`<span class="rs-face is-portrait"><span class="rs-flip">${img(c.portraits[0],'rs-front')}${img(c.portraits[1],'rs-back')}</span></span>`
 :`<span class="rs-face" style="--lift:${headLift(c)}">${img(spriteFor(c))}</span>`;
function rosterTile(c,r,h,l){const mine=r.slot==='you'?l.character===c.id:l.bots[+r.slot.slice(3)]===c.id,yours=r.slot!=='you'&&c.id===l.character,tag=h[c.id];
 return `<button class="rs-tile ${mine?'is-current':''} ${tag&&!mine?'is-taken':''}" style="--player:${seatColor(r.slot)}" data-action="roster-pick" data-character="${c.id}" data-peek="${c.id}" aria-pressed="${mine}" ${yours?'disabled':''}
  aria-label="${c.name}${mine?' (current)':tag?yours?' (you)':`, held by ${tag}: swap`:''}">${face(c)}<b>${c.name}</b>${tag?`<em>${yours?'You':tag}</em>`:''}</button>`;}
function rosterDetail(c,r,h,l){if(!c)return `<aside class="rs-detail is-random"><div class="rs-figure">${mystery}</div><h3>Random</h3><p class="rs-note">The bot plays any character nobody else picked, drawn when the match begins.</p></aside>`;
 const yours=r.slot!=='you'&&c.id===l.character,mine=r.slot==='you'?l.character===c.id:l.bots[+r.slot.slice(3)]===c.id,tag=h[c.id];
 return `<aside class="rs-detail" style="--player:${seatColor(r.slot)}" aria-live="polite"><div class="rs-figure"><span class="lb-ring"></span>${figure(c)}</div><h3>${c.name}</h3>${stats(c)}
  <div class="rs-ab"><em>Passive</em><b>${c.passive}</b><p>${c.description}</p></div><div class="rs-ab is-special"><em>Special move</em><b>${c.move}</b><p>${c.moveText}</p></div>
  <p class="rs-note">${mine?'Already in this slot.':yours?'This is your character.':tag?`${tag} has ${c.name}: picking swaps them.`:''}</p></aside>`;}
export function rosterModal(l,r){l=cleanLobby(l);const h=holders(l),bot=r.slot!=='you',list=rosterList(r),current=bot?char(l.bots[+r.slot.slice(3)]):char(l.character);
 const peekId=r.peek===undefined?current?.id??null:r.peek,peek=peekId?char(peekId):null;
 const random=bot?`<button class="rs-tile is-random ${current?'':'is-current'}" data-action="roster-pick" data-character="" data-peek="" aria-pressed="${!current}" aria-label="Random">${`<span class="rs-face">${mystery}</span>`}<b>Random</b></button>`:'';
 return `<div class="modal-backdrop roster-backdrop"><section class="roster" role="dialog" aria-modal="true" aria-labelledby="roster-title">
 <header class="rs-head"><h2 id="roster-title">${bot?'Choose for '+slotName(r.slot):'Choose your character'}</h2><span class="rs-count">${list.length===CHARACTERS.length?CHARACTERS.length+' characters':list.length+' of '+CHARACTERS.length}</span>
  <button class="lb-chip-btn" data-action="roster-random">${icon('dice')}<span>Surprise me</span></button>
  <button class="rs-close" data-action="roster-close" aria-label="Close the roster">${icon('close')}</button></header>
 <div class="rs-tools"><label class="rs-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg><input type="search" data-roster-search value="${String(r.query||'').replace(/"/g,'&quot;')}" placeholder="Search names, passives, moves" aria-label="Search characters" autocomplete="off" spellcheck="false"></label>
  <div class="rs-seg" role="radiogroup" aria-label="Sort by">${ROSTER_SORTS.map(([k,label])=>`<button role="radio" aria-checked="${(r.sort||'name')===k}" data-action="roster-sort" data-sort="${k}">${label}</button>`).join('')}</div>
  <div class="rs-traits" role="group" aria-label="Filter by trait">${Object.entries(ROSTER_TRAITS).map(([k,t])=>`<button class="rs-trait" aria-pressed="${r.trait===k}" data-action="roster-trait" data-trait="${k}" title="${t.hint}">${t.label}</button>`).join('')}</div></div>
 <div class="rs-body"><div class="rs-grid" role="group" aria-label="Characters">${random}${list.map(c=>rosterTile(c,r,h,l)).join('')}${list.length?'':`<p class="rs-empty">Nobody matches${r.query?` “${r.query.replace(/[<&]/g,'')}”`:''}${ROSTER_TRAITS[r.trait]?` as ${ROSTER_TRAITS[r.trait].label}`:''}. <button class="lb-chip-btn" data-action="roster-clear">Clear ${r.query&&r.trait?'filters':r.query?'search':'filter'}</button></p>`}</div>
  ${rosterDetail(peek,r,h,l)}</div>
 </section></div>`;}
function eventRow(id,i){const e=FIELD_EVENTS[id];return `<li class="lb-event ${e?'':'is-random'}" style="--event:${e?.color||'#e8e2d2'}">${arrow('event'+i,-1,`Previous event ${i+1}`)}
 <div class="lb-event-body" title="${e?e.text:'Any event from the Random pool you did not pick. Each event repeats every 3 to 7 chapters.'}"><span class="lb-event-icon">${e?icon(e.icon):'?'}</span><span><b>${e?e.name:'Random'}</b><small>${e?e.text:'Any event from the Random pool.'}</small></span></div>${arrow('event'+i,1,`Next event ${i+1}`)}</li>`;}

// Which events Random slots may draw, as toggle chips. Picked slots don't need to be in the pool.
function poolPicker(l){const n=l.pool.length,atMin=n<=POOL_MIN;
 return `<div class="lb-pool"><div class="lb-pool-head"><b>Random pool</b><small>${n===EVENT_IDS.length?'All '+n+' events':n+' of '+EVENT_IDS.length+' events'}${atMin?' · minimum '+POOL_MIN:''}</small>
  <span class="lb-pool-quick"><button class="lb-chip-btn" data-action="lobby-pool" data-event="all" ${n===EVENT_IDS.length?'disabled':''}>All</button></span></div>
  <div class="lb-pool-chips" role="group" aria-label="Events Random slots may draw">${EVENT_IDS.map(id=>{const e=FIELD_EVENTS[id],on=l.pool.includes(id);return `<button class="lb-pool-chip ${on?'is-on':''}" style="--event:${e.color}" data-action="lobby-pool" data-event="${id}" aria-pressed="${on}" ${on&&atMin?'disabled':''} title="${on&&atMin?'Keep at least '+POOL_MIN+' events in the pool':e.text}">${icon(e.icon)}<span>${e.name}</span></button>`;}).join('')}</div></div>`;}

export function lobbyModal(l,deck=STARTER_DECK){const c=char(l.character)||CHARACTERS[0],m=MAPS[l.map];
 const map=`<div class="lb-map ${m?'':'is-random'}" style="--map:${m?.color||'#c9d6cf'}">${m?mapPreview(l.map):'<div class="lb-map-art lb-map-q" aria-hidden="true">?</div>'}<span><b>${m?m.name:'Random island'}</b><small>${m?m.tagline:'Any of the '+MAP_IDS.length+' islands.'}</small></span></div>`;
 return `<div class="modal-backdrop setup-backdrop lobby-backdrop"><section class="lobby" role="dialog" aria-modal="true" aria-labelledby="lobby-title" style="--player:${SEAT_COLORS[0]}">
 <header class="lb-bar"><button class="lb-home" data-action="title" aria-label="Back to the title screen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg></button><h2 id="lobby-title">Lobby</h2><span class="lb-sub">1 player · 3 bots</span></header>
 <div class="lb-top"><span class="lb-label">Island</span>${cycler('map','island',map)}</div>
 <div class="lb-band" role="group" aria-label="Players">${youSlot(c,l)}${l.bots.map((b,i)=>botSlot(b,i,l)).join('')}</div>
 <div class="lb-bottom">
  <div class="lb-panel lb-you"><div class="cs-ability is-passive"><div class="cs-ab-head"><em>${c.name.toUpperCase()} · PASSIVE</em><span class="cs-tag">Always on</span></div><b>${c.passive}</b><p>${c.description}</p></div>
   <div class="cs-ability is-special"><div class="cs-ab-head"><em>SPECIAL MOVE</em><span class="cs-tag">Card · 0★</span><span class="cs-tag">Pick up at your home</span></div><b>${c.move}</b><p>${c.moveText}</p></div>${deckStrip(deck)}</div>
  <div class="lb-panel lb-events"><header><b>Events</b><small>Each repeats every 3 to 7 chapters</small><button class="lb-chip-btn" data-action="lobby-random" data-slot="events" ${l.events.some(Boolean)?'':'disabled'}>All random</button></header><ol>${l.events.map(eventRow).join('')}</ol>${poolPicker(l)}</div>
 </div>
 <footer class="lb-foot"><button class="primary start-button lb-begin" data-action="start">Begin<small>as ${c.name} · ${m?m.name:'random island'}</small></button></footer>
 </section></div>`;}
