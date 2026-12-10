import { BOARD,HOMES,PANEL,DETOURS,TILE,CARDS } from './data.js';
import { tileType,eventOn,blastArea } from './engine.js';
import { icon,figure,icons as ICONS } from './art.js';
import { syncAttributes,syncLoops } from './dom.js';

function hut(x,y,roof='#e8734f'){return `<g transform="translate(${x} ${y})"><ellipse cy="36" rx="56" ry="14" fill="#1f4d3a" opacity=".22"/><path d="M-40-4h72v38h-72Z" fill="#f6dfae"/><path d="M32-4 50 8v34L32 34Z" fill="#c2925e"/><path d="M-52-6-4-40 62-6Z" fill="${roof}" stroke="#7a3a26" stroke-width="2.5" stroke-linejoin="round"/><path d="M-44-6h98" stroke="#fff3c9" stroke-width="5" stroke-dasharray="10 8"/><path d="M-26 6h26v28h-26Z" fill="#3d6b62"/><path d="M8 6h16v14H8Z" fill="#8fd3e6" stroke="#5d4a33" stroke-width="2"/><path d="M-30 34h68" stroke="#8d5d39" stroke-width="4"/></g>`;}
function umbrella(x,y,c){return `<g transform="translate(${x} ${y})"><ellipse cy="14" rx="28" ry="8" fill="#1f4d3a" opacity=".2"/><path d="m-22 4 34-5 12 12-34 5Z" fill="${c}" opacity=".9"/><path d="M0 10v-34" stroke="#8a6545" stroke-width="3"/><path d="M-32-26q32-38 64 0Z" fill="${c}" stroke="#00000033" stroke-width="2"/><path d="M-11-26q11-38 22 0" fill="#fff6d6"/></g>`;}
// Backdrop: a deep tropical sea seen from above, with sun shafts, caustic ripples and
// soft floating light. The tile board floats over it like a stage.
const bokeh=[[-60,40,60,'#fff7c2',.22],[1010,60,80,'#d8f36b',.18],[-20,470,90,'#fff',.14],[980,430,55,'#ffe08a',.25],[160,-40,40,'#fff',.25],[760,-50,34,'#d8f36b',.3],[60,250,26,'#fff',.3],[900,250,30,'#fff7c2',.3],[300,500,44,'#d8f36b',.16],[640,505,52,'#fff',.14],[1060,-60,46,'#fff',.2],[-100,-70,70,'#ffe08a',.16]];
const limeSlice=(x,y,r,rot)=>`<g transform="translate(${x} ${y}) rotate(${rot})" opacity=".85"><circle r="${r}" fill="#7cc242"/><circle r="${r*.86}" fill="#fffbe0"/><circle r="${r*.76}" fill="#c6e86a"/>${Array.from({length:8},(_,i)=>{const t=i/8*Math.PI*2;return `<path d="M0 0L${(Math.cos(t)*r*.76).toFixed(1)} ${(Math.sin(t)*r*.76).toFixed(1)}" stroke="#fffbe0" stroke-width="${r*.07}"/>`;}).join('')}<circle r="${r*.1}" fill="#fffbe0"/></g>`;
// Extents of the current island, used to frame the view and place the backdrop.
function bounds(){const xs=BOARD.map(t=>t.x),ys=BOARD.map(t=>t.y);const b={x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)};b.cx=Math.round((b.x0+b.x1)/2);b.cy=Math.round((b.y0+b.y1)/2);return b;}
export function scenery(){const B=bounds();return `<defs>
 <radialGradient id="sea" gradientUnits="userSpaceOnUse" cx="${B.cx}" cy="${B.cy}" r="900"><stop stop-color="#8ff0e0"/><stop offset=".35" stop-color="#29b6c4"/><stop offset=".75" stop-color="#0f6f98"/><stop offset="1" stop-color="#0a3f68"/></radialGradient>
 <radialGradient id="bokeh" r=".5"><stop stop-color="#fff" stop-opacity="1"/><stop offset=".7" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
 <linearGradient id="shaft" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fffbe0" stop-opacity=".5"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></linearGradient>
 <pattern id="caustics" width="140" height="80" patternUnits="userSpaceOnUse"><path d="M0 20q18-12 35 0t35 0 35 0 35 0M-35 60q18-12 35 0t35 0 35 0 35 0 35 0" stroke="#d9fffa" stroke-width="2.4" fill="none" opacity=".35" stroke-linecap="round"/></pattern>
 <clipPath id="tile-clip"><rect x="-47" y="-47" width="94" height="94" rx="8"/></clipPath>
 <radialGradient id="tile-glow" r=".55"><stop stop-color="#fff" stop-opacity=".85"/><stop offset=".45" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
 <filter id="stage-shadow" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="18"/></filter>
 </defs>
 <rect class="water-waves" x="-3000" y="-3000" width="6000" height="6000" fill="url(#caustics)"/>
 <g class="sun-shafts">${[[-260,120],[-40,90],[200,140],[460,110],[720,130],[960,100]].map(([x,w],i)=>`<path d="M${x} -400l${w} 0 ${180+i*20} 1100h${-w*2.2}Z" fill="url(#shaft)" opacity=".5"/>`).join('')}</g>
 ${bokeh.map(([x,y,r,c,o])=>`<circle class="bokeh" cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o}"/>`).join('')}
 ${limeSlice(B.x0-165,B.y0+120,46,20)}${limeSlice(B.x1+185,B.cy,38,-30)}${limeSlice(B.x0+65,B.y1+115,30,60)}${limeSlice(B.x1+25,B.y0-60,28,10)}
 <g fill="#06324f" opacity=".45" filter="url(#stage-shadow)" transform="translate(0 34)">${BOARD.map(t=>`<path transform="translate(${t.x} ${t.y})" d="M${-TILE.w-10} 0L0 ${-TILE.h-6}L${TILE.w+10} 0L0 ${TILE.h+6}Z"/>`).join('')}</g>
 `;}
const shade=(hex,amount,to=0)=>{const a=parseInt(hex.slice(1),16),ch=s=>Math.round(((a>>s)&255)*(1-amount)+to*amount);return `rgb(${ch(16)},${ch(8)},${ch(0)})`;};
// Bold filled pictograms for panel types, drawn on an upright badge so they stay readable at an angle.
const STAR='M12 2.2l2.9 6 6.6.8-4.8 4.6 1.2 6.6L12 17l-5.9 3.2 1.2-6.6L2.5 9l6.6-.8Z';
// Panel pictures: Fluent Emoji 3D images (MIT, see CREDITS.md), stored locally in src/img/panels.
export const PANEL_IMAGES={bonus:'glowing_star',drop:'money_with_wings',draw:'joker',encounter:'crab',party:'party_popper',kiosk:'coconut',warp:'ferry',home:'hut',neutral:'palm_tree',sprint:'sprint.svg',boss:'boss.svg',seaweed:'seaweed.svg',quicksand:'quicksand.svg',minigame:'minigame.svg'};
export const panelImage=type=>{const f=PANEL_IMAGES[type]||PANEL_IMAGES.neutral;return `src/img/panels/${f.includes('.')?f:f+'.png'}`;};
export const PICTOS={
 seaweed:{label:'SEAWEED',draw:d=>''},
 quicksand:{label:'QUICKSAND',draw:d=>''},
 bonus:{label:'BONUS',draw:d=>`<path d="${STAR}" fill="#ffd23f" stroke="${d}" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 7v7M8.5 10.5h7" stroke="${d}" stroke-width="2" stroke-linecap="round"/>`},
 drop:{label:'DROP',draw:d=>`<path d="${STAR}" fill="#9fb9f2" stroke="${d}" stroke-width="1.6" stroke-linejoin="round"/><path d="M8.5 11h7" stroke="${d}" stroke-width="2.2" stroke-linecap="round"/>`},
 draw:{label:'CARD',draw:d=>`<rect x="3.5" y="5" width="10" height="14" rx="1.8" transform="rotate(-12 8.5 12)" fill="#e9f7e2" stroke="${d}" stroke-width="1.5"/><rect x="10" y="4" width="10" height="14" rx="1.8" transform="rotate(10 15 11)" fill="#fff" stroke="${d}" stroke-width="1.5"/><path d="M15.6 8.2l.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3Z" fill="#5fbf4f"/>`},
 encounter:{label:'CRAB',draw:d=>`<path d="M5 9.5C2.5 9 2 6 3.5 4.5 3.7 6.3 5 7 6.6 6.9M19 9.5c2.5-.5 3-3.5 1.5-5-.2 1.8-1.5 2.5-3.1 2.4" fill="#e2574c" stroke="${d}" stroke-width="1.4" stroke-linejoin="round"/><path d="M4.5 16l-2.5 2M5.5 18.5l-2 2.5M19.5 16l2.5 2M18.5 18.5l2 2.5" stroke="${d}" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="12" cy="15" rx="7.5" ry="5" fill="#e2574c" stroke="${d}" stroke-width="1.5"/><path d="M10 10.2V8m4 2.2V8" stroke="${d}" stroke-width="1.4"/><circle cx="10" cy="7.4" r="1.4" fill="#fff" stroke="${d}"/><circle cx="14" cy="7.4" r="1.4" fill="#fff" stroke="${d}"/><path d="M10 16.5q2 1.4 4 0" stroke="${d}" stroke-width="1.2" fill="none" stroke-linecap="round"/>`},
 party:{label:'PARTY',draw:d=>`<path d="M3.5 20.5 8 7l9 9Z" fill="#c77de6" stroke="${d}" stroke-width="1.5" stroke-linejoin="round"/><path d="M6 13.5l4.5 4.5M7.2 10l6.8 6.8" stroke="#ffd23f" stroke-width="1.6"/><circle cx="15" cy="5" r="1.4" fill="#ffd23f"/><circle cx="20" cy="9" r="1.4" fill="#5fc4f0"/><circle cx="18.5" cy="3" r="1" fill="#ff7aa2"/><path d="M12 6.5l1.2-3M17.5 12l3-1.2" stroke="${d}" stroke-width="1.5" stroke-linecap="round"/>`},
 kiosk:{label:'COCONUT',draw:d=>`<path d="M4 11h16c0 5.5-3.6 9-8 9s-8-3.5-8-9Z" fill="#7cb342" stroke="${d}" stroke-width="1.5"/><ellipse cx="12" cy="11" rx="8" ry="2.6" fill="#fffbe9" stroke="${d}" stroke-width="1.5"/><path d="M13.5 11l3.8-8.5h2.5" stroke="#e2574c" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`},
 sprint:{label:'SPRINT',draw:d=>`<path d="M13.5 2.5 5 13.5h6l-1.5 8 9-11.5h-6l1-7.5Z" fill="#ffd166" stroke="${d}" stroke-width="1.5" stroke-linejoin="round"/>`},
 warp:{label:'FERRY',draw:d=>`<path d="M12 3v11M12 3.5l6.5 9H12" fill="#fff" stroke="${d}" stroke-width="1.5" stroke-linejoin="round"/><path d="M10.5 6l-5 7h5Z" fill="#ff8a65" stroke="${d}" stroke-width="1.3" stroke-linejoin="round"/><path d="M3 15h18l-3.2 4.5H6.2Z" fill="#35a9e6" stroke="${d}" stroke-width="1.5" stroke-linejoin="round"/><path d="M2.5 22q2.4-1.6 4.8 0t4.8 0 4.8 0 4.8 0" stroke="#35a9e6" stroke-width="1.5" fill="none" stroke-linecap="round"/>`},
 home:{label:'HOME',draw:d=>`<path d="M3 11.5 12 4l9 7.5" fill="none" stroke="${d}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.5 10v10h13V10L12 5Z" fill="#fff3d6" stroke="${d}" stroke-width="1.5" stroke-linejoin="round"/><path d="M4 11.2 12 4.6l8 6.6-1.2 1.4L12 7 5.2 12.6Z" fill="#e8734f" stroke="${d}" stroke-width="1.2" stroke-linejoin="round"/><rect x="10" y="14" width="4" height="6" fill="#8a5c33" stroke="${d}" stroke-width="1.2"/>`},
 boss:{label:'BOSS',draw:d=>`<path d="M5 17C7 10 11 5 18 4c-2 4-2.5 9-.5 13Z" fill="#8fb3c4" stroke="${d}" stroke-width="1.5" stroke-linejoin="round"/><path d="M2 19c2.5-1.5 4.5-1.5 7 0s4.5 1.5 7 0 4.5-1.5 6 0" stroke="#35a9e6" stroke-width="1.6" fill="none" stroke-linecap="round"/>`},
 minigame:{label:'GAME',draw:d=>`<circle cx="12" cy="12" r="9" fill="#fff" stroke="${d}" stroke-width="1.5"/><path d="M12 3c-3 3-4 6-3.5 9.5L3.4 14.5A9 9 0 0 1 12 3Z" fill="#ff7a5c"/><path d="M12 3c3.5 2 5.5 5 5.5 9l3.1 2A9 9 0 0 0 12 3Z" fill="#35a9e6"/>`},
 neutral:{label:'REST',draw:d=>`<path d="M11 21c3-5 1-11 1-11" stroke="#8a5c33" stroke-width="2" fill="none"/><path d="M12 10C6 3 2 7 3 9c3-2 5-1 9 1Zm0 0c-1-7 7-7 9-3-4-1-6 1-9 3Z" fill="#3f9e5a" stroke="${d}" stroke-width="1.3" stroke-linejoin="round"/>`},
};
// The picture stands on the tile; the label pill sits on the near corner.
function badge(type,home=false){const size=home?58:50,cy=home?-16:-13;
 return `<g class="panel-badge"><ellipse cy="4" rx="${home?19:16}" ry="6" fill="#0003"/><image href="${panelImage(type)}" x="${-size/2}" y="${cy-size/2}" width="${size}" height="${size}"/></g>`;}
