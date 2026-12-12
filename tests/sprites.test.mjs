import test from 'node:test';
import assert from 'node:assert/strict';
import './fixture-map.mjs';
import { figure, portrait, spriteFor, POSES } from '../src/art.js';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import COMPACT from '../src/sprites.json' with { type: 'json' };
import { expandSprites, compactSprites } from '../src/skins.js';
import { CHARACTERS, withSkin } from '../src/data.js';
import { scanSprites, scanPortraits } from '../scripts/sprites.mjs';
import PORTRAITS from '../src/portraits.json' with { type: 'json' };
import { cleanLobby, cycleLobby, pickLobby } from '../src/lobby.js';
import { createGame } from '../src/engine.js';
import { combatOverlay } from '../src/combat.js';

const hero={id:'x',name:'X',color:'#abcdef',sprites:{idle:'i.png',sad:'h.png',out:'k.png'}};
const href=svg=>svg.match(/<image href="([^"]+)"/)?.[1];

test('action sprites: each pose uses its own picture, falling back to idle',()=>{
 assert.deepEqual(POSES,['idle','action','sad','happy','attack','out']);
 assert.equal(href(figure(hero,{pose:'sad'})),'h.png');
 assert.equal(href(figure(hero,{pose:'out'})),'k.png');
 assert.equal(href(figure(hero,{pose:'attack'})),'i.png');
 assert.equal(href(figure(hero)),'i.png');
 assert.equal(href(portrait(hero)),'i.png');
 assert.equal(spriteFor(hero,'happy'),'i.png');
 assert.match(figure(hero,{pose:'action'}),/pose-action/);
});

test('sprites face left by default; flip mirrors them to face right',()=>{
 assert.doesNotMatch(figure(hero),/scale\(-1 1\)|is-flipped/);
 const flipped=figure(hero,{pose:'sad',flip:true});
 assert.match(flipped,/is-flipped/);assert.match(flipped,/<image href="h\.png"[^>]*transform="translate\(94 0\) scale\(-1 1\)"/);
});

test('in battle the left fighter is flipped to face right; the right fighter keeps facing left',()=>{
 const s=createGame('abacaxi',3),[a,b]=s.players;
 s.phase='battle-end';s.battle={first:a,second:b,attacker:a,defender:b,round:1,buffs:{},exchanges:[],strike:null};
 const html=combatOverlay(s,()=>false);
 const left=html.match(/side-left[\s\S]*?<svg class="figure[^"]*"/)[0],right=html.match(/side-right[\s\S]*?<svg class="figure[^"]*"/)[0];
 assert.match(left,/is-flipped/);assert.doesNotMatch(right,/is-flipped/);
});

test('battle fighters show attack on the striker and sad, happy or out on the target',()=>{
 const s=createGame('abacaxi',3),[a,b]=s.players;
 const all=Object.fromEntries(POSES.map(p=>[p,p+'.png']));
 for(const p of [a,b])p.sprites=all;
 s.phase='battle-end';s.battle={first:a,second:b,attacker:a,defender:b,round:1,buffs:{},exchanges:[{attacker:a.id,defender:b.id,damage:2,mode:'defend',attackRoll:4,attackModifier:0,attackTotal:4,defenseRoll:1,defenseModifier:0,defenseTotal:1}],strike:{attacker:a.id,attackRoll:4,attackModifier:0,attackTotal:4}};
 const poses=()=>[...combatOverlay(s,()=>false).matchAll(/<image href="([a-z]+)\.png"/g)].map(m=>m[1]);
 assert.deepEqual(poses(),['attack','sad']);
 s.battle.exchanges[0].damage=0;assert.deepEqual(poses(),['attack','happy']);
 b.hp=0;assert.deepEqual(poses(),['attack','out']);
 // Fighters are told apart by id, so a character facing an enemy of the same name doesn't pose along with it.
 a.name=b.name;const rolling={rolls:[{label:'Defense',actor:b.name,actorId:b.id}],index:0,stage:'tumbling',next:s};b.hp=3;s.battle.exchanges=[];
 assert.deepEqual([...combatOverlay(s,()=>false,rolling).matchAll(/<image href="([a-z]+)\.png"/g)].map(m=>m[1]),['idle','action']);
});

