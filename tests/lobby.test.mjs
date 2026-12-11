// The lobby (v0.83): pick the island, three field events, your character and three bots, or leave any of them Random.
import test from 'node:test';
import assert from 'node:assert/strict';
import './fixture-roster.mjs';
import { createGame, CHARACTERS, MAP_IDS, EVENT_IDS, lobbySlots } from '../src/engine.js';

test('picked bots play, in their slots, and Random slots fill from the characters left',()=>{
 const s=createGame('abacaxi',5,'lime',undefined,{bots:['abacate',null,'cherry']});
 assert.deepEqual(s.players.map(p=>p.id).filter((id,i)=>i!==2),['abacaxi','abacate','cherry']);
 assert.ok(CHARACTERS.some(c=>c.id===s.players[2].id)&&!['abacaxi','abacate','cherry'].includes(s.players[2].id));
});

test('nobody plays the same character twice, whatever the lobby asks for',()=>{
 const s=createGame('cranberry',5,'lime',undefined,{bots:['cranberry','cherry','cherry']});
 const ids=s.players.map(p=>p.id);
 assert.equal(new Set(ids).size,4);assert.equal(ids[0],'cranberry');assert.equal(ids[2],'cherry');
});

test('Random bots vary from seed to seed',()=>{
 const casts=new Set([1,2,3,4,5,6,7,8,9,10].map(seed=>createGame('abacaxi',seed,'lime').players.map(p=>p.id).join()));
 assert.ok(casts.size>1);
 for(const seed of [1,2,3])assert.equal(new Set(createGame('abacaxi',seed,'lime').players.map(p=>p.id)).size,4);
});

test('picked events run, Random event slots take other events, and no event repeats',()=>{
 const s=createGame('abacaxi',5,'lime',undefined,{events:[null,'chest','fog']});
 const ids=s.fieldSlots.map(x=>x.id);
 assert.equal(ids[1],'chest');assert.equal(ids[2],'fog');
 assert.ok(EVENT_IDS.includes(ids[0])&&!['chest','fog'].includes(ids[0]));
 assert.equal(new Set(s.fieldSlots.map(x=>x.every)).size,3);
 const twice=createGame('abacaxi',5,'lime',undefined,{events:['fog','fog','nope']}).fieldSlots.map(x=>x.id);
 assert.equal(twice[0],'fog');assert.equal(new Set(twice).size,3);
});

test('an all-Random lobby draws the same events as before the lobby',()=>{
 const a=createGame('abacaxi',9,'lime'),b=createGame('abacaxi',9,'lime',undefined,{events:[null,null,null],bots:[null,null,null]});
 assert.deepEqual(a.fieldSlots,b.fieldSlots);assert.deepEqual(a.players.map(p=>p.id),b.players.map(p=>p.id));
});

test('a Random map picks one of the islands, and the same seed picks the same one',()=>{
 const maps=new Set([1,2,3,4,5,6,7,8].map(seed=>createGame('abacaxi',seed,'random').map));
 for(const m of maps)assert.ok(MAP_IDS.includes(m));
 assert.ok(maps.size>1);
 assert.equal(createGame('abacaxi',4,'random').map,createGame('abacaxi',4,'random').map);
 assert.equal(createGame('abacaxi',4,'reef').map,'reef');
});

test('lobby slots are cleaned to three known, distinct ids or Random',()=>{
 assert.deepEqual(lobbySlots(['a','a','x'],['a','b'],3),['a',null,null]);
 assert.deepEqual(lobbySlots(undefined,['a'],3),[null,null,null]);
 assert.ok(CHARACTERS.length>=4);
});

test('lobby arrows skip what another slot holds, wrap through Random, and swap when you take a bot’s character',async()=>{
 const { cycleLobby, cleanLobby } = await import('../src/lobby.js');
 let l=cleanLobby({character:'abacaxi',bots:['cherry',null,null]});
 l=cycleLobby(l,'bot1',1);assert.equal(l.bots[1],'cranberry');            // cherry is taken by bot 1, so bot 2 skips to cranberry
 l=cycleLobby(l,'bot1',-1);assert.equal(l.bots[1],null);              // back to Random
 l=cycleLobby(l,'bot1',-1);assert.equal(l.bots[1],CHARACTERS.at(-1).id); // and wraps to the end
 l=cycleLobby(l,'you',1);assert.equal(l.character,'cherry');assert.equal(l.bots[0],'abacaxi');
 l=cycleLobby(cleanLobby({events:['bloco',null,null]}),'event1',1);assert.equal(l.events[1],EVENT_IDS.find(id=>id!=='bloco'));
 l=cycleLobby(cleanLobby({map:'random'}),'map',-1);assert.equal(l.map,MAP_IDS.at(-1));
});

