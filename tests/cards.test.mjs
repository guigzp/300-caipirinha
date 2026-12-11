// Deck building and the twenty v0.63 cards.
import test from 'node:test';
import assert from 'node:assert/strict';
import './fixture-map.mjs';
import './fixture-enemies.mjs';
import { createGame, dispatch, canPlay, finishBattle, DECK_SIZE, tileType as tileTypeOf } from '../src/engine.js';
import { CARDS, DECK_CARDS, DECK_LIMIT, STARTER_DECK, validDeck, randomDeck, maxCopies } from '../src/data.js';

const ready=(seed=7)=>{const s=createGame('abacaxi',seed),p=s.players[0];s.phase='ready';s.usedCard=false;p.stars=50;p.norma=3;p.hp=p.maxHp;return [s,p];};
const playOne=(s,p,id)=>{p.hand=[id];s.usedCard=false;s.phase='ready';assert.ok(canPlay(s,p,0),`${id} should be playable`);dispatch(s,{type:'card',index:0});};

test('there are 31 deck cards plus the Golden Shell, each with sane fields',()=>{
 assert.equal(DECK_CARDS.length,31);assert.ok(!DECK_CARDS.includes('shell'));
 for(const [id,c] of Object.entries(CARDS)){assert.ok(['boost','battle','trap','hyper','special'].includes(c.type),id);assert.ok(c.cost>=0&&c.level>=1&&c.name&&c.text,id);if(c.type==='battle')assert.ok(c.tag,id);}
});

test('deck rules: exactly 10 cards, copy limits, random decks are legal',()=>{
 assert.ok(validDeck(STARTER_DECK));
 assert.ok(!validDeck(STARTER_DECK.slice(0,9)));
 assert.ok(!validDeck(['agua','agua','agua','agua',...STARTER_DECK.slice(1,7)]));
 assert.ok(!validDeck(['dose','dose',...STARTER_DECK.slice(0,8)]));
 assert.ok(!validDeck(['shell',...STARTER_DECK.slice(0,9)]));
 assert.equal(maxCopies('dose'),1);assert.equal(maxCopies('agua'),3);
 let n=1;const rng=()=>((n=n*16807%2147483647)/2147483647);
 for(let i=0;i<200;i++)assert.ok(validDeck(randomDeck(rng)));
});

test('the center deck is four decks plus one Golden Shell each; everyone starts with no cards',()=>{
 const deck=['fogueira','fogueira','fogueira','chuva','dose','medusa','medusa','siri','siri','siri'];
 const s=createGame('cranberry',3,undefined,deck);
 assert.deepEqual(s.decks[0],deck);
 for(const d of s.decks)assert.ok(validDeck(d));
 for(const p of s.players)assert.equal(p.hand.length,0);
 const all=[...s.deck];
 // Draws take the top card of the shared deck, in order.
 const top=s.deck.at(-1),second=s.deck.at(-2);s.phase='kiosk';dispatch(s,{type:'kiosk',choice:'draw'});assert.deepEqual(s.players[0].hand,[top]);s.phase='kiosk';dispatch(s,{type:'kiosk',choice:'draw'});assert.deepEqual(s.players[0].hand,[top,second]);
 assert.equal(all.length,DECK_SIZE);assert.equal(DECK_SIZE,4*(DECK_LIMIT+1));
 assert.equal(all.filter(x=>x==='shell').length,4);
 assert.equal(all.filter(x=>x==='siri').length>=3,true);
 // An illegal deck falls back to the starter.
 assert.deepEqual(createGame('abacaxi',3,undefined,['agua']).decks[0],STARTER_DECK);
});

test('new boosts: SPF 50, Popsicle, Lucky Shell, Gossip',()=>{
 let [s,p]=ready();playOne(s,p,'protetor');assert.deepEqual(p.guard,{def:1,evd:1});
 [s,p]=ready();p.hp=1;const st=p.stars;playOne(s,p,'picole');assert.equal(p.hp,2);assert.equal(p.stars,st+2);
 [s,p]=ready();const before=p.stars;playOne(s,p,'concha');assert.equal(p.stars,before-1+2*s.rolls[0].value);
 [s,p]=ready();s.players[2].stars=40;s.players[1].stars=5;const mine=p.stars;playOne(s,p,'fofoca');assert.equal(s.players[2].stars,37);assert.equal(p.stars,mine-1+3);
});

