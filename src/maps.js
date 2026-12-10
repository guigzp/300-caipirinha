// Island maps. Each map is a hand-drawn shoreline loop plus detours, written as compass moves
// on the isometric grid (N/S/E/W with a count). Detours leave a shore panel, cross open water and
// rejoin later on the route (sometimes by merging into another detour). Panel mixes differ per map.
const DIR={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]};
const steps=m=>[...m.replace(/\s+/g,'').replace(/([NSEW])(\d*)/g,(_,d,n)=>d.repeat(n?+n:1))];

export const MAPS={
 lime:{name:'Lime Coast',tagline:'Lopsided beach, golden shortcut.',color:'#9fd36b',
  start:[0,0],loop:'S7 E2 S3 E5 N2 E3 N4 W2 N4 W8',homes:[0,9,19,30],seed:3791,minigames:3,
  counts:{bonus:13,draw:6,encounter:5,sprint:5,kiosk:6,party:4,drop:4,warp:3,neutral:3},
  detours:[{name:'Palm Shortcut',color:'#d9b84a',from:[0,3],path:'E8',types:['bonus','bonus','sprint','bonus','warp','bonus','kiosk']},
   {name:'Market Lane',color:'#e3a15c',from:[4,10],path:'N7',types:['kiosk','draw','party','kiosk','draw','drop']}]},
 reef:{name:'Crab Reef',tagline:'Rocky boot, crab-packed tide pools.',color:'#e2574c',
  start:[0,0],loop:'E4 S2 E5 S6 W3 S3 W4 N4 W2 N7',homes:[0,9,19,29],seed:2373,minigames:2,
  counts:{encounter:11,bonus:8,drop:7,draw:5,sprint:4,kiosk:3,party:2,warp:4,neutral:2},
  detours:[{name:'Tide Pools',color:'#6f9fc0',from:[9,5],path:'W9',types:['encounter','encounter','drop','encounter','bonus','encounter','warp','encounter']},
   {name:'Reef Cut',color:'#7aa36b',from:[4,2],path:'S3',types:['sprint','drop']}]},
 carnival:{name:'Carnival Bay',tagline:'Party bay, three streets cross.',color:'#b062d6',
  start:[0,2],loop:'E3 N2 E6 S2 E3 S5 W4 S2 W6 N3 W2 N4',homes:[0,11,22,33],seed:677,minigames:2,
  counts:{party:10,bonus:8,kiosk:7,draw:7,sprint:7,drop:6,encounter:6,warp:2,neutral:3},
  detours:[{name:'Boardwalk',color:'#e3a15c',from:[6,0],path:'S9',types:['party','sprint','bonus','party','kiosk','party','sprint','bonus']},
   {name:'Lantern Path',color:'#d9b84a',from:[0,4],path:'E6',types:['draw','neutral','warp','draw','sprint']},
   {name:'Samba Street',color:'#b062d6',from:[12,4],path:'W6',types:['party','bonus','party','drop','party']}]},
};
// Maps offered on the start screen (a map with hidden:true is a fixture, e.g. for tests).
export const MAP_IDS=Object.keys(MAPS).filter(id=>!MAPS[id].hidden);

function shuffled(list,seed){let a=seed>>>0;const rnd=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};
 const out=[...list];for(let i=out.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}

// Lay out one map: returns grid cells with types and links, the homes and the detours.
export function buildMap(id){
 const def=MAPS[id];if(!def)throw Error('Unknown map '+id);
 const cells=[],occ=new Map();
 const add=(gx,gy)=>{const k=gx+','+gy;if(occ.has(k))throw Error(`${id}: two panels at ${k}`);occ.set(k,cells.length);cells.push({gx,gy,type:null,next:[]});return cells.length-1;};
 let [gx,gy]=def.start;const moves=steps(def.loop);add(gx,gy);
 moves.slice(0,-1).forEach(m=>{gx+=DIR[m][0];gy+=DIR[m][1];add(gx,gy);});
 gx+=DIR[moves.at(-1)][0];gy+=DIR[moves.at(-1)][1];if(gx!==def.start[0]||gy!==def.start[1])throw Error(`${id}: the shore loop does not close`);
 const loop=cells.length;cells.forEach((c,i)=>c.next.push((i+1)%loop));
 const detours=def.detours.map(d=>{const fork=occ.get(d.from.join(','));let [x,y]=d.from;const mv=steps(d.path),ids=[];
  if(fork===undefined||fork>=loop)throw Error(`${id}: ${d.name} must leave from the shore`);
  if(d.types.length!==mv.length-1)throw Error(`${id}: ${d.name} needs ${mv.length-1} panel types`);
  mv.forEach((m,i)=>{x+=DIR[m][0];y+=DIR[m][1];if(i<mv.length-1){const t=add(x,y);cells[t].type=d.types[i];ids.push(t);}});
  const exit=occ.get(x+','+y);if(exit===undefined)throw Error(`${id}: ${d.name} must end on a panel`);
  ids.forEach((t,j)=>{cells[t].next=[j<ids.length-1?ids[j+1]:exit];});cells[fork].next.push(ids[0]);
  return {fork,name:d.name,color:d.color,panels:ids};});
 // Shore panels: homes where the map says, the rest dealt from the map's mix minus what the detours use.
 const pool={...def.counts||{}};if(!def.types)for(const d of def.detours)for(const t of d.types){pool[t]--;if(pool[t]<0)throw Error(`${id}: too many ${t} panels on detours`);}
 const deck=shuffled(Object.entries(pool).flatMap(([t,n])=>Array(n).fill(t)),def.seed);
 if(!def.types&&deck.length!==loop-def.homes.length)throw Error(`${id}: shore needs ${loop-def.homes.length} panels, mix gives ${deck.length}`);
 if(def.types){if(def.types.length!==loop)throw Error(`${id}: shore types must cover the loop`);def.types.forEach((t,i)=>{cells[i].type=t;});}
 else for(let i=0;i<loop;i++)cells[i].type=def.homes.includes(i)?'home':deck.pop();
 // Mini-game panels (v0.89) take over the first few Rest panels on the shore, so the rest of the layout stays put.
 let mini=def.minigames||0;for(let i=0;i<loop&&mini>0;i++)if(cells[i].type==='neutral'){cells[i].type='minigame';mini--;}
 if(mini>0)throw Error(`${id}: not enough Rest panels for ${def.minigames} mini-games`);
 return {cells,homes:[...def.homes],detours};
}
