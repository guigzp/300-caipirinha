// Mini-games (v0.93): five beach skill games played with taps and clicks (mouse or touch), no dice.
// Everyone plays: you play yours whoever landed, while the bots' simulated scores tick up beside you.
// The engine only sees the final score ({type:'minigame',move:'score',score}); everything here is presentation,
// so the timers and randomness below use Math.random and never touch the match's seeded stream.
// mountMinigame() runs a game in its own layer (outside the re-rendered HUD, so a re-render can't reset it);
// minigameResult() is the result window shown in the shared choice dialog once the score is in.
import { MINIGAMES, PLACE_STARS } from './data.js';
import { icon, portrait } from './art.js';

const rand=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const el=(tag,cls='',html='')=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html)e.innerHTML=html;return e;};
// Tap handling: pointerdown answers mouse, touch and pen at once and doesn't wait for a click delay.
const onTap=(node,fn)=>node.addEventListener('pointerdown',e=>{e.preventDefault();fn(e);});

// Each game: (stage, hud(text), end(score)) => cleanup. hud shows the live counter; end reports once.
const GAMES={
 // Gone Fishing: reaction time. Fake nibbles bait an early tap; the real bite gives a shrinking window.
 fishing(stage,hud,end){let cast=0,caught=0,state='wait',timers=[];
  stage.innerHTML=`<div class="fx-sea"><div class="fx-line"></div><div class="fx-bobber"><i></i></div><b class="fx-alert">!</b><p class="fx-msg">Wait for it…</p></div>`;
  const sea=stage.firstChild,msg=sea.querySelector('.fx-msg'),later=(fn,ms)=>timers.push(setTimeout(fn,ms));
  const show=()=>hud(`Cast ${Math.min(cast+1,3)} of 3 · ${caught} ${caught===1?'fish':'fish'}`);
  const next=()=>{if(cast>=3){later(()=>end(caught),700);return;}state='wait';sea.className='fx-sea';msg.textContent='Wait for it…';show();
   const bite=rand(1400,3800);for(let t=rand(400,900);t<bite-450;t+=rand(500,1100))later(()=>{if(state==='wait'){sea.classList.remove('is-nibble');void sea.offsetWidth;sea.classList.add('is-nibble');}},t);
   later(()=>{if(state!=='wait')return;state='bite';sea.classList.add('is-bite');msg.textContent='Now!';
    later(()=>{if(state!=='bite')return;state='done';cast++;sea.className='fx-sea is-gone';msg.textContent='It got away!';later(next,900);},[700,580,480][cast]);},bite);};
  onTap(sea,()=>{if(state==='wait'){state='done';cast++;timers.forEach(clearTimeout);timers=[];sea.className='fx-sea is-gone';msg.textContent='Too early! It swam off.';later(next,1000);}
   else if(state==='bite'){state='done';cast++;caught++;sea.className='fx-sea is-caught';msg.textContent='Got one!';show();later(next,900);}});
  next();return ()=>timers.forEach(clearTimeout);},

 // Crab Bonk: tap speed. Crabs pop up faster as time runs down; jellyfish are a trap.
 crabs(stage,hud,end){let score=0,left=15,timers=[],live=true;
  stage.innerHTML=`<div class="cb-sand">${Array.from({length:9},(_,i)=>`<button class="cb-hole" data-hole="${i}" aria-label="Sand hole ${i+1}"><span class="cb-pop"></span></button>`).join('')}</div>`;
  const holes=[...stage.querySelectorAll('.cb-hole')],show=()=>hud(`${left}s · ${score} crabs`);
  const pop=()=>{if(!live)return;const free=holes.filter(h=>!h.dataset.who);if(free.length){const h=pick(free),who=Math.random()<.18?'jelly':'crab',stay=Math.max(520,950-(15-left)*28);
    const tok=Math.random();h._tok=tok;h.dataset.who=who;h.firstChild.innerHTML=icon(who==='jelly'?'drop':'crab');h.classList.add('is-up',`is-${who}`);
    timers.push(setTimeout(()=>{if(h._tok!==tok)return;h.classList.remove('is-up','is-crab','is-jelly','is-hit');delete h.dataset.who;},stay));}
   timers.push(setTimeout(pop,Math.max(300,680-(15-left)*22)));};
  holes.forEach(h=>onTap(h,()=>{const who=h.dataset.who;if(!live||!who||h.classList.contains('is-hit'))return;score=Math.max(0,score+(who==='crab'?1:-2));h.classList.add('is-hit');delete h.dataset.who;show();const tok=h._tok;
   timers.push(setTimeout(()=>{if(h._tok===tok)h.classList.remove('is-up','is-crab','is-jelly','is-hit');},180));}));
  const tick=setInterval(()=>{left--;show();if(left<=0){live=false;clearInterval(tick);timers.push(setTimeout(()=>end(score),500));}},1000);
  show();pop();return ()=>{live=false;clearInterval(tick);timers.forEach(clearTimeout);};},

 // Shell Match: memory. Twelve shells, six pairs, forty seconds.
 shells(stage,hud,end){const kinds=['coconut','star','sun','wave','umbrella','fish'],deck=[...kinds,...kinds].sort(()=>Math.random()-.5);let open=[],pairs=0,left=40,busy=false,done=false,t;
  stage.innerHTML=`<div class="sm-grid">${deck.map((k,i)=>`<button class="sm-card" data-i="${i}" aria-label="Shell ${i+1}"><span class="sm-back">${icon('shell')}</span><span class="sm-face">${icon(k)}</span></button>`).join('')}</div>`;
  const cards=[...stage.querySelectorAll('.sm-card')],show=()=>hud(`${left}s · ${pairs} of 6 pairs`);
  const finish=()=>{if(done)return;done=true;clearInterval(tick);setTimeout(()=>end(pairs),600);};
  cards.forEach((c,i)=>onTap(c,()=>{if(done||busy||open.includes(i)||c.classList.contains('is-found'))return;c.classList.add('is-open');open.push(i);
   if(open.length<2)return;const [a,b]=open;open=[];
   if(deck[a]===deck[b]){cards[a].classList.add('is-found');cards[b].classList.add('is-found');pairs++;show();if(pairs===6)finish();}
   else{busy=true;t=setTimeout(()=>{cards[a].classList.remove('is-open');cards[b].classList.remove('is-open');busy=false;},650);}}));
  const tick=setInterval(()=>{left--;show();if(left<=0)finish();},1000);
  show();return ()=>{clearInterval(tick);clearTimeout(t);};},

 // Sandcastle Slide: a 3×3 sliding puzzle, scrambled by legal moves so it is always solvable.
 slide(stage,hud,end){const board=[1,2,3,4,5,6,7,8,0];let gap=8,prev=-1,left=60,done=false;
  const near=i=>[i-3,i+3,i%3?i-1:-1,i%3<2?i+1:-1].filter(j=>j>=0&&j<9);
  for(let n=0;n<16;n++){const opts=near(gap).filter(j=>j!==prev);const j=pick(opts);[board[gap],board[j]]=[board[j],board[gap]];prev=gap;gap=j;}
  if(board.every((v,i)=>v===(i<8?i+1:0))){const j=near(gap)[0];[board[gap],board[j]]=[board[j],board[gap]];gap=j;}
  stage.innerHTML=`<div class="ss-grid"></div>`;const grid=stage.firstChild,show=()=>hud(`${left}s left`);
  const draw=()=>{grid.innerHTML=board.map((v,i)=>v?`<button class="ss-tile ${near(gap).includes(i)?'can-move':''}" data-i="${i}" style="--x:${(v-1)%3};--y:${Math.floor((v-1)/3)}"><b>${v}</b></button>`:'<span class="ss-gap"></span>').join('');
   grid.querySelectorAll('.ss-tile').forEach(b=>onTap(b,()=>{const i=+b.dataset.i;if(done||!near(gap).includes(i))return;[board[gap],board[i]]=[board[i],board[gap]];gap=i;draw();
    if(board.every((v,k)=>v===(k<8?k+1:0))){done=true;clearInterval(tick);grid.classList.add('is-solved');setTimeout(()=>end(Math.max(1,left)),700);}}));};
  const tick=setInterval(()=>{left--;show();if(left<=0){done=true;clearInterval(tick);end(0);}},1000);
  draw();show();return ()=>clearInterval(tick);},

 // Lime Squeeze: hold to pour, release on the line. Three glasses, each line somewhere new.
 squeeze(stage,hud,end){let glass=0,points=0,level=0,pouring=false,raf=0,last=0,target=0,locked=false,t;
  stage.innerHTML=`<div class="lq-bar"><div class="lq-glass"><div class="lq-juice"></div><div class="lq-line"></div></div><p class="lq-msg"></p><button class="lq-pour">${icon('lime')} Hold to pour</button></div>`;
  const juice=stage.querySelector('.lq-juice'),line=stage.querySelector('.lq-line'),msg=stage.querySelector('.lq-msg'),btn=stage.querySelector('.lq-pour'),show=()=>hud(`Glass ${Math.min(glass+1,3)} of 3 · ${points} points`);
  const setup=()=>{level=0;locked=false;target=Math.round(rand(40,85));line.style.bottom=target+'%';juice.style.height='0%';msg.textContent=`Fill to the line (${target}%)`;show();};
  const step=now=>{if(!pouring)return;const dt=Math.min(50,now-(last||now));last=now;level+=dt*(.028+level*.0004);juice.style.height=Math.min(level,100)+'%';
   if(level>=100){stop();return;}raf=requestAnimationFrame(step);};
  const stop=()=>{if(!pouring)return;pouring=false;cancelAnimationFrame(raf);locked=true;btn.classList.remove('is-down');
   const err=Math.abs(level-target),got=level>=100?0:err<=3?3:err<=7?2:err<=12?1:0;points+=got;glass++;
   msg.textContent=level>=100?'Overflow! 0 points':`${Math.round(level)}%: ${got?`+${got} ${got===1?'point':'points'}`:'too far off'}`;show();
   t=setTimeout(()=>glass>=3?end(points):setup(),1100);};
  btn.addEventListener('pointerdown',e=>{e.preventDefault();if(locked||pouring)return;try{btn.setPointerCapture(e.pointerId);}catch{}pouring=true;last=0;btn.classList.add('is-down');raf=requestAnimationFrame(step);});
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(ev,stop);
  btn.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat&&!locked&&!pouring){e.preventDefault();pouring=true;last=0;raf=requestAnimationFrame(step);}});
  btn.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter')stop();});
  setup();return ()=>{cancelAnimationFrame(raf);clearTimeout(t);};},
};

