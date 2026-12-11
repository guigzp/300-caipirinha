// The guided demo (v0.85): an all-bot match whose captions teach the loop, and the picture How to play page.
import test from 'node:test';
import assert from 'node:assert/strict';
import './fixture-roster.mjs';
import { dispatch,finishBattle } from '../src/engine.js';
import { demoGame,demoAction,demoBeat,demoDone,demoCaption,BEATS,CORE } from '../src/demo.js';
import { rulesModal } from '../src/screens.js';

// Plays the demo the way app.js does: a due caption first, then the next action.
function run(limit){const s=demoGame(),seen=[];let actions=0;
 while(actions<limit&&s.phase!=='won'){let b;while((b=demoBeat(s,seen)))seen.push(b.id);
  if(s.phase==='battle-end'){finishBattle(s);actions++;continue;}
  const a=s.phase==='end'?{type:'next'}:s.phase==='moving'?{type:'step'}:demoAction(s);
  assert.ok(a,`no demo action in phase ${s.phase}`);dispatch(s,a);actions++;}
 return {s,seen,actions};}

test('the demo is the same match every time',()=>{
 const a=demoGame(),b=demoGame();assert.deepEqual(a.players.map(p=>p.id),b.players.map(p=>p.id));assert.equal(a.map,b.map);
 assert.equal(a.players[0].id,'abacaxi');});

test('the seeded demo shows every core caption early, in chapter 2',()=>{
 const {s,seen}=run(60);
 assert.ok(demoDone(seen),`missing ${CORE.filter(id=>!seen.includes(id))}`);
 assert.ok(s.chapter<=3,`chapter ${s.chapter}`);
 assert.deepEqual(seen.slice(0,2),['welcome','roll']);});

test('the demo plays itself to the end, human seat included',()=>{
 const {s}=run(6000);assert.equal(s.phase,'won');});

test('every caption has a title, text and icon, and the finale offers a way out',()=>{
 const s=demoGame();
 for(const b of BEATS){assert.ok(b.title&&b.icon,b.id);}
 const html=demoCaption({...BEATS[0],text:BEATS[0].text(s),seen:['welcome'],holding:true});
 assert.match(html,/DEMO · 1 OF 6/);assert.match(html,/data-action="demo-next"/);assert.match(html,/data-action="demo-exit"/);
 const end=demoCaption({seen:CORE,finale:true});
 assert.match(end,/data-action="demo-play"[^>]*>.*Play a match/);assert.match(end,/data-action="demo-more"/);
 assert.match(demoCaption({seen:CORE,finale:true,backToMatch:true}),/Back to my match/);
 assert.match(html,/data-action="demo-exit">.*Back to menu/);
 assert.match(demoCaption({...BEATS[0],text:'x',seen:[],holding:true,backToMatch:true}),/data-action="demo-exit">.*Back to my match/);});

test('How to play leads with the demo, then pictures, with the full rules folded away',()=>{
 const html=rulesModal();
 assert.match(html,/class="how-demo" data-action="demo" >/);
 // A visible Back button returns to the title menu (or to the match it was opened from).
 assert.match(html,/class="how-back" data-action="rules" aria-label="Back to the title menu">.*<span>Back<\/span>/);
 assert.match(rulesModal({inMatch:true}),/aria-label="Back to your match"/);
 assert.equal((html.match(/<li><div class="how-art">/g)||[]).length,4);
 assert.match(html,/<details class="how-details"><summary>All the rules<\/summary>/);
 assert.match(rulesModal({demo:false}),/data-action="demo" disabled/);
 assert.match(rulesModal({inMatch:true}),/Your match waits for you/);});
