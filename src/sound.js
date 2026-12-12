import {tileType} from './engine.js';
const KEY='caipirinha.audio';
const SAMPLES=new URL('./audio/',import.meta.url);
const CLIPS=['PLAYER1','PLAYER2','PLAYER3','PLAYER4','BONUS','DROP','DRAW','CHECK','BATTLE','se/HIT','se/EVASION','se/HEALING','se/CARDGET','se/NORMACLEAR','se/ENCOUNTER','se/DISCARD','se/WIN','se/BATTLEWIN'];
const clamp=v=>Math.max(0,Math.min(1,Number.isFinite(v)?v:.45));

export class SoundEffects{
 constructor({context=null,persist=true}={}){
  this.context=context;this.persist=persist;this.voices=new Set();this.samples=new Map();this.volume=.45;this.muted=false;
  if(persist)try{const saved=JSON.parse(localStorage.getItem(KEY));if(saved){this.volume=clamp(saved.volume);this.muted=!!saved.muted;}}catch{}
  if(context)this.connect();
 }
 connect(){
  const ctx=this.context;
  this.master=ctx.createGain();this.output=ctx.createDynamicsCompressor();
  this.output.threshold.value=-18;this.output.knee.value=18;this.output.ratio.value=6;this.output.attack.value=.003;this.output.release.value=.12;
  this.master.gain.value=this.muted?0:this.volume*.55;this.master.connect(this.output);this.output.connect(ctx.destination);
  this.noiseBuffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
  const data=this.noiseBuffer.getChannelData(0);let seed=731,last=0;
  for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;last=last*.35+((seed/4294967296)*2-1)*.65;data[i]=last;}
 }
 unlock(){
  if(this.muted||this.volume===0)return;
  try{
   if(!this.context){const Context=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Context)return;this.context=new Context({latencyHint:'interactive'});this.connect();}
   if(this.context.state==='suspended'&&!this.context.startRendering)this.context.resume().catch(()=>{});
   this.preload(CLIPS);
  }catch{}
 }
 // Recorded clips in src/audio/sys (or src/audio/se for names given as 'se/NAME'), decoded once and kept for reuse.
 load(name){
  if(!this.samples.has(name)){
   const ready=typeof fetch==='function'&&this.context?fetch(new URL(`${name.includes('/')?name:`sys/${name}`}.oga`,SAMPLES)).then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status)).then(b=>this.context.decodeAudioData(b)).catch(()=>null):Promise.resolve(null);
   this.samples.set(name,ready);
  }
  return this.samples.get(name);
 }
 preload(names){for(const name of names)this.load(name);}
 sample(name,{delay=0,level=1}={}){
  if(this.muted||this.volume===0||!this.context||globalThis.document?.hidden)return;
  this.load(name).then(buffer=>{
   if(!buffer||this.muted||this.volume===0||this.context.state!=='running'||this.voices.size>=40)return;
   const source=this.context.createBufferSource(),gain=this.context.createGain();source.buffer=buffer;gain.gain.value=level;
   source.connect(gain);gain.connect(this.master);this.voices.add(source);
   source.onended=()=>{this.voices.delete(source);source.disconnect();gain.disconnect();};
   source.start(this.context.currentTime+.006+delay);
  });
 }
 turnVoice(turn,delay=.15){const name=CLIPS[turn];if(name)this.sample(name,{delay});}
 save(){if(this.persist)try{localStorage.setItem(KEY,JSON.stringify({volume:this.volume,muted:this.muted}));}catch{}}
 updateGain(){
  if(this.master){const t=this.context.currentTime;this.master.gain.cancelScheduledValues(t);this.master.gain.setTargetAtTime(this.muted?0:this.volume*.55,t,.012);}
  if(this.muted||this.volume===0)this.stop();this.save();
 }
 toggle(){if(this.muted||this.volume===0){this.muted=false;if(!this.volume)this.volume=.45;this.unlock();}else this.muted=true;this.updateGain();}
 stop(){for(const source of this.voices)try{source.stop();}catch{}this.voices.clear();}
 visibility(hidden){
  if(hidden){this.stop();if(this.context?.state==='running'&&!this.context.startRendering)this.context.suspend().catch(()=>{});}
  else if(this.context&&!this.muted)this.unlock();
 }
 voice(source,gain,at,duration,level){
  if(this.voices.size>=40){source.disconnect();gain.disconnect();return;}
  const ctx=this.context;gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,level),at+.006);gain.gain.exponentialRampToValueAtTime(.0001,at+duration);gain.gain.setValueAtTime(0,at+duration+.005);
  source.connect(gain);gain.connect(this.master);this.voices.add(source);
  source.onended=()=>{this.voices.delete(source);source.disconnect();gain.disconnect();};
  source.start(at);source.stop(at+duration+.015);
 }
 tone(frequency,at,duration=.12,level=.16,type='sine',end=frequency){
  const ctx=this.context,osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=type;osc.frequency.setValueAtTime(frequency,at);osc.frequency.exponentialRampToValueAtTime(Math.max(30,end),at+duration);this.voice(osc,gain,at,duration,level);
 }
 noise(at,duration=.04,level=.16,frequency=1800){
  const ctx=this.context,source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();source.buffer=this.noiseBuffer;filter.type='lowpass';filter.frequency.value=frequency;
  source.connect(filter);filter.connect(gain);gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(level,at+.003);gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
  if(this.voices.size>=40){source.disconnect();filter.disconnect();gain.disconnect();return;}
  gain.connect(this.master);this.voices.add(source);source.onended=()=>{this.voices.delete(source);source.disconnect();filter.disconnect();gain.disconnect();};source.start(at);source.stop(at+duration+.01);
 }
 play(name,{duration=.76,delay=0,damage=1}={}){
  if(this.muted||this.volume===0||!this.context||globalThis.document?.hidden)return false;
  if(this.context.state!=='running'&&!this.context.startRendering)return false;
  const t=this.context.currentTime+.006+delay;
  const notes=(frequencies,spacing=.065,length=.16,level=.12)=>frequencies.forEach((f,i)=>this.tone(f,t+i*spacing,length,level,'triangle'));
  switch(name){
   case 'select':this.tone(520,t,.045,.07,'sine',700);break;
   case 'start':notes([392,494,587,784],.07,.24,.12);break;
   case 'roll':for(const [i,f] of [215,285,190,250,180,220,160].entries()){const at=t+[0,.07,.15,.25,.37,.5,.64][i]*(duration/.76);this.noise(at,.025,.13,1500);this.tone(f,at,.035,.12,'sine',f*.65);}break;
   case 'land':this.noise(t,.045,.19,1000);this.tone(150,t,.08,.2,'sine',65);break;
   case 'step':this.tone(260,t,.045,.095,'sine',150);this.noise(t,.018,.055,1200);break;
   case 'card':this.noise(t,.075,.12,3000);this.tone(650,t+.03,.1,.08,'triangle',950);break;
   case 'gain':notes([784,1175],.055,.13,.12);break;
   case 'lose':this.tone(440,t,.2,.12,'triangle',170);break;
   case 'heal':notes([440,554,659],.06,.2,.11);break;
   case 'battle':this.tone(165,t,.14,.19,'triangle',110);this.tone(220,t+.1,.17,.13,'triangle',145);break;
   case 'hit':this.noise(t,.1,.19,Math.min(2600,1100+damage*180));this.tone(145,t,.16,.22,'sine',55);break;
   case 'evade':this.noise(t,.12,.07,3600);this.tone(520,t,.14,.09,'sine',1250);break;
   case 'ko':notes([330,277,220,165],.085,.2,.13);break;
   case 'norma':notes([523,659,784,1047],.075,.28,.13);break;
   case 'warp':this.tone(260,t,.23,.11,'sine',1250);this.tone(1175,t+.17,.2,.08,'sine',590);break;
   case 'turn':notes([659,880],.075,.12,.085);break;
   case 'event':notes([587,784,988],.07,.23,.11);break;
   case 'whoosh':this.noise(t,.22,.07,2400);this.tone(300,t,.2,.05,'sine',900);break;
   case 'coin':this.tone(1568,t,.05,.06,'triangle',1760);this.tone(2093,t+.04,.07,.05,'triangle');break;
   default:return false;
  }
  return true;
 }
 action(before,after,action){
  const played=!before.usedCard&&after.usedCard||after.battle?.used.some(id=>!before.battle?.used.includes(id));
  if(played)this.play('card');
  else if(action.type==='discard'&&after.players[after.turn].hand.length<before.players[before.turn].hand.length)this.sample('se/DISCARD');
  // Trading a card in at home for the special card throws that card away.
  else if(action.type==='special'&&action.index!==undefined&&after.discard?.length>before.discard?.length)this.sample('se/DISCARD');
 }
 transition(before,after,action,{stars=true,panel=null,battle=true}={}){
  if(panel)this.sample(panel);
  const exchanges=after.battle?.exchanges||[],previous=before.battle?.exchanges?.length||0;
  if(exchanges.length>previous)this.sample(exchanges.at(-1).damage?'se/HIT':'se/EVASION');
  else {const damage=after.players.reduce((max,p,i)=>Math.max(max,before.players[i].hp-p.hp),0);if(damage>0)this.play('hit',{damage});}
  // A knockout inside a battle is a battle won; one outside it (a trap, a blast) keeps the plain KO sting.
  const battleKO=!!(after.battle&&before.battle&&[after.battle.first,after.battle.second].some((p,i)=>p.hp===0&&[before.battle.first,before.battle.second][i].hp>0));
  const knockedOut=battleKO||after.players.some((p,i)=>p.hp===0&&before.players[i].hp>0);
  if(battleKO)this.sample('se/BATTLEWIN',{delay:.3});
  else if(knockedOut)this.play('ko',{delay:.13});
  const home=after.homeArrival;
  const arrived=home&&(home.id!==before.homeArrival?.id||home.player!==before.homeArrival?.player);
  if(arrived)this.sample('CHECK');
  if(after.phase==='won'&&before.phase!=='won'){this.sample('se/WIN',{delay:arrived?.35:0});return;}
  if(after.players.some((p,i)=>p.norma>before.players[i].norma)){this.sample('se/NORMACLEAR',{delay:.35});return;}
  // A Crab or Boss panel announces itself on landing; the fight starting is its own sound.
  if(battle&&after.battle&&!before.battle){
   const fighter=after.players[before.turn],panel=!after.battle.challenge&&['encounter','boss'].includes(tileType(after,fighter?.pos));
   if(panel)this.sample('BATTLE');
   this.sample('se/ENCOUNTER',{delay:panel?.3:0});
  }
  // Landing on a card panel announces the panel; getting the card is its own sound.
  const mover=after.players[before.turn];
  if(mover&&mover.pos!==before.players[before.turn].pos&&tileType(after,mover.pos)==='draw'&&after.draws?.some(d=>d.player===before.turn))this.sample('DRAW');
  if(action.type!=='card'&&after.players.some((p,i)=>p.hand.length>before.players[i].hand.length))this.sample('se/CARDGET');
  const newFeedback=after.feedback&&after.feedback.id!==before.feedback?.id;
  if(newFeedback&&after.feedback.kind==='warp')this.play('warp');
  else if(after.players.some((p,i)=>p.pos!==before.players[i].pos))this.play('step');
  if(after.players.some((p,i)=>p.hp>before.players[i].hp))this.sample('se/HEALING');
  const panelAction=['step','route','home','challenge','party','kiosk','warp','minigame'].includes(action.type);
  if(stars&&panelAction&&!before.battle&&!after.battle&&!knockedOut){const change=after.players[after.turn].stars-before.players[before.turn].stars;if(change)this.play(change>0?'gain':'lose');}
  if(after.chapter!==before.chapter&&after.started?.length)this.play('event');
  if(after.turn!==before.turn&&after.phase!=='won')this.turnVoice(after.turn);
 }
}

export const sound=new SoundEffects();