const prizes=lv=>`<ul class="mg-prizes">${PLACE_STARS.map((n,i)=>n?`<li class="place-${i+1}"><b>${['1st','2nd','3rd','4th'][i]}</b><strong>+${n*lv}★</strong></li>`:'').join('')}</ul>`;
const face=q=>`<span class="mg-face" style="--player:${q.color}">${portrait(q)}</span>`;
// A rival's live readout while you play: counts up to their final score (the slide puzzle shows a finish time).
function rivalText(g,id,final,t,span){if(id==='slide'){const at=final?g.max-final:g.max;return t<at?'solving…':final?`✓ ${final}s left`:'✗ out of time';}
 return String(Math.floor(final*Math.min(1,t/span)));}

// Run the human's game in root. onScore(score) is called once when it ends. Returns a cleanup function.
export function mountMinigame(root,game,onScore){const m=game.minigame,id=m.id,g=MINIGAMES[id],me=game.players[0],rivals=game.players.filter(q=>q.player!==0);
 const lander=game.players[m.player];let stop=null,sent=false,ticker=null;
 const strip=`<ul class="mg-rivals" aria-label="Rivals">${rivals.map(q=>`<li data-rival="${q.player}">${face(q)}<b>${q.name}</b><span class="mg-live">ready</span></li>`).join('')}</ul>`;
 root.innerHTML=`<div class="mg-layer"><section class="mg-panel" role="dialog" aria-modal="true" aria-labelledby="mg-title"><span class="eyebrow">MINI-GAME · EVERYONE PLAYS</span><h2 id="mg-title">${icon(g.icon)} ${g.name}</h2><div class="mg-body"><p class="mg-who">${lander.player===0?'You':lander.name} landed on a Mini-game panel. Best score wins.</p><p class="mg-rules">${g.rules}</p>${prizes(me.norma)}${strip}<button class="primary mg-start">${icon('play')} Start</button></div><button class="mg-quit" type="button">Give up · score 0</button></section></div>`;
 const body=root.querySelector('.mg-body'),start=root.querySelector('.mg-start');start.focus({preventScroll:true});
 start.addEventListener('click',()=>{body.innerHTML=`<div class="mg-hud" aria-live="polite"></div><div class="mg-stage mg-${id}"></div>${strip}`;const hud=body.firstChild;
  const began=performance.now(),spans=Object.fromEntries(rivals.map(q=>[q.player,g.time*(.6+Math.random()*.4)]));
  const tick=()=>{const t=(performance.now()-began)/1000;for(const q of rivals){const el=body.querySelector(`[data-rival="${q.player}"] .mg-live`);if(el)el.textContent=rivalText(g,id,m.scores[q.player]??0,t,spans[q.player]);}};
  ticker=setInterval(tick,250);tick();
  stop=GAMES[id](body.children[1],text=>{hud.textContent=text;},score=>{if(sent)return;sent=true;clearInterval(ticker);onScore(score);});});
 // Give up: a second tap within 3 seconds ends your game now with a score of 0.
 const quit=root.querySelector('.mg-quit');let armed=0;
 quit.addEventListener('click',()=>{if(sent)return;if(!armed){quit.textContent='Tap again to give up';quit.classList.add('is-armed');armed=setTimeout(()=>{armed=0;quit.textContent='Give up · score 0';quit.classList.remove('is-armed');},3000);return;}
  clearTimeout(armed);sent=true;clearInterval(ticker);stop?.();stop=null;onScore(0);});
 return ()=>{clearInterval(ticker);clearTimeout(armed);stop?.();root.innerHTML='';};}

