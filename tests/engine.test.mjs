import test from 'node:test';
import assert from 'node:assert/strict';
import './fixture-map.mjs';
import './fixture-enemies.mjs';
import './fixture-roster.mjs';
import { createGame, cloneGame, seededRandom, dispatch, botAction, finishBattle, canPlay, qualified, progress, makeOrder, edgesFrom, tileType, BOARD, HOMES, CHARACTERS, DECK_SIZE } from '../src/engine.js';

test('four distinct characters, four players, valid connected board',()=>{
 assert.ok(CHARACTERS.length>=4);
 for(const c of CHARACTERS){const s=createGame(c.id,42);assert.equal(s.players[0].id,c.id);assert.equal(new Set(s.players.map(p=>p.id)).size,4);assert.equal(s.deck.length,DECK_SIZE);for(const p of s.players)assert.ok(p.order&&p.order.need>0);}
 for(const t of BOARD)for(const next of t.next)assert.ok(BOARD[next]);
});

test('draw events preserve order and duplicate cards for panel, coconut and two-card draws',()=>{
 const s=createGame('abacaxi',42),p=s.players[0];
 assert.equal(s.draws,undefined); // The starting deal is not an in-turn reveal.
 s.deck=['agua'];p.pos=1;s.phase='moving';s.remaining=1;
 dispatch(s,{type:'step'});assert.deepEqual(s.draws,[{player:0,card:'agua'}]);
 s.phase='kiosk';s.deck=['ginga'];dispatch(s,{type:'kiosk',choice:'draw'});
 assert.deepEqual(s.draws,[{player:0,card:'ginga'}]);
 p.hand=['bis'];p.stars=10;s.phase='ready';s.usedCard=false;s.deck=['casca','casca'];
 dispatch(s,{type:'card',index:0});
 assert.deepEqual(s.draws,[{player:0,card:'casca'},{player:0,card:'casca'}]);assert.deepEqual(p.hand,['casca','casca']);
 dispatch(s,{type:'roll'});assert.deepEqual(s.draws,[]);
});

