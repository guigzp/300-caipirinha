// Presentation-only "juice": turn banners, level-up celebration, star bursts that fly
// to the player's chip, rolling counters and end-of-match awards. Reads game state after each
// render and never changes it, so the engine (and its tests) are unaffected.
import { portrait } from './art.js';

let memory=null,layer=null;
const reduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function overlay(){
 if(layer&&document.body.contains(layer))return layer;
 layer=document.createElement('div');layer.className='fx-overlay';layer.setAttribute('aria-hidden','true');document.body.append(layer);return layer;
}
function spawn(html,ms,cls=''){const el=document.createElement('div');el.className=cls;el.innerHTML=html;overlay().append(el);setTimeout(()=>el.remove(),ms);return el;}
const snapshot=game=>({seed:game.seed,turn:game.turn,chapter:game.chapter,phase:game.phase,players:game.players.map(p=>({stars:p.stars,hp:p.hp,norma:p.norma}))});

// Banners queue so two turn cards never overlap.
let bannerUntil=0;
function banner(html,cls,ms=1300){const now=performance.now(),wait=Math.max(0,bannerUntil-now);bannerUntil=now+wait+ms*.8;
 setTimeout(()=>spawn(html,ms,`fx-banner ${cls}`),wait);}

function turnBanner(p,you){banner(`<div class="banner-strip" style="--player:${p.color}"><div class="banner-face">${portrait(p)}</div><div><small>${you?'YOUR TURN':'NEXT UP'}</small><b>${you?'Your turn, '+p.name+'!':p.name+'’s turn'}</b></div></div>`,'turn-banner',1250);}

function confetti(n=46){const colors=['#d8f36b','#fff36b','#ff8fb1','#5fd0e6','#ffffff','#f3a8b7'];
 return Array.from({length:n},(_,i)=>`<i style="--x:${(Math.random()*2-1)*46}vw;--y:${-20-Math.random()*45}vh;--r:${Math.round(Math.random()*720-360)}deg;--d:${(.9+Math.random()*.8).toFixed(2)}s;--c:${colors[i%colors.length]};left:${48+Math.random()*4}%"></i>`).join('');}
function levelUp(p,sound){spawn(`<div class="confetti">${confetti()}</div><div class="levelup-card" style="--player:${p.color}"><div class="banner-face">${portrait(p)}</div><small>LEVEL UP</small><b>LEVEL ${p.norma}!</b><span>${p.name}</span></div>`,2300,'fx-levelup');}

// Little stars fly from the pawn to its chip, then the chip's counter rolls up.
function centerOf(el){const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,ok:r.width>0};}
function starBurst(player,from,to,gain,sound){
 const pawn=document.querySelector(`[data-player="${player}"] .pawn-body`),chip=document.querySelector(`[data-chip="${player}"] .chip-stars`)||document.querySelector(`[data-chip="${player}"]`);
 if(!pawn||!chip)return rollCounter(player,from,to);
 const a=centerOf(pawn),b=centerOf(chip);if(!a.ok||!b.ok)return rollCounter(player,from,to);
 const count=Math.min(8,Math.max(3,Math.round(Math.abs(to-from)/3)));
 for(let i=0;i<count;i++){
  const el=document.createElement('div');el.className=`fx-star ${gain?'':'is-loss'}`;el.textContent='★';overlay().append(el);
  const s=gain?a:b,e=gain?b:a,mx=(s.x+e.x)/2+(Math.random()*2-1)*120,my=Math.min(s.y,e.y)-80-Math.random()*60;
  const anim=el.animate([{transform:`translate(${s.x}px,${s.y}px) scale(.4)`,opacity:0},{transform:`translate(${mx}px,${my}px) scale(1.15)`,opacity:1,offset:.45},{transform:`translate(${e.x}px,${e.y}px) scale(.6)`,opacity:.9}],{duration:650+i*45,delay:i*55,easing:'cubic-bezier(.4,0,.2,1)',fill:'both'});
  anim.onfinish=()=>{el.remove();if(gain&&i%2===0)sound?.play('coin');};
 }
 setTimeout(()=>rollCounter(player,from,to),gain?520:0);
}
function rollCounter(player,from,to){
 const el=document.querySelector(`[data-stars="${player}"]`),chip=document.querySelector(`[data-chip="${player}"]`);if(!el)return;
 chip?.classList.remove('chip-bump','chip-drop');void chip?.offsetWidth;chip?.classList.add(to>from?'chip-bump':'chip-drop');
 const start=performance.now(),dur=Math.min(900,250+Math.abs(to-from)*25);
 const tick=t=>{const k=Math.min(1,(t-start)/dur),v=Math.round(from+(to-from)*(1-(1-k)**3));const live=document.querySelector(`[data-stars="${player}"]`);if(live)live.textContent=v;if(k<1)requestAnimationFrame(tick);};
 requestAnimationFrame(tick);
}

export function juice(game,{sound,paused=false}={}){
 if(typeof document==='undefined')return;
 const now=snapshot(game),prev=memory;memory=now;
 if(!prev||prev.seed!==now.seed||paused)return;
 if(reduced()){return;}
 if(now.phase==='won'&&prev.phase!=='won'){spawn(`<div class="confetti">${confetti(90)}</div>`,2600,'fx-levelup');return;}
 if(now.turn!==prev.turn&&game.phase!=='won'){turnBanner(game.players[now.turn],now.turn===0);sound?.play('whoosh');}
 game.players.forEach((p,i)=>{const b=prev.players[i];
  if(p.norma>b.norma)levelUp(p,sound);
  if(p.stars!==b.stars){// Keep the old number on screen until the stars land.
   const el=document.querySelector(`[data-stars="${i}"]`);if(el)el.textContent=b.stars;starBurst(i,b.stars,p.stars,p.stars>b.stars,sound);}
 });
}

// End-of-match awards: fun titles for the recap, they don't change who won.
const AWARDS=[
 {id:'brawler',title:'Beach Brawler',text:'Most battle wins',value:p=>p.wins},
 {id:'stars',title:'Stargazer',text:'Most stars in the pocket',value:p=>p.stars},
 {id:'captain',title:'Ferry Captain',text:'Most ferry rides',value:p=>p.tally?.ferries||0},
 {id:'bloco',title:'Party Royalty',text:'Most Party panels',value:p=>p.tally?.bloco||0},
 {id:'cards',title:'Card Shark',text:'Most cards drawn',value:p=>p.tally?.cards||0},
];
export function awards(game){return AWARDS.map(a=>{const best=Math.max(...game.players.map(a.value));if(best<=0)return null;const top=game.players.filter(p=>a.value(p)===best);return top.length===game.players.length?null:{...a,best,players:top};}).filter(Boolean);}
export function awardsMarkup(game){const list=awards(game);if(!list.length)return '';
 return `<div class="awards" aria-label="Match awards">${list.map((a,i)=>`<div class="award" style="--delay:${.5+i*.18}s;--player:${a.players[0].color}"><div class="award-faces">${a.players.slice(0,2).map(p=>`<span>${portrait(p)}</span>`).join('')}</div><b>${a.title}</b><small>${a.players.map(p=>p.name).join(' & ')} · ${a.text.toLowerCase()} (${a.best})</small></div>`).join('')}</div>`;}