// The results window: everyone's score, place and prize, best first. spectator: no button.
export function minigameResult(game,{spectator=false}={}){const m=game.minigame,g=MINIGAMES[m.id];
 const order=[...game.players].sort((a,b)=>m.places[a.player]-m.places[b.player]||a.player-b.player),top=Math.max(1,...game.players.map(q=>m.scores[q.player]));
 const rows=order.map((q,i)=>`<li class="${q.player===0&&!spectator?'is-you':''} place-${m.places[q.player]}" style="--player:${q.color};--w:${Math.round(100*m.scores[q.player]/top)}%;--d:${i*120}ms"><em>${m.places[q.player]}</em>${face(q)}<b>${q.name}</b><span class="mg-bar"><i></i></span><span class="mg-score">${m.scores[q.player]} <small>${g.unit}</small></span><strong>${m.gains[q.player]?`+${m.gains[q.player]}★`:'—'}</strong></li>`).join('');
 const won=!spectator&&m.places[0]===1&&m.scores[0]>0;
 return `<span class="eyebrow">MINI-GAME · ${g.name.toUpperCase()}</span><div class="choice-symbol">${icon(g.icon)}</div><h2 id="choice-title">${won&&m.result.title.endsWith('wins!')?'You win!':m.result.title}</h2><ol class="mg-board">${rows}</ol>${spectator?'':`<div class="choice-buttons"><button class="primary" data-action="minigame" data-move="done">${icon('check')} ${won?'Nice!':'Next time'}</button></div>`}`;}
