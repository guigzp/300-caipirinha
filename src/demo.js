// The guided demo (v0.85): How to play can run a seeded match where every seat, yours included, is a bot.
// Short captions ("beats") pause the match the first time each idea shows up: rolling, panels, cards,
// battles, KOs and levelling up. Pure helpers: the engine stays untouched and app.js only asks
// demoAction() what to do next and demoBeat() whether a caption is due.
import { createGame,botAction,bestDefense,canPlay,tileType,ORDERS } from './engine.js';
import { STARTER_DECK } from './data.js';
import { icon } from './art.js';

// A fixed island, cast and seed, so the demo plays the same way every time.
export const DEMO={character:'abacaxi',seed:500,map:'lime',bots:['cherry','abacate','cranberry'],events:[null,null,null]};
export function demoGame(){return createGame(DEMO.character,DEMO.seed,DEMO.map,STARTER_DECK,{bots:DEMO.bots,events:DEMO.events});}

// Every decision, including the ones the engine leaves to the human seat (player 0).
export function demoAction(s){const b=s.battle;
 if(s.phase==='battle-card'&&b?.picking[0]===0){const p=s.players[0],i=p.hand.findIndex((_,i)=>canPlay(s,p,i,true));return i>=0?{type:'battle-card',index:i}:{type:'battle-card'};}
 if(s.phase==='defense'&&b?.defender.player===0)return {type:'defend',mode:bestDefense(s,b.defender,b.attack)};
 if(s.phase==='attack')return {type:'attack'};
 return botAction(s);}

const who=s=>s.players[s.turn];
const BATTLE=['battle-card','attack','defense','battle-end'];
// The panel the current player just stopped on, once its effect has played out.
function landed(s){const p=who(s);if(!p||p.hp===0||s.lastRoll?.label==='Recovery')return null;
 if(['end','discard','party','kiosk','pier','norma','special'].includes(s.phase)||(BATTLE.includes(s.phase)&&!s.battle?.challenge&&s.battle?.second.player===undefined))return tileType(s,p.pos);
 return null;}
const chip=s=>`[data-chip="${s.turn}"]`;