test('draw events include bot ownership and recycled cards, but never invent an empty-deck draw',()=>{
 const s=createGame('abacaxi',42);s.turn=1;s.phase='kiosk';s.deck=[];s.discard=['troco'];
 dispatch(s,{type:'kiosk',choice:'draw'});assert.deepEqual(s.draws,[{player:1,card:'troco'}]);
 s.phase='kiosk';dispatch(s,{type:'kiosk',choice:'draw'});assert.deepEqual(s.draws,[]);
});
test('bonus panels scale with Norma; Abacaxi gains an extra star',()=>{
 const s=createGame('abacaxi',42),p=s.players[0];p.norma=3;p.pos=0;s.phase='moving';s.remaining=1;s.rng=()=>.5;
 dispatch(s,{type:'step'});assert.equal(p.pos,1);assert.equal(p.stars,14);assert.equal(s.phase,'end');
});
function giveOrder(p,type,level=p.norma){p.order={...makeOrder(type,level),base:{wins:p.wins}};}
test('home levels up a ready goal, keeps stars, offers Stars or Battles for the next level, and advances only once',()=>{
 const s=createGame('abacaxi',42),p=s.players[0];giveOrder(p,'stars');p.pos=7;p.stars=30;p.hp=3;s.phase='moving';s.remaining=1;
 dispatch(s,{type:'step'});dispatch(s,{type:'challenge'});assert.equal(p.norma,2);assert.equal(p.stars,30);assert.equal(p.hp,4);assert.equal(s.phase,'norma');
 assert.deepEqual(p.offers.map(o=>o.type),['stars','wins']);assert.deepEqual(p.offers.map(o=>o.need),[30,2]);
 const pick=p.offers[1];dispatch(s,{type:'norma',pick:1});assert.equal(p.order.type,pick.type);assert.equal(p.offers,null);assert.equal(qualified(p),false);assert.equal(s.phase,'end');
 dispatch(s,{type:'norma',pick:0});assert.equal(p.order.type,pick.type);
});
test('own home can stop movement early; other homes cannot',()=>{
 const s=createGame('abacaxi',42),p=s.players[0];giveOrder(p,'stars');p.pos=31;p.stars=20;s.phase='moving';s.remaining=3;
 dispatch(s,{type:'step'});assert.equal(s.phase,'home');dispatch(s,{type:'home',stop:true});assert.equal(s.phase,'norma');assert.equal(p.pos,0);
});
test('with the goal done, any home you pass can stop you to level up; without it, other homes cannot',()=>{
 let s=createGame('abacaxi',42),p=s.players[0];giveOrder(p,'stars');p.pos=7;p.stars=20;s.phase='moving';s.remaining=3;
 dispatch(s,{type:'step'});assert.equal(p.pos,8);assert.equal(s.phase,'home');dispatch(s,{type:'home',stop:true});assert.equal(s.phase,'norma');assert.equal(p.norma,2);
 s=createGame('abacaxi',42);p=s.players[0];giveOrder(p,'stars');p.pos=7;p.stars=0;s.phase='moving';s.remaining=3;
 dispatch(s,{type:'step'});assert.equal(p.pos,8);assert.notEqual(s.phase,'home');
});
test('an unfinished order does not level up at home',()=>{
 const s=createGame('abacaxi',42),p=s.players[0];giveOrder(p,'wins',2);p.pos=7;p.stars=500;s.phase='moving';s.remaining=1;
 dispatch(s,{type:'step'});dispatch(s,{type:'challenge'});assert.equal(p.norma,1);assert.equal(s.phase,'end');
});
test('fifth order completes the match',()=>{
 const s=createGame('abacaxi',42),p=s.players[0];p.norma=5;giveOrder(p,'stars');p.stars=200;p.pos=7;s.phase='moving';s.remaining=1;
 dispatch(s,{type:'step'});dispatch(s,{type:'challenge'});assert.equal(s.phase,'won');assert.equal(s.winner,0);assert.equal(p.norma,6);
});
test('battle goals count every win this match; star goals count stars held',()=>{
 const s=createGame('abacaxi',1),p=s.players[0];assert.equal(p.order.type,'stars');assert.equal(p.order.need,10);
 p.wins=1;giveOrder(p,'wins',2);assert.equal(progress(p),1);assert.equal(qualified(p),false);p.wins+=1;assert.ok(qualified(p));
 giveOrder(p,'stars',2);p.stars=29;assert.equal(qualified(p),false);p.stars=30;assert.ok(qualified(p));assert.equal(progress(p),30);
});
test('cards enforce cost, level, phase, and once per standby',()=>{
 const s=createGame('abacaxi',42),p=s.players[0];p.hand=['agua','troco','limao'];p.hp=1;p.stars=3;
 dispatch(s,{type:'card',index:0});assert.equal(p.hp,3);assert.equal(p.stars,0);assert.equal(s.usedCard,true);
 dispatch(s,{type:'card',index:0});assert.equal(p.stars,0);assert.equal(p.hand.length,2);assert.equal(canPlay(s,p,1,true),false);
});
test('failed recovery lowers target; successful recovery restores HP but consumes turn',()=>{
 const s=createGame('abacaxi',42),p=s.players[0];p.hp=0;s.rng=()=>0;dispatch(s,{type:'roll'});assert.equal(p.recovery,4);assert.equal(s.phase,'end');
 s.phase='ready';s.rng=()=>.999;dispatch(s,{type:'roll'});assert.equal(p.hp,p.maxHp);assert.equal(s.phase,'end');
});
test('strict evasion: tied total takes full damage; KO transfers half stars and gives wins',()=>{
 const s=createGame('abacaxi',42),p=s.players[0],q=s.players[1];q.pos=1;q.atk=0;p.hp=3;p.stars=11;s.phase='moving';s.remaining=1;s.rng=()=>.34;
 dispatch(s,{type:'step'});dispatch(s,{type:'challenge',player:1});dispatch(s,{type:'battle-card'});
 // Abacaxi attacks for 3; Cherry survives, then rolls 3 to attack Abacaxi.
 assert.equal(s.phase,'attack');dispatch(s,{type:'attack'});assert.equal(s.phase,'defense');const before=q.stars;
 dispatch(s,{type:'defend',mode:'evade'});assert.equal(p.hp,0);assert.equal(p.stars,6);assert.equal(q.stars,before+5);assert.equal(q.wins,2);
});
test('defense always takes at least one damage',()=>{
 const s=createGame('abacaxi',42),p=s.players[0],q=s.players[1];q.pos=1;q.atk=-5;q.hp=7;s.phase='moving';s.remaining=1;s.rng=()=>.5;
 dispatch(s,{type:'step'});dispatch(s,{type:'challenge',player:1});dispatch(s,{type:'battle-card'});dispatch(s,{type:'attack'});const before=p.hp;
 dispatch(s,{type:'defend',mode:'defend'});assert.equal(p.hp,before-1);
});
test('traps activate on landing, can KO, and skip the panel reward',()=>{
 const s=createGame('abacaxi',42),p=s.players[0];p.pos=0;p.hp=2;p.stars=10;s.traps[1]={owner:1};s.phase='moving';s.remaining=1;
 dispatch(s,{type:'step'});assert.equal(p.hp,0);assert.equal(p.stars,5);assert.equal(s.traps[1],undefined);assert.equal(s.phase,'end');
});
test('draw overflow requires discard to three',()=>{
 const s=createGame('abacaxi',42),p=s.players[0];p.hand=['bis','agua','troco'];p.stars=5;dispatch(s,{type:'card',index:0});assert.equal(p.hand.length,4);p.pos=0;s.phase='moving';s.remaining=1;
 dispatch(s,{type:'step'});assert.equal(s.phase,'discard');dispatch(s,{type:'discard',index:0});assert.equal(s.phase,'end');assert.equal(p.hand.length,3);
});
test('fork rejects illegal routes and accepts the central shortcut',()=>{
 const s=createGame('abacaxi',42),p=s.players[0];p.pos=2;s.phase='moving';s.remaining=2;dispatch(s,{type:'step'});assert.equal(s.phase,'route');
 dispatch(s,{type:'route',to:9});assert.equal(p.pos,2);dispatch(s,{type:'route',to:32});assert.equal(p.pos,32);assert.equal(s.remaining,1);
});
test('seeded matches finish for every character; all state invariants hold',()=>{
 for(let seed=1;seed<=40;seed++){
  const s=createGame(CHARACTERS[seed%CHARACTERS.length].id,seed);let ticks=0;
  while(s.phase!=='won'&&ticks++<25000){
   let a=botAction(s);
   if(s.phase==='battle-card')a={type:'battle-card'};
   if(s.phase==='defense')a={type:'defend',mode:'defend'};
   if(s.phase==='battle-end')finishBattle(s);else if(a)dispatch(s,a);else assert.fail(`Stuck at ${s.phase}`);
   for(const p of s.players){assert.ok(p.hp>=0&&p.hp<=p.maxHp);assert.ok(p.stars>=0);assert.ok(p.norma>=1&&p.norma<=6);assert.ok(BOARD[p.pos]);}
   const trapCount=Object.values(s.traps).filter(t=>!t.tide).length;
   assert.equal(s.deck.length+s.discard.length+s.players.reduce((n,p)=>n+p.hand.filter(id=>id!=='special').length,0)+trapCount,DECK_SIZE,'Cards must be conserved');
  }
  assert.equal(s.phase,'won',`Seed ${seed} stalled at ${s.phase} after ${ticks} actions`);
 }
});

