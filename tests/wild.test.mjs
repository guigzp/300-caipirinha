// Wild creatures: random pick, damage carries over, fresh respawn after a defeat.
import test from 'node:test';
import assert from 'node:assert/strict';
import './fixture-map.mjs';
import './fixture-enemies.mjs';
import { createGame as newGame, dispatch, finishBattle } from '../src/engine.js';
import { WILD, WILD_IDS } from '../src/data.js';

// Rule tests pin the line-up to crab, seagull, puffer (in that order) so the scripted rng picks a known creature.
const LINEUP=['crab','seagull','puffer'];
const createGame=(...a)=>{const s=newGame(...a);s.enemies.wild=[...LINEUP];s.wild=Object.fromEntries(LINEUP.map(id=>[id,{...WILD[id],maxHp:WILD[id].hp}]));return s;};

// Walk Abacaxi onto the fixture's Encounter panel (tile 3) with a scripted rng; the first value picks the creature.
const encounter=(s,queue)=>{s.players[0].pos=2;s.phase='moving';s.remaining=1;s.rng=()=>queue.length?queue.shift():.5;dispatch(s,{type:'step'});dispatch(s,{type:'route',to:3});};

test('three wild creatures, including a seagull, with sane stats',()=>{
 assert.deepEqual([...WILD_IDS].sort(),['crab','puffer','seagull']);
 for(const w of Object.values(WILD))assert.ok(w.hp>=3&&w.stars===0&&w.name);
 const s=newGame('abacaxi',5);assert.deepEqual(Object.keys(s.wild),s.enemies.wild);
});

test('an Encounter picks a creature at random',()=>{
 const lineup=LINEUP,seen=lineup.map((id,i)=>{const s=createGame('abacaxi',16);encounter(s,[(i+.5)/lineup.length]);return s.battle.defender.id;});
 assert.deepEqual(seen,lineup);
 const s=createGame('abacaxi',16);encounter(s,[.5]);assert.equal(s.battle.defender.name,'Seagull');assert.equal(s.battle.defender.atk,1);
});

test('a creature keeps its damage between fights and respawns fresh after a defeat',()=>{
 const s=createGame('abacaxi',16);
 s.wild.puffer.hp=1;s.wild.puffer.stars=9;
 encounter(s,[.9]);
 assert.equal(s.battle.defender,s.wild.puffer,'the same puffer is fought');assert.equal(s.battle.defender.hp,1);
 assert.match(JSON.stringify(s.log),/still hurt: 1\/4 HP/);
 // Hurt the crab without beating it: it stays hurt for the next fight.
 s.battle=null;s.wild.crab.hp=2;
 const t=createGame('abacaxi',16);t.wild=s.wild;encounter(t,[0]);assert.equal(t.battle.defender.hp,2);
});

test('beating a creature pays its whole pot and the next one is fresh',()=>{
 const s=createGame('abacaxi',16),p=s.players[0];
 s.wild.seagull.hp=1;s.wild.seagull.stars=11;const before=p.stars,wins=p.wins;
 encounter(s,[.5,.99,0]);dispatch(s,{type:'battle-card'});
 assert.equal(s.wild.seagull.hp,0,'one hit beats a 1 HP seagull (damage is at least 1)');
 assert.equal(p.stars,before+10+11,'10-star bounty for the first creature, plus the 11 it took');assert.equal(p.wins,wins+1);
 finishBattle(s);
 const t=createGame('abacaxi',16);t.wild=s.wild;encounter(t,[.5]);
 assert.equal(t.battle.defender.hp,WILD.seagull.hp);assert.equal(t.battle.defender.stars,WILD.seagull.stars);
});

test('a creature pockets the stars of players it KOs',()=>{
 const s=createGame('abacaxi',16),p=s.players[0];p.hp=1;p.stars=20;
 encounter(s,[0,0,.99]);dispatch(s,{type:'battle-card'});
 assert.ok(s.wild.crab.hp>0);
 dispatch(s,{type:'attack'});dispatch(s,{type:'defend',mode:'defend'});
 assert.equal(p.hp,0);assert.equal(s.wild.crab.stars,10);
});

test('wild bounties stay a flat 10 stars, however many creatures were beaten this match',()=>{
 const s=createGame('abacaxi',16),p=s.players[0];
 for(const n of [1,2,3]){s.wild.seagull.hp=1;s.wild.seagull.stars=0;s.turn=0;s.phase='ready';const before=p.stars;
  encounter(s,[.5,.99,0]);dispatch(s,{type:'battle-card'});assert.equal(p.stars-before,10);finishBattle(s);}
 assert.equal(s.defeated.wild,3);
});
