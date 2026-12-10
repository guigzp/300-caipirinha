import test from 'node:test';
import assert from 'node:assert/strict';
import './fixture-map.mjs';
import { figure, portrait, spriteFor, POSES } from '../src/art.js';
import { spriteSet } from '../src/data.js';
import { createGame } from '../src/engine.js';
import { combatOverlay } from '../src/combat.js';

const hero={id:'x',name:'X',color:'#abcdef',sprites:{idle:'i.png',hit:'h.png',ko:'k.png'}};
const href=svg=>svg.match(/<image href="([^"]+)"/)?.[1];

test('action sprites: each pose uses its own picture, falling back to idle',()=>{
 assert.deepEqual(POSES,['idle','rolled','hit','evaded','attack','ko']);
 assert.equal(href(figure(hero,{pose:'hit'})),'h.png');
 assert.equal(href(figure(hero,{pose:'ko'})),'k.png');
 assert.equal(href(figure(hero,{pose:'attack'})),'i.png');
 assert.equal(href(figure(hero)),'i.png');
 assert.equal(href(portrait(hero)),'i.png');
 assert.equal(spriteFor(hero,'evaded'),'i.png');
 assert.match(figure(hero,{pose:'rolled'}),/pose-rolled/);
 assert.deepEqual(spriteSet('cherry',['idle','ko']),{idle:'src/img/characters/cherry/cherry_idle.png',ko:'src/img/characters/cherry/cherry_ko.png'});
});

test('sprites face left by default; flip mirrors them to face right',()=>{
 assert.doesNotMatch(figure(hero),/scale\(-1 1\)|is-flipped/);
 const flipped=figure(hero,{pose:'hit',flip:true});
 assert.match(flipped,/is-flipped/);assert.match(flipped,/<image href="h\.png"[^>]*transform="translate\(94 0\) scale\(-1 1\)"/);
});

test('in battle the left fighter is flipped to face right; the right fighter keeps facing left',()=>{
 const s=createGame('abacaxi',3),[a,b]=s.players;
 s.phase='battle-end';s.battle={first:a,second:b,attacker:a,defender:b,round:1,buffs:{},exchanges:[],strike:null};
 const html=combatOverlay(s,()=>false);
 const left=html.match(/side-left[\s\S]*?<svg class="figure[^"]*"/)[0],right=html.match(/side-right[\s\S]*?<svg class="figure[^"]*"/)[0];
 assert.match(left,/is-flipped/);assert.doesNotMatch(right,/is-flipped/);
});

test('battle fighters show attack on the striker and hit, evaded or KO on the target',()=>{
 const s=createGame('abacaxi',3),[a,b]=s.players;
 const all=Object.fromEntries(POSES.map(p=>[p,p+'.png']));
 for(const p of [a,b])p.sprites=all;
 s.phase='battle-end';s.battle={first:a,second:b,attacker:a,defender:b,round:1,buffs:{},exchanges:[{attacker:a.id,defender:b.id,damage:2,mode:'defend',attackRoll:4,attackModifier:0,attackTotal:4,defenseRoll:1,defenseModifier:0,defenseTotal:1}],strike:{attacker:a.id,attackRoll:4,attackModifier:0,attackTotal:4}};
 const poses=()=>[...combatOverlay(s,()=>false).matchAll(/<image href="([a-z]+)\.png"/g)].map(m=>m[1]);
 assert.deepEqual(poses(),['attack','hit']);
 s.battle.exchanges[0].damage=0;assert.deepEqual(poses(),['attack','evaded']);
 b.hp=0;assert.deepEqual(poses(),['attack','ko']);
 const rolling={rolls:[{label:'Defense',actor:b.name}],index:0,stage:'tumbling',next:s};b.hp=3;s.battle.exchanges=[];
 assert.deepEqual([...combatOverlay(s,()=>false,rolling).matchAll(/<image href="([a-z]+)\.png"/g)].map(m=>m[1]),['idle','rolled']);
});
