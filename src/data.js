import ROSTER from './characters.json' with { type: 'json' };
import BESTIARY from './enemies.json' with { type: 'json' };
import { SIGNATURES, PASSIVES } from './abilities.js';
import COMPACT_SPRITES from './sprites.json' with { type: 'json' };
import PORTRAITS from './portraits.json' with { type: 'json' };
import { expandSprites } from './skins.js';
// Sprites: src/img/characters/<folder>/<skin>/…_NN.png, listed in src/sprites.json by scripts/sprites.mjs
// (npm run sprites). Every character has a "default" skin; the other skin folders (recolors,
// alternatives) are picked in the lobby. A skin's poses map to files; a missing pose falls back to idle.
export const SPRITES=expandSprites(COMPACT_SPRITES);
export const skinsFor=folder=>SPRITES[folder]||[];
// Portraits: src/img/characters/<folder>/portraits/portrait_N.png, counted in src/portraits.json by the same script.
// Always two paths (the first reused when there's only one), or none when the folder has no portraits.
export const portraitsFor=folder=>{const n=PORTRAITS[folder]||0,at=i=>`src/img/characters/${folder}/portraits/portrait_${i}.png`;return n?[at(1),at(n>1?2:1)]:[];};
// The roster is data: src/characters.json. Each entry names its sprite folder, its stats, and a passive and
// a signature from abilities.js with their parameters ("name", "icon" and "text" are display only;
// everything else is a parameter). makeCharacter turns an entry into the flat shape the game and UI use.
const ability=(registry,{id,name,icon,text,...params},c)=>{const def=registry[id];if(!def)throw Error(`${c.id}: unknown ability "${id}"`);
  const p={...def.params,...params};return {id,params:p,name,icon,text:text??def.text(p,c)};};