// Placed traps: an original cartoon banana peel, or a little whirlpool for the undertow.
const PEEL=`<g transform="translate(-30 -40)"><ellipse cx="30" cy="39" rx="21" ry="5" fill="#2b2a1a" opacity=".28"/><path d="M27 24C17 23 9 30 5 38c6-1 13-4 20-8Z" fill="#f2cc2e" stroke="#7a5a12" stroke-width="1.6" stroke-linejoin="round"/><path d="M33 24c10-1 18 6 22 13-6-1-13-3-20-7Z" fill="#f2cc2e" stroke="#7a5a12" stroke-width="1.6" stroke-linejoin="round"/><path d="M26 27c-3 6-4 11 0 15 4-3 6-9 5-15Z" fill="#fae58a" stroke="#7a5a12" stroke-width="1.6" stroke-linejoin="round"/><path d="M25 29C24 17 27 8 30 5c4 3 6 11 5 24Z" fill="#f7d74a" stroke="#7a5a12" stroke-width="1.6" stroke-linejoin="round"/><path d="M29 5l1-4 3 1-1 4Z" fill="#5a4318"/><path d="M28 12c0 5 0 10 1 14" stroke="#fff6c4" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="14" cy="33" r="1.3" fill="#7a5a12"/><circle cx="45" cy="32" r="1.2" fill="#7a5a12"/><circle cx="33" cy="16" r="1" fill="#7a5a12"/></g>`;
// Cherry's beach tent: a striped A-frame in the owner's colour with a little pennant.
const TENT=`<g transform="translate(0 -2)"><ellipse cx="0" cy="2" rx="22" ry="6" fill="#1d2a22" opacity=".3"/><path d="M-19 1 0-27 19 1Z" fill="var(--owner)" stroke="#5a3a22" stroke-width="1.8" stroke-linejoin="round"/><path d="M-9.5-13 0-27 9.5-13Z" fill="#fffbe6" opacity=".85"/><path d="M-19 1-9.5-13H9.5L19 1Z" fill="none"/><path d="M-14.3-6H14.3" stroke="#fffbe6" stroke-width="3" opacity=".85"/><path d="M-6 1 0-9 6 1Z" fill="#3d2a1e"/><path d="M0-27v-9" stroke="#5a3a22" stroke-width="1.6" stroke-linecap="round"/><path d="M0-36l9 3-9 3Z" fill="#ff6f61" stroke="#5a3a22" stroke-width="1"/></g>`;
// Home panels share one lime colour; a little beach house sits on the back corner, flying its owner's flag.
const HOME_TILE='#d5eb86';
function house(owner){return `<g class="home-house" transform="translate(${(-TW*.5).toFixed(1)} ${(-TH*.12).toFixed(1)}) scale(1.05)" style="--owner:${owner.color}">
 <ellipse cx="0" cy="2" rx="24" ry="6" fill="#1d2a22" opacity=".28"/>
 <path d="M-15 1v-6M15 1v-6" stroke="#7a5230" stroke-width="2.4" stroke-linecap="round"/>
 <rect x="-18" y="-24" width="36" height="20" rx="2" fill="#fff4d6" stroke="#6b4a2b" stroke-width="1.8"/>
 <path d="M-18-17h36M-18-11h36" stroke="#e8d4a8" stroke-width="1.2"/>
 <rect x="-5" y="-17" width="10" height="13" rx="1.5" fill="#6b4a2b"/>
 <rect x="-14" y="-20" width="6" height="6" rx="1" fill="#9ddbd8" stroke="#6b4a2b" stroke-width="1.2"/><rect x="8" y="-20" width="6" height="6" rx="1" fill="#9ddbd8" stroke="#6b4a2b" stroke-width="1.2"/>
 <path d="M-24-23 0-40 24-23Z" fill="#e9b872" stroke="#6b4a2b" stroke-width="1.8" stroke-linejoin="round"/>
 <path d="M-17-28h34M-10-33h20" stroke="#c98f4b" stroke-width="1.3"/>
 <path d="M0-40v-12" stroke="#6b4a2b" stroke-width="1.6" stroke-linecap="round"/>
 <path d="M0-52l11 3.5-11 3.5Z" fill="var(--owner)" stroke="#6b4a2b" stroke-width="1"/>
</g>`;}
const WHIRL=`<g transform="translate(0 -6) scale(1.15)"><ellipse cx="0" cy="2" rx="22" ry="11" fill="#3f8fb5" opacity=".35"/><path d="M-18 0a18 9 0 1 0 36 0a13 6.5 0 1 0-26 0a8 4 0 1 0 16 0a3 1.6 0 1 0-6 0" fill="none" stroke="#e8f7ff" stroke-width="2.6" stroke-linecap="round"/><path d="M-18 0a18 9 0 1 0 36 0" fill="none" stroke="#2c6f92" stroke-width="1.4" opacity=".6"/></g>`;
// Direction chevrons on the seam between connected panels.
function seamArrows(game){return BOARD.flatMap(t=>t.next.map((n,i)=>{const q=BOARD[n],x=(t.x+q.x)/2,y=(t.y+q.y)/2,angle=Math.atan2(q.y-t.y,q.x-t.x)*180/Math.PI,closed=i&&game.flood===t.id;
 return closed?`<g class="seam-gate" transform="translate(${x} ${y})"><circle r="7"/><path d="m-2.8-2.8 5.6 5.6m0-5.6-5.6 5.6"/></g>`:`<g class="seam-arrow ${i?'fork-arrow':''}" transform="translate(${x} ${y}) rotate(${angle.toFixed(1)}) scale(1 .8)"><path d="M-7 0H5M1-4 5.5 0 1 4"/></g>`;})).join('');}
