// Mini-games (v0.93): the Mini-game panel and its five skill games. Everyone plays: the human seat reports a
// real score, the bots get simulated ones, and the best score wins.
import test from 'node:test';
import assert from 'node:assert/strict';
import './fixture-map.mjs';
import { createGame, dispatch, botAction, startMinigame, MAP_IDS, useMap } from '../src/engine.js';
import { MINIGAMES, MINIGAME_IDS, PLACE_STARS, BOT_SKILL, PANEL } from '../src/data.js';
import { buildMap } from '../src/maps.js';
import { minigameResult } from '../src/minigame.js';

// turn: who landed. The bots' scores are drawn as the game starts.
function game(id,{seed=5,turn=0}={}){const s=createGame('abacaxi',seed,'fixture');s.turn=turn;s.phase='landing';s.rolls=[];s.draws=[];startMinigame(s,id);return s;}
const score=(s,n,player=0)=>dispatch(s,{type:'minigame',move:'score',player,score:n});
const total=s=>s.players.reduce((n,p)=>n+p.stars,0);

test('five skill games, each with rules, a score cap and rising bot skill bands',()=>{
 assert.equal(MINIGAME_IDS.length,5);
 for(const [id,g] of Object.entries(MINIGAMES)){
  assert.ok(g.name&&g.icon&&g.unit&&g.time>0&&g.rules.length>40,id);
  assert.doesNotMatch(g.rules,/\b(dice|die|roll)\b/i,`${id} must not use dice`);
  assert.ok(g.tiers[0]>0&&g.tiers[0]<g.tiers[1]&&g.tiers[1]<g.tiers[2]&&g.tiers[2]<=g.max,id);
  assert.ok(PANEL.minigame.text.includes(g.name),id);}
 assert.equal(BOT_SKILL.reduce((a,b)=>a+b,0).toFixed(6),'1.000000');
});

test('every island has Mini-game panels on its shore',()=>{
 for(const id of MAP_IDS){const n=buildMap(id).cells.filter(c=>c.type==='minigame').length;assert.ok(n>=2,`${id}: ${n}`);}
 useMap('fixture');
});

test('everyone plays: bots score at once, and the game waits for the human seat',()=>{
 const s=game('crabs',{turn:2});const m=s.minigame;
 assert.equal(m.player,2);assert.deepEqual(m.pending,[0]);
 for(const i of [1,2,3])assert.ok(Number.isInteger(m.scores[i])&&m.scores[i]>=0&&m.scores[i]<=MINIGAMES.crabs.max);
 assert.equal(m.over,false);score(s,3,1);assert.equal(m.over,false,'a bot seat cannot report again');
 score(s,12);assert.ok(m.over);assert.equal(m.scores[0],12);
 dispatch(s,{type:'minigame',move:'done'});assert.equal(s.minigame,null);assert.ok(['end','discard'].includes(s.phase));assert.equal(s.turn,2,'still the lander’s turn');
});

test('landing on a Mini-game panel starts one, with no dice',()=>{
 const s=createGame('abacaxi',11,'fixture');const p=s.players[0];
 s.panels[5]='minigame';p.pos=4;s.phase='moving';s.remaining=1;s.sprinted=5;
 dispatch(s,{type:'step'});
 assert.equal(s.phase,'minigame');assert.ok(MINIGAME_IDS.includes(s.minigame.id));assert.equal(s.rolls.length,0);
});

test('best score wins 3 × level, second 1 × level; ties share a place and 0 wins nothing',()=>{
 const s=game('shells');const m=s.minigame;s.players.forEach((q,i)=>{q.norma=i+1;});
 Object.assign(m.scores,{1:4,2:4,3:0});const before=s.players.map(q=>q.stars);
 score(s,6);
 assert.deepEqual([0,1,2,3].map(i=>m.places[i]),[1,2,2,4]);
 assert.deepEqual([0,1,2,3].map(i=>s.players[i].stars-before[i]),[3*1,1*2,1*3,0]);
 const t=game('fishing');Object.assign(t.minigame.scores,{1:0,2:0,3:0});score(t,0);
 assert.ok(Object.values(t.minigame.gains).every(x=>x===0));assert.match(t.minigame.result.title,/Nobody/);
 const u=game('fishing');Object.assign(u.minigame.scores,{1:2,2:0,3:0});score(u,2);
 assert.equal(u.minigame.places[0],1);assert.equal(u.minigame.places[1],1);assert.match(u.minigame.result.title,/tie/);
});

test('scores are clamped and junk is ignored',()=>{
 const s=game('crabs');dispatch(s,{type:'minigame',move:'score',player:0,score:'lots'});assert.equal(s.minigame.over,false);
 score(s,9999);assert.equal(s.minigame.scores[0],MINIGAMES.crabs.max);
 const t=game('fishing');score(t,-5);assert.equal(t.minigame.scores[0],0);
});

test('with no human seat (the demo) the game resolves itself, and botAction can stand in for a human',()=>{
 const s=createGame('abacaxi',3,'fixture');s.humans=[];s.turn=1;s.rolls=[];s.draws=[];startMinigame(s,'slide');assert.ok(s.minigame.over);
 const t=game('squeeze');dispatch(t,botAction(t));assert.ok(t.minigame.over);dispatch(t,botAction(t));assert.equal(t.minigame,null);
});

test('the results window lists all four players, best first',()=>{
 for(const id of MINIGAME_IDS){const s=game(id);score(s,MINIGAMES[id].max);
  const html=minigameResult(s);assert.equal((html.match(/<li /g)||[]).length,4);assert.match(html,/data-move="done"/);
  for(const q of s.players)assert.ok(html.includes(q.name));
  assert.doesNotMatch(minigameResult(s,{spectator:true}),/data-move="done"/);}
});

test('a mini-game pays a modest amount across the table',()=>{
 let paid=0,n=0;
 for(let seed=1;seed<=400;seed++){const s=game(MINIGAME_IDS[seed%5],{seed});const b=total(s);dispatch(s,botAction(s));paid+=total(s)-b;n++;}
 // Levels are all 1 here: about 5 stars per game for the whole table (ties share a place), a little over one Bonus panel (3.5).
 assert.ok(paid/n>3&&paid/n<6,`average ${paid/n}`);
});
