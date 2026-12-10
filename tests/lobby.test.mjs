// The lobby (v0.83): pick the island, three field events, your character and three bots, or leave any of them Random.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, CHARACTERS, MAP_IDS, EVENT_IDS, lobbySlots } from '../src/engine.js';

test('picked bots play, in their slots, and Random slots fill from the characters left',()=>{
 const s=createGame('bia',5,'lime',undefined,{bots:['tito',null,'zeca']});
 assert.deepEqual(s.players.map(p=>p.id).filter((id,i)=>i!==2),['bia','tito','zeca']);
 assert.ok(['luma','duda','abacate'].includes(s.players[2].id));
});

test('nobody plays the same character twice, whatever the lobby asks for',()=>{
 const s=createGame('luma',5,'lime',undefined,{bots:['luma','duda','duda']});
 const ids=s.players.map(p=>p.id);
 assert.equal(new Set(ids).size,4);assert.equal(ids[0],'luma');assert.equal(ids[2],'duda');
});

test('Random bots vary from seed to seed',()=>{
 const casts=new Set([1,2,3,4,5,6,7,8,9,10].map(seed=>createGame('bia',seed,'lime').players.map(p=>p.id).join()));
 assert.ok(casts.size>1);
 for(const seed of [1,2,3])assert.equal(new Set(createGame('bia',seed,'lime').players.map(p=>p.id)).size,4);
});

test('picked events run, Random event slots take other events, and no event repeats',()=>{
 const s=createGame('bia',5,'lime',undefined,{events:[null,'chest','fog']});
 const ids=s.fieldSlots.map(x=>x.id);
 assert.equal(ids[1],'chest');assert.equal(ids[2],'fog');
 assert.ok(EVENT_IDS.includes(ids[0])&&!['chest','fog'].includes(ids[0]));
 assert.equal(new Set(s.fieldSlots.map(x=>x.every)).size,3);
 const twice=createGame('bia',5,'lime',undefined,{events:['fog','fog','nope']}).fieldSlots.map(x=>x.id);
 assert.equal(twice[0],'fog');assert.equal(new Set(twice).size,3);
});

test('an all-Random lobby draws the same events as before the lobby',()=>{
 const a=createGame('bia',9,'lime'),b=createGame('bia',9,'lime',undefined,{events:[null,null,null],bots:[null,null,null]});
 assert.deepEqual(a.fieldSlots,b.fieldSlots);assert.deepEqual(a.players.map(p=>p.id),b.players.map(p=>p.id));
});

test('a Random map picks one of the islands, and the same seed picks the same one',()=>{
 const maps=new Set([1,2,3,4,5,6,7,8].map(seed=>createGame('bia',seed,'random').map));
 for(const m of maps)assert.ok(MAP_IDS.includes(m));
 assert.ok(maps.size>1);
 assert.equal(createGame('bia',4,'random').map,createGame('bia',4,'random').map);
 assert.equal(createGame('bia',4,'reef').map,'reef');
});

test('lobby slots are cleaned to three known, distinct ids or Random',()=>{
 assert.deepEqual(lobbySlots(['a','a','x'],['a','b'],3),['a',null,null]);
 assert.deepEqual(lobbySlots(undefined,['a'],3),[null,null,null]);
 assert.equal(CHARACTERS.length,6);
});

test('lobby arrows skip what another slot holds, wrap through Random, and swap when you take a bot’s character',async()=>{
 const { cycleLobby, cleanLobby } = await import('../src/lobby.js');
 let l=cleanLobby({character:'bia',bots:['zeca',null,null]});
 l=cycleLobby(l,'bot1',1);assert.equal(l.bots[1],'luma');            // zeca is taken by bot 1, so bot 2 skips to luma
 l=cycleLobby(l,'bot1',-1);assert.equal(l.bots[1],null);              // back to Random
 l=cycleLobby(l,'bot1',-1);assert.equal(l.bots[1],'abacate');         // and wraps to the end
 l=cycleLobby(l,'you',1);assert.equal(l.character,'zeca');assert.equal(l.bots[0],'bia');
 l=cycleLobby(cleanLobby({events:['bloco',null,null]}),'event1',1);assert.equal(l.events[1],EVENT_IDS.find(id=>id!=='bloco'));
 l=cycleLobby(cleanLobby({map:'random'}),'map',-1);assert.equal(l.map,MAP_IDS.at(-1));
});

test('Random event slots draw only from the Random pool, which keeps at least 3 events (v0.96)',async()=>{
 const { togglePool, cleanLobby } = await import('../src/lobby.js');
 for(const seed of [1,2,3,4,5,6]){
  const ids=createGame('bia',seed,'lime',undefined,{events:[null,'chest',null],pool:['fog','bloco','riptide']}).fieldSlots.map(x=>x.id);
  assert.equal(ids[1],'chest');assert.ok(['fog','bloco','riptide'].includes(ids[0])&&['fog','bloco','riptide'].includes(ids[2]));
 }
 const full=createGame('bia',9,'lime',undefined,{pool:EVENT_IDS});assert.deepEqual(full.fieldSlots,createGame('bia',9,'lime').fieldSlots);
 let l=cleanLobby({});assert.deepEqual(l.pool,EVENT_IDS);
 l=togglePool(l,'fog');assert.ok(!l.pool.includes('fog'));l=togglePool(l,'fog');assert.deepEqual(l.pool,EVENT_IDS);
 const three=cleanLobby({pool:['fog','chest','bloco','nope']});assert.equal(three.pool.length,3);
 assert.equal(togglePool(three,'fog').pool.length,3);                 // can't drop below 3
 assert.equal(togglePool(three,'riptide').pool.length,4);
 assert.deepEqual(togglePool(three,'all').pool,EVENT_IDS);
 assert.deepEqual(cleanLobby({pool:['fog']}).pool,EVENT_IDS);          // a saved pool under 3 resets to all
});
