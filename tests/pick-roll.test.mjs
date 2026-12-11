// Pick my roll (v0.94): a testing setting that lets the human choose the movement die.
import test from 'node:test';
import assert from 'node:assert/strict';
import './fixture-map.mjs';
import './fixture-roster.mjs';
import { createGame, dispatch } from '../src/engine.js';

const fresh=()=>{const s=createGame('abacaxi',42);s.rng=()=>{throw new Error('a picked roll should not use the dice');};return s;};

test('the human moves exactly the picked number, with boosts still applied',()=>{
 for(const pick of [1,6]){const s=fresh();dispatch(s,{type:'roll',pick});assert.equal(s.remaining,pick);assert.equal(s.phase,'moving');assert.deepEqual(s.rolls,[{value:pick,label:'Movement',actor:'Abacaxi',actorId:'abacaxi',picked:true,note:'Picked'}]);}
 const s=fresh(),p=s.players[0];p.boost=2;p.lucky=true;dispatch(s,{type:'roll',pick:3});assert.equal(s.remaining,5);assert.equal(p.lucky,false);assert.match(s.log[0].text,/picks 3 → 5/);
});

test('out-of-range picks and bot seats roll the dice as usual',()=>{
 for(const pick of [0,7,2.5,'4']){const s=createGame('abacaxi',42);s.rng=()=>.5;dispatch(s,{type:'roll',pick});assert.equal(s.remaining,4);assert.equal(s.lastRoll.picked,undefined);}
 const s=createGame('abacaxi',42);s.turn=1;s.rng=()=>.5;dispatch(s,{type:'roll',pick:6});assert.equal(s.remaining,4);
});

test('under Tailwind the pick is the two-dice total, 2 to 12',()=>{
 const s=fresh();s.events=[{id:'breeze',until:s.chapter}];
 dispatch(s,{type:'roll',pick:9});assert.equal(s.remaining,9);assert.deepEqual(s.lastRoll.dice,[6,3]);assert.equal(s.lastRoll.sum,true);
});

test('with Pick my roll on, a human Sprint waits for a pick (or a roll); bots and the setting off roll at once',()=>{
 const onSprint=(pickRoll,turn=0)=>{const s=createGame('abacaxi',42),p=s.players[turn];s.turn=turn;s.pickRoll=pickRoll;p.pos=3;s.phase='moving';s.remaining=1;s.rng=()=>.5;dispatch(s,{type:'step'});return s;};
 const s=onSprint(true);assert.equal(s.phase,'sprint');assert.equal(s.sprinted,1);
 s.rng=()=>{throw new Error('a picked sprint should not use the dice');};
 dispatch(s,{type:'sprint',pick:6});assert.equal(s.phase,'moving');assert.equal(s.remaining,6);assert.equal(s.lastRoll.label,'Sprint');assert.equal(s.lastRoll.picked,true);
 const r=onSprint(true);dispatch(r,{type:'sprint'});assert.equal(r.remaining,4);assert.equal(r.lastRoll.picked,undefined);
 assert.equal(onSprint(false).phase,'moving');assert.equal(onSprint(true,1).phase,'moving');
});