test('movement boosts: Surfboard doubles, Flip-Flop keeps the higher die, Sea Urchin slows',()=>{
 let [s,p]=ready(11);playOne(s,p,'prancha');dispatch(s,{type:'roll'});assert.equal(s.remaining,s.rolls[0].value*2);assert.equal(p.double,false);
 for(const seed of [11,12,13,14,15,16]){[s,p]=ready(seed);playOne(s,p,'chinelo');dispatch(s,{type:'roll'});const r=s.rolls[0];assert.equal(r.dice.length,2,'both dice are recorded');assert.equal(r.value,Math.max(...r.dice));assert.equal(s.remaining,r.value);assert.equal(p.lucky,false);}
 [s,p]=ready(11);p.slow=2;dispatch(s,{type:'roll'});assert.equal(s.remaining,Math.max(1,s.rolls[0].value-2));assert.equal(p.slow,0);
});

test('Floatie re-triggers the current panel without rolling',()=>{
 const [s,p]=ready();
 p.pos=p.home;p.order={type:'stars',need:1,base:{wins:0}};const lvl=p.norma;playOne(s,p,'boia');
 assert.equal(p.norma,lvl+1,'landing on home again levels up');assert.equal(s.phase,'norma');
});

test('former event cards (now boosts): Bonfire draws for everyone, Gusty Wind clears traps and tents, Summer Storm never KOs',()=>{
 let [s,p]=ready();const sizes=s.players.map(q=>q.hand.length);playOne(s,p,'fogueira');
 assert.equal(p.hand.length,1);s.players.slice(1).forEach((q,i)=>assert.equal(q.hand.length,sizes[i+1]+1));
 [s,p]=ready();s.traps[3]={owner:1,card:'casca'};s.traps[5]={owner:2,card:'siri'};s.tents[9]={owner:1};const st=p.stars;playOne(s,p,'ventania');
 assert.deepEqual(s.traps,{});assert.deepEqual(s.tents,{});assert.equal(p.stars,st-2+6);assert.ok(s.discard.includes('siri'));
 [s,p]=ready();s.players[1].hp=1;s.players[2].hp=4;playOne(s,p,'chuva');assert.equal(s.players[1].hp,1);assert.equal(s.players[2].hp,3);assert.equal(p.hp,p.maxHp);
});

test('new traps: toll, seagull, urchin and hidden crab',()=>{
 const step=(s,victim,to)=>{s.turn=victim.player;victim.pos=to-1>=0?to-1:0;s.phase='moving';s.remaining=1;s.sprinted=5;s.panels[to]='neutral';dispatch(s,{type:'step'});};
 let [s,p]=ready();s.traps[1]={owner:0,card:'castelo'};const v=s.players[1];v.stars=10;v.norma=2;step(s,v,1);assert.equal(v.pos,1);assert.equal(v.stars,6);assert.equal(p.stars,54);
 [s,p]=ready();s.traps[1]={owner:0,card:'gaivota'};const g=s.players[1];g.hand=['agua'];step(s,g,1);assert.deepEqual(g.hand,[]);assert.ok(s.discard.includes('agua'));
 [s,p]=ready();s.traps[1]={owner:0,card:'ourico'};const u=s.players[1];u.hp=4;step(s,u,1);assert.equal(u.hp,3);assert.equal(u.slow,2);
 [s,p]=ready();s.traps[1]={owner:0,card:'siri'};const c=s.players[1];c.hp=5;step(s,c,1);assert.ok(s.battle,'a crab battle starts');assert.equal(s.battle.defender.id,'crab');
});

test('battle cards apply their effects and show as played',()=>{
 const [s,p]=ready();const rival=s.players[1];rival.pos=p.pos;rival.hp=4;rival.hand=[];
 p.hand=['medusa'];s.phase='challenge';s.challengers=[1];s.turn=0;dispatch(s,{type:'challenge',player:1});
 assert.equal(s.phase,'battle-card');dispatch(s,{type:'battle-card',index:0});
 assert.ok(s.log.some(l=>l.text.includes('gets stung')));assert.equal(s.battle.buffs[0].atk,1);assert.deepEqual(s.battle.played,[{player:0,id:'medusa'}]);
 const t=createGame('abacaxi',5),h=t.players[0],r=t.players[1];h.stars=20;h.norma=3;r.pos=h.pos;r.hand=[];h.hand=['areia'];t.phase='challenge';t.challengers=[1];dispatch(t,{type:'challenge',player:1});dispatch(t,{type:'battle-card',index:0});assert.equal(t.battle.buffs[1].atk,-2);
});

