import test from 'node:test';
import assert from 'node:assert/strict';
import './fixture-map.mjs';
import { movementRoutes,nextPlannedStep } from '../src/routes.js';
import { createGame,dispatch,BOARD } from '../src/engine.js';

test('route destinations use every remaining step, including later forks',()=>{
 for(const [from,steps,expected] of [[2,1,[3,32]],[2,4,[6,35]],[2,9,[11,43,23]],[6,4,[10,42]],[20,4,[24,49]]]){
  assert.deepEqual(movementRoutes(from,steps).map(c=>c.destination),expected);
 }
 assert.deepEqual(movementRoutes(2,0),[]);
});

test('projected paths follow real movement through home and rival prompts',()=>{
 for(const from of [2,7,15])for(let steps=1;steps<=9;steps++)for(const choice of movementRoutes(from,steps)){
  const s=createGame('abacaxi',42);s.players[0].pos=from;s.phase='route';s.remaining=steps;
  for(let i=0;i<choice.path.length;i++){
   if(s.phase==='home')dispatch(s,{type:'home',stop:false});
   if(s.phase==='challenge')dispatch(s,{type:'challenge'});
   const to=choice.path[i];
   if(s.phase==='moving'&&BOARD[s.players[0].pos].next.length>1)dispatch(s,{type:'step'});
   assert.ok(BOARD[s.players[0].pos].next.includes(to));
   dispatch(s,s.phase==='route'?{type:'route',to}:{type:'step'});
   // A warp transfers only after the final landing, never while passing it.
   if(i<choice.path.length-1||BOARD[to].type!=='warp')assert.equal(s.players[0].pos,to);
  }
  // A Sprint landing grants a fresh roll, so movement carries on from there.
  if(BOARD[choice.path.at(-1)].type==='sprint')assert.equal(s.phase,'moving');else assert.equal(s.remaining,0);
 }
});

test('warp previews show the landing warp panel before the destination choice',()=>{
 assert.deepEqual(movementRoutes(6,4).map(c=>c.destination),[10,42]);assert.equal(BOARD[10].type,'warp');
 assert.deepEqual(movementRoutes(2,4).map(c=>c.destination),[6,35]);assert.equal(BOARD[35].type,'warp');
});

test('an automatic planned fork step requires the same player, position, and remaining move',()=>{
 const s=createGame('abacaxi',42);s.players[0].pos=2;s.remaining=9;
 const choice=movementRoutes(2,9).find(c=>c.destination===23),plan={from:2,path:choice.path};
 assert.equal(nextPlannedStep(s,plan),32);
 s.remaining=8;assert.equal(nextPlannedStep(s,plan),null);
 s.remaining=9;s.turn=1;assert.equal(nextPlannedStep(s,plan),null);
 s.turn=0;plan.from=6;assert.equal(nextPlannedStep(s,plan),null);
});
