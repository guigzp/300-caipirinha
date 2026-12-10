import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, dispatch, botAction, finishBattle, BOARD, HOMES, DETOURS, MAPS, MAP_IDS } from '../src/engine.js';

test('three playable maps are offered, each with its own name',()=>{
 assert.equal(MAP_IDS.length,3);assert.equal(new Set(MAP_IDS.map(id=>MAPS[id].name)).size,3);
});

for(const id of MAP_IDS)test(`${MAPS[id].name}: connected, four homes, ferries, sprints and a working tide`,()=>{
 const s=createGame('abacaxi',7,id);assert.equal(s.map,id);
 assert.equal(HOMES.length,4);assert.ok(HOMES.every(h=>BOARD[h].type==='home'));
 assert.ok(BOARD.filter(t=>t.type==='warp').length>=2);assert.ok(BOARD.some(t=>t.type==='sprint'));
 assert.ok(Object.keys(DETOURS).length>=2);
 for(const start of BOARD){const seen=new Set([start.id]),queue=[start.id];while(queue.length)for(const n of BOARD[queue.shift()].next)if(!seen.has(n)){seen.add(n);queue.push(n);}assert.equal(seen.size,BOARD.length,`panel ${start.id} cannot reach every panel`);}
 for(const t of BOARD)for(const n of t.next)assert.equal(Math.abs(t.gx-BOARD[n].gx)+Math.abs(t.gy-BOARD[n].gy),1,'linked panels must touch');
});

for(const id of MAP_IDS)test(`${MAPS[id].name}: bot games finish`,()=>{
 for(let seed=1;seed<=6;seed++){const s=createGame('abacaxi',seed,id);let t=0;
  while(s.phase!=='won'&&t++<60000){let a=botAction(s);if(s.phase==='battle-card')a={type:'battle-card'};if(s.phase==='defense')a={type:'defend',mode:'defend'};if(s.phase==='battle-end')finishBattle(s);else dispatch(s,a);}
  assert.equal(s.phase,'won',`seed ${seed} stuck at ${s.phase}`);assert.ok(s.chapter<90);}
});