const glyph=(name,size=34,y=-6)=>{const inner=icon(name).replace(/^<svg[^>]*>|<\/svg>$/g,'');return `<svg x="${-size/2}" y="${y-size/2}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round" class="panel-glyph"><g stroke="#00000066" stroke-width="4.6">${inner}</g><g stroke="#fffdf4" stroke-width="2.3">${inner}</g></svg>`;};
const detourOf=id=>Object.entries(DETOURS).find(([,d])=>d.panels.includes(id));
// A raised square tile seen isometrically: two side faces plus a top face drawn as a flat
// square (sun-ray glow, pearl ring, inner rim) and mapped onto the diamond.
const TW=TILE.w-3,TH=TILE.h-3*TILE.h/TILE.w,TD=TILE.depth;
const ISO=`matrix(${(TW/100).toFixed(4)} ${(TH/100).toFixed(4)} ${(-TW/100).toFixed(4)} ${(TH/100).toFixed(4)} 0 0)`;
const RAYS=Array.from({length:12},(_,i)=>{const a=i/12*Math.PI*2,b=a+Math.PI/12,r=80;return `M0 0L${(Math.cos(a)*r).toFixed(1)} ${(Math.sin(a)*r).toFixed(1)}L${(Math.cos(b)*r).toFixed(1)} ${(Math.sin(b)*r).toFixed(1)}Z`;}).join('');
const DIAMOND=`M${-TW} 0L0 ${-TH}L${TW} 0L0 ${TH}Z`;
function tileBlock(color,home=false,flooded=false,type='neutral',name=''){const dark=shade(color,.5),light=shade(color,.55,255),label=home?name.toUpperCase():(PICTOS[type]||PICTOS.neutral).label;
 return `<path class="tile-shadow" d="M${-TW} ${TD+6}L0 ${TH+TD+10}L${TW} ${TD+6}L0 ${TD-TH+6}Z"/>
 <path class="tile-side" d="M${-TW} 0L0 ${TH}V${TH+TD}L${-TW} ${TD}Z" style="fill:${shade(color,.3)}"/>
 <path class="tile-side" d="M0 ${TH}L${TW} 0V${TD}L0 ${TH+TD}Z" style="fill:${shade(color,.48)}"/>
 <path d="M${-TW} ${TD}L0 ${TH+TD}L${TW} ${TD}" fill="none" stroke="#0005" stroke-width="1.5"/>
 <g transform="${ISO}">
  <rect class="tile-top" x="-50" y="-50" width="100" height="100" rx="9" style="fill:${color};stroke:${dark}" stroke-width="2.5"/>
  <g clip-path="url(#tile-clip)"><path d="${RAYS}" fill="#fff" opacity=".2"/><rect x="-50" y="-50" width="100" height="100" fill="url(#tile-glow)"/></g>
  <g class="tile-lime">${limeSlice(0,0,40,15)}</g>
  <rect x="-44" y="-44" width="88" height="88" rx="6" fill="none" style="stroke:${light}" stroke-width="${home?4:2.6}"/>
  <g class="tile-decal" transform="rotate(-45)"><text y="${home?8:7}" text-anchor="middle" class="${home?'is-home':''}" style="stroke:${shade(color,.6)}">${label}</text></g>
  ${flooded?'<rect class="flood-water" x="-50" y="-50" width="100" height="100" rx="9"/><path class="flood-ripples" d="M-36-12q9-8 18 0t18 0 18 0 18 0M-36 14q9-8 18 0t18 0 18 0 18 0"/>':''}
 </g>
 <path d="M${-TW} 0L0 ${-TH}L${TW} 0" fill="none" stroke="#fff" stroke-width="1.6" opacity=".55"/>`;}