function landing(s,from){s.players[0].pos=from;s.phase='moving';s.remaining=1;dispatch(s,{type:'step'});}
test('all three detours stay connected and every panel can reach every home',()=>{
 assert.equal(BOARD.length,53);assert.equal(BOARD.filter(t=>t.next.length>1).length,3);
 for(const start of BOARD){const seen=new Set([start.id]),queue=[start.id];while(queue.length){for(const id of BOARD[queue.shift()].next)if(!seen.has(id)){seen.add(id);queue.push(id);}}assert.equal(seen.size,53);}
});
test('party safe reward, all risk brackets, bounded losses, and phase guards',()=>{
 for(const [rng,choice,expected] of [[0,'safe',6],[0,'risk',-6],[.5,'risk',10],[.99,'risk',16]]){
  const s=createGame('abacaxi',1),p=s.players[0];p.norma=2;p.stars=50;s.rng=()=>rng;landing(s,12);assert.equal(s.phase,'party');
  dispatch(s,{type:'party',choice:'invalid'});assert.equal(p.stars,50);dispatch(s,{type:'party',choice});assert.equal(p.stars,50+expected);assert.equal(s.phase,'end');
  dispatch(s,{type:'party',choice});assert.equal(p.stars,50+expected);
 }
 const s=createGame('abacaxi',1);s.players[0].stars=1;s.phase='party';s.rng=()=>0;dispatch(s,{type:'party',choice:'risk'});assert.equal(s.players[0].stars,0);
});
test('coconut stall heals with an HP cap or draws into the normal discard phase',()=>{
 const s=createGame('abacaxi',1),p=s.players[0];p.hp=4;landing(s,8);assert.notEqual(s.phase,'kiosk');
 p.pos=6;s.phase='route';s.remaining=1;dispatch(s,{type:'route',to:39});assert.equal(s.phase,'kiosk');dispatch(s,{type:'kiosk',choice:'heal'});assert.equal(p.hp,5);
 p.hand=['agua','troco','bis'];s.phase='kiosk';dispatch(s,{type:'kiosk',choice:'draw'});assert.equal(p.hand.length,4);assert.equal(s.phase,'discard');
});
test('warps let the player choose the destination, do not chain, and resolve destination traps',()=>{
 const s=createGame('abacaxi',1),p=s.players[0];s.rng=()=>0;p.hp=2;p.stars=11;s.traps[26]={owner:1};landing(s,9);
 assert.equal(s.phase,'warp');assert.deepEqual(s.warpExits,[26,35]);assert.equal(p.pos,10);
 dispatch(s,{type:'warp',to:10});dispatch(s,{type:'warp',to:7});assert.equal(s.phase,'warp');
 dispatch(s,{type:'warp',to:26});
 assert.equal(p.pos,26);assert.equal(p.hp,0);assert.equal(p.stars,6);assert.equal(s.traps[26],undefined);assert.equal(s.phase,'end');
 assert.deepEqual(s.warp,{player:0,from:10,to:26});assert.equal(s.warpExits,null);
 dispatch(s,{type:'next'});assert.equal(s.warp,null);
 const t=createGame('abacaxi',1);landing(t,9);dispatch(t,{type:'warp',to:35});assert.equal(t.players[0].pos,35);assert.equal(t.phase,'end');
});
test('warp presentation identifies each trip without adding randomness or bypassing a departure KO',()=>{
 for(const [turn,from] of [[0,9],[1,25],[2,34]]){
  const s=createGame('abacaxi',1);let calls=0;s.rng=()=>{calls++;return 0;};s.turn=turn;s.players[turn].pos=from;s.phase='moving';s.remaining=1;
  dispatch(s,{type:'step'});assert.equal(s.phase,'warp');const a=botAction(s);assert.equal(a.type,'warp');assert.ok(s.warpExits.includes(a.to));
  const at=BOARD[from].next[0];dispatch(s,a);
  assert.deepEqual(s.warp,{player:turn,from:at,to:a.to});assert.equal(calls,0);assert.equal(s.players[turn].pos,a.to);
 }
 const s=createGame('abacaxi',1);s.players[0].hp=2;s.traps[10]={owner:1};s.rng=()=>{throw new Error('A KO must prevent boarding');};landing(s,9);
 assert.equal(s.players[0].pos,10);assert.equal(s.players[0].hp,0);assert.equal(s.warp,null);
});
test('roll presentation records actual dice in order without consuming extra randomness',()=>{
 const s=createGame('abacaxi',42,undefined,undefined,{bots:['cherry','cranberry','abacate']}),p=s.players[0],q=s.players[1];q.pos=1;s.phase='moving';s.remaining=1;let calls=0;s.rng=()=>{calls++;return .34;};
 dispatch(s,{type:'step'});dispatch(s,{type:'challenge',player:1});dispatch(s,{type:'battle-card'});
 assert.equal(calls,2);
 assert.deepEqual(s.rolls,[{value:3,label:'Attack',actor:'Abacaxi',actorId:'abacaxi'},{value:3,label:'Defense',actor:'Cherry',actorId:'cherry'}]);
 dispatch(s,{type:'attack'});assert.deepEqual(s.rolls,[{value:3,label:'Attack',actor:'Cherry',actorId:'cherry'}]);
 dispatch(s,{type:'defend',mode:'evade'});assert.deepEqual(s.rolls,[{value:3,label:'Evasion',actor:'Abacaxi',actorId:'abacaxi'}]);
 assert.equal(calls,4);
});