test('src/sprites.json matches the character folders (run npm run sprites if this fails)',()=>{
 const scanned=scanSprites();
 assert.deepEqual(compactSprites(scanned),COMPACT);
 assert.deepEqual(expandSprites(COMPACT),scanned,'the compact manifest expands back to the scanned paths');
 for(const c of CHARACTERS){assert.equal(c.skins[0].id,'default',`${c.id}: default skin first`);assert.equal(c.sprites,c.skins[0].sprites);}
});

test('src/portraits.json matches the portraits folders, and every character has two portrait paths',()=>{
 assert.deepEqual(scanPortraits(),PORTRAITS,'run npm run sprites');
 for(const c of CHARACTERS){assert.equal(c.portraits.length,2,`${c.id}: no portraits`);if(PORTRAITS[c.id]===1)assert.equal(c.portraits[0],c.portraits[1]);}
});

test('folder rule: default/recolor/alternative skins, poses by _00…_05, other folders skipped',()=>{
 const root=mkdtempSync(join(tmpdir(),'sprites-')),dir=join(root,'src/img/characters/fig');
 const skin=(name,codes,prefix='fig_00_00')=>{mkdirSync(join(dir,name),{recursive:true});for(const n of codes)writeFileSync(join(dir,name,`${prefix}_${n}.png`),'');};
 try{
  skin('default',['00','01','02','03','04','05']);skin('recolor_02',['00','04']);skin('recolor_10',['00']);skin('alternative_01',['00']);skin('alternative_01_recolor_01',['00'],'fig_01_01');skin('extras',['hyper']);
  const [fig]=Object.values(scanSprites(root));
  assert.deepEqual(fig.map(k=>k.name),['Default','Recolor 2','Recolor 10','Alternative 1','Alternative 1 · Recolor 1']);
  assert.deepEqual(fig[0].poses,Object.fromEntries(['idle','attack','sad','happy','out','action'].map((p,i)=>[p,`src/img/characters/fig/default/fig_00_00_0${i}.png`])));
  assert.deepEqual(Object.keys(fig[1].poses),['idle','out']);
 }finally{rmSync(root,{recursive:true,force:true});}
});

test('skins: picked in the lobby after the character, reset on a new character, worn in the match',()=>{
 const two=[{id:'default',name:'Default',sprites:{idle:'a.png'}},{id:'recolor_01',name:'Recolor 1',sprites:{idle:'b.png'}}];
 const c=CHARACTERS[0],saved=c.skins;c.skins=two;
 try{
  let l=cleanLobby({character:c.id,skin:'nope'});assert.equal(l.skin,'default');
  l=cycleLobby(l,'skin',1);assert.equal(l.skin,'recolor_01');l=cycleLobby(l,'skin',1);assert.equal(l.skin,'default');
  l=cycleLobby(l,'skin',-1);assert.equal(cleanLobby(l).skin,'recolor_01');
  assert.equal(pickLobby(l,'you',c.id).skin,'recolor_01','re-picking the same character keeps the skin');
  assert.equal(pickLobby(l,'you',CHARACTERS[1].id).skin,'default');
  assert.equal(withSkin(c,'recolor_01').sprites.idle,'b.png');assert.equal(withSkin(c,'nope'),c);
  const s=createGame(c.id,3,undefined,undefined,{skin:'recolor_01'});
  assert.equal(s.players[0].sprites.idle,'b.png');assert.equal(s.players[0].skin,'recolor_01');assert.ok(!('skins' in s.players[0]));
 }finally{c.skins=saved;}
});
