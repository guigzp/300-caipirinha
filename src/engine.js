import { MINIGAMES, MINIGAME_IDS, PLACE_STARS, BOT_SKILL, WILD, WILD_IDS, WILD_REWARD, BOSSES, BOSS_IDS, BOSS_RULES, WILD_PER_GAME, CHARACTERS, CARDS, BOARD, HOMES, FIELD_EVENTS, EVENT_IDS, EVENT_SLOTS, EVENT_BEATS, ORDERS, DECK_SIZE, DETOURS, STARTER_DECK, validDeck, randomDeck, floodedFork, MAPS, MAP_IDS, useMap, currentMap } from './data.js';
import { withSkin,SEAT_COLORS } from './data.js';
import { passiveMod, runSignature, botWantsSignature } from './abilities.js';
export { EVENT_IDS, BOSS_RULES, CHARACTERS, CARDS, BOARD, HOMES, ORDERS, DECK_SIZE, DETOURS, MAPS, MAP_IDS, useMap, STARTER_DECK, validDeck, randomDeck };
export function seededRandom(seed=Date.now()) { let n=seed>>>0; return ()=>{ n+=0x6D2B79F5; let t=n; t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296; }; }
// deck: the human's 10-card deck. Bots bring a random legal deck each. Every player also adds one
// blank Golden Shell (the hyper card), and everything is shuffled into the shared center deck.
// lobby (v0.83): what the lobby picked. map may be 'random'; bots and events are three slots each, holding an
// id or null for Random. Randoms are drawn from what is left, on their own seeded streams, so the match's
// main random stream is the same whatever the lobby picked.
export const RANDOM='random';
export function createGame(character, seed=Date.now(), map=currentMap()||'lime', deck=STARTER_DECK, lobby={}) {
  if(!MAP_IDS.includes(map)&&!MAPS[map])map=MAP_IDS[Math.floor(seededRandom((seed^0x3a9)>>>0)()*MAP_IDS.length)];
  useMap(map);
  // The human wears the lobby's skin, a picked bot the skin chosen for its slot, a Random bot its default.
  // Players don't carry the skin list.
  const cast=pickCast(seed,character,lobby.bots).map((c,i)=>{const {skins,...rest}=withSkin(c,i===0?lobby.skin:lobby.bots?.[i-1]===c.id?lobby.botSkins?.[i-1]:null);return rest;});
  const enemies=pickEnemies(seed);
  const state={version:4,map,seed,rngState:seed>>>0,players:cast.map((c,i)=>({...c, color:SEAT_COLORS[i], player:i,home:HOMES[i],pos:HOMES[i],hp:c.hp,maxHp:c.hp,stars:0,wins:0,norma:1,order:null,offers:null,tally:{warps:0,bloco:0,cards:0},freeSpecial:true,hand:[],recovery:c.rec,boost:0,guard:null,slow:0,lucky:false,double:false})),turn:0,chapter:1,phase:'ready',log:[],deck:[],discard:[],traps:{},tents:{},panels:{},flood:floodedFork(1),remaining:0,lastRoll:null,battle:null,winner:null,usedCard:false,enemies,wild:Object.fromEntries(enemies.wild.map(id=>[id,freshWild(id)])),steps:0,event:'calm',events:[],fieldPanels:{},crates:{},pickups:{},slides:0,feedback:null,boss:null,bossPending:false,bossDone:false,bossReturn:null,defeated:{wild:0,boss:0}};
  withRng(state);
  state.fieldSlots=pickFieldSlots(state,lobby.events,Array.isArray(lobby.pool)?lobby.pool:EVENT_IDS);
  state.decks=state.players.map((p,i)=>i===0?(validDeck(deck)?[...deck]:[...STARTER_DECK]):randomDeck(state.rng));
  state.deck=shuffle(state,state.decks.flatMap(d=>[...d,'shell']));
  // Everyone starts empty-handed; every draw takes the next card off the top of the shared deck.
  for(const p of state.players) {p.stars=1;assignOrder(p,orderOptions(state,p)[0]); }
  log(state,`Welcome to ${MAPS[map].name}. Finish your level 5 goal first to win!`);
  return state;
}
// The match's random stream. Its position is plain data (s.rngState) so a game survives JSON or structuredClone;
// s.rng is a hidden helper over it (same sequence as seededRandom), and tests may replace it with a stub.
function withRng(s){Object.defineProperty(s,'rng',{value:()=>{s.rngState=(s.rngState+0x6D2B79F5)>>>0;let t=s.rngState;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;},writable:true,configurable:true});return s;}
// A live copy of a game: from another game, or from saved/received data (JSON.parse of a game). It selects the
// game's island too, since the board tables are shared (see useMap in data.js).
export function cloneGame(data){const s=withRng(structuredClone(data));useMap(s.map);return s;}
function shuffle(s,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(s.rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function roll(s){return 1+Math.floor(s.rng()*6);}
function log(s,text){s.log.unshift({id:s.steps++,chapter:s.chapter,text});s.log=s.log.slice(0,100);}
function feedback(s,title,text,kind='star'){s.feedback={id:s.steps,title,text,kind,player:s.turn};}

// ---- Pedidos (orders) ----
export function makeOrder(type,level){return {type,need:ORDERS[type].goals[Math.min(level,5)-1]};}
function assignOrder(p,order){p.order={...order,base:{wins:p.wins}};p.offers=null;}
// At every level-up the choice is the same two goals, scaled to the new level.
function orderOptions(s,p){return [makeOrder('stars',p.norma),makeOrder('wins',p.norma)];}
export function progress(p,order=p.order){
  if(!order)return 0;
  return order.type==='stars'?p.stars:p.wins;
}
export function target(p){return p.order?.need??0;}
export function qualified(p){return !!p.order&&progress(p)>=p.order.need;}
export function orderLabel(order){return ORDERS[order.type].short(order.need);}

// ---- Board helpers ----
// While the boss is out, every Encounter panel is a Boss panel (a Snack Stall built on one stays a stall).
export function tileType(s,id){let t=s.fieldPanels?.[id]||s.panels?.[id]||BOARD[id].type;if(eventOn(s,'crabs')&&(t==='bonus'||t==='drop'))t='encounter';return t==='encounter'&&s.boss?.hp>0?'boss':t;}
// Backwash runs the board in reverse: you walk to the panels that lead here. The tide doesn't gate a reverse walk.
const PREV={};function previousPanels(id){const key=currentMap()+':'+id;return PREV[key]??=BOARD.filter(t=>t.next.includes(id)).map(t=>t.id);}
export function edgesFrom(s,id){if(eventOn(s,'backwash'))return previousPanels(id);const next=BOARD[id].next;return s.flood===id&&next.length>1?next.slice(0,1):next;}
function neighbors(id){const out=new Set(BOARD[id].next);for(const t of BOARD)if(t.next.includes(id))out.add(t.id);return [...out];}
export function distance(from,to){if(from===to)return 0;const seen=new Set([from]);let frontier=[from];for(let d=1;frontier.length;d++){const next=[];for(const id of frontier)for(const n of neighbors(id)){if(n===to)return d;if(!seen.has(n)){seen.add(n);next.push(n);}}frontier=next;}return Infinity;}
function nearestRival(s,p){let best=null,bd=Infinity;for(const q of s.players){if(q.player===p.player)continue;const d=distance(p.pos,q.pos);if(d<bd){bd=d;best=q;}}return best;}

function draw(s,p){if(!s.deck.length)s.deck=shuffle(s,s.discard.splice(0));if(s.deck.length){const card=s.deck.pop();p.hand.push(card);s.draws?.push({player:p.player,card});}}
// Pick my roll (v0.94, a testing setting): a human seat may send {type:'roll',pick} to choose its movement
// die instead of rolling: 1–6, or the two-dice total 2–12 under Tailwind. It replaces Lucky's second die too.
// Boosts, Double and urchin slowdowns still apply. Bots and out-of-range picks roll as usual.
function pickedRoll(s,p,pick){const tw=eventOn(s,'breeze');return (s.humans??[0]).includes(p.player)&&Number.isInteger(pick)&&pick>=(tw?2:1)&&pick<=(tw?12:6);}
function moveBy(s,p,d,verb){const base=p.double?d*2:d;s.remaining=Math.max(1,base+p.boost-p.slow);p.boost=0;p.double=false;p.slow=0;log(s,`${p.name} ${verb} ${d}${s.remaining!==d?' → '+s.remaining:''} to move.`);s.phase='moving';}
function die(s,label){const d=roll(s);const actor=label==='Attack'?s.battle.attacker:['Defense','Evasion'].includes(label)?s.battle.defender:current(s);s.lastRoll={value:d,label,actor:actor.name,actorId:actor.id};s.rolls.push(s.lastRoll);return d;}
function current(s){return s.players[s.turn];}
export function canPlay(s,p,index,battle=false){
  const id=p.hand[index],c=CARDS[id];
  if(!c||p.hp<=0||p.stars<c.cost||p.norma<c.level)return false;
  if(battle)return c.type==='battle'&&!!s.battle&&s.battle.picking?.[0]===p.player&&!s.battle.used.includes(p.player);
  if(c.type==='battle'||s.usedCard)return false;
  if(id==='chinelo'&&eventOn(s,'breeze'))return false;
  if(id==='barraca')return !['home','warp','kiosk'].includes(tileType(s,p.pos));
  return true;
}
// The special card (v0.79): your signature move as a hand card. It is picked up only by stopping at your own
// home: the first one is free when your hand has room, every later one costs one other card from your hand.
// You may hold any number of them (v0.80), and a Golden Shell trades itself for one. It never enters the shared deck or discard pile; played or thrown away, it is simply gone.
export function specialOffer(s,p){if(p.pos!==p.home||p.hp<=0)return null;if(p.freeSpecial&&p.hand.length<3)return 'free';return p.hand.some(id=>id!=='special')?'trade':null;}
function toss(s,id){if(id!=='special')s.discard.push(id);}
function homeSpecial(s,p){const offer=specialOffer(s,p);
  if(offer==='free'){p.freeSpecial=false;p.hand.push('special');s.draws?.push({player:p.player,card:'special'});log(s,`${p.name} picks up the special card ${p.move} at home. The first one is free!`);feedback(s,'Special card!',`${p.name} picks up ${p.move}`,p.moveIcon);finish(s);}
  else if(offer==='trade')s.phase='special';
  else finish(s);}

export function dispatch(s,action){useMap(s.map);
  if(s.phase==='won')return s;
  s.rolls=[];
  s.draws=[];
  s.warp=null;
  const p=current(s);
  switch(action.type){
    case 'card': if(s.phase==='ready'&&canPlay(s,p,action.index))play(s,p,action.index);break;
    case 'roll': if(s.phase==='ready'){
      s.feedback=null;
      if(p.hp===0){const r=die(s,'Recovery');if(r>=p.recovery){p.hp=p.maxHp;p.recovery=p.rec;log(s,`${p.name} recovers with ${r}. Back in the sunshine!`);}else{p.recovery=Math.max(1,p.recovery-1);log(s,`${p.name} rolls ${r}. Recovery is now ${p.recovery}+.`);}finish(s);}
      else if(pickedRoll(s,p,action.pick)){const d=action.pick,tw=eventOn(s,'breeze');s.lastRoll={value:d,label:'Movement',actor:p.name,actorId:p.id,picked:true,note:'Picked'};if(tw){s.lastRoll.dice=[Math.min(6,d-1),d-Math.min(6,d-1)];s.lastRoll.sum=true;}s.rolls.push(s.lastRoll);p.lucky=false;moveBy(s,p,d,'picks');}
      else {let d=die(s,'Movement');if(p.lucky){const alt=roll(s);s.lastRoll.dice=[d,alt];if(alt>d){s.lastRoll.value=alt;d=alt;}log(s,`${p.name} rolls two dice (${s.lastRoll.dice.join(' and ')}) and keeps the ${d}.`);p.lucky=false;}
      if(eventOn(s,'breeze')){const d2=roll(s);s.lastRoll.dice=[d,d2];s.lastRoll.sum=true;d+=d2;s.lastRoll.value=d;log(s,`Tailwind! ${p.name} rolls two dice (${s.lastRoll.dice.join(' + ')}).`);}
      moveBy(s,p,d,'rolls');}
    }break;
    case 'step': if(s.phase==='moving')move(s);break;
    case 'sprint': if(s.phase==='sprint'){const pick=Number.isInteger(action.pick)&&action.pick>=1&&action.pick<=6?action.pick:null;
      if(pick){s.lastRoll={value:pick,label:'Sprint',actor:p.name,actorId:p.id,picked:true,note:'Picked'};s.rolls.push(s.lastRoll);}sprint(s,p,pick??die(s,'Sprint'));}break;
    case 'warp': if(s.phase==='warp'&&s.warpExits?.includes(action.to))warpTo(s,p,action.to);break;
    case 'route': if(s.phase==='route'&&edgesFrom(s,p.pos).includes(action.to)){stepTo(s,action.to);}break;
    case 'home': if(s.phase==='home'){if(action.stop){s.remaining=0;land(s);}else afterHome(s);}break;
    case 'challenge': if(s.phase==='challenge'){
      if(action.player!==undefined&&s.challengers.includes(action.player)){s.remaining=0;startBattle(s,p,s.players[action.player]);s.battle.challenge=true;}
      else continueMove(s);
    }break;
    // Battle cards are only chosen at the start: the attacker first, then the defender.
    case 'battle-card': if(s.phase==='battle-card'&&s.battle.picking[0]===0){
      const human=s.players[0];if(action.index!==undefined&&canPlay(s,human,action.index,true))play(s,human,action.index,true);
      else if(action.index!==undefined)break;
      s.battle.picking.shift();pickCards(s);if(s.phase==='attack'&&s.battle.attacker.player===0)attack(s);
    }break;
    case 'attack': if(s.phase==='attack')attack(s);break;
    case 'battle-close': finishBattle(s);break;
    case 'defend': if(s.phase==='defense'&&['defend','evade'].includes(action.mode))damage(s,action.mode);break;
    case 'norma': if(s.phase==='norma'&&p.offers?.[action.pick]){const o=p.offers[action.pick];assignOrder(p,o);log(s,`${p.name} picks a ${ORDERS[o.type].name} goal for level ${p.norma+1}: ${orderLabel(o)}.`);homeSpecial(s,p);}break;
    // Trade one other card from your hand for the special card, or pass (no index).
    case 'special': if(s.phase==='special'){const id=p.hand[action.index];if(action.index===undefined)finish(s);else if(id&&id!=='special'){p.hand.splice(action.index,1);toss(s,id);p.hand.push('special');p.freeSpecial=false;s.draws.push({player:p.player,card:'special'});log(s,`${p.name} trades ${CARDS[id].name} for the special card ${p.move}.`);feedback(s,'Special card!',`${p.name} trades a card for ${p.move}`,p.moveIcon);finish(s);}}break;
    case 'discard': if(s.phase==='discard'&&p.hand[action.index]){toss(s,p.hand.splice(action.index,1)[0]);if(p.hand.length<=3)s.phase='end';}break;
    case 'next': if(s.phase==='end')next(s);break;
    case 'party': if(s.phase==='party'&&['safe','risk'].includes(action.choice)){
      const d=action.choice==='risk'?die(s,'Party luck'):0;
      const amount=(action.choice==='safe'?3:d<=2?-3:d<=4?5:8)*p.norma*(eventOn(s,'bloco')?2:1);
      const actual=Math.max(-p.stars,amount);p.stars+=actual;
      const title=d<=2&&d?'Where’s my wallet?!':d>=5?'É CAMPEÃO!':'One more dance';
      log(s,`${p.name} ${d?'rolls '+d+' at':'plays it safe at'} the bloco: ${actual>=0?'+':''}${actual} stars.`);
      feedback(s,title,`${p.name}: ${actual>=0?'+':''}${actual} stars`, 'party');finish(s);
    }break;
    case 'minigame': if(s.phase==='minigame'&&s.minigame)playMinigame(s,p,action);break;
    case 'kiosk': if(s.phase==='kiosk'&&['heal','draw'].includes(action.choice)){
      const x2=eventOn(s,'bloco');if(action.choice==='heal'){const healed=Math.min(x2?4:2,p.maxHp-p.hp);p.hp+=healed;log(s,`${p.name} gets a coconut. +${healed} HP. Doctor’s orders.`);feedback(s,'Stay hydrated!',`${p.name} heals ${healed} HP`,'coconut');}
      else {draw(s,p);if(x2)draw(s,p);log(s,`${p.name} browses the coconut stall and draws ${x2?'two cards':'a card'}.`);feedback(s,'Special offer!',`${p.name} draws a card`,'cards');}finish(s);
    }break;
  }
  return s;
}
function rivalIn(b,p){return b.first.player===p.player?b.second:b.first;}
function buff(s,p,key,n){const b=(s.battle.buffs[p.player]??={atk:0,def:0,evd:0});b[key]+=n;}
// Every played card is recorded (v0.91) so the table can show a rival's card big in the middle; the card
// itself is the feedback, so card effects no longer raise a board banner.
function cardPlayed(s,p,id){const n=(s.cardPlays?.at(-1)?.n||0)+1;s.cardPlays=[...(s.cardPlays||[]).slice(-3),{n,player:p.player,id}];}
function play(s,p,i,battle=false){
  // The Golden Shell (v0.80) swaps itself for your special card in place. It doesn't use the turn's card slot.
  if(p.hand[i]==='shell'&&!battle){cardPlayed(s,p,'shell');p.hand[i]='special';s.discard.push('shell');s.draws.push({player:p.player,card:'special'});log(s,`The Golden Shell glows and turns into ${p.name}’s special card, ${p.move}.`);return;}
  const id=p.hand[i];cardPlayed(s,p,id);p.hand.splice(i,1);const c=CARDS[id];p.stars-=c.cost;p.tally.cards++;log(s,`${p.name} plays ${c.name}.`);
  if(battle){const b=s.battle,rival=rivalIn(b,p);b.used.push(p.player);(b.played??=[]).push({player:p.player,id});s.discard.push(id);
    if(id==='limao')buff(s,p,'atk',2);
    if(id==='guarda')buff(s,p,'def',2);
    if(id==='ginga')buff(s,p,'evd',2);
    if(id==='medusa'){buff(s,p,'atk',1);if(rival.hp>1){rival.hp--;log(s,`${rival.name} gets stung. −1 HP!`);}}
    if(id==='guardasol'){buff(s,p,'def',1);buff(s,p,'evd',1);}
    if(id==='dose'){buff(s,p,'atk',3);buff(s,p,'def',-1);}
    if(id==='areia')buff(s,rival,'atk',-2);
    if(id==='rede'){const h=Math.min(2,p.maxHp-p.hp);p.hp+=h;log(s,`${p.name} naps in the hammock. +${h} HP.`);}
    if(id==='maremoto'){buff(s,p,'atk',1);buff(s,p,'evd',1);}
    return;}
  s.usedCard=true;
  if(['casca','ressaca','castelo','siri','gaivota','ourico'].includes(id)){if(s.traps[p.pos])discardTrap(s,s.traps[p.pos]);s.traps[p.pos]={owner:p.player,card:id};return;}
  if(id==='special')signature(s,p);
  if(id==='agua')p.hp=Math.min(p.maxHp,p.hp+2);
  if(id==='pique')p.boost=2;
  if(id==='troco')p.stars+=5;
  if(id==='bis'){draw(s,p);draw(s,p);}
  if(id==='barraca'){s.panels[p.pos]='kiosk';log(s,`${p.name} opens a coconut stall on panel ${p.pos+1}.`);}
  if(id==='troca'){const q=nearestRival(s,p);if(q){[p.pos,q.pos]=[q.pos,p.pos];log(s,`${p.name} swaps places with ${q.name}.`);}}
  if(id==='protetor'){p.guard={def:1,evd:1};}
  if(id==='chinelo')p.lucky=true;
  if(id==='picole'){p.hp=Math.min(p.maxHp,p.hp+1);p.stars+=2;}
  if(id==='concha'){const d=die(s,'Lucky shell');p.stars+=d*2;log(s,`${p.name} finds a lucky shell: +${d*2} stars.`);}
  if(id==='prancha')p.double=true;
  if(id==='fofoca'){const rivals=s.players.filter(q=>q!==p&&q.stars>0);const q=rivals.sort((a,b)=>b.stars-a.stars)[0];if(q){const take=Math.min(3,q.stars);q.stars-=take;p.stars+=take;log(s,`${p.name} spreads gossip about ${q.name} and takes ${take} stars.`);}else log(s,`Nobody has stars to gossip about.`);}
  if(id==='fogueira'){for(const q of s.players)draw(s,q);log(s,`Bonfire stories! Everyone draws a card.`);}
  if(id==='ventania'){let n=0;for(const k of Object.keys(s.traps)){discardTrap(s,s.traps[k]);delete s.traps[k];n++;}for(const k of Object.keys(s.tents)){delete s.tents[k];n++;}p.stars+=2*n;log(s,`A gusty wind clears ${n} ${n===1?'trap':'traps and tents'}. +${2*n} stars for ${p.name}.`);}
  if(id==='chuva'){for(const q of s.players)if(q!==p&&q.hp>1)q.hp--;log(s,`A summer storm rolls in. Every rival loses 1 HP.`);}
  toss(s,id);
  if(id==='boia'){log(s,`${p.name} bobs on a floatie and stays put.`);s.remaining=0;land(s);}
}
// Signature moves fire from the special card, before rolling, as the turn's standby card.
function signature(s,p){runSignature(s,p,kit());}
function move(s){const edges=edgesFrom(s,current(s).pos);if(edges.length>1)s.phase='route';else stepTo(s,edges[0]);}
function stepTo(s,to){const p=current(s);p.pos=to;const how=stepEffect(s,to);if(how==='slide'){s.slides=(s.slides||0)+1;log(s,`${p.name} slides over the seaweed.`);}else s.remaining--;
  if(how==='stop'&&s.remaining>0){s.remaining=0;log(s,`${p.name} sinks into quicksand and stops.`);feedback(s,'Quicksand!',`${p.name}'s move ends here`,'drop');}if(tileType(s,to)==='party')p.tally.bloco++;
  const tent=s.tents[to];if(tent&&tent.owner!==p.player&&s.remaining>0){delete s.tents[to];s.remaining=0;log(s,`${p.name} runs into ${s.players[tent.owner].name}’s tent and has to stop.`);feedback(s,'Whoa, a tent!',`${p.name} stops at the tent`,'umbrella');}
  else if(tent&&tent.owner!==p.player)delete s.tents[to];
  // v0.88: once your goal is done, you may stop at any home you pass, not only your own.
  if(s.remaining>0&&(to===p.home||(tileType(s,to)==='home'&&qualified(p))))s.phase='home';else afterHome(s);}
function afterHome(s){const p=current(s);s.challengers=s.players.filter(q=>q.player!==p.player&&q.hp>0&&q.pos===p.pos).map(q=>q.player);if(s.challengers.length)s.phase='challenge';else continueMove(s);}
function continueMove(s){if(s.remaining>0)s.phase='moving';else land(s);}
// A KO costs half your stars and nothing else: no consolation card.
function ko(s,p,killer){p.hp=0;p.recovery=p.rec;const lost=Math.floor(p.stars/2);p.stars-=lost;if(killer){killer.stars+=lost;if(killer.player!==undefined){killer.wins+=p.player===undefined?1:2;}}log(s,`${p.name} is KO’d${killer?' by '+killer.name:''} and loses ${lost} stars.`);}
// A trap the tide left (Washed Ashore) never came from the deck, so it simply vanishes.
function discardTrap(s,trap){if(!trap.tide)s.discard.push(trap.card||'casca');}
function triggerTrap(s,p){const trap=s.traps[p.pos];if(!trap)return false;delete s.traps[p.pos];const card=trap.card||'casca';discardTrap(s,trap);
  if(card==='ressaca'){const loss=Math.min(p.stars,3*p.norma);p.stars-=loss;log(s,`${p.name} is caught in the undertow. −${loss} stars!`);feedback(s,'Undertow!',`${p.name}: −${loss} stars`,'wave');return false;}
  if(card==='castelo'){const owner=s.players[trap.owner],toll=Math.min(p.stars,2*p.norma);if(owner!==p){p.stars-=toll;owner.stars+=toll;}log(s,`${p.name} pays a ${toll}-star toll at ${owner.name}’s sandcastle.`);feedback(s,'Sandcastle toll!',owner===p?`${p.name} kicks over their own sandcastle`:`${p.name} pays ${owner.name} ${toll} stars`,'home');return false;}
  if(card==='gaivota'){if(p.hand.length){const lost=p.hand.splice(Math.floor(s.rng()*p.hand.length),1)[0];toss(s,lost);log(s,`A seagull snatches ${p.name}’s ${CARDS[lost].name}!`);feedback(s,'Seagull raid!',`${p.name} loses ${CARDS[lost].name}`,'feather');}else log(s,`A seagull circles ${p.name}, but there’s nothing to steal.`);return false;}
  if(card==='siri'){log(s,`A hidden crab jumps out at ${p.name}!`);feedback(s,'Hidden crab!',`${p.name} must fight`,'sword');startBattle(s,p,crab(s));return true;}
  const urchin=card==='ourico',hurt=urchin?1:2;p.hp=Math.max(0,p.hp-hurt);if(urchin){p.slow=2;log(s,`${p.name} steps on a sea urchin. −1 HP and −2 on the next roll!`);feedback(s,'Ouch, urchin!',`${p.name}: −1 HP · −2 next roll`,'star');}
  else{log(s,`${p.name} slips on a banana peel. −2 HP!`);feedback(s,'Slipped and flipped.',`${p.name}: −2 HP`,'lime');}
  if(!p.hp){ko(s,p);finish(s);return true;}return false;}
export const SPRINT_LIMIT=5;
// The flat bounty for beating a wild creature or the boss (v0.88: no longer grows with each one beaten).
export function bounty(s,kind){return kind==='boss'?BOSS_RULES.reward:WILD_REWARD;}
// The match's enemy line-up, drawn from every enemy in src/enemies.json: WILD_PER_GAME wild creatures and one boss.
// It uses its own stream off the seed, like pickCast, so the main random stream is the same whatever it picks.
export function pickEnemies(seed){const r={rng:seededRandom((seed^0xe7e3)>>>0)};
 return {wild:shuffle(r,[...WILD_IDS]).slice(0,WILD_PER_GAME),boss:BOSS_IDS[Math.floor(r.rng()*BOSS_IDS.length)]};}
// The enemies this match can field (its wild creatures, then its boss), as enemies.json entries with their sprites.
export function matchEnemies(s){return [...(s.enemies?.wild||[]).map(id=>WILD[id]),BOSSES[s.enemies?.boss]].filter(Boolean);}
function freshBoss(s){const b=BOSSES[s.enemies?.boss]||BOSSES[BOSS_IDS[0]];return {id:b.id,name:b.name,boss:true,hp:b.hp,maxHp:b.hp,atk:b.atk,def:b.def,evd:b.evd,stars:b.stars};}
function summonBoss(s){const back=s.bossDone;s.bossPending=false;s.bossReturn=null;s.boss=freshBoss(s);log(s,`Boss Encounter! ${s.boss.name} has ${back?'returned':'arrived'}. Every Encounter panel is now a Boss panel.`);feedback(s,'Boss Encounter!',`${s.boss.name} is out. Encounter panels are now Boss panels.`,'boss');}
function freshWild(id){const w=WILD[id];return {id,name:w.name,hp:w.hp,maxHp:w.hp,atk:w.atk,def:w.def,evd:w.evd,stars:w.stars};}
// The same creature object is reused fight after fight, so its HP and stars carry over. A beaten one respawns fresh.
function wildUnit(s,id){s.wild??={};let u=s.wild[id];if(!u||u.hp<=0)u=s.wild[id]=freshWild(id);return u;}
function crab(s){return wildUnit(s,WILD.crab?'crab':enemyLineup(s)[0]);}
const enemyLineup=s=>s.enemies?.wild||WILD_IDS.slice(0,WILD_PER_GAME);
function randomWild(s){const ids=enemyLineup(s);return wildUnit(s,ids[Math.floor(s.rng()*ids.length)]);}
// The warp: the player picks which other warp panel to teleport to. A trap at the destination still springs.
function warpTo(s,p,to){const from=p.pos;p.pos=to;s.warpExits=null;p.tally.warps++;s.warp={player:p.player,from,to};log(s,`${p.name} warps to panel ${to+1}.`);feedback(s,'Warp!',`${p.name} warps to panel ${to+1}`,'warp');if(triggerTrap(s,p))return;finish(s);}
function sprint(s,p,d){const n=s.sprinted,x2=eventOn(s,'bloco');s.remaining=d*(x2?2:1);log(s,`${p.name} hits a Sprint panel${n>1?` (chain ${n})`:''} and dashes ${s.remaining} more!`);feedback(s,n>1?`Sprint x${n}!`:'Sprint!',`${p.name} moves ${s.remaining} more`,'feather');s.phase='moving';}
function land(s){const p=current(s);if(triggerTrap(s,p))return;pickUp(s,p);const type=tileType(s,p.pos),x2=eventOn(s,'bloco');
  // Bonus and Drop pay the die × your level. The breakdown goes on the roll and in the log so the total isn't a surprise.
  if(type==='bonus'){const d=die(s,'Bonus'),party=s.event==='bloco',extra=passiveMod(p,'bonusStars');const gain=d*p.norma*(party?2:1)+extra;const how=`${d} × level ${p.norma}${party?' × 2 Street Party':''}${extra?` + ${extra} ${p.name}`:''}`;s.lastRoll.note=how!==String(d)&&(p.norma>1||party||extra)?`= ${gain} (${how})`:'';p.stars+=gain;log(s,`${p.name} collects ${gain} stars (${how}).`);feedback(s,party?'Star shower!':'Payday!',`${p.name}: +${gain} stars (${how})`);}
  if(type==='drop'){const d=die(s,'Drop'),want=d*p.norma*(x2?2:1),loss=Math.min(p.stars,want);s.lastRoll.note=p.norma>1||x2?`= ${want} (${d} × level ${p.norma}${x2?' × 2 Street Party':''})`:'';p.stars-=loss;log(s,`${p.name} drops ${loss} stars (${d} × level ${p.norma}${x2?' × 2':''}${loss<want?', all they had':''}).`);}
  if(type==='draw'){draw(s,p);if(x2)draw(s,p);log(s,`${p.name} draws ${x2?'two cards (Street Party)':'a card'}.`);}
  if(type==='party'){s.phase='party';return;}
  if(type==='kiosk'){s.phase='kiosk';return;}
  if(type==='minigame'){startMinigame(s);return;}
  // Sprints chain: up to SPRINT_LIMIT per turn, after which the runner rests.
  // With Pick my roll on (s.pickRoll, set by the app), a human runner waits in the 'sprint' phase to choose the die.
  if(type==='sprint'){const n=s.sprinted||0;if(n<SPRINT_LIMIT){s.sprinted=n+1;if(s.pickRoll&&(s.humans??[0]).includes(p.player)){s.phase='sprint';return;}sprint(s,p,die(s,'Sprint'));return;}log(s,`${p.name} is out of breath after ${SPRINT_LIMIT} sprints this turn.`);}
  if(type==='warp'){s.warpExits=BOARD.filter(t=>t.type==='warp'&&t.id!==p.pos).map(t=>t.id);s.phase='warp';return;}
  if(type==='home'){const heal=1+passiveMod(p,'homeHeal'),homeStars=passiveMod(p,'homeStars');p.hp=Math.min(p.maxHp,p.hp+heal);p.stars+=homeStars;s.homeArrival={id:s.steps,player:p.player,done:qualified(p)};if(qualified(p)){const done=p.order;p.norma++;if(p.norma===6){log(s,`${p.name} finishes the final goal and wins the match!`);feedback(s,'Winner!',`${p.name} wins the match`,'trophy');s.winner=p.player;s.phase='won';return;}log(s,`${p.name} reaches level ${p.norma} (${ORDERS[done.type].name} goal done)!`);if(p.norma>=BOSS_RULES.level&&!s.boss&&!s.bossDone&&!s.bossPending){s.bossPending=true;log(s,`The sea goes quiet… something big is coming.`);}feedback(s,'Level up!',`${p.name} reaches level ${p.norma}`,'trophy');p.offers=orderOptions(s,p);s.phase='norma';return;}log(s,`${p.name} rests at home. +${heal} HP${homeStars?`, +${homeStars} stars`:''}.`);homeSpecial(s,p);return;}
  if(type==='boss'){const u=s.boss;log(s,`${u.name} rises from the surf${u.hp<u.maxHp?` (still hurt: ${u.hp}/${u.maxHp} HP)`:''}!`);startBattle(s,p,u);return;}
  if(type==='encounter'){const u=randomWild(s);log(s,`A wild ${u.name.toLowerCase()} appears${u.hp<u.maxHp?` (still hurt: ${u.hp}/${u.maxHp} HP)`:''}!`);startBattle(s,p,u);return;}
  finish(s);
}
function startBattle(s,a,b){s.battle={first:a,second:b,attacker:a,defender:b,round:0,used:[],played:[],buffs:{},attack:0,history:[],exchanges:[],strike:null};log(s,`${a.name} challenges ${b.name}!`);s.battle.picking=[a,b].filter(p=>p.player!==undefined).map(p=>p.player);pickCards(s);}
// Walk the card-choice order. Bots decide on the spot; the human gets the battle-card phase only if they hold a playable battle card.
function pickCards(s){const b=s.battle;while(b.picking.length){const p=s.players[b.picking[0]],options=p.hand.map((_,i)=>i).filter(i=>canPlay(s,p,i,true));
  if(p.player===0){if(options.length||b.attacker.player===0){s.phase='battle-card';return;}}else if(options.length)play(s,p,options[0],true);
  b.picking.shift();}
 s.phase='attack';}
function stat(s,p,key){return p[key]+(s.battle.buffs[p.player]?.[key]||0)+(p.guard?.[key]||0)+(p.workout?.key===key&&eventOn(s,'workout')?1:0);}
function attack(s){const b=s.battle;b.attack=Math.max(1,die(s,'Attack')+stat(s,b.attacker,'atk'));b.strike={attacker:b.attacker.id,defender:b.defender.id,attackRoll:s.lastRoll.value,attackModifier:stat(s,b.attacker,'atk'),attackTotal:b.attack};b.history.push(`${b.attacker.name} attacks for ${b.attack}.`);s.phase='defense';if(b.defender.player!==0)damage(s,bestDefense(s,b.defender,b.attack));}
export function bestDefense(s,p,atk){let defense=0,evade=0;for(let d=1;d<=6;d++){defense+=Math.max(1,atk-Math.max(1,d+stat(s,p,'def')));evade+=Math.max(1,d+stat(s,p,'evd'))>atk?0:atk;}return evade<defense?'evade':'defend';}
// Attack, defense and evasion totals never drop below 1, whatever the modifiers.
function damage(s,mode){const b=s.battle,p=b.defender,d=die(s,mode==='evade'?'Evasion':'Defense'),total=Math.max(1,d+stat(s,p,mode==='evade'?'evd':'def'));const hit=mode==='evade'?(total>b.attack?0:b.attack):Math.max(1,b.attack-total);const hpBefore=p.hp;p.hp=Math.max(0,p.hp-hit);b.exchanges.push({...b.strike,mode,defenseRoll:d,defenseModifier:stat(s,p,mode==='evade'?'evd':'def'),defenseTotal:total,damage:hit,hpBefore,hpAfter:p.hp});const msg=`${p.name} ${mode==='evade'?'evades':'defends'} (${d}${stat(s,p,mode==='evade'?'evd':'def')>=0?'+':''}${stat(s,p,mode==='evade'?'evd':'def')}) and takes ${hit} damage.`;b.history.push(msg);log(s,msg);
  if(p.hp===0){if(p.player===undefined){const kind=p.boss?'boss':'wild',w=p.boss?BOSS_RULES.wins:1;s.defeated??={wild:0,boss:0};const pot=p.stars+(++s.defeated[kind],bounty(s,kind))*(eventOn(s,'bloco')?2:1);b.attacker.stars+=pot;p.stars=0;b.attacker.wins+=w;if(p.boss){log(s,`${b.attacker.name} defeats ${p.name}: +${w} wins, +${pot} stars!`);feedback(s,'Boss defeated!',`${b.attacker.name}: +${w} wins · +${pot} stars`,'trophy');}else log(s,`${b.attacker.name} beats the ${p.name.toLowerCase()}: +1 win, +${pot} stars!`);}else ko(s,p,b.attacker);s.phase='battle-end';return;}
  if(b.round===0){b.round=1;[b.attacker,b.defender]=[b.defender,b.attacker];s.phase='attack';}else s.phase='battle-end';
}
// ---- Mini-games (v0.93) ----
// Landing on a Mini-game panel picks one of five skill games at random (id forces one, for tests), and every
// player takes part. Seats in s.humans (default [0]) play it for real and report {type:'minigame',move:'score',
// player,score}; every other seat gets a simulated score right away. Once all scores are in, the best score wins
// (see PLACE_STARS) and {move:'done'} closes the results.
export function startMinigame(s,id=MINIGAME_IDS[Math.floor(s.rng()*MINIGAME_IDS.length)]){const p=current(s),g=MINIGAMES[id],humans=s.humans??[0];
  const m=s.minigame={id,player:p.player,scores:{},pending:[],over:false,places:null,gains:null,result:null};
  for(const q of s.players){if(humans.includes(q.player))m.pending.push(q.player);else m.scores[q.player]=botScore(s,id);}
  log(s,`${p.name} lands on a Mini-game: everyone plays ${g.name}!`);feedback(s,'Mini-game!',`Everyone plays ${g.name}`,g.icon);s.phase='minigame';
  if(!m.pending.length)resolveMinigame(s);}
// A simulated score: a skill band from BOT_SKILL, then a score inside it.
export function botScore(s,id){const g=MINIGAMES[id];let r=s.rng(),band=0;while(band<3&&r>=BOT_SKILL[band]){r-=BOT_SKILL[band];band++;}
  const lo=band?g.tiers[band-1]:0,hi=band<3?g.tiers[band]-1:Math.min(g.max,g.tiers[2]+Math.ceil(g.tiers[2]/4));
  return lo+Math.floor(s.rng()*(hi-lo+1));}
// Rank everyone: place = 1 + players with a strictly higher score, so a tie shares the place.
function resolveMinigame(s){const m=s.minigame,g=MINIGAMES[m.id];m.places={};m.gains={};
  for(const q of s.players){const sc=m.scores[q.player],place=1+s.players.filter(o=>m.scores[o.player]>sc).length,gain=sc>0?PLACE_STARS[place-1]*q.norma:0;
    m.places[q.player]=place;m.gains[q.player]=gain;q.stars+=gain;}
  m.over=true;const best=s.players.filter(q=>m.places[q.player]===1&&m.scores[q.player]>0);
  const title=best.length?`${best.map(q=>q.name).join(' & ')} ${best.length>1?'tie for first':'wins'}!`:'Nobody scores';
  const text=s.players.map(q=>`${q.name} ${g.say(m.scores[q.player])}${m.gains[q.player]?` (+${m.gains[q.player]})`:''}`).join(', ');
  m.result={title,text};log(s,`${g.name}: ${text}.`);feedback(s,title,best.length?`${best.map(q=>q.name).join(' & ')} +${m.gains[best[0].player]} stars`:'No stars this time',g.icon);}
function playMinigame(s,p,a){const m=s.minigame,g=MINIGAMES[m.id];
  if(m.over){if(a.move==='done'){s.minigame=null;finish(s);}return;}
  const who=a.player??0;if(a.move!=='score'||!Number.isFinite(a.score)||!m.pending.includes(who))return;
  m.scores[who]=Math.max(0,Math.min(g.max,Math.floor(a.score)));m.pending=m.pending.filter(i=>i!==who);
  if(!m.pending.length)resolveMinigame(s);}
// botAction can also stand in for a human seat (tests): it reports a simulated score for it.
function botMinigame(s,p){const m=s.minigame;if(m.over)return {type:'minigame',move:'done'};
  return {type:'minigame',move:'score',player:m.pending[0],score:botScore(s,m.id)};}
// ---- Field events (v0.82) ----
// A match draws EVENT_SLOTS events, each on its own beat. On a chapter that is a multiple of the beat the event
// starts: one-off effects happen right away, and the rest last for the event's chapters.
export function eventOn(s,id){return !!s.events?.some(e=>e.id===id&&e.until>=s.chapter);}
// The draw uses its own seeded stream so it doesn't shift the match's dice.
// picks: the lobby's event slots (an id, or null for Random). Random slots take the next unpicked events.
// allowed (v0.96): the events a Random slot may draw (default: all). The lobby keeps at least 3, so Random slots always fill.
function pickFieldSlots(s,picks=[],allowed=EVENT_IDS){const r={rng:seededRandom((s.seed^0x5eed)>>>0)},fixed=lobbySlots(picks,EVENT_IDS,EVENT_SLOTS),pool=shuffle(r,EVENT_IDS.filter(id=>!fixed.includes(id))).filter(id=>allowed.includes(id)),beats=shuffle(r,[...EVENT_BEATS]);return fixed.map((id,i)=>({id:id||pool.shift(),every:beats[i]})).filter(x=>x.id);}
// Lobby slots, cleaned: n entries, each a known id or null, with no id twice.
export function lobbySlots(picks,ids,n){const out=[];for(let i=0;i<n;i++){const id=picks?.[i];out.push(ids.includes(id)&&!out.includes(id)?id:null);}return out;}
// The human plus three bots. A bot slot holds a character id or null for Random; nobody plays the same character twice.
function pickCast(seed,character,bots){const me=CHARACTERS.find(c=>c.id===character)||CHARACTERS[0],others=CHARACTERS.filter(c=>c!==me).map(c=>c.id),fixed=lobbySlots(bots,others,3),r={rng:seededRandom((seed^0xb075)>>>0)},pool=shuffle(r,others.filter(id=>!fixed.includes(id)));
 return [me,...fixed.map(id=>id||pool.shift()).map(id=>CHARACTERS.find(c=>c.id===id))];}
export function eventsAt(s,chapter){return (s.fieldSlots||[]).filter(x=>chapter%x.every===0).map(x=>x.id);}
export function nextEvent(s){for(let c=s.chapter+1;c<=s.chapter+20;c++){const ids=eventsAt(s,c);if(ids.length)return {chapter:c,ids};}return null;}
const pick=(s,a)=>a[Math.floor(s.rng()*a.length)];
const openPanels=(s,skip=()=>false)=>BOARD.filter(t=>!HOMES.includes(t.id)&&!skip(t.id)).map(t=>t.id);
// Slick Seaweed and Quicksand change how a step counts. Routes use the same rule (routes.js).
export const SLIDE_LIMIT=6;
export function stepEffect(s,id,slides=s.slides||0){const t=tileType(s,id);return t==='seaweed'&&slides<SLIDE_LIMIT?'slide':t==='quicksand'?'stop':null;}
// A firework crate hits its own panel and every panel up to 3 grid cells away in a straight line (a cross).
export function blastArea(c){const o=BOARD[c];return BOARD.filter(t=>(t.gx===o.gx&&Math.abs(t.gy-o.gy)<=3)||(t.gy===o.gy&&Math.abs(t.gx-o.gx)<=3)).map(t=>t.id);}
function hurt(s,p,n,why){if(p.hp<=0)return;p.hp=Math.max(0,p.hp-n);log(s,`${p.name} ${why}. −${n} HP.`);if(!p.hp)ko(s,p);}
function fuseCrates(s){s.crates??={};const lit=[];for(const k of Object.keys(s.crates)){s.crates[k]--;if(s.crates[k]<=0)lit.push(Number(k));}
  if(!lit.length)return false;const hit=new Set(),queue=[...lit];let n=0;
  while(queue.length){const c=queue.shift();if(!(c in s.crates))continue;delete s.crates[c];n++;for(const id of blastArea(c)){hit.add(id);if(id in s.crates)queue.push(id);}}
  log(s,`Boom! ${n===1?'A firework crate goes':`${n} firework crates go`} off.`);const victims=s.players.filter(p=>p.hp>0&&hit.has(p.pos));
  for(const p of victims)hurt(s,p,2,'is caught in the fireworks');
  feedback(s,'Fireworks!',victims.length?victims.map(p=>p.name).join(', ')+' −2 HP':'Nobody was in the blast','bolt');return true;}
function pickUp(s,p){const k=s.pickups?.[p.pos];if(!k)return;delete s.pickups[p.pos];
  if(k==='shell'){draw(s,p);log(s,`${p.name} picks up a shell and draws a card.`);feedback(s,'Shell found!',`${p.name} draws a card`,'star');}
  // The Golden Shell comes out of the deck or discard pile, so the card count never changes; with none left it pays stars.
  if(k==='chest'){const pile=[s.deck,s.discard].find(x=>x.includes('shell'));if(!pile||s.rng()<.5){p.stars+=s.chapter;log(s,`${p.name} opens the pirate chest: +${s.chapter} stars!`);feedback(s,'Pirate chest!',`${p.name}: +${s.chapter} stars`,'trophy');}
   else{pile.splice(pile.lastIndexOf('shell'),1);p.hand.push('shell');s.draws?.push({player:p.player,card:'shell'});log(s,`${p.name} opens the pirate chest and finds a Golden Shell!`);feedback(s,'Pirate chest!',`${p.name} finds a Golden Shell`,'trophy');}}}
function applyEvent(s,id){const alive=s.players.filter(p=>p.hp>0);
  switch(id){
    case 'coconut':for(const p of alive)p.hp=Math.min(p.maxHp,p.hp+1);break;
    case 'coconuts':for(const p of alive)hurt(s,p,1,'is bonked by a falling coconut');break;
    case 'workout':for(const p of s.players){p.workout={key:pick(s,['atk','def','evd'])};log(s,`${p.name} works out: +1 ${p.workout.key.toUpperCase()} for 2 chapters.`);}break;
    case 'fireworks':{const at=pick(s,openPanels(s,i=>i in s.crates));s.crates[at]=1+Math.floor(s.rng()*4);log(s,`A firework crate lands on panel ${at+1}.`);break;}
    case 'bonfire':for(const p of s.players)draw(s,p);break;
    case 'fishing':for(const p of alive){const d=roll(s),stars=d===1?0:d*p.norma;p.stars+=stars;if(d===6)draw(s,p);log(s,`${p.name} rolls ${d} fishing: ${d===1?'an old boot':`+${stars} stars${d===6?' and a card':''}`}.`);}break;
    case 'seaweed':case 'quicksand':{const free=shuffle(s,openPanels(s,i=>!!s.fieldPanels[i]));for(const i of free.slice(0,Math.round(BOARD.length/3)))s.fieldPanels[i]=id;break;}
    case 'games':{const free=shuffle(s,openPanels(s,i=>!!s.fieldPanels[i]||tileType(s,i)==='party'));for(const i of free.slice(0,5))s.fieldPanels[i]='party';break;}
    case 'homes':{const homes=shuffle(s,s.players.map(p=>p.home));s.players.forEach((p,i)=>{p.home=homes[i];});break;}
    case 'flotsam':{const at=pick(s,openPanels(s,i=>!!s.traps[i]));if(at!==undefined){s.traps[at]={owner:null,card:pick(s,['casca','ressaca','ourico']),tide:true};log(s,`The tide leaves a ${CARDS[s.traps[at].card].name} on panel ${at+1}.`);}break;}
    case 'riptide':for(const p of s.players)p.pos=pick(s,BOARD).id;break;
    // At most 9 shells lie on the beach at once.
    case 'shells':{const lying=Object.values(s.pickups).filter(k=>k==='shell').length;for(const at of shuffle(s,openPanels(s,i=>!!s.pickups[i])).slice(0,Math.max(0,Math.min(3,9-lying))))s.pickups[at]='shell';break;}
    case 'chest':{const at=pick(s,openPanels(s,i=>!!s.pickups[i]));if(at!==undefined)s.pickups[at]='chest';break;}
  }}
function startChapterEvents(s){s.events=(s.events||[]).filter(e=>e.until>=s.chapter);s.fieldPanels={};s.pickups??={};s.crates??={};
  const boom=fuseCrates(s);
  let ids=eventsAt(s,s.chapter);
  // Mystery Bottle stands in for a random event that isn't already starting this chapter.
  ids=ids.map(id=>{if(id!=='mystery')return id;const got=pick(s,EVENT_IDS.filter(x=>x!=='mystery'&&!ids.includes(x)));log(s,`A mystery bottle washes up: ${FIELD_EVENTS[got].name}!`);return got;});
  ids=[...new Set(ids)].sort((a,b)=>(a==='quicksand')-(b==='quicksand'));
  for(const id of ids){const e=FIELD_EVENTS[id];s.events=s.events.filter(x=>x.id!==id);s.events.push({id,until:s.chapter+(e.chapters||1)-1});log(s,`${e.name} ${e.text}`);applyEvent(s,id);}
  s.started=ids;s.event=ids[0]||s.events[0]?.id||'calm';
  if(ids.length){const e=FIELD_EVENTS[ids[0]];feedback(s,ids.map(id=>FIELD_EVENTS[id].name).join(' + '),ids.length===1?e.text:ids.length===2?ids.map(id=>FIELD_EVENTS[id].text).join(' '):'Several beach events start at once. Hover the event chip for details.',e.icon);}
  else if(!boom&&!s.events.length)s.event='calm';}
function finish(s){s.phase=current(s).hand.length>3?'discard':'end';}
function next(s){s.feedback=null;s.turn=(s.turn+1)%4;if(s.turn===0){s.chapter++;const extra=Math.floor(s.chapter/5);
  // Catch-up: players at least one order behind the leader get a little cheer from the crowd.
  const lead=Math.max(...s.players.map(p=>p.norma));
  // v0.88: 1 + floor(chapter/5) (it used to add your level, which inflated stars).
  for(const p of s.players)p.stars+=1+extra+(p.norma<lead?2:0);
  log(s,`Chapter ${s.chapter}. Everyone receives their chapter bonus.`);if(!s.boss&&s.bossReturn&&s.chapter>=s.bossReturn)s.bossPending=true;
  startChapterEvents(s);
  const flood=floodedFork(s.chapter);if(flood!==s.flood){s.flood=flood;if(flood===null){log(s,'Low tide. Every detour is open again.');if(!s.feedback)feedback(s,'Low tide','Every detour is open again.','wave');}else{log(s,`High tide floods the ${DETOURS[flood].name} entrance.`);if(!s.feedback)feedback(s,'High tide!',`The ${DETOURS[flood].name} is closed for 3 chapters.`,'wave');}}
 }if(s.bossPending)summonBoss(s);current(s).guard=null;s.battle=null;s.usedCard=false;s.sprinted=0;s.slides=0;s.remaining=0;s.phase='ready';}
export function homeDistance(from,s=null){const seen=new Set([from]),queue=[[from,0]];while(queue.length){const [id,n]=queue.shift();if(HOMES.includes(id))return n;for(const next of s?edgesFrom(s,id):BOARD[id].next)if(!seen.has(next)){seen.add(next);queue.push([next,n+1]);}}return Infinity;}
// Forward distance to the nearest panel matching a test.
function forwardDistance(s,from,test){const seen=new Set([from]),queue=[[from,0]];while(queue.length){const [id,n]=queue.shift();if(n&&test(id))return n;for(const next of edgesFrom(s,id))if(!seen.has(next)){seen.add(next);queue.push([next,n+1]);}}return Infinity;}
function wantedTile(s,p){const o=p.order;if(!o)return null;switch(o.type){case 'wins':return id=>tileType(s,id)==='encounter'||(tileType(s,id)==='boss'&&p.hp>=4);case 'stars':return id=>tileType(s,id)==='bonus';}return null;}
// Bots: head for the warp panel nearest home when an order is ready, otherwise the one nearest a panel their order wants.
function chooseWarp(s,p){const want=wantedTile(s,p),score=id=>{if(qualified(p))return homeDistance(id,s);if(!want)return 0;const seen=new Set([id]),q=[[id,0]];while(q.length){const [t,n]=q.shift();if(n&&want(t))return n;if(n>8)break;for(const x of edgesFrom(s,t))if(!seen.has(x)){seen.add(x);q.push([x,n+1]);}}return 99;};return s.warpExits.reduce((a,b)=>score(b)<score(a)?b:a);}
function chooseRoute(s,p){const edges=edgesFrom(s,p.pos);if(qualified(p))return edges.reduce((a,b)=>homeDistance(a,s)<=homeDistance(b,s)?a:b);if(p.hp<p.maxHp-1){const heal=edges.find(id=>tileType(s,id)==='kiosk');if(heal!==undefined)return heal;}
  const want=wantedTile(s,p);if(want&&s.rng()<.8){const score=id=>want(id)?0:forwardDistance(s,id,want);return edges.reduce((a,b)=>score(a)<=score(b)?a:b);}
  return edges[Math.floor(s.rng()*edges.length)];}
function botMove(s,p){return botWantsSignature(s,p,kit());}
// Engine helpers handed to the abilities in abilities.js.
function kit(){return {log,distance,forwardDistance,homeDistance,qualified,BOARD};}
// Whether a bot wants to play a standby card right now.
function botWants(s,p,id){const nearest=nearestRival(s,p),here=tileType(s,p.pos),traps=Object.keys(s.traps).length+Object.keys(s.tents).length;
  switch(id){
    case 'agua':return p.hp<=p.maxHp-2;
    case 'troco':case 'pique':case 'casca':case 'ressaca':case 'concha':case 'chinelo':case 'castelo':case 'gaivota':case 'ourico':case 'fofoca':return true;
    case 'siri':return p.norma>=2;
    case 'bis':return p.hand.length<=2;
    case 'barraca':return here==='drop';
    case 'troca':return qualified(p)&&!!nearest&&homeDistance(nearest.pos,s)<homeDistance(p.pos,s);
    case 'protetor':return p.hp<=p.maxHp-1;
    case 'picole':return p.hp<p.maxHp||p.stars<5;
    case 'boia':return here==='bonus'||(here==='home'&&p.home===p.pos&&qualified(p))||here==='draw';
    case 'prancha':return !qualified(p)||homeDistance(p.pos,s)>6;
    case 'fogueira':return p.hand.length<=2;
    case 'ventania':return traps>=2;
    case 'chuva':return s.players.filter(q=>q!==p&&q.hp>1).length>=2;
    case 'shell':return true;
    case 'special':return botMove(s,p);
  }
  return false;}
function botOrderPick(p){const [st,w]=p.offers,stars=Math.min(1,p.stars/st.need)+.25,wins=.3+(p.atk>0?.2:0)+(p.hp>=5?.1:0);return stars>=wins?0:1;}
// After a rival battle, the player whose turn it is (if still standing) gets the panel they stopped on.
// Crab fights are the panel's own effect, so they just end the turn.
export function finishBattle(s){useMap(s.map);if(s.phase==='battle-end'){const b=s.battle;s.battle=null;for(const u of [b.first,b.second]){if(u.player!==undefined)continue;if(u.boss){if(u.hp>0)s.boss=u;else{s.boss=null;s.bossDone=true;s.bossReturn=s.chapter+BOSS_RULES.respawn;log(s,`The Boss panels turn back into Encounters. ${u.name} returns in ${BOSS_RULES.respawn} chapters.`);}}else if(s.wild)s.wild[u.id]=u;}if(b.challenge&&current(s).hp>0)land(s);else finish(s);}return s;}
export function botAction(s){useMap(s.map);const p=current(s);switch(s.phase){
  case 'ready':{
    const i=p.hp>0?p.hand.findIndex((id,i)=>canPlay(s,p,i)&&botWants(s,p,id)):-1;
    return i>=0?{type:'card',index:i}:{type:'roll'};}
  case 'route':return {type:'route',to:chooseRoute(s,p)};
  case 'warp':return {type:'warp',to:chooseWarp(s,p)};
  case 'party':return {type:'party',choice:qualified(p)?'safe':s.rng()<.65?'risk':'safe'};
  case 'kiosk':return {type:'kiosk',choice:p.hp<=p.maxHp-2?'heal':'draw'};
  case 'minigame':return botMinigame(s,p);
  case 'home':return {type:'home',stop:qualified(p)||p.hp<p.maxHp||specialOffer(s,p)==='free'};
  // Bots trade their first other card for a special card, unless they already hold one.
  case 'special':return p.hand.includes('special')?{type:'special'}:{type:'special',index:p.hand.findIndex(id=>id!=='special')};
  case 'challenge':{const rival=s.challengers.find(i=>s.players[i].hp<=p.hp&&p.hp>=3);return {type:'challenge',player:rival};}
  case 'norma':return {type:'norma',pick:botOrderPick(p)};
  case 'discard':return {type:'discard',index:Math.max(0,p.hand.findIndex(id=>id!=='special'))};
  case 'moving':return {type:'step'};
  case 'sprint':return {type:'sprint'};
  case 'attack':return {type:'attack'};
  case 'end':return {type:'next'};
  default:return null;
}}