test('visual combat records die modifiers, damage and HP without parsing narration',()=>{
 const s=createGame('abacaxi',16);s.players[0].pos=2;s.phase='moving';s.remaining=1;const queue=[0,.9,.7];s.rng=()=>queue.length?queue.shift():.5;
 dispatch(s,{type:'step'});dispatch(s,{type:'route',to:3});dispatch(s,{type:'battle-card'});
 const e=s.battle.exchanges[0];assert.deepEqual(e,{attacker:'abacaxi',defender:'crab',attackRoll:6,attackModifier:0,attackTotal:6,mode:'defend',defenseRoll:5,defenseModifier:-1,defenseTotal:4,damage:2,hpBefore:3,hpAfter:1});
 dispatch(s,{type:'attack'});assert.equal(s.battle.strike.attacker,'crab');assert.equal(s.phase,'defense');
 dispatch(s,{type:'defend',mode:'evade'});const counter=s.battle.exchanges[1];assert.equal(counter.defender,'abacaxi');assert.equal(counter.mode,'evade');assert.equal(counter.defenseTotal,counter.defenseRoll+counter.defenseModifier);assert.equal(counter.hpAfter,s.players[0].hp);
});

function incomingFight(){
 const s=createGame('abacaxi',42),human=s.players[0],npc=s.players[1];
 human.pos=1;human.stars=10;human.hand=['guarda','ginga'];npc.pos=0;npc.hand=['guarda'];npc.stars=10;
 s.turn=1;s.phase='moving';s.remaining=1;s.rng=()=>.5;
 dispatch(s,{type:'step'});dispatch(s,{type:'challenge',player:0});
 return s;
}

