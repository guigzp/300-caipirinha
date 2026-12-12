// The turn sequencer: runs an action through the engine, then plays out what it did (a rival's card, card
// draws, the warp, dice rolls) before the new state shows, and schedules the automatic steps (walking, bot turns,
// closing battles). It shares the app's UI state through \`ui\`: getters and setters over app.js's variables, plus
// render, pace, isBattle and humanBattle. act and schedule are its whole interface.
import { cloneGame,dispatch,botAction,finishBattle,canPlay } from './engine.js';
import { cardView } from './data.js';
import { nextPlannedStep } from './routes.js';
import { portrait } from './art.js';
import { sound } from './sound.js';
import { cardFrame } from './card-dialog.js';
import { showPlayedCard,hidePlayedCard } from './card-preview.js';

const reducedMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createSequencer(ui){
let rivalTimer=0;
// Sounds belong to the moment a token reaches its panel: when someone moved, wait out the hop
// (the board animates it over pace().step*.7, see app.js) before playing what the landing did.
function hear(before,after,action,options={}){
 // A bot-vs-bot fight that is being skipped starts silently.
 const b=after.battle;
 if(b&&!before.battle&&ui.skipBotFights&&b.first.player!==0&&b.second.player!==0)options={...options,battle:false};
 const moved=after.players.some((p,i)=>p.pos!==before.players[i]?.pos),hop=reducedMotion()?0:ui.pace().step*.7;
 if(!moved||!hop){sound.transition(before,after,action,options);return;}
 const snapshot=structuredClone(after);setTimeout(()=>sound.transition(before,snapshot,action,options),hop);
}
function act(action){
 if(ui.rolling||ui.warp||ui.cardReveal||ui.rivalCard)return;
 ui.battlePick=false;
 const before=cloneGame(ui.game);
 ui.game.pickRoll=ui.pickRoll;
 dispatch(ui.game,action);
 // A rival's card (v0.91): show it big in the middle first, then play out what it did.
 const seen=before.cardPlays?.at(-1)?.n||0,rivals=(ui.game.cardPlays||[]).filter(c=>c.n>seen&&c.player!==undefined&&c.player!==0);
 if(rivals.length){const after=ui.game;ui.game=before;ui.rivalCard=rivals[0];ui.render();showRivalCards(rivals,()=>{if(ui.game!==before)return;ui.game=after;present(before,action);});return;}
 present(before,action);
}
function showRivalCards(cards,done){
 const [first,...rest]=cards,p=ui.game.players[first.player],c=cardView(first.id,p);
 ui.rivalCard=first;sound.play('card');
 showPlayedCard(`<div class="played-by" style="--player:${p.color}"><span class="played-face">${portrait(p)}</span><span><small>CARD PLAYED</small><b>${p.name}</b></span></div><div class="spotlight-card tcg-card card-preview-face" style="--card:${c.color}">${cardFrame(first.id,c,'Played by '+p.name)}</div>`);
 // Its own timer: render() clears the shared one. If the match is swapped meanwhile, done() sees that and does nothing.
 rivalTimer=setTimeout(()=>{hidePlayedCard();rivalTimer=setTimeout(()=>{if(rest.length)return showRivalCards(rest,done);ui.rivalCard=null;done();ui.render();},180);},ui.pace().cardRead);
}
function present(before,action){
 if(ui.routePlan){
  if(ui.game.remaining<before.remaining){
   ui.routePlan=before.players[0].pos===ui.routePlan.from&&ui.game.players[0].pos===ui.routePlan.path[0]?{from:ui.game.players[0].pos,path:ui.routePlan.path.slice(1)}:null;
  }
  if(ui.game.turn!==0||!ui.game.remaining||!['moving','route','home','challenge'].includes(ui.game.phase))ui.routePlan=null;
 }
 sound.action(before,ui.game,action);
 // A discard just closes the picker: no extra animation.
 if(action.type==='discard')ui.discardSelection=null;
 const drawn=ui.game.draws?.filter(draw=>draw.player===0).map(draw=>draw.card)||[];
 if(drawn.length){animateDraw(before,ui.game,action,drawn);return;}
 if(ui.game.warp){animateWarp(before,ui.game,action);return;}
 if(!ui.game.rolls?.length){hear(before,ui.game,action);ui.render();return;}
 const reduced=reducedMotion();
 ui.rolling={rolls:ui.game.rolls,index:0,next:ui.game,before,action,stage:'intent',reduced,timing:{...ui.pace()},duration:reduced?0:ui.pace().roll};
 if(ui.game.rolls.some(r=>['Bonus','Drop','Sprint'].includes(r.label))){
  // Show the final movement before revealing a panel die or changing stars.
  const arrived={...before,phase:'landing',remaining:ui.game.remaining,players:before.players.map((p,i)=>i===ui.game.turn?{...p,pos:ui.game.players[i].pos}:p)};
  // A Bonus or Drop panel announces itself on landing; its die only sets how many stars.
  const panel=ui.game.rolls.find(r=>['Bonus','Drop'].includes(r.label))?.label;
  hear(before,arrived,action,{panel:panel?.toUpperCase()});
  ui.rolling.before=arrived;ui.rolling.starsHeard=!!panel;ui.rolling.stage='arriving';ui.game=arrived;ui.render();
  setTimeout(animateRoll,(reduced?0:ui.rolling.timing.step)+ui.rolling.timing.gap);
  return;
 }
 ui.game=before;
 animateRoll();
}
function animateDraw(before,next,action,cards){
 const reduced=reducedMotion();
 ui.cardReveal={kind:'draw',cards,index:0,stage:'arriving',duration:reduced?200:ui.pace().cardExit,timing:{...ui.pace()},next};
 // Keep the new cards out of the dock until each one has flown in.
 ui.game={...next,phase:'card-reveal',players:next.players.map(p=>p.player===0?{...p,hand:p.hand.slice(0,-cards.length)}:p)};
 ui.inspected=null;ui.discardSelection=null;
 hear(before,ui.game,action);ui.render();
 const moved=before.players[0].pos!==next.players[0].pos;
 ui.timer=setTimeout(showDrawCard,moved&&!reduced?ui.cardReveal.timing.step:0);
}
function showDrawCard(){
 ui.cardReveal.stage='reading';sound.play('card');ui.render();
 ui.timer=setTimeout(leaveDrawCard,ui.cardReveal.timing.cardRead);
}
function leaveDrawCard(){
 if(!ui.cardReveal||ui.cardReveal.kind!=='draw'||ui.cardReveal.stage!=='reading')return;
 ui.cardReveal.stage='leaving';ui.render();
 const face=document.querySelector('.card-reveal-face'),dock=document.querySelector('.hand');
 let flight=null;
 if(face&&dock&&!reducedMotion()){
  const from=face.getBoundingClientRect(),box=dock.getBoundingClientRect();
  // An empty hand is hidden, so aim at the bottom centre where the first card will appear.
  const to=box.width?box:{x:innerWidth/2,y:innerHeight-70,width:0,height:0};
  flight=face.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${to.x+to.width/2-from.x-from.width/2}px,${to.y+to.height/2-from.y-from.height/2}px) scale(.12)`,opacity:.15}],{duration:ui.cardReveal.duration,easing:'cubic-bezier(.5,0,.6,1)',fill:'forwards'});
 }
 ui.timer=setTimeout(()=>{
  // The flight keeps its end frame (fill: forwards). Cancel it, or a re-render that reuses this
  // element (the discard grid, for one) stays shrunk to a speck near the hand.
  flight?.cancel();
  const reveal=ui.cardReveal;reveal.index++;
  if(reveal.index<reveal.cards.length){
   ui.game={...ui.game,players:ui.game.players.map(p=>p.player===0?{...p,hand:reveal.next.players[0].hand.slice(0,reveal.next.players[0].hand.length-reveal.cards.length+reveal.index)}:p)};
   showDrawCard();
  }else{ui.game=reveal.next;ui.cardReveal=null;ui.render();if(ui.game.phase!=='discard')document.querySelector('.hand .game-card:not(:disabled)')?.focus({preventScroll:true});}
 },ui.cardReveal.duration);
}
function animateWarp(before,next,action){
 const reduced=reducedMotion(),timing={...ui.pace()};
 ui.warp={...next.warp,stage:'landing',duration:0,reduced};
 ui.inspected=null;
 // Keep landing effects (including destination traps) hidden until the character reappears.
 const atPanel=pos=>({...before,phase:'landing',remaining:0,feedback:null,players:before.players.map(p=>p.player===ui.warp.player?{...p,pos}:p)});
 ui.game=atPanel(ui.warp.from);hear(before,ui.game,action);ui.render();
 ui.timer=setTimeout(()=>{
  // Spin up and vanish on the start panel…
  ui.warp.stage='out';ui.warp.duration=timing.warpOut;sound.play('warp');ui.render();
  ui.timer=setTimeout(()=>{
   // …then spin back down on the destination.
   ui.warp.stage='in';ui.warp.duration=timing.warpIn;ui.game=atPanel(ui.warp.to);ui.render();
   ui.timer=setTimeout(()=>{
    // The warp sound already played on the way out; still announce trap/KO effects.
    const silentWarp={...next,feedback:next.feedback?.kind==='warp'?null:next.feedback};
    // Already standing on the destination (it spun in, no hop): play now.
    sound.transition(before,silentWarp,action);ui.game=next;ui.warp=null;ui.render();
   },timing.warpIn);
  },timing.warpOut);
 },reduced?0:timing.step);
}
function animateRoll(){
 ui.rolling.stage='intent';ui.render();
 setTimeout(()=>{
  ui.rolling.stage=ui.rolling.reduced?'landed':'tumbling';
  if(!ui.rolling.reduced)sound.play('roll',{duration:ui.rolling.duration/1000});
  ui.render();
  setTimeout(()=>{
   sound.play('land');ui.rolling.stage='landed';ui.render();
   setTimeout(()=>{
    ui.rolling.stage='exiting';ui.render();
    setTimeout(()=>{
     ui.rolling.index++;
     if(ui.rolling.index<ui.rolling.rolls.length){ui.rolling.stage='between';ui.render();setTimeout(animateRoll,ui.rolling.timing.gap);}
     else {hear(ui.rolling.before,ui.rolling.next,ui.rolling.action,{stars:!ui.rolling.starsHeard});ui.game=ui.rolling.next;ui.rolling=null;ui.render();}
    },ui.rolling.reduced?0:ui.rolling.timing.rollExit);
   },ui.rolling.timing.result);
  },ui.rolling.duration);
 },ui.rolling.timing.intent);
}
function fastForwardBattle(){
 // Resolve a bot-vs-bot fight instantly with the same engine actions and dice.
 const before=cloneGame(ui.game);
 while(ui.isBattle()&&!ui.humanBattle()){if(ui.game.phase==='attack')dispatch(ui.game,{type:'attack'});else if(ui.game.phase==='battle-end'){finishBattle(ui.game);break;}else break;}
 ui.game.rolls=[];hear(before,ui.game,{type:'skip'});ui.render();
}
function schedule(){if(ui.rolling||ui.warp||ui.cardReveal||ui.rivalCard||ui.battleClosing||ui.setup||ui.rules||ui.game.phase==='won')return;
 const phase=ui.game.phase,timing=ui.pace();let fn=null,delay=timing.bot;
 // A mini-game waits for your score and then for you to close the results, even on a bot's turn.
 if(phase==='minigame')return;
 if(ui.isBattle()&&!ui.humanBattle()&&ui.skipBotFights){ui.timer=setTimeout(fastForwardBattle,Math.min(timing.bot,500));return;}
 if(phase==='moving'){fn=()=>act({type:'step'});delay=timing.step;}
 else if(phase==='route'&&ui.game.turn===0&&ui.routePlan){const to=nextPlannedStep(ui.game,ui.routePlan);if(to!==null){fn=()=>act({type:'route',to});delay=timing.step;}else{ui.routePlan=null;ui.render();return;}}
 else if(phase==='battle-end'){fn=()=>{ui.battleClosing=true;ui.render();ui.timer=setTimeout(()=>{ui.battleClosing=false;act({type:'battle-close'});},reducedMotion()?0:timing.fade);};delay=timing.battleEnd;}
 else if(phase==='end'){fn=()=>act({type:'next'});delay=timing.turn;}
 else if(phase==='attack'&&(!ui.humanBattle()||ui.game.battle.attacker.player!==0)){fn=()=>act({type:'attack'});delay=timing.counter;}
 // You attack with no battle card to play: nothing to decide, so your die goes up on its own after half a second.
 else if(humanAutoRoll(ui.game)){fn=()=>act({type:phase});delay=500;}
 else if(ui.game.turn!==0&&!ui.humanBattle()){const action=botAction(ui.game);if(action)fn=()=>act(action);}
 if(fn)ui.timer=setTimeout(fn,delay);
}
return {act,schedule};
}
function humanAutoRoll(g){const b=g.battle,you=g.players[0];if(!b||b.attacker.player!==0)return false;
 if(g.phase==='attack')return true;
 return g.phase==='battle-card'&&b.picking?.[0]===0&&!you.hand.some((_,i)=>canPlay(g,you,i,true));}