// Remember which way each figure faces between renders.
// Figures always face the viewer straight on.
function facingFor(){return {left:false,back:false};}
const trapOwner=(game,trap)=>trap.owner==null?'the tide':game.players[trap.owner].name;
// Field-event objects on a panel (v0.82): a firework crate with its fuse, a shell or a pirate chest.
const CRATE=`<g transform="translate(0 -14)"><ellipse cy="14" rx="16" ry="5" fill="#2b2a1a" opacity=".28"/><path d="M-13-6 0-12 13-6V8L0 14-13 8Z" fill="#c9773e" stroke="#5a3418" stroke-width="1.6" stroke-linejoin="round"/><path d="M-13-6 0 0 13-6M0 0v14" fill="none" stroke="#5a3418" stroke-width="1.4"/><path d="M-7-2l-2 8M7-2l2 8" stroke="#ffd166" stroke-width="2.4" stroke-linecap="round"/><path d="M2-11q3-8 8-10" stroke="#5a3418" stroke-width="1.6" fill="none"/><circle cx="10" cy="-21" r="3" fill="#ffb347"/></g>`;
const SHELL=`<g transform="translate(0 -8)"><ellipse cy="9" rx="13" ry="4" fill="#2b2a1a" opacity=".25"/><path d="M0-10C-11-10-14 2-12 7H12C14 2 11-10 0-10Z" fill="#fbe3d0" stroke="#a5674a" stroke-width="1.6" stroke-linejoin="round"/><path d="M0-10V7M-6-8-4 7M6-8 4 7M-10-3-8 7M10-3 8 7" stroke="#a5674a" stroke-width="1.1"/></g>`;
const CHEST=`<g transform="translate(0 -12)"><ellipse cy="13" rx="17" ry="5" fill="#2b2a1a" opacity=".28"/><rect x="-14" y="-2" width="28" height="14" rx="2" fill="#a8652e" stroke="#4d2a10" stroke-width="1.6"/><path d="M-14-2c0-9 28-9 28 0Z" fill="#c17a3a" stroke="#4d2a10" stroke-width="1.6"/><path d="M-14 3h28" stroke="#f2c94c" stroke-width="2.2"/><rect x="-3" y="0" width="6" height="7" rx="1" fill="#f2c94c" stroke="#4d2a10" stroke-width="1"/></g>`;
function fieldMarkers(game,t){const fuse=game.crates?.[t.id],item=game.pickups?.[t.id];
 return `${fuse?`<g class="crate-marker" transform="translate(${t.x-30} ${t.y+8}) scale(1.5)">${CRATE}<g transform="translate(14 -30)"><circle r="9" fill="#fff36b" stroke="#5a3418" stroke-width="1.6"/><text y="4" text-anchor="middle" font-size="12" font-weight="800" fill="#3d2a1e">${fuse}</text></g></g>`:''}${item?`<g class="pickup-marker" transform="translate(${t.x} ${t.y-30}) scale(1.4)">${item==='chest'?CHEST:SHELL}</g>`:''}`;}