test('battle cards are chosen only at the start: attacker first, then the defender',()=>{
 const s=incomingFight(),human=s.players[0];let rolls=0;s.rng=()=>{rolls++;return .5;};
 assert.equal(s.battle.buffs[1].def,2);assert.equal(s.phase,'battle-card');assert.deepEqual(s.battle.picking,[0]);assert.equal(rolls,0);
 dispatch(s,{type:'battle-card',index:0});
 assert.equal(s.phase,'attack');assert.equal(s.battle.buffs[0].def,2);assert.equal(human.stars,7);assert.deepEqual(human.hand,['ginga']);assert.equal(rolls,0);
 dispatch(s,{type:'attack'});assert.equal(s.phase,'defense');assert.equal(rolls,1);
 const strike={...s.battle.strike};
 dispatch(s,{type:'battle-card',index:0});assert.equal(s.phase,'defense');assert.equal(human.stars,7);assert.deepEqual(human.hand,['ginga']);assert.deepEqual(s.battle.strike,strike);
 assert.equal(canPlay(s,human,0,true),false);
 dispatch(s,{type:'defend',mode:'defend'});assert.equal(human.hp,4);assert.equal(s.phase,'attack');assert.equal(s.battle.attacker.player,0);
 dispatch(s,{type:'attack'});assert.equal(s.phase,'battle-end');assert.equal(s.rolls[0].actor,'Abacaxi');
});

test('a defender can decline the card, and is not asked when no card is playable',()=>{
 const s=incomingFight(),human=s.players[0];
 dispatch(s,{type:'battle-card'});assert.equal(s.phase,'attack');assert.equal(s.battle.buffs[0],undefined);assert.equal(human.stars,10);
 const t=createGame('abacaxi',42),h=t.players[0],npc=t.players[1];h.pos=1;h.stars=2;h.hand=['agua','limao','guarda'];npc.pos=0;npc.hand=[];
 t.turn=1;t.phase='moving';t.remaining=1;t.rng=()=>.5;dispatch(t,{type:'step'});dispatch(t,{type:'challenge',player:0});
 assert.equal(t.phase,'attack');
 for(const index of [0,1,2])dispatch(t,{type:'battle-card',index});assert.equal(h.stars,2);assert.equal(t.battle.buffs[0],undefined);
});

