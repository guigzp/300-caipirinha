import { CARDS, cardView } from './data.js';
import { cardArt } from './art.js';

// holder: whose hand the card is in, so the special card shows that player's move.
export function cardFace(id,{index=null,selected=false,footer='NEW CARD',action=null,holder=null}={}){
 const c=cardView(id,holder),selectable=index!==null&&!action,tag=selectable||action?'button':'article';
 return `<${tag} class="spotlight-card tcg-card ${selected?'is-selected':''}" style="--card:${c.color}" ${action?`data-action="${action}" data-index="${index}" aria-label="Play ${c.name}"`:''} ${selectable?`data-action="select-discard" data-index="${index}" aria-pressed="${selected}" aria-label="Select ${c.name} to discard"`:''}>${cardFrame(id,c,selectable?(selected?'SELECTED TO DISCARD':'SELECT TO DISCARD'):footer)}</${tag}>`;
}

// One real-card face for every card the player holds: a star with the cost inside on the corner, name banner,
// art window, type line with the level, rules box and a footer for what clicking does.
export function cardFrame(id,c,footer){
 return `<span class="tc-cost" title="Costs ${c.cost} stars"><svg class="tc-star" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,0.6 15.88,7.26 23.41,8.89 18.28,14.64 19.05,22.31 12,19.2 4.95,22.31 5.72,14.64 0.59,8.89 8.12,7.26"/></svg><b>${c.cost}</b></span><span class="tc-face"><span class="tc-name"><h3>${c.name}</h3></span><span class="tc-art">${cardArt(id,c.color,c.icon)}</span><span class="tc-type"><span>${c.type.toUpperCase()}</span><b>LV ${c.level}</b></span><span class="tc-text"><p>${c.text}</p></span><span class="tc-foot">${footer}</span></span>`;
}

// A drawn card shows on its own over the board, then flies into the hand. No dialog around it.
export function cardRevealDialog(reveal,holder=null){
 if(!reveal||reveal.stage==='arriving')return '';
 const id=reveal.cards[reveal.index],name=cardView(id,holder).name;
 return `<div class="card-backdrop card-draw-float" role="status" aria-live="polite"><span class="sr-only">You drew ${name}${reveal.cards.length>1?` (${reveal.index+1} of ${reveal.cards.length})`:''}.</span><div class="card-reveal-face" aria-hidden="true">${cardFace(id,{footer:id==='special'?'SPECIAL CARD':'NEW CARD',holder})}</div></div>`;
}

export function discardDialog(game,selection){
 const me=game.players[0],hand=me.hand,count=hand.length-3,selected=hand[selection];
 return `<div class="modal-backdrop card-backdrop"><section class="card-discard-dialog" role="dialog" aria-modal="true" aria-labelledby="discard-title" aria-describedby="discard-description">
 <span class="eyebrow">YOUR HAND · ${hand.length} CARDS</span><h2 id="discard-title">Make room for good luck.</h2>
 <p id="discard-description">Choose ${count===1?'one card':`${count} cards`} to discard. Keep your favorite three.</p>
 <div class="discard-card-grid">${hand.map((id,index)=>cardFace(id,{index,selected:index===selection,holder:me})).join('')}</div>
 <div class="discard-confirm"><p role="status">${selected?`Selected: ${cardView(selected,me).name}`:'Select a card to see your choice here.'}</p><button class="primary" data-action="confirm-discard" ${selected?'':'disabled'}>Discard selected card</button></div>
 </section></div>`;
}
