function palm(mirrored=false){return `<svg class="arena-palm ${mirrored?'arena-palm-right':'arena-palm-left'}" viewBox="0 0 260 460" aria-hidden="true"><ellipse cx="117" cy="437" rx="102" ry="17" fill="#806c4b" opacity=".16"/><path d="M95 440Q172 275 123 137" fill="none" stroke="#8f7750" stroke-width="21" stroke-linecap="round"/><path d="M102 427q20-7 28-1m-17-28 25 4m-15-34 25 5m-16-36 27 5m-20-35 27 1m-24-34 27-3m-29-26 26-8m-31-22 25-12m-32-19 23-13" fill="none" stroke="#b49a67" stroke-width="5"/><path d="M127 144Q42 34 3 109q60-12 124 35Q93 3 180 11q-40 47-53 133Q205 29 260 104q-70-2-133 40 108-46 126 46-69-40-126-46-87-9-103 68-21-81 103-68Z" fill="#3e8168"/><path d="M127 144Q81 67 24 108m103 36q17-77 51-112m-51 112q60-64 108-40m-108 40q65-8 107 36" fill="none" stroke="#79aa7c" stroke-width="4" stroke-linecap="round"/><circle cx="121" cy="149" r="13" fill="#92724c"/><circle cx="139" cy="154" r="11" fill="#ab8654"/></svg>`;}

export function encounterScene(){return `<div class="encounter-scenery" aria-hidden="true">
 <svg class="arena-landscape" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
  <defs>
   <linearGradient id="arena-sky" x2="0" y2="1"><stop stop-color="#b7deda"/><stop offset="1" stop-color="#f7edc8"/></linearGradient>
   <linearGradient id="arena-sea" x2="0" y2="1"><stop stop-color="#66b5b4"/><stop offset="1" stop-color="#a2d8c1"/></linearGradient>
   <linearGradient id="arena-sand" x2=".2" y2="1"><stop stop-color="#f5e4b6"/><stop offset="1" stop-color="#d7bd89"/></linearGradient>
   <radialGradient id="arena-sun"><stop stop-color="#fff4cc" stop-opacity=".8"/><stop offset="1" stop-color="#fff4cc" stop-opacity="0"/></radialGradient>
   <pattern id="arena-grain" width="89" height="73" patternUnits="userSpaceOnUse"><circle cx="14" cy="24" r="1" fill="#ac915f" opacity=".19"/><circle cx="56" cy="57" r=".8" fill="#fff2c9" opacity=".7"/><path d="m73 18 3-1m-47 40 3 1" stroke="#b49863" stroke-width="1" opacity=".17"/></pattern>
  </defs>
  <path d="M0 0h1440v420H0Z" fill="url(#arena-sky)"/>
  <circle cx="1005" cy="144" r="170" fill="url(#arena-sun)"/><circle cx="1005" cy="144" r="51" fill="#fff2c3"/>
  <g fill="#fff6d9" opacity=".52"><path d="M124 159q9-23 30-14 18-31 41-7 25-6 36 17Z"/><path d="M1117 88q10-20 28-12 15-23 33-5 20-4 32 14Z"/></g>
  <path d="M0 264Q213 244 436 260t444-1q287-12 560 2v135H0Z" fill="url(#arena-sea)"/>
  <path d="M0 268q205-17 436-3t445-1q290-11 559 2" fill="none" stroke="#f0f0cf" stroke-width="2" opacity=".6"/>
  <g fill="none" stroke="#3f7972" stroke-width="3" stroke-linecap="round" opacity=".65"><path d="M617 140q11-12 23 0 13-12 24-1m89-36q8-9 17-1 8-8 17-1m29 66q7-8 15-1 8-8 15-1"/></g>
  <g stroke="#d2e9cf" stroke-width="2" opacity=".55" fill="none"><path d="M88 301h91m78-17h56m39 36h130m455-22h98m96 20h142m-575-31h62"/></g>
  <path d="M0 326q228 34 460-1t470 8q250 36 510-20v587H0Z" fill="url(#arena-sand)"/>
  <path class="arena-surf" d="M0 322q228 34 460-1t470 8q250 36 510-20" fill="none" stroke="#f9f3d3" stroke-width="14" opacity=".85"/>
  <path d="M0 353q232 28 459-5t469 11q248 32 512-17" fill="none" stroke="#dccd9b" stroke-width="3" opacity=".65"/>
  <path d="M0 777q203-71 414-5t482 0q291-66 544-10v138H0Z" fill="#cbb07b" opacity=".2"/>
  <path d="M0 738q229-53 412-2m602 0q224-52 426 0" fill="none" stroke="#f8e9bc" stroke-width="5" opacity=".35"/>
  <path d="M0 362h1440v538H0Z" fill="url(#arena-grain)"/>
  <g transform="translate(302 704) rotate(-17)" fill="#efd9a5" stroke="#af9265" stroke-width="2"><path d="M-17 10q-13-22 1-28 12-11 24 0 17 5 6 28Z"/><path d="M0 9v-28m0 28L-11-15M0 9 10-15" fill="none" opacity=".6"/></g>
  <g transform="translate(1154 652) rotate(14)"><path d="m0-16 7 10 12-2-7 11 3 12-12-4-10 7V5l-11-8 13-3Z" fill="#d7997b" stroke="#ba8068" stroke-width="2"/><circle cx="0" cy="1" r="2" fill="#eec19b"/></g>
  <g fill="#ae976a" opacity=".25"><ellipse cx="388" cy="792" rx="5" ry="9" transform="rotate(-22 388 792)"/><ellipse cx="409" cy="779" rx="5" ry="9" transform="rotate(-22 409 779)"/><ellipse cx="423" cy="753" rx="5" ry="9" transform="rotate(-22 423 753)"/><ellipse cx="444" cy="740" rx="5" ry="9" transform="rotate(-22 444 740)"/></g>
 </svg>
 ${palm()}${palm(true)}
 <div class="arena-edge-shade"></div>
 </div>`;}
