import { CARDS,enemyById } from './data.js';
import { figure } from './art.js';
import { encounterScene } from './encounter-scene.js';
import { syncAttributes,syncLoops } from './dom.js';
import { cardFace } from './card-dialog.js';
const signed=n=>n>=0?'+'+n:String(n);
// Battle cards the player can actually play right now, as a compact picker: name, effect, cost.
function playableBattleCards(game,human,canPlay){return human.hand.map((id,i)=>({id,i,c:CARDS[id]})).filter(({c,i})=>c.type==='battle'&&canPlay(game,human,i,true));}
function cardPicker(cards,mode){return `<div class="bb-card-overlay card-backdrop" role="dialog" aria-modal="true" aria-label="Pick a battle card"><div class="bb-card-overlay-inner"><h2>Play a battle card</h2><p>${mode==='defense'?'It boosts you for this battle. This is your only chance to play one.':'It boosts you for this battle, then you roll your attack.'}</p><div class="bb-card-grid">${cards.map(({id,i,c})=>cardFace(id,{index:i,action:'battle-card',footer:`PLAY · ${c.tag||''}`})).join('')}</div><button class="bb-card-close" data-action="battle-pick">Close</button></div></div>`;}
const READ={sword:['ATTACK','atk'],shield:['DEFEND','def'],feather:['EVADE','evd']};
function rollReadout(type,die,modifier,total,fresh=false){const [label,cls]=READ[type];return `<div class="bb-readout readout-${cls} ${fresh?'result-reveal':''}" aria-label="${label}: ${die?`die ${die}, modifier ${signed(modifier)}, total ${total}`:'not rolled'}"><small>${label}</small><b>${die?total:'–'}</b></div>`;}
export function combatOverlay(game,canPlay,animation=null,presentation={}){
 const b=game.battle;if(!b)return '';
 const spectating=b.first.player!==0&&b.second.player!==0;
 const preview=animation?.next.battle;
 // Keep the previous result during the review pause, then show only the new exchange.
 // The engine swaps attacker/defender before that pause, so its round alone is too early.
 const attackingId=animation?.rolls.some(r=>r.label==='Attack')?b.attacker.id:b.strike?.attacker;
 const exchanges=b.exchanges.filter(e=>e.attacker===attackingId);
 const previewExchanges=preview?.exchanges.filter(e=>e.attacker===attackingId)||[];
 const strike=b.strike&&b.strike.attacker===attackingId?b.strike:null;
 const previewStrike=preview?.strike&&preview.strike.attacker===attackingId?preview.strike:null;
 const last=exchanges.at(-1),human=game.players[0];
 const revealed=animation?animation.rolls.slice(0,animation.index+(['landed','exiting'].includes(animation.stage)?1:0)):[];
 const fighter=p=>{
  let attack=strike?.attacker===p.id?strike:[...exchanges].reverse().find(e=>e.attacker===p.id);
  let defense=[...exchanges].reverse().find(e=>e.defender===p.id);
  if(preview&&revealed.some(r=>r.actorId===p.id&&r.label==='Attack'))attack=previewStrike?.attacker===p.id?previewStrike:[...previewExchanges].reverse().find(e=>e.attacker===p.id);
  if(preview&&revealed.some(r=>r.actorId===p.id&&['Defense','Evasion'].includes(r.label)))defense=[...previewExchanges].reverse().find(e=>e.defender===p.id);
  const currentRoll=animation?.rolls[animation.index];
  const resolving=animation?.stage!=='between'&&currentRoll?.actorId===p.id&&['Defense','Evasion'].includes(currentRoll.label);
  const mode=resolving?(currentRoll.label==='Defense'?'defend':'evade'):defense?.mode;
  // Pose: KO; attack/rolled while this fighter's die is in the air; then hit/evaded while the
  // damage badge shows, attack for the one who landed it; otherwise idle.
  const rollingNow=currentRoll&&currentRoll.actorId===p.id&&animation.stage!=='between';
  const pose=p.hp===0?'out':rollingNow?(currentRoll.label==='Attack'?'attack':'action'):last?.defender===p.id?(last.damage?'sad':'happy'):last?.attacker===p.id?'attack':'idle';
  const cue=mode?`<div class="bb-cue cue-${mode} ${resolving?'is-resolving':''}" role="status">${mode==='defend'?'DEFEND':'EVADE'}</div>`:'';
  const damaged=last?.defender===p.id;
  const freshRoll=animation?.stage==='landed'&&currentRoll?.actorId===p.id;
  const active=game.phase==='defense'?b.defender.id===p.id:game.phase==='attack'?b.attacker.id===p.id:game.phase==='battle-card'?p.player===0:false;
  const buffs=preview?.buffs?.[p.player]??b.buffs[p.player]??{};
  const side=p===b.first?'left':'right';
  // Sprites face left, so the fighter on the left side turns round to face its opponent.
  const foe=p.player===undefined?enemyById(p.id):null,art=figure(foe?{...p,sprites:foe.sprites,top:foe.top}:p,{pose,flip:side==='left'});
  const stats=[['atk','ATK'],['def','DEF'],['evd','EVD']].map(([k,l])=>`<span class="${(buffs[k]||0)+(p.guard?.[k]||0)>0?'is-boosted':''}"><small>${l}</small><b>${signed(p[k]+(buffs[k]||0)+(p.guard?.[k]||0))}</b></span>`).join('');
  const hit=damaged?`<span class="bb-hit ${presentation.newDamage?'is-new':''} ${last.damage===0?'is-miss':''}">${last.damage?'−'+last.damage:'MISS'}</span>`:'';
  const rolls=`${attack?rollReadout('sword',attack.attackRoll,attack.attackModifier,attack.attackTotal,freshRoll&&currentRoll.label==='Attack'):''}${defense?rollReadout(defense.mode==='evade'?'feather':'shield',defense.defenseRoll,defense.defenseModifier,defense.defenseTotal,freshRoll&&['Defense','Evasion'].includes(currentRoll.label)):''}`;
  return `<section class="bb-fighter side-${side} ${p.boss?'is-boss':''} ${active?'is-choosing':''} ${p.hp===0?'is-ko':''} ${mode?'mode-'+mode:''} ${p.player===0?'is-you':''}" style="--fighter:${p.color||'#eda184'}" aria-label="${p.name}, ${p.hp} of ${p.maxHp} HP"><div class="bb-stage"><div class="bb-figure"><span class="bb-ring"></span>${art}${cue}${hit}${p.hp===0?'<span class="bb-ko">KO</span>':''}</div><div class="bb-rolls">${rolls}</div></div><div class="bb-plate"><div class="bb-hp ${damaged&&presentation.newDamage&&last.damage?'is-hit':''}"><small>HP</small><b>${p.hp}</b></div><div class="bb-info"><div class="bb-name">${p.name}${p.player===0?'<em>YOU</em>':''}${p.boss?'<em class="bb-boss-tag">BOSS</em>':''}</div><div class="bb-stats">${stats}</div></div></div></section>`;
 };
 let controls='',bubbles='';
 const bubble=(action,label,sub,extra='')=>`<button class="bb-bubble" data-action="${action}" ${extra}><b>${label}</b>${sub?`<small>${sub}</small>`:''}</button>`;
 if(animation){controls='<div class="bb-status">Rolling…</div>';}
 else if(game.phase==='battle-card'&&!spectating){
  const cards=playableBattleCards(game,human,canPlay);
  const attacking=b.attacker.player===0,cardBubble=cards.length?bubble('battle-pick','CARD',`${cards.length} playable`,'data-mode="card" title="Play a battle card first"'):'';
  bubbles=`<div class="bb-bubbles">${attacking?bubble('battle-card','ROLL','your attack','title="Roll attack"'):bubble('battle-card','NO CARD','fight as you are','title="Go into the battle without a card"')}${cardBubble}</div>`;
 }else if(game.phase==='attack'&&b.attacker.player===0){bubbles=`<div class="bb-bubbles">${bubble('attack','ROLL','your attack','title="Roll attack"')}</div>`;}
 else if(game.phase==='defense'&&b.defender.player===0){
  const def=human.def+(b.buffs[0]?.def||0)+(human.guard?.def||0),evd=human.evd+(b.buffs[0]?.evd||0)+(human.guard?.evd||0);
  // Attack, defense and evasion totals never drop below 1.
  const min=Math.max(1,b.attack-Math.max(1,6+def)),max=Math.max(1,b.attack-Math.max(1,1+def));
  const winning=[1,2,3,4,5,6].filter(d=>Math.max(1,d+evd)>b.attack),chance=Math.round(winning.length/6*100);
  const damage=min===max?String(min):min+'–'+max;
  const evadeHint=!winning.length?'can’t dodge':winning.length===6?'always dodges':`${chance}% · roll ${winning[0]}+`;
  const defendLabel=`Defend. Take ${min===max?min:min+' to '+max} damage. Die plus defense reduces the hit, minimum 1 damage.`;
  const evadeLabel=`Evade. ${winning.length} of 6 rolls avoid all damage, otherwise take ${b.attack}.`;
  bubbles=`<div class="bb-bubbles" role="group" aria-label="Respond to attack ${b.attack}">${bubble('defend','DEFEND',`take ${damage}`,`data-mode="defend" aria-label="${defendLabel}" title="${defendLabel}"`)}${bubble('defend','EVADE',evadeHint,`data-mode="evade" aria-label="${evadeLabel}" title="${evadeLabel}"`)}</div>`;
  controls=`<div class="bb-status">Incoming attack: <b>${b.attack}</b></div>`;
 }else controls=`<div class="bb-status">${game.phase==='battle-end'?'Battle over':`${(game.phase==='defense'?b.defender:b.attacker).name} is thinking…`}</div>`;
 const pickable=!animation&&!spectating&&game.phase==='battle-card'?playableBattleCards(game,human,canPlay):[];
 const overlay=presentation.cardPicker&&pickable.length?cardPicker(pickable,b.attacker.player===0?'attack':'defense'):'';
 return `<div class="modal-backdrop battle-backdrop visual-combat-layer bb-layer ${spectating?'spectator-layer':''} ${presentation.entry?'encounter-entering':''} ${presentation.closing?'encounter-leaving':''}" style="--phase-duration:${presentation.fade||240}ms"><section class="battle-modal visual-encounter bb-band" role="dialog" aria-modal="true" aria-label="${spectating?'Watching battle':'Battle'}: ${b.first.name} versus ${b.second.name}" tabindex="-1">${encounterScene()}<div class="bb-watermark" aria-hidden="true">BATTLE</div>${spectating?'<div class="bb-watching">WATCHING</div>':''}<div class="bb-fighters">${fighter(b.first)}<div class="bb-vs ${b.attacker.id===b.first.id?'to-right':'to-left'}" aria-hidden="true"><b>VS</b><i></i></div>${bubbles?`<div class="bb-center">${bubbles}</div>`:''}${fighter(b.second)}</div><div class="bb-controls ${presentation.phaseChanged?'phase-reveal':''}">${controls}</div>${overlay}</section></div>`;
}

export function renderCombat(container,markup){
 if(!markup){container.replaceChildren();return;}
 const next=document.createElement('template');next.innerHTML=markup;
 const backdrop=container.firstElementChild;
 if(!backdrop){container.replaceChildren(next.content);return;}
 const fresh=next.content.firstElementChild,dialog=backdrop.querySelector('.visual-encounter'),freshDialog=fresh.querySelector('.visual-encounter');
 syncAttributes(backdrop,fresh);syncAttributes(dialog,freshDialog);
 // Keep the arena's surf and palms connected throughout this encounter.
 // A played card pops in once; later re-renders of the same battle keep it still.
 const seen=new Set([...dialog.querySelectorAll('[data-played]')].map(el=>el.dataset.played));
 freshDialog.querySelectorAll('[data-played]').forEach(el=>{if(seen.has(el.dataset.played))el.classList.add('is-settled');});
 for(const child of [...dialog.children])if(!child.classList.contains('encounter-scenery'))child.remove();
 for(const child of [...freshDialog.children])if(!child.classList.contains('encounter-scenery'))dialog.append(child);
 syncLoops(dialog);
}