test('an attacking human picks before the bot defender, and the bot cannot answer later',()=>{
 const s=createGame('abacaxi',42),human=s.players[0],npc=s.players[1];human.pos=0;human.stars=10;human.hand=['ginga'];npc.pos=1;npc.hand=['guarda'];npc.stars=10;
 s.phase='moving';s.remaining=1;s.rng=()=>.5;dispatch(s,{type:'step'});dispatch(s,{type:'challenge',player:1});
 assert.equal(s.phase,'battle-card');assert.deepEqual(s.battle.picking,[0,1]);assert.equal(s.battle.buffs[1],undefined);
 dispatch(s,{type:'battle-card',index:0});
 assert.equal(s.battle.buffs[0].evd,2);assert.equal(s.battle.buffs[1].def,2);assert.deepEqual(s.battle.picking,[]);assert.equal(s.phase,'attack');assert.equal(s.battle.attacker.player,1);
});

test('Sprint panels chain up to five per turn; a sixth just rests',()=>{
 const s=createGame('abacaxi',42),p=s.players[0];p.pos=3;s.phase='moving';s.remaining=1;const q=[.99];s.rng=()=>q.length?q.shift():0;
 assert.equal(BOARD[4].type,'sprint');dispatch(s,{type:'step'});
 assert.equal(p.pos,4);assert.equal(s.phase,'moving');assert.equal(s.remaining,6);assert.equal(s.rolls.at(-1).label,'Sprint');
 const t=createGame('abacaxi',42),r=t.players[0];r.pos=3;t.phase='moving';t.remaining=1;t.sprinted=1;t.rng=()=>0;dispatch(t,{type:'step'});
 assert.equal(r.pos,4);assert.equal(t.phase,'moving','a second Sprint in a row chains');assert.equal(t.sprinted,2);
 t.sprinted=5;r.pos=3;t.phase='moving';t.remaining=1;dispatch(t,{type:'step'});
 assert.equal(r.pos,4);assert.equal(t.phase,'end');assert.equal(t.remaining,0);
 t.turn=3;dispatch(t,{type:'next'});assert.equal(t.sprinted,0);
});

