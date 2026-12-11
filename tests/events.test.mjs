// Field events (v0.82): drawn per match, each on its own beat.
import test from 'node:test';
import assert from 'node:assert/strict';
import './fixture-map.mjs';
import './fixture-roster.mjs';
import { createGame, dispatch, eventOn, eventsAt, nextEvent, tileType, edgesFrom, stepEffect, blastArea, canPlay, BOARD, HOMES, CARDS } from '../src/engine.js';
import { FIELD_EVENTS, EVENT_IDS, EVENT_SLOTS } from '../src/data.js';
import { movementRoutes } from '../src/routes.js';

// Start chapter `chapter` with exactly these events in the slots (beat = chapter, so they fire now).
function chapterWith(ids,{seed=1,chapter=4,setup}={}){const s=createGame('abacaxi',seed);s.fieldSlots=ids.map(id=>({id,every:chapter}));s.chapter=chapter-1;s.turn=3;s.phase='end';setup?.(s);dispatch(s,{type:'next'});return s;}
const landing=(s,from)=>{s.turn=0;s.players[0].pos=from;s.phase='moving';s.remaining=1;dispatch(s,{type:'step'});};

test('no card is an event any more',()=>{for(const c of Object.values(CARDS))assert.notEqual(c.type,'event');});

test('each match draws three different events on different beats, seeded',()=>{
 const a=createGame('abacaxi',9),b=createGame('abacaxi',9);assert.deepEqual(a.fieldSlots,b.fieldSlots);assert.equal(a.fieldSlots.length,EVENT_SLOTS);
 assert.equal(new Set(a.fieldSlots.map(x=>x.id)).size,EVENT_SLOTS);assert.equal(new Set(a.fieldSlots.map(x=>x.every)).size,EVENT_SLOTS);
 for(const x of a.fieldSlots)assert.ok(EVENT_IDS.includes(x.id)&&FIELD_EVENTS[x.id]);
 a.fieldSlots=[{id:'fog',every:5}];assert.deepEqual(eventsAt(a,10),['fog']);assert.deepEqual(eventsAt(a,11),[]);assert.deepEqual(nextEvent(a),{chapter:5,ids:['fog']});
});

test('an event starts on its beat, lasts its chapters, then the beach is calm',()=>{
 const s=chapterWith(['crabs']);assert.ok(eventOn(s,'crabs'));assert.equal(s.event,'crabs');assert.equal(s.feedback.title,'Crab Migration');
 s.fieldSlots=[{id:'crabs',every:99}];for(const want of [true,true,false]){s.turn=3;s.phase='end';dispatch(s,{type:'next'});assert.equal(eventOn(s,'crabs'),want);}
 assert.equal(s.event,'calm');
});

test('two events on one chapter run together',()=>{const s=chapterWith(['bloco','breeze']);assert.ok(eventOn(s,'bloco')&&eventOn(s,'breeze'));assert.equal(s.feedback.title,'Street Party! + Tailwind');});

test('Street Party doubles Bonus, Drop and Draw panels',()=>{
 const s=chapterWith(['bloco']),p=s.players[0];s.rng=()=>.5;p.norma=2;p.stars=0;landing(s,0);assert.equal(p.stars,17);// die 4 × level 2 × 2 + 1 Abacaxi
 p.stars=100;landing(s,22);assert.equal(p.stars,84);
 const n=p.hand.length;landing(s,10);assert.equal(p.hand.length,n+2);
});

test('Tailwind rolls two dice and adds them, and Flip-Flop Dash waits it out',()=>{
 const s=chapterWith(['breeze']),p=s.players[0];s.rng=()=>.5;p.boost=2;p.hand=['chinelo'];p.stars=9;assert.equal(canPlay(s,p,0),false);
 dispatch(s,{type:'roll'});assert.equal(s.remaining,4+4+2);assert.deepEqual(s.lastRoll.dice,[4,4]);assert.equal(s.lastRoll.value,8);
});

test('Coconut Round heals the living; Falling Coconuts can KO',()=>{
 let s=chapterWith(['coconut'],{setup:s=>{s.players[0].hp=2;s.players[1].hp=0;}});assert.equal(s.players[0].hp,3);assert.equal(s.players[1].hp,0);
 s=chapterWith(['coconuts'],{setup:s=>{s.players[0].hp=1;s.players[1].hp=3;s.players[0].stars=10;}});assert.equal(s.players[0].hp,0);assert.equal(s.players[1].hp,2);assert.equal(s.players[0].stars<10+3,true);
});

test('Beach Workout gives each player +1 to one stat for two chapters',()=>{
 const s=chapterWith(['workout']);for(const p of s.players)assert.ok(['atk','def','evd'].includes(p.workout.key));assert.equal(s.events[0].until,5);
});

test('Backwash walks the board in reverse',()=>{
 const s=chapterWith(['backwash']);assert.deepEqual(edgesFrom(s,2),[1]);assert.ok(edgesFrom(s,0).length>=1);
 s.players[0].pos=3;s.turn=0;s.phase='moving';s.remaining=1;dispatch(s,{type:'step'});assert.equal(s.players[0].pos,2);
});

test('Crab Migration turns Bonus and Drop into Encounters',()=>{const s=chapterWith(['crabs']);assert.equal(tileType(s,1),'encounter');assert.equal(tileType(s,7),'encounter');assert.equal(tileType(s,2),'draw');});

