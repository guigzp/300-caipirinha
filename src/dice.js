const PIPS={1:[5],2:[1,9],3:[1,5,9],4:[1,3,7,9],5:[1,3,5,7,9],6:[1,3,4,6,7,9]};
const ROTATIONS={1:[0,0],2:[0,-90],3:[-90,0],4:[90,0],5:[0,90],6:[0,180]};

const TAG={Attack:'ATTACK',Defense:'DEFEND',Evasion:'EVADE',Recovery:'RECOVER',Movement:'MOVE',Bonus:'BONUS',Drop:'DROP','Party luck':'PARTY',Sprint:'SPRINT'};
const cube=landed=>`<div class="dice-cube ${landed?'settled':'tumbling'}">${Object.entries(PIPS).map(([face,pips])=>`<div class="dice-face face-${face}">${Array.from({length:9},(_,i)=>`<i class="${pips.includes(i+1)?'cube-pip':''}"></i>`).join('')}</div>`).join('')}</div>`;
export function rollOverlay(animation){
 if(!animation||['between','arriving'].includes(animation.stage))return '';
 const roll=animation.rolls[animation.index],landed=['landed','exiting'].includes(animation.stage),intent=animation.stage==='intent';
 const [x,y]=ROTATIONS[roll.value]||[0,0];
 const kind=({'Attack':'sword','Defense':'shield','Evasion':'feather','Recovery':'heart','Movement':'dice','Bonus':'star','Drop':'drop','Party luck':'party','Sprint':'feather'})[roll.label]||'dice';
 return `<div class="roll-overlay ${animation.stage==='exiting'?'roll-exiting':''}" aria-live="polite" aria-atomic="true" role="status" aria-label="${roll.actor} · ${roll.label} · ${intent?'Getting ready':landed?(roll.dice?'Rolled '+roll.dice.join(' and ')+(roll.sum?', total '+roll.value:', keeps '+roll.value):'Rolled '+roll.value):'Rolling'}">
  <section class="roll-table ${intent?'roll-intent':landed?'roll-landed':'roll-tumbling'} ${animation.reduced?'roll-reduced':''}" style="--roll-duration:${animation.duration}ms;--exit-duration:${animation.timing?.rollExit||200}ms;--land-x:${x}deg;--land-y:${y}deg;--end-x:${1080+x}deg;--end-y:${1080+y}deg">
   <div class="roll-actor roll-tag"><b>${roll.actor}</b><span class="roll-tag-kind kind-${kind}">${TAG[roll.label]||roll.label.toUpperCase()}</span>${roll.dice?`<span class="roll-tag-note">${roll.sum?`Tailwind: ${roll.dice.join(' + ')} = ${roll.value}`:'Higher die counts'}</span>`:roll.note?`<span class="roll-tag-note">${roll.note}</span>`:''}</div>
   <div class="cube-stage ${roll.dice?'is-pair':''}" aria-hidden="true">${intent?`<div class="dice-ready dice-ready-text">${TAG[roll.label]||roll.label.toUpperCase()}</div>`:(roll.dice?roll.dice.map((v,i)=>{const [dx,dy]=ROTATIONS[v],kept=roll.sum||v===roll.value&&roll.dice.indexOf(v)===i;return `<div class="dice-slot ${landed&&!kept?'is-dropped':''} ${landed&&kept?'is-kept':''}" style="--land-x:${dx}deg;--land-y:${dy}deg;--end-x:${1080+dx}deg;--end-y:${1080+dy}deg"><div class="dice-ground-shadow"></div>${cube(landed)}</div>`;}).join(''):`<div class="dice-ground-shadow"></div>${cube(landed)}`)+(animation.stage==='landed'?'<div class="dice-impact"></div>':'')}</div>
   <div class="roll-progress" aria-hidden="true">${animation.rolls.map((_,i)=>`<i class="${i<animation.index||i===animation.index&&landed?'complete':''}"></i>`).join('')}</div>
  </section>
 </div>`;
}
