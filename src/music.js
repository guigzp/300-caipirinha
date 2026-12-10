// Background music: an original, synthesized bossa-style loop (no samples, no outside recordings).
// It plays through the sound effects' master gain, so the M key mutes everything, and has its own
// on/off switch (saved) for players who want effects without music.
import { sound } from './sound.js';

const KEY='caipirinha.music';
const BPM=128,STEP=60/BPM/4;           // sixteenth notes
const LOOK=.25;                         // seconds scheduled ahead
const hz=m=>440*2**((m-69)/12);

// Eight bars in D: Dmaj7 | Bm7 | Em7 | A7 | Gmaj7 | Gm6 | F#m7 B7 | Em7 A7
// Each chord: [root (MIDI), voicing (MIDI), length in sixteenths]
const BARS=[
 [[50,[62,66,69,73],16]],
 [[47,[62,66,69,71],16]],
 [[52,[62,67,71,74],16]],
 [[45,[61,64,67,71],16]],
 [[43,[62,66,69,71],16]],
 [[43,[62,64,67,70],16]],
 [[42,[61,64,69,73],8],[47,[63,66,69,71],8]],
 [[40,[62,67,71,74],8],[45,[61,64,67,71],8]],
];
// Guitar comp (bossa rhythm) alternates between two one-bar patterns.
const COMP=[[0,3,6,10,12],[2,6,8,11,14]];
// A lazy marimba line: [bar, sixteenth, MIDI, length in sixteenths]
const TUNE=[[0,0,78,6],[0,6,76,2],[0,8,74,8],[1,2,73,4],[1,6,74,2],[1,8,78,8],
 [2,0,79,6],[2,6,78,2],[2,8,76,6],[2,14,74,2],[3,0,73,8],[3,10,76,6],
 [4,0,78,4],[4,4,81,4],[4,8,79,8],[5,2,77,4],[5,6,76,2],[5,8,74,8],
 [6,0,73,4],[6,4,76,4],[6,8,75,4],[6,12,78,4],[7,0,79,6],[7,6,76,2],[7,8,73,8]];

export const music={
 on:(()=>{try{return localStorage.getItem(KEY)!=='off';}catch{return true;}})(),
 bus:null,next:0,step:0,timer:0,
 toggle(){this.on=!this.on;try{localStorage.setItem(KEY,this.on?'on':'off');}catch{}if(this.on){sound.unlock();this.start();}else this.stop();return this.on;},
 ready(){const ctx=sound.context;return this.on&&ctx&&sound.master&&ctx.state==='running'&&!sound.muted&&sound.volume>0&&!document.hidden;},
 start(){if(!this.timer)this.timer=setInterval(()=>this.tick(),60);},
 stop(){if(this.bus){const t=sound.context.currentTime;this.bus.gain.cancelScheduledValues(t);this.bus.gain.setTargetAtTime(0,t,.15);const old=this.bus;setTimeout(()=>old.disconnect(),900);this.bus=null;}},
 tick(){
  if(!this.ready()){if(this.bus&&(!this.on||sound.muted||document.hidden))this.stop();return;}
  const ctx=sound.context;
  if(!this.bus){this.bus=ctx.createGain();this.bus.gain.setValueAtTime(0,ctx.currentTime);this.bus.gain.setTargetAtTime(.35,ctx.currentTime,1.2);this.bus.connect(sound.master);this.next=ctx.currentTime+.1;}
  if(this.next<ctx.currentTime)this.next=ctx.currentTime+.05;
  while(this.next<ctx.currentTime+LOOK){this.play(this.step,this.next);this.step=(this.step+1)%(16*BARS.length);this.next+=STEP;}
 },
 play(step,at){
  const bar=Math.floor(step/16),s=step%16;let start=0,chord=BARS[bar][0];
  for(const c of BARS[bar]){if(s>=start)chord=c;start+=c[2];}
  const [root,voicing]=chord,chordStart=BARS[bar][0]===chord?0:BARS[bar][0][2],cs=s-chordStart;
  // Bass: root on the one, fifth on the "and" of two and on three.
  if(cs===0)this.bass(hz(root),at,STEP*5.5);
  if(chord[2]===16&&(s===6||s===8))this.bass(hz(root+7),at,STEP*(s===6?1.6:5));
  if(chord[2]===16&&s===14)this.bass(hz(root+12),at,STEP*1.6);
  if(COMP[bar%2].includes(s))this.strum(voicing,at,s%4===0?.05:.036);
  // Shaker on every eighth, a rim click on the clave.
  if(s%2===0)this.shaker(at,s%4===2?.05:.028);
  if([0,3,6,10,12].includes(s)&&bar%2===1)this.rim(at);
  for(const [b,t,m,len] of TUNE)if(b===bar&&t===s)this.mallet(hz(m),at,STEP*len);
 },
 node(type,freq,at,dur,level,filter=2400){
  const ctx=sound.context,o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter();
  o.type=type;o.frequency.setValueAtTime(freq,at);f.type='lowpass';f.frequency.value=filter;
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(level,at+.012);g.gain.exponentialRampToValueAtTime(.0001,at+dur);
  o.connect(f).connect(g).connect(this.bus);o.start(at);o.stop(at+dur+.05);o.onended=()=>{o.disconnect();f.disconnect();g.disconnect();};
 },
 bass(f,at,dur){this.node('triangle',f,at,dur,.34,700);this.node('sine',f,at,dur,.22,400);},
 strum(notes,at,level){notes.forEach((m,i)=>this.node('triangle',hz(m),at+i*.012,.42,level,2000));},
 mallet(f,at,dur){this.node('sine',f,at,Math.min(dur,.9),.11,5000);this.node('sine',f*4,at,.12,.025,6000);},
 shaker(at,level){
  const ctx=sound.context,src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
  src.buffer=sound.noiseBuffer;f.type='highpass';f.frequency.value=6500;
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(level,at+.01);g.gain.exponentialRampToValueAtTime(.0001,at+.07);
  src.connect(f).connect(g).connect(this.bus);src.start(at,Math.random()*.5,.09);src.onended=()=>{src.disconnect();f.disconnect();g.disconnect();};
 },
 rim(at){this.node('square',1650,at,.035,.03,3500);},
};
