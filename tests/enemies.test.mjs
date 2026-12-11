// The real enemy roster, src/enemies.json: every enemy loads with its sprites, and each match draws its line-up from it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES, WILD, WILD_IDS, BOSSES, BOSS_IDS, WILD_PER_GAME, CHARACTERS } from '../src/data.js';
import BESTIARY from '../src/enemies.json' with { type: 'json' };
import { createGame, pickEnemies, matchEnemies } from '../src/engine.js';

test('enemies.json: chicken, ball and seagull are the wild creatures, the rest are bosses',()=>{
 for(const e of ENEMIES)assert.equal(typeof e.isBoss,'boolean',e.id);
 assert.deepEqual([...WILD_IDS].sort(),['enemy_ball','enemy_chicken','enemy_seagull']);
 assert.deepEqual([...BOSS_IDS].sort(),['enemy_bpoppo','enemy_brobo','enemy_castle','enemy_golem','enemy_master']);
 for(const e of ENEMIES){assert.ok(e.name&&e.hp>0,e.id);assert.match(e.sprites.idle||'',new RegExp(`^src/img/characters/${BESTIARY.find(b=>b.id===e.id).sprites}/default/`),`${e.id} has sprites`);}
 for(const b of Object.values(BOSSES))assert.ok(b.hp>Math.max(...Object.values(WILD).map(w=>w.hp)),`${b.id} is tougher than any wild creature`);
});

test('enemy ids start with enemy_, are unique and never match a character id',()=>{
 const ids=BESTIARY.map(e=>e.id),chars=new Set(CHARACTERS.map(c=>c.id));
 assert.equal(new Set(ids).size,ids.length);
 for(const id of ids){assert.match(id,/^enemy_/);assert.ok(!chars.has(id),`${id} is also a character id`);}
});

test('each match draws 3 wild creatures and 1 boss from the whole roster, and keeps them',()=>{
 const bosses=new Set();
 for(let seed=1;seed<=60;seed++){const {wild,boss}=pickEnemies(seed);bosses.add(boss);
  assert.equal(wild.length,Math.min(WILD_PER_GAME,WILD_IDS.length));assert.equal(new Set(wild).size,wild.length);
  for(const id of wild)assert.ok(WILD[id]);assert.ok(BOSSES[boss]);
  if(seed<=5)assert.deepEqual(createGame(undefined,seed).enemies,{wild,boss},'the game keeps the picks');}
 assert.equal(bosses.size,BOSS_IDS.length,'every boss can be drawn');
});

test('matchEnemies lists the wild creatures and boss with their sprites, for preloading',()=>{
 const s=createGame(undefined,9),list=matchEnemies(s);
 assert.deepEqual(list.map(e=>e.id),[...s.enemies.wild,s.enemies.boss]);
 for(const e of list)assert.equal(Object.keys(e.sprites).length,6,`${e.id} has all six poses`);
});