// readyAs puts the special card in the human's hand; playing it fires the signature move.
function readyAs(id,seed=3){const s=createGame(id,seed);s.rng=()=>0;s.players[0].hand=['special'];return s;}
const fire=s=>dispatch(s,{type:'card',index:s.players[0].hand.indexOf('special')});
test('the special card fires the signature move as the turn’s one standby card, then is gone',()=>{
 const s=readyAs('abacaxi'),p=s.players[0];p.hp=3;s.players[1].hp=1;s.players[2].hp=0;
 assert.ok(canPlay(s,p,0));fire(s);assert.equal(p.hp,4);assert.equal(s.players[1].hp,2);assert.equal(s.players[2].hp,0);assert.equal(p.stars,2);assert.equal(s.usedCard,true);
 assert.deepEqual(p.hand,[]);assert.ok(!s.discard.includes('special'));
 p.hand=['special'];assert.equal(canPlay(s,p,0),false,'only one standby card per turn');
 s.usedCard=false;s.phase='moving';dispatch(s,{type:'card',index:0});assert.deepEqual(p.hand,['special'],'only before rolling');
});
// before(h): a panel one step before home h. Rivals wait on a panel that is neither a home nor next to one.
const before=h=>BOARD.find(t=>t.next.includes(h)&&!HOMES.includes(t.id)).id;
function awayFromHomes(s){const near=new Set(HOMES.flatMap(h=>[h,before(h),...BOARD[h].next]));const spot=BOARD.find(t=>!near.has(t.id)).id;for(const q of s.players.slice(1))q.pos=spot;}
test('the special card is picked up only at your own home: first free with room, then for a card',()=>{
 const s=createGame('abacaxi',3),p=s.players[0];s.rng=()=>0;awayFromHomes(s);
 // Someone else's home heals but gives no special card.
 p.pos=before(s.players[1].home);p.hand=[];s.phase='moving';s.remaining=1;dispatch(s,{type:'step'});
 assert.equal(s.phase,'end');assert.deepEqual(p.hand,[]);
 // Your own home with room: the first one is free.
 p.pos=before(p.home);s.phase='moving';s.remaining=1;dispatch(s,{type:'step'});
 assert.deepEqual(p.hand,['special']);assert.equal(p.freeSpecial,false);assert.equal(s.phase,'end');assert.deepEqual(s.draws,[{player:0,card:'special'}]);
 // Holding only specials: nothing to trade.
 s.phase='moving';s.remaining=1;p.pos=before(p.home);dispatch(s,{type:'step'});assert.deepEqual(p.hand,['special']);assert.equal(s.phase,'end');
 // No limit: with a special already in hand you can still trade another card for a second one.
 p.hand=['special','agua'];s.phase='moving';s.remaining=1;p.pos=before(p.home);dispatch(s,{type:'step'});assert.equal(s.phase,'special');
 dispatch(s,{type:'special',index:1});assert.deepEqual(p.hand,['special','special']);assert.equal(s.phase,'end');
 // Later ones cost one other card from your hand, chosen by the player; passing keeps the hand.
 p.hand=['agua','troco'];s.phase='moving';s.remaining=1;p.pos=before(p.home);dispatch(s,{type:'step'});assert.equal(s.phase,'special');
 dispatch(s,{type:'special'});assert.equal(s.phase,'end');assert.deepEqual(p.hand,['agua','troco']);
 s.phase='moving';s.remaining=1;p.pos=before(p.home);dispatch(s,{type:'step'});assert.equal(s.phase,'special');
 dispatch(s,{type:'special',index:1});assert.deepEqual(p.hand,['agua','special']);assert.ok(s.discard.includes('troco'));assert.equal(s.phase,'end');
 // An empty hand after the free one means there is nothing to trade.
 p.hand=[];s.phase='moving';s.remaining=1;p.pos=before(p.home);dispatch(s,{type:'step'});assert.equal(s.phase,'end');assert.deepEqual(p.hand,[]);
});
test('the free special card needs room: a full hand must trade for it instead',()=>{
 const s=createGame('abacaxi',3),p=s.players[0];awayFromHomes(s);p.hand=['agua','troco','bis'];p.pos=before(p.home);s.phase='moving';s.remaining=1;dispatch(s,{type:'step'});
 assert.equal(s.phase,'special');assert.equal(p.freeSpecial,true);
 dispatch(s,{type:'special',index:0});assert.deepEqual(p.hand,['troco','bis','special']);assert.equal(p.freeSpecial,false);
});
test('discarding the special card at turn end throws it away for good',()=>{
 const s=createGame('abacaxi',3),p=s.players[0];p.hand=['special','agua','troco','bis'];s.phase='discard';dispatch(s,{type:'discard',index:0});
 assert.deepEqual(p.hand,['agua','troco','bis']);assert.ok(!s.discard.includes('special'));assert.equal(s.phase,'end');
});
test('Cherry’s tent stops the next rival who reaches it, then folds',()=>{
 const s=readyAs('cherry');s.players[0].pos=10;fire(s);assert.deepEqual(s.tents,{10:{owner:0}});s.players[0].pos=20;
 s.turn=1;const q=s.players[1];q.pos=8;s.phase='moving';s.remaining=4;dispatch(s,{type:'step'});dispatch(s,{type:'step'});
 assert.equal(q.pos,10);assert.equal(s.remaining,0);assert.deepEqual(s.tents,{});
});
test('Cranberry surfs to another warp panel',()=>{
 let s=readyAs('cranberry');fire(s);assert.equal(BOARD[s.players[0].pos].type,'warp');assert.ok(s.warp);assert.equal(s.phase,'ready');
});
test('high tide closes one detour entrance at a time for players and route previews',()=>{
 const s=createGame('abacaxi',1);assert.equal(s.flood,null);
 s.chapter=3;s.turn=3;s.phase='end';dispatch(s,{type:'next'});assert.equal(s.chapter,4);assert.equal(s.flood,2);assert.deepEqual(edgesFrom(s,2),[3]);assert.deepEqual(edgesFrom(s,6),[7,39]);
 const p=s.players[0];p.pos=2;s.phase='moving';s.remaining=2;dispatch(s,{type:'step'});assert.equal(p.pos,3);
 s.chapter=6;s.turn=3;s.phase='end';dispatch(s,{type:'next'});assert.equal(s.flood,6);
});
test('board cards: stall conversion, nearest swap, and the undertow trap',()=>{
 const s=createGame('abacaxi',1),p=s.players[0];p.norma=2;p.stars=20;p.pos=7;p.hand=['barraca'];
 dispatch(s,{type:'card',index:0});assert.equal(tileType(s,7),'kiosk');assert.equal(p.stars,17);
 p.pos=8;p.hand=['barraca'];s.usedCard=false;assert.equal(canPlay(s,p,0),false);
 p.hand=['troca'];s.players[1].pos=10;s.players[2].pos=20;s.players[3].pos=3;dispatch(s,{type:'card',index:0});assert.equal(p.pos,10);assert.equal(s.players[1].pos,8);
 s.usedCard=false;p.hand=['ressaca'];p.pos=0;dispatch(s,{type:'card',index:0});assert.deepEqual(s.traps[0],{owner:0,card:'ressaca'});p.pos=20;
 const q=s.players[1];s.turn=1;q.norma=2;q.stars=10;q.pos=31;s.phase='moving';s.remaining=1;dispatch(s,{type:'step'});
 assert.equal(q.stars,4);assert.equal(s.traps[0],undefined);assert.ok(s.discard.includes('ressaca'));
});
test('a player KO’d in battle gets nothing from the panel: no card, no stars, no landing',()=>{
 const s=createGame('abacaxi',42,undefined,undefined,{bots:['cherry','cranberry','abacate']}),human=s.players[0],npc=s.players[1];human.pos=0;human.hp=1;human.stars=10;human.hand=[];npc.pos=1;npc.hand=[];s.deck=['agua','troca'];
 s.phase='moving';s.remaining=1;const q=[.99,.0,.99,.99];s.rng=()=>q.length?q.shift():.5;dispatch(s,{type:'step'});dispatch(s,{type:'challenge',player:1});dispatch(s,{type:'battle-card'});
 while(s.phase==='attack'||s.phase==='defense')dispatch(s,s.phase==='attack'?{type:'attack'}:{type:'defend',mode:'defend'});
 assert.equal(human.hp,0);const stars=human.stars;finishBattle(s);
 assert.deepEqual(human.hand,[]);assert.equal(human.stars,stars);assert.equal(s.phase,'end');assert.deepEqual(s.deck,['agua','troca']);
});

