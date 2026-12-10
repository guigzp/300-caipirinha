// Ambient sea life drawn in two fixed HTML layers, built once and never re-rendered: one under the
// board (boats, fish, dolphins, cloud shadows) and one above it (seagulls). Each creature moves only
// with CSS transforms on its own layer, so the board itself never repaints for the background.
const BOAT=(sail,hull)=>`<svg viewBox="0 0 80 70" width="80" height="70"><ellipse cx="40" cy="62" rx="34" ry="5" fill="#073a55" opacity=".28"/><path d="M8 50h64l-9 11H17Z" fill="${hull}" stroke="#3b2a1d" stroke-width="2" stroke-linejoin="round"/><path d="M40 6v44" stroke="#3b2a1d" stroke-width="2.4"/><path d="M42 9q22 18 24 37H42Z" fill="${sail}" stroke="#3b2a1d" stroke-width="1.8" stroke-linejoin="round"/><path d="M38 14q-14 16-18 32h18Z" fill="#fffbe6" stroke="#3b2a1d" stroke-width="1.8" stroke-linejoin="round"/><path d="M40 6l10 3-10 3Z" fill="#ff6f61"/><path d="M14 64q6-3 12 0t12 0 12 0 12 0" stroke="#e8fffb" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/></svg>`;
const FISH=`<svg viewBox="0 0 30 14" width="30" height="14"><path transform="matrix(-1 0 0 1 30 0)" d="M2 7q8-7 18-3l8-4-2 7 2 7-8-4Q10 14 2 7Z" fill="#0a3a52"/></svg>`;
const SCHOOL=n=>Array.from({length:n},(_,i)=>`<span style="--i:${i};left:${(i*37)%90}px;top:${(i*23)%46}px">${FISH}</span>`).join('');
const DOLPHIN=`<svg viewBox="0 0 90 44" width="90" height="44"><path d="M6 30q18-26 52-22 10 1 18-4-2 7-8 10 10 3 16 10-12-3-18-1-14 14-40 13 8-3 10-8Q20 28 6 30Z" fill="#4f8fb3" stroke="#234f6b" stroke-width="1.8" stroke-linejoin="round"/><path d="M40 10q4-8 10-8-2 6 0 8" fill="#4f8fb3" stroke="#234f6b" stroke-width="1.6" stroke-linejoin="round"/><circle cx="64" cy="16" r="1.6" fill="#173445"/></svg>`;
const SPLASH=`<svg viewBox="0 0 60 20" width="60" height="20"><path d="M6 14q6-10 10 0M22 12q4-10 8 0M36 14q6-10 10 0" stroke="#e8fffb" stroke-width="2.4" fill="none" stroke-linecap="round"/><ellipse cx="30" cy="16" rx="26" ry="3.5" fill="#e8fffb" opacity=".5"/></svg>`;
const GULL=`<svg viewBox="0 0 64 30" width="64" height="30"><g class="gull-wings"><path d="M32 16Q20 2 4 8q12 1 18 10Z" fill="#fff" stroke="#3a4a52" stroke-width="1.6" stroke-linejoin="round"/><path d="M32 16Q44 2 60 8q-12 1-18 10Z" fill="#fff" stroke="#3a4a52" stroke-width="1.6" stroke-linejoin="round"/></g><ellipse cx="32" cy="17" rx="7" ry="3.6" fill="#fff" stroke="#3a4a52" stroke-width="1.4"/><path d="M38 16l5 1-5 1.4Z" fill="#f2b33d"/></svg>`;

export function seaLife(){
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){const a=document.createElement('div'),b=document.createElement('div');a.className=b.className='sea-life is-still';return [a,b];}
 const below=document.createElement('div');below.className='sea-life sea-below';below.setAttribute('aria-hidden','true');
 below.innerHTML=`
  <div class="cloud-shadow cs1"></div><div class="cloud-shadow cs2"></div>
  <div class="swim school s1">${SCHOOL(6)}</div><div class="swim school s2">${SCHOOL(5)}</div><div class="swim school s3">${SCHOOL(7)}</div>
  <div class="sail boat b1"><div class="bob">${BOAT('#ffd45c','#c8643c')}</div></div>
  <div class="sail boat b2"><div class="bob">${BOAT('#9ddbd8','#2f6f8f')}</div></div>
  <div class="dolphin d1"><div class="leap">${DOLPHIN}</div><div class="splash">${SPLASH}</div></div>
  <div class="dolphin d2"><div class="leap">${DOLPHIN}</div><div class="splash">${SPLASH}</div></div>`;
 const above=document.createElement('div');above.className='sea-life sea-above';above.setAttribute('aria-hidden','true');
 above.innerHTML=`<div class="gull g1">${GULL}</div><div class="gull g2">${GULL}</div><div class="gull g3">${GULL}</div>`;
 return [below,above];
}