// Core beats teach the loop; once all of them have shown, the demo offers to start a real match.
// focus: a selector the app outlines while the caption is up.
export const BEATS=[
 {id:'welcome',core:true,icon:'palm',title:'Four players, one island',text:()=>'Everyone races around the board. You are Abacaxi, the P1 card marked YOU. Sit back: this match plays itself.',focus:()=>'[data-chip="0"]',when:()=>true},
 {id:'roll',core:true,icon:'dice',title:'Roll and move',text:()=>'On your turn, play one card if you like, then roll the die and walk 1 to 6 panels.',focus:()=>'.world-board',when:s=>s.turn===0&&s.phase==='ready'&&who(s).hp>0},
 {id:'route',icon:'palm',title:'Pick a path',text:s=>`At a fork, ${who(s).name} chooses which way to go. Glowing panels show where each path ends.`,focus:()=>'.world-board',when:s=>s.phase==='route'},
 {id:'stars',core:true,icon:'star',title:'Stars',text:s=>`${who(s).name} stopped on a Bonus panel: a die roll × level in stars. Blue Drop panels take stars away.`,focus:chip,when:s=>landed(s)==='bonus'},
 {id:'drop',icon:'drop',title:'Ouch, a Drop panel',text:s=>`${who(s).name} loses a die roll × level in stars. Stars count toward your goal, so dodge these.`,focus:chip,when:s=>landed(s)==='drop'},
 {id:'cards',core:true,top:true,icon:'cards',title:'Cards',text:()=>'Green panels draw a card. Hold up to 3 and play one per turn before rolling: boosts, traps and battle tricks.',focus:()=>'.hand-area',when:s=>s.players[0].hand.length>0&&!['card-reveal'].includes(s.phase)},
 {id:'battle',core:true,icon:'sword',title:'Battle!',text:()=>'Red panels start a fight. Attack = die + ATK. The defender rolls to Defend (take less) or Evade (take nothing, if they roll higher).',focus:()=>'.bb-fighters',when:s=>BATTLE.includes(s.phase)&&!!s.battle},
 {id:'ko',icon:'heart',title:'Knocked out',text:s=>{const p=s.players.find(p=>p.hp===0);return `${p.name} hit 0 HP. A KO costs stars and turns, until a recovery roll brings them back.`;},focus:s=>`[data-chip="${s.players.find(p=>p.hp===0).player}"]`,when:s=>s.players.some(p=>p.hp===0)},
 {id:'party',icon:'party',title:'Party panel',text:s=>`${who(s).name} can pocket safe stars, or gamble on a roll for more.`,focus:()=>'.world-board',when:s=>s.phase==='party'},
 {id:'kiosk',icon:'coconut',title:'Coconut stall',text:s=>`${who(s).name} picks a free treat: heal 2 HP, or draw a card.`,focus:()=>'.world-board',when:s=>s.phase==='kiosk'},
 {id:'minigame',icon:'ball',title:'Mini-game!',text:s=>`${who(s).name} landed on a Mini-game panel, so everyone plays a quick tap-and-click beach game. Best score wins stars.`,focus:()=>'.world-board',when:s=>s.phase==='minigame'},
 {id:'ferry',icon:'boat',title:'All aboard',text:s=>`${who(s).name} found a ferry pier and can sail to any other pier.`,focus:()=>'.world-board',when:s=>s.phase==='pier'},
 {id:'goal',core:true,icon:'trophy',title:'Level up',text:s=>`Goal done, then a stop at any home: ${who(s).name} levels up and picks the next goal, ${ORDERS.stars.name.toLowerCase()} or ${ORDERS.wins.name.toLowerCase()}. Finish the level 5 goal to win.`,focus:s=>`${chip(s)} .chip-order`,when:s=>s.phase==='norma'},
];
export const CORE=BEATS.filter(b=>b.core).map(b=>b.id);
export function demoBeat(s,seen){return BEATS.find(b=>!seen.includes(b.id)&&b.when(s))||null;}
export const demoDone=seen=>CORE.every(id=>seen.includes(id));

const back='<svg class="demo-back" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg>';
// The caption card. d: {title, text, icon, top (sit at the top, clear of the hand), seen (beat ids), holding, finale, backToMatch}
export function demoCaption(d){
 const step=d.seen.filter(id=>CORE.includes(id)).length;
 const dots=CORE.map(id=>`<i class="${d.seen.includes(id)?'is-done':''}"></i>`).join('');
 if(d.finale)return `<aside class="demo-caption is-finale" role="status" aria-live="polite"><span class="demo-icon">${icon('trophy')}</span><div class="demo-text"><span class="eyebrow">DEMO · THAT'S THE LOOP</span><h2>Roll, collect, level up, win.</h2><p>Reach the level 5 goal first, then stop at any home to take the match.</p></div><div class="demo-actions"><button class="primary" data-action="demo-play">${icon('dice')} ${d.backToMatch?'Back to my match':'Play a match'}</button><button class="outline" data-action="demo-more">Keep watching</button>${d.backToMatch?"":`<button class="outline" data-action="demo-exit">${back} Back to menu</button>`}</div></aside>`;
 return `<aside class="demo-caption ${d.holding?'is-holding':''} ${d.top?'is-top':''}" role="status" aria-live="polite"><span class="demo-icon">${icon(d.icon)}</span><div class="demo-text"><span class="eyebrow">DEMO · ${step} OF ${CORE.length}<span class="demo-dots" aria-hidden="true">${dots}</span></span><h2>${d.title}</h2><p>${d.text}</p></div><div class="demo-actions">${d.holding?`<button class="primary" data-action="demo-next">Next ${icon('play')}</button>`:''}<button class="outline" data-action="demo-exit">${back} ${d.backToMatch?'Back to my match':'Back to menu'}</button></div><span class="demo-timer" aria-hidden="true"></span></aside>`;}