export function makeCharacter(e){
  const passive=ability(PASSIVES,e.passive,e),signature=ability(SIGNATURES,e.signature,e),skins=skinsFor(e.sprites||e.id).map(({id,name,top,poses})=>({id,name,top,sprites:poses}));
  return {id:e.id,name:e.name,...(e.title?{title:e.title}:{}),skins,portraits:portraitsFor(e.sprites||e.id),sprites:skins[0]?.sprites||{},top:skins[0]?.top,...e.stats,
    passive:passive.name,description:passive.text,move:signature.name,moveIcon:signature.icon,moveText:signature.text,
    abilities:{passive:{id:passive.id,params:passive.params},signature:{id:signature.id,params:signature.params}}};
}
export const CHARACTERS = ROSTER.map(makeCharacter);
// Player colours belong to the seat, not the character: P1 to P4 always wear these, in order.
export const SEAT_COLORS=['#f5b781','#9ddbd8','#d3ec83','#e9c3f0'];
// The character wearing one of its skins (unknown ids keep the default).
export function withSkin(c,skinId){const k=c?.skins?.find(s=>s.id===skinId);return k?{...c,sprites:k.sprites,top:k.top,skin:k.id}:c;}
// Card colours follow the pastel palette: sea glass for boosts, coral for battle cards,
// sand for traps, sun gold for the Golden Shell and lilac for the special card.
const BOOST='#a9ddd3',BATTLE='#f6ae9b',TRAP='#f1d9b4',HYPER='#f2d27e',SPECIAL='#d9c4ee';
// max: copies allowed in one deck (3 unless the card says otherwise). tag: short battle-card bonus label.
export const CARDS = {
  // ---- the original eleven ----
  agua:{name:'Coconut Water', type:'boost', cost:3, level:1, icon:'coconut', text:'Restore 2 HP. Hydration is a strategy.', color:BOOST},
  pique:{name:'Beach Sprint', type:'boost', cost:3, level:1, icon:'bolt', text:'Add 2 to your movement roll this turn.', color:BOOST},
  troco:{name:'Keep the Change', type:'boost', cost:0, level:1, icon:'star', text:'Gain 5 stars. A little pocket sunshine.', color:BOOST, max:2},
  bis:{name:'One More!', type:'boost', cost:2, level:1, icon:'cards', text:'Draw 2 cards. Discard down to 3 at turn end.', color:BOOST},
  limao:{name:'Sour Strike', type:'battle', cost:4, level:2, icon:'sword', text:'Gain +2 attack for this battle.', color:BATTLE, tag:'+2 ATK'},
  guarda:{name:'Iron Body', type:'battle', cost:3, level:1, icon:'shield', text:'Gain +2 defense for this battle.', color:BATTLE, tag:'+2 DEF'},
  ginga:{name:'Smooth Moves', type:'battle', cost:3, level:1, icon:'feather', text:'Gain +2 evasion for this battle.', color:BATTLE, tag:'+2 EVD'},
  casca:{name:'Banana Peel', type:'trap', cost:2, level:1, icon:'peel', text:'Place a trap here. The next player to land loses 2 HP.', color:TRAP},
  barraca:{name:'Snack Stall', type:'boost', cost:3, level:2, icon:'coconut', text:'Turn this panel into a Coconut stall for the rest of the match.', color:BOOST, board:true},
  troca:{name:'Switcheroo', type:'boost', cost:2, level:1, icon:'swap', text:'Swap places with the nearest rival.', color:BOOST, board:true},
  ressaca:{name:'Undertow', type:'trap', cost:3, level:2, icon:'wave', text:'Place an undertow here. The next player to land loses 3 × their level in stars.', color:TRAP},
  // ---- v0.63: twenty new cards ----
  protetor:{name:'SPF 50', type:'boost', cost:2, level:1, icon:'sun', text:'+1 defense and +1 evasion in every battle until your next turn.', color:BOOST},
  chinelo:{name:'Flip-Flop Dash', type:'boost', cost:1, level:1, icon:'dice', text:'Roll two dice to move this turn and keep the higher one.', color:BOOST},
  picole:{name:'Popsicle Break', type:'boost', cost:0, level:1, icon:'heart', text:'Heal 1 HP and gain 2 stars. Brain freeze not included.', color:BOOST},
  concha:{name:'Lucky Shell', type:'boost', cost:1, level:1, icon:'star', text:'Roll a die and gain twice that many stars.', color:BOOST},
  boia:{name:'Floatie', type:'boost', cost:2, level:2, icon:'drop', text:'Don’t roll. Bob in place and trigger your current panel again.', color:BOOST, max:2},
  prancha:{name:'Surfboard', type:'boost', cost:4, level:2, icon:'wave', text:'Double your movement roll this turn.', color:BOOST, max:2},
  fofoca:{name:'Beach Gossip', type:'boost', cost:1, level:1, icon:'party', text:'Take 3 stars from the rival holding the most stars.', color:BOOST},
  medusa:{name:'Jellyfish Sting', type:'battle', cost:3, level:2, icon:'bolt', text:'+1 attack. Your rival loses 1 HP as the fight begins (never a KO).', color:BATTLE, tag:'+1 ATK · STING'},
  guardasol:{name:'Beach Umbrella', type:'battle', cost:2, level:1, icon:'umbrella', text:'+1 defense and +1 evasion for this battle.', color:BATTLE, tag:'+1 DEF · +1 EVD'},
  dose:{name:'Double Shot', type:'battle', cost:5, level:3, icon:'lime', text:'+3 attack for this battle, but −1 defense.', color:BATTLE, tag:'+3 ATK · −1 DEF', max:1},
  areia:{name:'Sand in the Eyes', type:'battle', cost:2, level:1, icon:'eye', text:'Your rival gets −2 attack for this battle.', color:BATTLE, tag:'RIVAL −2 ATK'},
  rede:{name:'Hammock Nap', type:'battle', cost:2, level:1, icon:'heart', text:'Heal 2 HP before the first strike.', color:BATTLE, tag:'HEAL 2'},
  maremoto:{name:'Tidal Rush', type:'battle', cost:3, level:2, icon:'wave', text:'+1 attack and +1 evasion for this battle.', color:BATTLE, tag:'+1 ATK · +1 EVD'},
  castelo:{name:'Sandcastle Toll', type:'trap', cost:2, level:1, icon:'home', text:'Place a trap here. The next player to land pays its owner 2 × their level in stars.', color:TRAP},
  siri:{name:'Hidden Crab', type:'trap', cost:3, level:2, icon:'sword', text:'Place a trap here. The next player to land fights a beach crab instead of the panel.', color:TRAP},
  gaivota:{name:'Seagull Raid', type:'trap', cost:2, level:1, icon:'feather', text:'Place a trap here. The next player to land loses a random card.', color:TRAP},
  ourico:{name:'Sea Urchin', type:'trap', cost:2, level:1, icon:'star', text:'Place a trap here. The next player to land loses 1 HP and moves 2 less next roll.', color:TRAP},
  fogueira:{name:'Bonfire Stories', type:'boost', cost:2, level:1, icon:'sun', text:'Everyone gathers round the fire. Every player draws a card.', color:BOOST},
  ventania:{name:'Gusty Wind', type:'boost', cost:2, level:2, icon:'tide', text:'Blow every trap and tent off the board. Gain 2 stars for each one.', color:BOOST},
  chuva:{name:'Summer Storm', type:'boost', cost:4, level:3, icon:'drop', text:'Every rival loses 1 HP. The rain never KOs anyone.', color:BOOST, max:1},
  // ---- the hyper card: each player adds one blank Golden Shell to the center deck ----
  shell:{name:'Golden Shell', type:'hyper', cost:0, level:1, icon:'star', text:'Trade this card for your special card. Doesn’t use up your card for the turn.', color:HYPER, max:0},
  // ---- the special card (v0.79): your signature move as a hand card, picked up only at your own home ----
  special:{name:'Special Move', type:'special', cost:0, level:1, icon:'star', text:'Fire your signature move. Pick it up by stopping at your own home.', color:SPECIAL, max:0},
};
// Deck building: each player brings a 10-card deck, at most 3 copies
// of a card (fewer when the card says so). The four decks and one Golden Shell per player are
// shuffled together into the shared center deck everyone draws from.
// Enemies are data: src/enemies.json, all loaded here. Like characters, each entry has an id, a name and stats
// (hp, atk, def, evd), but no passive or signature. isBoss splits them into wild creatures and bosses.
// Ids start with "enemy_" so they never clash with a character id. "sprites" names a folder under
// src/img/characters (shared with the characters, so it may be a playable character's folder too); enemies wear its default skin.
// Optional: "title", "text", "stars" (starting pocket, 0). makeEnemy turns an entry into the flat shape the game uses.
export function makeEnemy(e){
  if(typeof e.isBoss!=='boolean')throw Error(`${e.id}: enemies need "isBoss": true or false`);
  const skin=skinsFor(e.sprites)[0];
  if(!skin)throw Error(`${e.id}: no sprites in src/img/characters/${e.sprites}/ (run npm run sprites)`);
  return {id:e.id,name:e.name,...(e.title?{title:e.title}:{}),isBoss:e.isBoss,...e.stats,stars:e.stars??0,text:e.text??'',sprites:skin.poses,top:skin.top};
}
export const ENEMIES=BESTIARY.map(makeEnemy);
for(const e of ENEMIES)if(!e.id.startsWith('enemy_')||CHARACTERS.some(c=>c.id===e.id))throw Error(`${e.id}: enemy ids start with "enemy_" and must not match a character id`);
if(new Set(ENEMIES.map(e=>e.id)).size!==ENEMIES.length)throw Error('src/enemies.json has duplicate ids');
// Wild creatures and bosses, by id. Each match draws its own line-up from these (engine.js pickEnemies):
// WILD_PER_GAME random wild creatures and one random boss.
export const WILD=Object.fromEntries(ENEMIES.filter(e=>!e.isBoss).map(e=>[e.id,e]));
export const WILD_IDS=Object.keys(WILD);
export const BOSSES=Object.fromEntries(ENEMIES.filter(e=>e.isBoss).map(e=>[e.id,e]));
export const BOSS_IDS=Object.keys(BOSSES);
export const enemyById=id=>WILD[id]||BOSSES[id];
export const WILD_PER_GAME=3;
if(!WILD_IDS.length||!BOSS_IDS.length)throw Error('src/enemies.json needs at least one wild enemy and one with "isBoss": true');
// A wild creature keeps its damage between fights and only comes back fresh (full HP, base stars) after
// someone defeats it. It also pockets the stars it takes from players it KOs, and pays them all to whoever beats it.
// Bounties (v0.88): beating a wild creature pays a flat 10 stars and beating a boss a flat 100.
// (v0.77 multiplied them by how many were beaten this match, which snowballed late game.) Stars a unit took from players it KO'd are paid on top.
export const WILD_REWARD=10;
// The boss rules (the boss's stats come from enemies.json): the first time anyone reaches level 4, every
// Encounter panel turns into a Boss panel at the start of the next turn. The boss never heals between
// fights, pockets the stars of players it KOs, and pays 3 wins plus all its stars to whoever beats it.
// Then the panels go back to Encounters, and a fresh boss returns 10 chapters after each defeat (v0.78).
export const BOSS_RULES={reward:100,wins:3,level:4,respawn:10};
export const DECK_LIMIT=10;
export const HYPERS_PER_PLAYER=1;
export const DECK_SIZE=4*(DECK_LIMIT+HYPERS_PER_PLAYER);
// How a card reads in someone's hand: the special card shows its holder's signature move.
export function cardView(id,p){const c=CARDS[id];return id==='special'&&p?{...c,name:p.move,text:p.moveText,icon:p.moveIcon}:c;}
export const DECK_CARDS=Object.keys(CARDS).filter(id=>CARDS[id].max!==0);
export const maxCopies=id=>CARDS[id]?.max??3;
export const STARTER_DECK=['agua','pique','troco','bis','limao','guarda','ginga','casca','troca','ressaca'];
export function validDeck(deck){
  if(!Array.isArray(deck)||deck.length!==DECK_LIMIT)return false;
  const n={};for(const id of deck){if(!DECK_CARDS.includes(id))return false;n[id]=(n[id]||0)+1;if(n[id]>maxCopies(id))return false;}
  return true;
}
// A random legal deck (used by bots and the Random button). rng returns [0,1).
export function randomDeck(rng=Math.random){
  const deck=[];let guard=0;
  while(deck.length<DECK_LIMIT&&guard++<500){const id=DECK_CARDS[Math.floor(rng()*DECK_CARDS.length)];if(deck.filter(x=>x===id).length<maxCopies(id))deck.push(id);}
  return deck;
}
// Levels: you start at level 1 and win by finishing the level 5 goal (no level 6 is shown).
// Each level has one goal, Stars or Battles. Finish it, then stop at any home to level up and pick
// the next level's goal. Stars count everything you hold; battle goals count every win this match. Targets per level were set in v0.69.
export const ORDERS={
 stars:{name:'Stars',icon:'star',goals:[10,30,70,120,200],text:n=>`Hold ${n} stars.`,short:n=>`${n} stars`},
 wins:{name:'Battles',icon:'sword',goals:[null,2,5,9,14],text:n=>`Have ${n} ${n===1?'win':'wins'} in total. A wild creature counts 1, KO’ing a rival counts 2.`,short:n=>`${n} ${n===1?'win':'wins'}`},
};
export const PANEL = {
 home:{name:'Home', color:'#ebc596', icon:'home', text:'Heal 1 HP and level up if your goal is done. You may stop early at your own home, or at any home once your goal is done.'},
 bonus:{name:'Bonus', color:'#f2d27e', icon:'star', text:'Gain stars equal to a die roll × your level.'},
 drop:{name:'Drop', color:'#9cb8e6', icon:'drop', text:'Lose stars equal to a die roll × your level.'},
 draw:{name:'Draw', color:'#a6d495', icon:'cards', text:'Draw a card from the shared deck.'},
 encounter:{name:'Encounter', color:'#ee9c90', icon:'sword', text:'Battle a random wild creature: a crab, a seagull or a pufferfish. They keep their damage until beaten. Beating one awards 1 win and 10 stars, plus any stars it took from players.'},
 boss:{name:'Boss', color:'#d9776a', icon:'sword', text:'Battle this match’s boss. It keeps its damage. Beating it awards 3 wins and 100 stars, plus any stars it took from players.'},
 neutral:{name:'Rest', color:'#c2c9c2', icon:'palm', text:'Catch your breath. No panel effect.'},
 party:{name:'Party', color:'#c7a3df', icon:'party', text:'Take 3 × your level in stars, or risk a roll: 1–2 lose 3×, 3–4 gain 5×, 5–6 gain 8×.'},
 kiosk:{name:'Coconut', color:'#8ed2c4', icon:'coconut', text:'Choose a free coconut to heal 2 HP, or browse the stall and draw a card.'},
 sprint:{name:'Sprint', color:'#f4b585', icon:'feather', text:'Roll again and keep moving. Sprints chain, up to 5 per turn; a sixth just rests.'},
 seaweed:{name:'Slick Seaweed', color:'#8fd3a6', icon:'tide', text:'A field event panel. Sliding onto it costs no movement (up to 6 slides a turn). Stopping here does nothing.'},
 quicksand:{name:'Quicksand', color:'#d7b77c', icon:'drop', text:'A field event panel. Step on it and your move ends here. Stopping here does nothing.'},
 minigame:{name:'Mini-game', color:'#7fd0ea', icon:'ball', text:'Everyone plays a beach skill game, picked at random: Gone Fishing, Crab Bonk, Shell Match, Sandcastle Slide or Lime Squeeze. Best score wins 3 stars × level, second place 1 star × level.'},
 warp:{name:'Warp', color:'#92c9ec', icon:'warp', text:'Pick another warp panel and teleport there. Your turn ends there; destination traps still trigger.'},
};
// Mini-games (v0.93): skill games, no dice, and everyone plays. Whoever lands on a Mini-game panel, all four
// players play the game it picks. You play yours by tapping or clicking; bots get a simulated score: a skill band
// from BOT_SKILL (below tiers[0], tiers[0] up, tiers[1] up, tiers[2] up) and a score inside it.
// Best score wins: PLACE_STARS[place] × that player's level (a tie shares the place); a score of 0 wins nothing.
// So one mini-game pays about 5 stars × level across the whole table (ties share a place), split between players.
// max caps a reported score; time is roughly how long a game runs, in seconds (for the live rival scores).
export const MINIGAMES={
 fishing:{name:'Gone Fishing',icon:'fish',max:3,tiers:[1,2,3],unit:'fish',time:12,say:n=>`lands ${n} ${n===1?'fish':'fish'}`,rules:'Watch the bobber. When it dips under and the ! shows, tap fast to hook the fish. Tap too early and it swims off. Three casts.'},
 crabs:{name:'Crab Bonk',icon:'crab',max:40,tiers:[8,14,20],unit:'crabs',time:15,say:n=>`bonks ${n} ${n===1?'crab':'crabs'}`,rules:'Crabs pop out of the sand for 15 seconds. Tap each one before it hides. Leave the jellyfish alone: tapping one costs 2 crabs.'},
 shells:{name:'Shell Match',icon:'shell',max:6,tiers:[3,5,6],unit:'pairs',time:40,say:n=>`matches ${n} ${n===1?'pair':'pairs'}`,rules:'Flip the shells two at a time and find the 6 matching pairs in 40 seconds.'},
 slide:{name:'Sandcastle Slide',icon:'castle',max:60,tiers:[1,20,35],unit:'seconds left',time:60,say:n=>n?`finishes with ${n} ${n===1?'second':'seconds'} left`:'runs out of time',rules:'Slide the tiles back into order, 1 to 8, in 60 seconds. Tap a tile next to the gap to move it. The faster you finish, the better the medal.'},
 squeeze:{name:'Lime Squeeze',icon:'lime',max:9,tiers:[3,6,8],unit:'points',time:10,say:n=>`pours ${n} ${n===1?'point':'points'}`,rules:'Hold to pour, let go to stop. Fill each of 3 glasses to its line: spot on is 3 points, close is 2 or 1. Overflow and the glass scores nothing.'},
};
export const MINIGAME_IDS=Object.keys(MINIGAMES);
export const PLACE_STARS=[3,1,0,0];
export const BOT_SKILL=[.15,.35,.35,.15];
// Isometric tile board. Every panel sits on a square grid cell (gx, gy) and touches the
// panels it leads to. The grid is drawn as a diamond: x=(gx-gy)·TILE.w, y=(gx+gy)·TILE.h.
export const TILE={w:62,h:36,depth:7};
export function project(gx,gy){return {x:460+(gx-gy+.5)*TILE.w,y:30+(gx+gy)*TILE.h,s:1};}
// The current island. Maps live in maps.js; useMap() rebuilds these shared tables in place,
// so every module keeps the same BOARD / HOMES / DETOURS objects.
import { buildMap, MAPS, MAP_IDS } from './maps.js';
export { MAPS, MAP_IDS };
export const BOARD=[],HOMES=[],DETOURS={};
let FLOOD_ORDER=[null],MAP_ID=null;
export function useMap(id='lime'){
 if(id===MAP_ID)return;
 const {cells,homes,detours}=buildMap(id);
 BOARD.length=0;cells.forEach((c,i)=>{const p=project(c.gx,c.gy);BOARD.push({id:i,x:Math.round(p.x),y:Math.round(p.y),s:1,gx:c.gx,gy:c.gy,type:c.type,next:[...c.next]});});
 HOMES.length=0;HOMES.push(...homes);
 for(const k of Object.keys(DETOURS))delete DETOURS[k];
 for(const d of detours)DETOURS[d.fork]={name:d.name,panels:d.panels,color:d.color};
 FLOOD_ORDER=[null,...detours.map(d=>d.fork)];MAP_ID=id;
}
export const currentMap=()=>MAP_ID;
useMap('lime');
// The tide closes one detour entrance at a time, three chapters each, then a calm spell.
export function floodedFork(chapter){return FLOOD_ORDER[Math.floor((chapter-1)/3)%FLOOD_ORDER.length];}
// Field events (v0.82): each match draws three events at random, and each one
// repeats on its own beat ("every N chapters", so an event on chapter 5 comes back on 10, 15...).
// Two events can land on the same chapter and run together. Most last one chapter; chapters says otherwise.
// 'calm' is shown when nothing is running. The tide (floodedFork) runs on its own clock.
export const FIELD_EVENTS={
 calm:{name:'Sun and Calm',text:'No beach event right now.',icon:'sun',color:'#f2d98b'},
 bloco:{name:'Street Party!',text:'Panels pay double: Bonus, Drop, Draw, Coconut, Party, Sprint and Encounter bounties.',icon:'party',color:'#e9b0e8'},
 breeze:{name:'Tailwind',text:'Everyone rolls two dice to move, and both count.',icon:'feather',color:'#a9e7eb'},
 coconut:{name:'Coconut Round',text:'Everyone still standing heals 1 HP as the chapter starts.',icon:'coconut',color:'#b8e398'},
 coconuts:{name:'Falling Coconuts',text:'Everyone takes 1 damage as the chapter starts. It can KO.',icon:'coconut',color:'#e6b28a'},
 workout:{name:'Beach Workout',text:'Each player gets +1 ATK, DEF or EVD at random for 2 chapters.',icon:'sword',color:'#f6ae9b',chapters:2},
 backwash:{name:'Backwash',text:'Everyone moves backwards this chapter.',icon:'wave',color:'#9fc7e8'},
 crabs:{name:'Crab Migration',text:'Bonus and Drop panels are Encounter panels for 3 chapters.',icon:'sword',color:'#ee9c90',chapters:3},
 fireworks:{name:'Firework Crate',text:'A crate lands on a random panel and goes off in 1 to 4 chapters: 2 damage to anyone up to 3 panels away in a straight line.',icon:'bolt',color:'#f4b585'},
 bonfire:{name:'Bonfire Night',text:'Everyone draws a card as the chapter starts.',icon:'sun',color:'#fcd0c3'},
 fog:{name:'Sea Fog',text:'Hands are face down this chapter. You can still play your cards, blind.',icon:'eye',color:'#c2c9c2'},
 fishing:{name:'Fishing Contest',text:'Everyone casts a line: a 1 is an old boot, 2 to 5 pay that many stars × level, and a 6 pays 6 × level plus a card.',icon:'boat',color:'#92c9ec'},
 seaweed:{name:'Slick Seaweed',text:'About a third of the panels are slick seaweed this chapter. Sliding onto one costs no movement.',icon:'tide',color:'#8fd3a6'},
 quicksand:{name:'Quicksand',text:'About a third of the panels are quicksand this chapter. Step on one and your move ends there.',icon:'drop',color:'#d7b77c'},
 homes:{name:'Beach House Shuffle',text:'Everyone’s home moves to a random home panel as the chapter starts.',icon:'home',color:'#ebc596'},
 flotsam:{name:'Washed Ashore',text:'The tide leaves a random trap (Banana Peel, Undertow or Sea Urchin) on a random panel.',icon:'peel',color:'#f1d9b4'},
 games:{name:'Beach Games',text:'A few panels turn into Party panels this chapter.',icon:'party',color:'#c7a3df'},
 riptide:{name:'Rip Current',text:'Everyone is swept to a random panel as the chapter starts.',icon:'wave',color:'#80d7ed'},
 shells:{name:'Shell Hunt',text:'Shells wash up on 3 random panels (9 at most). Stop on one to draw a card.',icon:'star',color:'#f2e2b0'},
 chest:{name:'Pirate Chest',text:'A chest washes up on a random panel. Stop on it for stars equal to the chapter, or a Golden Shell.',icon:'trophy',color:'#f2d27e'},
 mystery:{name:'Mystery Bottle',text:'Sets off a random other beach event.',icon:'drop',color:'#d9c4ee'},
};
export const EVENT_IDS=Object.keys(FIELD_EVENTS).filter(id=>id!=='calm');
export const EVENT_SLOTS=3,EVENT_BEATS=[3,4,5,6,7];