function fieldDetails(game,id){const fuse=game.crates?.[id],item=game.pickups?.[id],near=Object.entries(game.crates||{}).filter(([c])=>blastArea(Number(c)).includes(id)).map(([,f])=>f);
 return `${fuse?`<div class="trap-details">${icon('bolt')}<span>Firework crate · goes off in ${fuse} ${fuse===1?'chapter':'chapters'} · 2 damage up to 3 panels away in a straight line</span></div>`:near.length?`<div class="trap-details">${icon('bolt')}<span>In a firework crate's blast · ${Math.min(...near)} ${Math.min(...near)===1?'chapter':'chapters'} to go</span></div>`:''}${item?`<div class="trap-details">${icon(item==='chest'?'trophy':'star')}<span>${item==='chest'?'Pirate chest · stop here for stars equal to the chapter, or a Golden Shell':'Shell · stop here to draw a card'}</span></div>`:''}`;}
export function boardMarkup(game,{previous={},inspected=null,zoom=1,pan={x:0,y:0},legendOpen=false,stepDuration=220,routeChoices=[],ferry=null,poses={}}={}){
 
 const B=bounds();const active=game.players[game.turn];
 const paths='';
 const tiles=[...BOARD].sort((a,b)=>a.y-b.y||a.x-b.x).map(t=>{
  const type=tileType(game,t.id),panel=PANEL[type],home=HOMES.indexOf(t.id),owner=game.players.find(q=>q.home===t.id)||game.players[home],isActive=active.pos===t.id,landed=isActive&&previous[active.player]&&previous[active.player].pos!==t.id&&!ferry,trap=game.traps[t.id],tent=game.tents?.[t.id],stall=!!game.panels?.[t.id],destination=routeChoices.some(c=>c.destination===t.id),detour=detourOf(t.id);
  const undertow=trap?.card==='ressaca',detourEntry=detourOf(t.id),flooded=!!detourEntry&&game.flood===Number(detourEntry[0]);
  const classic=!trap||['casca','ressaca'].includes(trap.card||'casca');const trapDescription=trap?(undertow?'Undertow trap: the next player to land loses 3 stars per level. Placed by ':classic?'Lime-peel trap: the next player to land loses 2 HP. Placed by ':`${CARDS[trap.card].name} trap: ${CARDS[trap.card].text.replace(/^Place a trap here\. /,'')} Placed by `)+trapOwner(game,trap)+'.':'';
  const tentDescription=tent?`Beach tent: the next rival to reach this panel must stop. Pitched by ${game.players[tent.owner].name}.`:'';
  return `<g class="tile world-tile ${landed?'just-landed':''} ${destination?'route-option':routeChoices.length&&!isActive?'not-option':''} ${isActive?'occupied-tile':''} ${trap?'trapped-tile':''} ${inspected===t.id?'inspected-tile':''}" data-tile="${t.id}" tabindex="${routeChoices.length?'-1':'0'}" role="button" aria-label="Panel ${t.id+1}: ${panel.name}${stall?' (new stall)':''}${home>=0?', '+owner.name+'’s home':''}${detour?', '+detour[1].name:''}${trap?', '+trapDescription:''}${tent?', '+tentDescription:''}" style="--tile-color:${panel.color}" data-kind="${type}">
  <g transform="translate(${t.x} ${t.y})">
   ${tileBlock(home>=0?HOME_TILE:panel.color,home>=0,flooded,type,home>=0?owner.name:'')}${home>=0?house(owner):''}
  </g>${trap?(classic?`<g class="trap-marker ${undertow?'undertow-marker':'peel-marker'}" transform="translate(${t.x+30} ${t.y+12}) scale(.85)" aria-hidden="true">${undertow?WHIRL:PEEL}</g>`:`<g class="trap-marker card-trap-marker" transform="translate(${t.x+30} ${t.y+6})" aria-hidden="true"><ellipse cy="12" rx="15" ry="4" fill="#2b2a1a" opacity=".25"/><circle r="13" fill="#f1d9b4" stroke="#c4a26d" stroke-width="2.5"/><g transform="translate(-8 -8) scale(.68)" fill="none" stroke="#2d4a4f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICONS[CARDS[trap.card].icon]||''}</g></g>`):''}${tent?`<g class="tent-marker" transform="translate(${t.x-36} ${t.y+10}) scale(1.4)" style="--owner:${game.players[tent.owner].color}">${TENT}</g>`:''}${fieldMarkers(game,t)}
  </g>`;
 }).join('');
 const labels=seamArrows(game);
 const destinations=ferryRoute(ferry,game)+routeChoices.map((choice,i)=>{
  const t=BOARD[choice.destination],panel=PANEL[tileType(game,t.id)],label=choice.pier?`Pier ${i+1}: sail to panel ${t.id+1}${game.traps[t.id]?'. Trap waiting there':''}. Select this pier.`:`Route ${i+1}: land on ${panel.name}, panel ${t.id+1}, in ${choice.path.length} steps${game.traps[t.id]?'. Lime-peel trap: lose 2 HP':''}. Select this destination. Panel effects resolve on arrival; home and battle choices can stop movement early.`;
  return `<g class="route-destination" data-route-key="${choice.key}" data-destination="${t.id}" transform="translate(${t.x} ${t.y})" role="button" tabindex="0" aria-label="${label}"><path class="destination-glow" d="${DIAMOND}"/><rect class="route-hit" x="-50" y="-70" width="100" height="100" rx="20"/></g>`;
 }).join('');
 const walkMs=Math.max(140,Math.round(stepDuration));
 const pawns=[...game.players].sort((a,b)=>BOARD[a.pos].y-BOARD[b.pos].y).map(p=>{
  const face=facingFor(p,previous[p.player]),walking=!!(previous[p.player]&&previous[p.player].pos!==p.pos&&!ferry),t=BOARD[p.pos],others=game.players.filter(q=>q.pos===p.pos),offset=(others.indexOf(p)-(others.length-1)/2)*26,x=t.x+offset,y=t.y-2,old=previous[p.player],riding=ferry?.player===p.player,travel=riding&&ferry.stage==='sailing',duration=travel?ferry.duration:stepDuration;
  if(riding&&(ferry.stage==='departing'||ferry.stage==='sailing'))return '';
  const hop=riding&&ferry.stage==='arriving'?ferryGeometry(ferry).hopFrom:null,slide=!!(old&&old.pos!==p.pos&&!ferry?.reduced&&!hop);
  return `<g data-player="${p.player}" style="--ferry-duration:${ferry?.duration||0}ms${hop?`;--hx:${hop.x}px;--hy:${hop.y}px`:''}" class="board-token standing-pawn ${riding&&ferry.stage==='arriving'?'ferry-hop':''} ${p.player===game.turn?'current-token':''} ${p.hp===0?'ko-token':''}" transform="translate(${x} ${y})"><title>${p.name} · ${p.hp} HP · ${p.stars} stars</title><g class="pawn-slide ${slide?'is-sliding':''}" style="${slide?`--sx:${Math.round(old.x-x)}px;--sy:${Math.round(old.y-y)}px;--slide:${duration}ms`:''}"><ellipse cy="2" rx="20" ry="8" fill="#0b2e33" opacity=".35"/><ellipse class="pawn-ring" cy="1" rx="18" ry="7" fill="none" stroke="${p.color}" stroke-width="3"/>${travel?`<svg class="ferry-boat" x="-28" y="-14" width="56" height="39" viewBox="0 0 24 24" fill="none" stroke="#f7f4cb" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icon('boat').replace(/^<svg[^>]*>|<\/svg>$/g,'')}</svg>`:''}<g class="pawn-body"><g class="walker ${walking?'is-walking':''} ${face.left?'face-left':''}" style="--walk:${walkMs}ms">${figure(p,{back:face.back,pose:poses[p.player]||(p.hp===0?'ko':'idle')}).replace('<svg class="figure','<svg x="-33" y="-97" width="66" height="99" class="figure')}</g></g>${p.player===game.turn&&game.remaining>0&&['moving','route','home','challenge'].includes(game.phase)?`<g class="steps-left" transform="translate(0 -122)"><rect x="-17" y="-13" width="34" height="24" rx="12"/><text y="4" text-anchor="middle">${game.remaining}</text></g>`:''}${p.player===game.turn?`<path class="pawn-pointer" d="m-8-110 8 10 8-10Z" fill="#fff36b" stroke="#3d2a1e" stroke-width="2" stroke-linejoin="round"/>`:''}</g></g>`;
 }).join('');
 const detail=inspected!==null?BOARD[inspected]:null,info=detail?PANEL[tileType(game,detail.id)]:null,detailTrap=detail?game.traps[detail.id]:null,detailTent=detail?game.tents?.[detail.id]:null,detailDetour=detail?detourOf(detail.id):null;
 return `<div class="board-wrap scenic-board"><svg class="board world-board flat-view iso-board ${routeChoices.length?'is-choosing':''} ${eventOn(game,'backwash')?'is-backwash':''}" tabindex="0" data-pan-bounds="${B.x0-80} ${B.y0-90} ${B.x1-B.x0+160} ${B.y1-B.y0+154}" style="--map-zoom:${zoom};--pan-x:${pan.x}px;--pan-y:${pan.y}px" viewBox="${B.x0-335} ${B.y0-165} ${B.x1-B.x0+668} ${B.y1-B.y0+384}" role="group" aria-label="Game board. Scroll or pinch to zoom, drag within the island bounds to pan. Keyboard: plus, minus, zero to reset."><g data-board-layer="scenery">${scenery()}</g><g data-board-layer="paths">${paths}</g><g data-board-layer="tiles">${tiles}</g><g data-board-layer="labels" aria-hidden="true">${labels}</g><g data-board-layer="pawns">${pawns}</g><g data-board-layer="destinations">${destinations}</g><g data-board-layer="fx" aria-hidden="true"></g></svg>${routeChoices[0]?.pier?`<div class="ferry-status pier-prompt" role="status">${icon('boat')}<div><b>All aboard! Pick a pier</b><span>Click a highlighted pier to sail there</span></div></div>`:routeChoices.length?'<span class="sr-only" role="status">Choose a highlighted landing panel.</span>':''}
 ${!ferry&&game.feedback?`<div class="board-feedback ${game.feedback.kind==='party'?'party-feedback':''} ${game.feedback.kind==='boss'?'boss-feedback':''}" role="status" data-feedback="${game.feedback.id}">${icon(game.feedback.kind)}<div><b>${game.feedback.title}</b><span>${game.feedback.text}</span></div></div>`:''}
 ${detail?`<div class="panel-inspector"><img class="inspector-picto" src="${panelImage(tileType(game,detail.id))}" alt=""><div><b>${info.name} <small>· Panel ${detail.id+1}${detailDetour?' · '+detailDetour[1].name:''}</small></b><span>${info.text}${game.panels?.[detail.id]?' A Snack Stall card opened this stall.':''}${detailDetour&&game.flood===Number(detailDetour[0])?' High tide has flooded this detour’s entrance.':''}</span>${detailTrap?`<div class="trap-details">${['casca','ressaca',undefined].includes(detailTrap.card)?`<div>${icon(detailTrap.card==='ressaca'?'wave':'peel')}<strong>${detailTrap.card==='ressaca'?'Undertow trap':'Lime-peel trap'}</strong><b class="trap-damage" aria-label="${detailTrap.card==='ressaca'?'Lose 3 stars per level':'Lose 2 HP'}">${detailTrap.card==='ressaca'?`−3× ${icon('star')}`:`−2 ${icon('heart')}`}</b></div>`:`<div>${icon(CARDS[detailTrap.card].icon)}<strong>${CARDS[detailTrap.card].name}</strong></div><span>${CARDS[detailTrap.card].text.replace(/^Place a trap here\. /,'')}</span>`}<span>Next player to land · Placed by ${trapOwner(game,detailTrap)}</span><span class="trap-consumed">Disappears after triggering.</span></div>`:''}${fieldDetails(game,detail.id)}${detailTent?`<div class="trap-details">${icon('umbrella')}<span>Beach tent · the next rival to reach it must stop · Pitched by ${game.players[detailTent.owner].name}</span></div>`:''}</div><button class="icon-button" data-action="close-inspector" aria-label="Close panel details">${icon('close')}</button></div>`:''}</div>
 
 <div class="legend world-legend ${legendOpen?'is-open':''}">${Object.entries(PANEL).filter(([k])=>!['seaweed','quicksand'].includes(k)||Object.values(game.fieldPanels||{}).includes(k)).map(([k,v])=>`<span class="legend-panel" style="--panel:${v.color}" title="${v.text}"><img class="legend-picto" src="${panelImage(k)}" alt=""><b>${v.name}</b><small>${k==='home'?'Heal · deliver order':v.text.split('.')[0]}</small></span>`).join('')}<span style="--panel:#f5dc9b" title="Lime-peel trap: the next player to land loses 2 HP.">${icon('peel')}Trap · −2 HP</span><span style="--panel:#9fc7e8" title="Undertow trap: the next player to land loses 3 stars per level.">${icon('wave')}Undertow · −3× stars</span><span style="--panel:#f5b781" title="Cherry's beach tent: the next rival to reach it must stop.">${icon('umbrella')}Tent · rivals stop</span><span style="--panel:#80d7ed" title="High tide floods one detour entrance every three chapters.">${icon('tide')}Flooded detour</span><span class="inspect-hint">Drag the map to look around</span></div>`;
}

// Floating "+5 ★" / "−2 ♥" pops over a player's panel whenever their stars or HP change.
let fxMemory=null;
function popStats(container,game){
 const layer=container.querySelector('[data-board-layer="fx"]'),now=game.players.map(p=>({stars:p.stars,hp:p.hp})),prev=fxMemory;
 fxMemory={seed:game.seed,stats:now};
 if(!layer||!prev||prev.seed!==game.seed||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 game.players.forEach((p,i)=>{const before=prev.stats[i],items=[];
  if(p.stars!==before.stars)items.push([p.stars-before.stars,'★','star']);
  if(p.hp!==before.hp)items.push([p.hp-before.hp,'♥','heart']);
  const same=game.players.filter(q=>q.pos===p.pos),x=BOARD[p.pos].x+(same.indexOf(p)-(same.length-1)/2)*26;
  items.forEach(([delta,symbol,kind],k)=>{const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.setAttribute('class',`fx-pop ${delta>0?'gain':'loss'} fx-${kind}`);g.setAttribute('transform',`translate(${x} ${BOARD[p.pos].y-88-k*26})`);g.innerHTML=`<text text-anchor="middle" style="animation-delay:${k*120}ms">${delta>0?'+':'−'}${Math.abs(delta)} ${symbol}</text>`;layer.append(g);setTimeout(()=>g.remove(),1800+k*120);});
 });
}
let sceneryMap=null;
export function renderBoard(container,game,options){
 const next=document.createElement('template');next.innerHTML=boardMarkup(game,options);
 const map=container.querySelector('.world-board');
 if(!map){sceneryMap=game.map;container.replaceChildren(next.content);syncLoops(container);popStats(container,game);return;}
 const freshMap=next.content.querySelector('.world-board');
 syncAttributes(map,freshMap);
 for(const name of ['scenery','paths','tiles','labels','pawns','destinations']){
  if(name==='scenery'){if(sceneryMap===game.map)continue;sceneryMap=game.map;}
  const layer=map.querySelector(`[data-board-layer="${name}"]`),fresh=freshMap.querySelector(`[data-board-layer="${name}"]`);
  // Only touch a layer when its markup changed: keeps idle animations running and saves style/layout work.
  if(name==='scenery'||!['pawns','paths','labels','tiles'].includes(name)||layer.innerHTML!==fresh.innerHTML){layer.innerHTML=fresh.innerHTML;syncLoops(layer);}
 }
 const wrap=map.parentElement,freshWrap=freshMap.parentElement;
 for(const child of [...wrap.children])if(child!==map)child.remove();
 for(const child of [...freshWrap.children])if(child!==freshMap)wrap.append(child);
 for(const selector of ['.world-legend'])container.querySelector(selector).replaceWith(next.content.querySelector(selector));
 popStats(container,game);
}

// Ferry: a little jangada (Brazilian sail raft) glides in beside the pier, the character hops
// aboard, it sails a curved course around the outside of the board, and they hop off.
const centre=()=>{const B=bounds();return {x:B.cx,y:B.cy};};
const norm=(x,y)=>{const l=Math.hypot(x,y)||1;return {x:x/l,y:y/l};};
function dockFor(t){const CENTER=centre(),d=norm(t.x-CENTER.x,(t.y-CENTER.y)*1.7);return {x:Math.round(t.x+d.x*62),y:Math.round(t.y+d.y*34+6)};}
function ferryGeometry(ferry){const CENTER=centre(),A=BOARD[ferry.from],B=BOARD[ferry.to],a=dockFor(A),b=dockFor(B),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
 let o=norm(mx-CENTER.x,(my-CENTER.y)*1.7);if(Math.hypot(mx-CENTER.x,my-CENTER.y)<60)o=norm(-(b.y-a.y),b.x-a.x);
 const bulge=Math.max(230,Math.hypot(b.x-a.x,b.y-a.y)*.55),c={x:Math.round(mx+o.x*bulge),y:Math.round(my+o.y*bulge*.6)};
 return {A,B,a,b,c,path:`M${a.x} ${a.y}Q${c.x} ${c.y} ${b.x} ${b.y}`,hopFrom:{x:b.x-B.x,y:b.y-B.y},hopTo:{x:A.x-a.x,y:A.y-a.y}};}
function jangada(rider,flip){return `<g class="boat-art" transform="scale(${flip} 1)">
 <ellipse class="boat-ripple" cy="4" rx="62" ry="14"/>
 <path d="M-58-4q58 12 116 0l-9 13q-49 10-98 0Z" fill="#9a6a3f"/>
 <path d="M-58-4q58-11 116 0q-58 12-116 0Z" fill="#d9a86a"/><path d="M-36-8v9M-12-10v10M12-10v10M36-8v9" stroke="#b07c48" stroke-width="2"/>
 <path d="M24-2V-104" stroke="#6b4a33" stroke-width="4" stroke-linecap="round"/>
 <path d="M27-98q40 34 34 88H27Z" fill="#fffbe9" stroke="#d9cba6" stroke-width="2"/><path d="M27-66q26 14 31 36H27Z" fill="#d8f36b"/>
 <path d="M24-104l-16 5 16 5Z" fill="#e2574c"/>
 ${rider?`<g class="boat-rider">${rider}</g>`:''}
 </g>`;}
function ferryRoute(ferry,game){
 if(!ferry)return '';
 const g=ferryGeometry(ferry),stage=ferry.stage,p=game.players[ferry.player],flip=g.b.x<g.a.x?-1:1,dur=ferry.duration,
  rider=['departing','sailing'].includes(stage)?`<svg x="-44" y="-92" width="58" height="87" overflow="visible">${figure(p,{back:false}).replace('<svg class="figure','<svg width="58" height="87" class="figure')}</svg>`:'',
  at=stage==='boarding'||stage==='departing'?g.a:g.b;
 const piers=[[g.A,'DEPART'],[g.B,'ARRIVE']].map(([t,label])=>`<g transform="translate(${t.x} ${t.y})"><path class="ferry-pier-ring" d="${DIAMOND}"/><rect x="-34" y="26" width="68" height="18" rx="9"/><text y="38" text-anchor="middle">${label} ${t.id+1}</text></g>`).join('');
 const boat=stage==='sailing'
  ?`<g class="ferry-boat sailing" style="offset-path:path('${g.path}');--boat-dur:${dur}ms">${jangada(rider,flip)}</g>`
  :`<g class="ferry-boat ${stage}" transform="translate(${at.x} ${at.y})" style="--boat-dur:${dur}ms;--hx:${g.hopTo.x}px;--hy:${g.hopTo.y}px">${jangada(rider,flip)}</g>`;
 return `<g class="ferry-route" aria-hidden="true" style="--ferry-dur:${dur}ms">${piers}<path class="ferry-wake ${stage}" d="${g.path}" pathLength="1"/>${boat}</g>`;
}
export function ferryStatus(game,ferry){
 const name=game.players[ferry.player].name;
 const title={boarding:`${name} is boarding the ferry`,departing:'All aboard!',sailing:`${name} is sailing…`,arriving:`${name} has arrived!`}[ferry.stage];
 return `<div class="ferry-status" role="status" data-ferry-stage="${ferry.stage}">${icon('boat')}<div><b>${title}</b><span>Pier ${ferry.from+1} → Pier ${ferry.to+1}</span></div></div>`;
}