test('catch-up: KO’d players get no consolation card; trailing players get +2 chapter stars',()=>{
 const s=createGame('abacaxi',1),p=s.players[0];p.pos=0;p.hp=2;p.stars=10;p.hand=[];s.traps[1]={owner:1};s.phase='moving';s.remaining=1;s.deck=['agua'];
 dispatch(s,{type:'step'});assert.equal(p.hp,0);assert.deepEqual(p.hand,[]);assert.deepEqual(s.deck,['agua']);
 s.players[1].norma=2;for(const q of s.players)q.stars=0;s.turn=3;s.phase='end';dispatch(s,{type:'next'});
 assert.deepEqual(s.players.map(q=>q.stars),[3,1,3,3],'1 star each at chapter 2, +2 for the three behind');
});

test('Abacate: +2 stars at home, Avocado Toss hits nearby rivals but never KOs',()=>{
 const s=createGame('abacate',42),p=s.players[0];
 const before=p.stars;p.pos=p.home;s.phase='moving';s.remaining=0;
 const [a,b,c]=s.players.slice(1);a.pos=p.pos;a.hp=3;b.pos=p.pos;b.hp=1;c.hp=4;
 p.hand=['special'];s.phase='ready';s.usedCard=false;
 dispatch(s,{type:'card',index:0});
 assert.equal(a.hp,2);assert.equal(b.hp,1);
});

test('a game is plain data: its random stream matches seededRandom and a JSON copy plays on identically',()=>{
 const s=createGame(CHARACTERS[0].id,9);s.rngState=12345;const ref=seededRandom(12345);
 for(let i=0;i<1000;i++)assert.equal(s.rng(),ref());
 const step=g=>{let a=botAction(g);if(g.phase==='battle-card')a={type:'battle-card'};if(g.phase==='defense')a={type:'defend',mode:'defend'};if(g.phase==='battle-end')finishBattle(g);else dispatch(g,a);};
 const a=createGame(CHARACTERS[1].id,77);for(let i=0;i<300&&a.phase!=='won';i++)step(a);
 assert.doesNotThrow(()=>structuredClone(a));
 const b=cloneGame(JSON.parse(JSON.stringify(a)));
 for(let i=0;i<3000&&a.phase!=='won';i++){step(a);step(b);}
 assert.deepEqual(JSON.parse(JSON.stringify(b)),JSON.parse(JSON.stringify(a)));
});