test('a firework crate goes off on its fuse and hits a straight-line cross',()=>{
 const s=chapterWith(['fireworks']);const [at,fuse]=Object.entries(s.crates)[0].map(Number);assert.ok(fuse>=1&&fuse<=4);assert.ok(!HOMES.includes(at));
 const area=blastArea(at),o=BOARD[at];for(const id of area){const t=BOARD[id];assert.ok((t.gx===o.gx&&Math.abs(t.gy-o.gy)<=3)||(t.gy===o.gy&&Math.abs(t.gx-o.gx)<=3));}
 s.fieldSlots=[];s.crates={[at]:1};s.players[1].pos=at;s.players[1].hp=4;s.players[2].pos=BOARD.find(t=>!area.includes(t.id)).id;s.players[2].hp=4;
 s.turn=3;s.phase='end';dispatch(s,{type:'next'});assert.equal(s.players[1].hp,2);assert.equal(s.players[2].hp,4);assert.deepEqual(s.crates,{});assert.equal(s.feedback.title,'Fireworks!');
});

test('Bonfire Night deals everyone a card; Fishing Contest pays by the die',()=>{
 let s=chapterWith(['bonfire']);for(const p of s.players)assert.equal(p.hand.length,1);
 s=chapterWith(['fishing'],{setup:s=>{s.rng=()=>.5;for(const p of s.players){p.stars=0;p.norma=2;}}});for(const p of s.players)assert.equal(p.stars,1+4*2,'1 chapter star + die 4 × level 2');
});

test('Slick Seaweed costs no movement and Quicksand ends the move, in routes too',()=>{
 const s=chapterWith(['seaweed','quicksand']);const weed=Object.keys(s.fieldPanels).filter(k=>s.fieldPanels[k]==='seaweed'),sand=Object.keys(s.fieldPanels).filter(k=>s.fieldPanels[k]==='quicksand');
 const third=Math.round(BOARD.length/3);assert.equal(weed.length,third);assert.equal(sand.length,third);for(const k of [...weed,...sand])assert.ok(!HOMES.includes(Number(k)));
 // Paint a known stretch: 2 is seaweed, 4 is quicksand.
 s.fieldPanels={2:'seaweed',4:'quicksand'};assert.equal(stepEffect(s,2),'slide');assert.equal(stepEffect(s,4),'stop');
 const p=s.players[0];s.turn=0;p.pos=1;s.phase='moving';s.remaining=2;dispatch(s,{type:'step'});assert.equal(s.remaining,2);
 dispatch(s,{type:'step'});dispatch(s,{type:'step'});assert.equal(p.pos,4);assert.notEqual(s.phase,'moving');
 assert.deepEqual(movementRoutes(1,5,{...s,slides:0,players:s.players}).map(r=>r.destination).filter(d=>d===4).length>0,true);
});

test('Beach House Shuffle moves homes among the players',()=>{const s=chapterWith(['homes']);assert.deepEqual([...s.players.map(p=>p.home)].sort((a,b)=>a-b),[...HOMES].sort((a,b)=>a-b));});

test('Washed Ashore leaves an ownerless trap that still springs',()=>{
 const s=chapterWith(['flotsam']);const [at,trap]=Object.entries(s.traps)[0];assert.equal(trap.owner,null);assert.ok(['casca','ressaca','ourico'].includes(trap.card));
 s.traps={[2]:{owner:null,card:'casca'}};const p=s.players[0];p.hp=5;landing(s,1);assert.equal(p.hp,3);
});

test('Beach Games paints a few Party panels; Rip Current sweeps everyone away',()=>{
 let s=chapterWith(['games']);assert.equal(Object.values(s.fieldPanels).filter(t=>t==='party').length,5);
 s=chapterWith(['riptide'],{seed:3});for(const p of s.players)assert.ok(BOARD[p.pos]);
});

test('shells draw a card, the pirate chest pays stars or a Golden Shell, and cards are conserved',()=>{
 let s=chapterWith(['shells','chest']);assert.equal(Object.values(s.pickups).filter(k=>k==='shell').length,3);assert.equal(Object.values(s.pickups).filter(k=>k==='chest').length,1);
 s.pickups={2:'shell',3:'chest'};const p=s.players[0],total=()=>s.deck.length+s.discard.length+s.players.reduce((n,q)=>n+q.hand.filter(id=>id!=='special').length,0);
 const before=total(),hand=p.hand.length;landing(s,1);assert.equal(p.hand.length,hand+2);assert.equal(s.pickups[2],undefined);// shell + Draw panel
 s.rng=()=>.9;landing(s,2);assert.ok(p.hand.includes('shell'));assert.equal(total(),before);
 s.pickups={3:'chest'};s.rng=()=>.1;const st=p.stars;landing(s,2);assert.ok(p.stars>=st+s.chapter);
});

test('Mystery Bottle sets off a different event',()=>{const s=chapterWith(['mystery']);assert.equal(s.events.length,1);assert.notEqual(s.events[0].id,'mystery');});

test('bots finish matches with every event in play',()=>{
 for(const seed of [1,2,3,4,5,6]){const s=createGame('abacaxi',seed);s.fieldSlots=EVENT_IDS.map((id,i)=>({id,every:2+i%5}));
  for(let n=0;n<40000&&s.phase!=='won';n++){const a=s.phase==='battle-end'?{type:'battle-close'}:(await0(s));if(!a)break;dispatch(s,a);}
  assert.ok(s.chapter>5,`seed ${seed} stalled at chapter ${s.chapter} in ${s.phase}`);}
});
import { botAction } from '../src/engine.js';
function await0(s){if(s.phase==='battle-card')return {type:'battle-card'};if(s.phase==='defense')return {type:'defend',mode:'defend'};return botAction(s);}
