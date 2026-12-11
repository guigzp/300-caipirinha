// The boss: it appears the turn after someone first reaches level 4,
// turns every Encounter panel into a Boss panel, keeps its damage, and pays 3 wins plus its stars when beaten.
import test from 'node:test';
import assert from 'node:assert/strict';
import './fixture-map.mjs';
import './fixture-enemies.mjs';
import { createGame, dispatch, finishBattle, tileType, botAction, bounty } from '../src/engine.js';
import { BOSSES, BOSS_RULES, PANEL } from '../src/data.js';
const BOSS=BOSSES.kingfin;

// Abacaxi, at level 3 with her goal done, walks home (panel 0) from panel 31 and levels up to 4.
const levelUpTo4=s=>{const p=s.players[0];p.norma=3;p.order={type:'stars',need:1,base:{wins:0}};p.stars=50;p.pos=31;s.phase='moving';s.remaining=1;dispatch(s,{type:'step'});};
const toBoss=(s,queue)=>{s.players[0].pos=2;s.phase='moving';s.remaining=1;s.rng=()=>queue.length?queue.shift():.5;dispatch(s,{type:'step'});dispatch(s,{type:'route',to:3});};
const endTurn=s=>{while(s.phase!=='end'&&s.phase!=='ready'){const a=botAction(s);if(!a)break;dispatch(s,a);}if(s.phase==='end')dispatch(s,{type:'next'});};

test('a boss with its own panel and tougher stats than the wild creatures',()=>{
 assert.equal(BOSS.name,'Kingfin');assert.ok(BOSS.hp>=7&&BOSS.atk>=2);assert.equal(BOSS_RULES.wins,3);assert.equal(createGame('abacaxi',3).enemies.boss,'kingfin');
 assert.ok(PANEL.boss.name==='Boss');
 const s=createGame('abacaxi',3);assert.equal(s.boss,null);assert.equal(tileType(s,3),'encounter');
});

test('the boss arrives the turn after someone first reaches level 4, and Encounters become Boss panels',()=>{
 const s=createGame('abacaxi',3);levelUpTo4(s);
 assert.equal(s.phase,'norma');assert.equal(s.players[0].norma,4);
 assert.equal(s.boss,null,'not yet: it comes at the start of the next turn');assert.ok(s.bossPending);
 dispatch(s,{type:'norma',pick:0});endTurn(s);
 assert.ok(s.boss);assert.equal(s.boss.hp,BOSS.hp);assert.equal(s.feedback.title,'Boss Encounter!');
 for(const id of [3,14,19,29])assert.equal(tileType(s,id),'boss');
 assert.equal(tileType(s,1),'bonus');
});

test('landing on a Boss panel fights the boss, and it keeps its damage',()=>{
 const s=createGame('abacaxi',3);s.bossPending=true;s.phase='end';dispatch(s,{type:'next'});
 s.turn=0;s.boss.hp=5;s.phase='ready';
 toBoss(s,[]);
 assert.equal(s.battle.defender,s.boss);assert.match(JSON.stringify(s.log),new RegExp(`still hurt: 5/${BOSS.hp} HP`));
});

test('beating the boss pays 3 wins and all its stars, and the panels turn back into Encounters for good',()=>{
 const s=createGame('abacaxi',3),p=s.players[0];s.bossPending=true;s.phase='end';dispatch(s,{type:'next'});
 s.turn=0;s.boss.hp=1;s.boss.stars=17;const stars=p.stars,wins=p.wins;
 toBoss(s,[.99,0]);dispatch(s,{type:'battle-card'});
 assert.equal(s.boss.hp,0);assert.equal(p.wins,wins+3);assert.equal(p.stars,stars+100+17,'100-star bounty for the first boss, plus the 17 it took');
 finishBattle(s);
 assert.equal(s.boss,null);assert.ok(s.bossDone);assert.equal(tileType(s,3),'encounter');
 // Another player reaching level 4 later does not bring it back.
 const q=s.players[1];q.norma=3;q.order={type:'stars',need:1,base:{wins:0}};q.stars=50;s.turn=1;q.pos=7;s.phase='moving';s.remaining=1;dispatch(s,{type:'step'});
 assert.equal(q.norma,4);assert.ok(!s.bossPending,'reaching level 4 again does not summon it early; only the 10-chapter timer does');
});

test('the boss pockets the stars of a player it KOs',()=>{
 const s=createGame('abacaxi',3),p=s.players[0];s.bossPending=true;s.phase='end';dispatch(s,{type:'next'});
 s.turn=0;p.hp=1;p.stars=20;
 toBoss(s,[0,.99,.99,0]);dispatch(s,{type:'battle-card'});
 assert.ok(s.boss.hp>0);
 dispatch(s,{type:'attack'});dispatch(s,{type:'defend',mode:'defend'});
 assert.equal(p.hp,0);assert.equal(s.boss.stars,10);
 finishBattle(s);assert.equal(s.boss.stars,10);
});

test('bounties are flat: 100 stars per boss and 10 per wild creature, however many were beaten',()=>{
 const s=createGame('abacaxi',3);s.defeated={wild:4,boss:0};
 assert.equal(bounty(s,'boss'),100);assert.equal(bounty(s,'wild'),10);
 s.defeated={wild:20,boss:2};assert.equal(bounty(s,'boss'),100);assert.equal(bounty(s,'wild'),10);
});

test('a fresh boss returns 10 chapters after each defeat, and pays the same flat 100',()=>{
 const s=createGame('abacaxi',3),p=s.players[0];s.bossPending=true;s.phase='end';dispatch(s,{type:'next'});
 s.turn=0;s.boss.hp=1;s.boss.stars=0;const start=s.chapter;
 toBoss(s,[.99,0]);dispatch(s,{type:'battle-card'});finishBattle(s);
 assert.equal(s.boss,null);assert.equal(s.bossReturn,start+10);
 // Skip ahead chapter by chapter: still away at chapter start+9, back at start+10.
 const toChapter=c=>{while(s.chapter<c){s.turn=3;s.phase='end';dispatch(s,{type:'next'});}};
 toChapter(start+9);assert.equal(s.boss,null);
 toChapter(start+10);assert.ok(s.boss);assert.equal(s.boss.hp,BOSS.hp);assert.equal(tileType(s,3),'boss');assert.equal(s.bossReturn,null);
 assert.equal(bounty(s,'boss'),100,'the second boss pays 100 too');
 s.turn=0;s.boss.hp=1;const before=p.stars;s.rng=()=>.5;toBoss(s,[.99,0]);dispatch(s,{type:'battle-card'});
 assert.equal(p.stars-before,100);
});