test('Random event slots draw only from the Random pool, which keeps at least 3 events (v0.96)',async()=>{
 const { togglePool, cleanLobby } = await import('../src/lobby.js');
 for(const seed of [1,2,3,4,5,6]){
  const ids=createGame('abacaxi',seed,'lime',undefined,{events:[null,'chest',null],pool:['fog','bloco','riptide']}).fieldSlots.map(x=>x.id);
  assert.equal(ids[1],'chest');assert.ok(['fog','bloco','riptide'].includes(ids[0])&&['fog','bloco','riptide'].includes(ids[2]));
 }
 const full=createGame('abacaxi',9,'lime',undefined,{pool:EVENT_IDS});assert.deepEqual(full.fieldSlots,createGame('abacaxi',9,'lime').fieldSlots);
 let l=cleanLobby({});assert.deepEqual(l.pool,EVENT_IDS);
 l=togglePool(l,'fog');assert.ok(!l.pool.includes('fog'));l=togglePool(l,'fog');assert.deepEqual(l.pool,EVENT_IDS);
 const three=cleanLobby({pool:['fog','chest','bloco','nope']});assert.equal(three.pool.length,3);
 assert.equal(togglePool(three,'fog').pool.length,3);                 // can't drop below 3
 assert.equal(togglePool(three,'riptide').pool.length,4);
 assert.deepEqual(togglePool(three,'all').pool,EVENT_IDS);
 assert.deepEqual(cleanLobby({pool:['fog']}).pool,EVENT_IDS);          // a saved pool under 3 resets to all
});

test('the roster searches, filters by trait and sorts, for any roster size (v0.104)',async()=>{
 const { rosterList } = await import('../src/lobby.js');
 assert.deepEqual(rosterList().map(c=>c.name),[...CHARACTERS].map(c=>c.name).sort((a,b)=>a.localeCompare(b)));
 assert.deepEqual(rosterList({query:'CHER'}).map(c=>c.id),['cherry']);
 assert.deepEqual(rosterList({query:'perfect wave'}).map(c=>c.id),['cranberry']);     // moves count too
 assert.deepEqual(rosterList({query:'zzz'}),[]);
 assert.equal(rosterList({sort:'hp'})[0].id,'cherry');
 assert.equal(rosterList({sort:'evd'})[0].id,'cranberry');
 assert.ok(rosterList({trait:'hitter'}).every(c=>c.atk>0));
 assert.equal(rosterList().length,CHARACTERS.length);                                // never mutates the roster order
});

test('picking from the roster puts a character straight in a slot and swaps with whoever held it (v0.104)',async()=>{
 const { pickLobby, cleanLobby } = await import('../src/lobby.js');
 let l=cleanLobby({character:'abacaxi',bots:['cherry',null,'abacate']});
 l=pickLobby(l,'you','cherry');assert.equal(l.character,'cherry');assert.deepEqual(l.bots,['abacaxi',null,'abacate']);
 l=pickLobby(l,'bot1','abacate');assert.deepEqual(l.bots,['abacaxi','abacate',null]);  // bot 3 had it, takes bot 2's Random
 l=pickLobby(l,'bot0',null);assert.equal(l.bots[0],null);
 assert.deepEqual(pickLobby(l,'bot2','cherry'),l);                                     // a bot can't take your character
 assert.deepEqual(pickLobby(l,'you','nope'),l);
});

test('the roster sheet renders every character, the Random tile for bots, and who holds what (v0.104)',async()=>{
 const { rosterModal, cleanLobby } = await import('../src/lobby.js');
 const l=cleanLobby({character:'abacaxi',bots:['cherry',null,null]});
 const you=rosterModal(l,{slot:'you',query:'',sort:'name'});
 assert.equal((you.match(/class="rs-tile /g)||[]).length,CHARACTERS.length);
 assert.ok(!you.includes('aria-label="Random"'));assert.ok(you.includes('<em>P2</em>'));
 const bot=rosterModal(l,{slot:'bot1',query:'',sort:'name'});
 assert.ok(bot.includes('aria-label="Random"'));assert.ok(/data-character="abacaxi"[^>]*disabled/.test(bot));
 assert.ok(rosterModal(l,{slot:'you',query:'zzz'}).includes('Nobody matches'));
});

test('each picked bot has a skin picker; it resets when the bot changes and locks on single-skin characters',async()=>{
 const { cleanLobby, cycleLobby, pickLobby, lobbyModal } = await import('../src/lobby.js');
 let l=cleanLobby({character:'abacaxi',bots:['alicianrone','cherry',null]});
 assert.deepEqual(l.botSkins,['default','default',null]);
 l=cycleLobby(l,'skin0');assert.equal(l.botSkins[0],'recolor_01');
 assert.deepEqual(cycleLobby(l,'skin1').botSkins,l.botSkins,'cherry has one skin');
 assert.equal(cycleLobby(l,'skin2').botSkins[2],null,'a Random bot has no skin to pick');
 assert.equal(pickLobby(l,'bot0','abacate').botSkins[0],'default');
 const s=createGame('abacaxi',5,'lime',undefined,l);
 assert.equal(s.players[1].skin,'recolor_01');
 const html=lobbyModal(l);
 assert.match(html,/data-slot="skin1"[^>]*disabled/);assert.doesNotMatch(html,/data-slot="skin0"[^>]*disabled/);
});