test('the Golden Shell trades itself for your special card without using the card slot',()=>{
 const [s,p]=ready();p.hand=['agua','shell','special'];
 assert.ok(canPlay(s,p,1));dispatch(s,{type:'card',index:1});
 assert.deepEqual(p.hand,['agua','special','special']);assert.ok(s.discard.includes('shell'));assert.equal(s.usedCard,false);assert.equal(s.phase,'ready');
 assert.deepEqual(s.draws,[{player:0,card:'special'}]);
 assert.ok(canPlay(s,p,1),'the special card can still be played this turn');
});

test('bots finish whole games with random decks and conserve cards',async()=>{
 const { botAction }=await import('../src/engine.js');
 for(const seed of [1,2,3,4,5,6]){const s=createGame('abacate',seed,undefined,randomDeck(()=>((seed*9301+49297)%233280)/233280));
  for(let i=0;i<20000&&s.phase!=='won';i++){if(s.phase==='battle-end'){finishBattle(s);continue;}const a=botAction(s);if(!a)break;dispatch(s,a);}
  const traps=Object.values(s.traps).filter(t=>!t.tide).length;assert.equal(s.deck.length+s.discard.length+s.players.reduce((n,p)=>n+p.hand.filter(id=>id!=='special').length,0)+traps,DECK_SIZE);
  assert.ok(!s.deck.includes('special')&&!s.discard.includes('special'),'the special card never enters the shared deck');
 }
});

test('attack, defense and evasion totals never drop below 1',()=>{
 for(let seed=1;seed<40;seed++){
  const s=createGame('abacaxi',seed),p=s.players[0],r=s.players[1];p.def=-6;p.evd=-6;r.atk=-6;r.def=-6;r.evd=-6;p.atk=-6;p.hp=5;r.hp=5;r.pos=p.pos;r.hand=[];p.hand=[];
  s.phase='challenge';s.challengers=[1];dispatch(s,{type:'challenge',player:1});
  if(s.phase==='battle-card')dispatch(s,{type:'battle-card'});
  if(s.phase==='attack')dispatch(s,{type:'attack'});
  if(s.phase==='defense')dispatch(s,{type:'defend',mode:seed%2?'evade':'defend'});
  assert.ok(s.battle.exchanges.length>=1);
  for(const ex of s.battle.exchanges){assert.ok(ex.attackTotal>=1);assert.ok(ex.defenseTotal>=1,`defense total ${ex.defenseTotal}`);}
 }
});

test('after a rival battle the mover, if standing, gets the panel; a crab fight does not repeat',()=>{
 const s=createGame('cherry',4),p=s.players[0],r=s.players[1];
 const bonus=[...Array(40).keys()].find(i=>s.panels[i]===undefined&&['bonus'].includes(tileTypeOf(s,i)));
 p.pos=bonus;r.pos=bonus;r.hand=[];p.hand=[];p.hp=7;r.hp=1;const before=p.stars;
 s.phase='challenge';s.challengers=[1];dispatch(s,{type:'challenge',player:1});
 if(s.phase==='battle-card')dispatch(s,{type:'battle-card'});
 if(s.phase==='attack')dispatch(s,{type:'attack'});
 while(s.phase==='defense'||s.phase==='attack'){dispatch(s,s.phase==='attack'?{type:'attack'}:{type:'defend',mode:'defend'});}
 assert.equal(s.phase,'battle-end');dispatch(s,{type:'battle-close'});
 assert.ok(s.log.some(l=>/collects \d+ stars/.test(l.text)),'the bonus panel paid out');assert.ok(p.stars>before);
});

test('v0.91: every played card is recorded for the table, and card effects raise no board banner',()=>{
 const [s,p]=ready();s.feedback=null;
 playOne(s,p,'picole');
 assert.deepEqual(s.cardPlays.at(-1),{n:1,player:0,id:'picole'});
 assert.equal(s.feedback,null);
 playOne(s,p,'concha');
 assert.equal(s.cardPlays.at(-1).n,2);assert.equal(s.cardPlays.at(-1).id,'concha');
 assert.equal(s.feedback,null);
});
