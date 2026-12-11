// Card preview (v0.90): a big copy of a card from your hand, centered on screen, so you can read it properly.
// Mouse: rest the pointer on a card for a moment. Touch: press and hold a card, and let go to close it.
// The preview never takes the pointer, so moving between cards or clicking to play works as before.
const HAND='.hand .tcg-card,.choice-hand .tcg-card,.bb-card-grid .tcg-card,.discard-card-grid .tcg-card';
const HOVER_DELAY=260,HOLD_DELAY=420,HOLD_SLOP=10;
let layer=null,played=null,current=null,timer=0,hold=null,swallowClick=false;

const cardOf=node=>node?.closest?.(HAND)||null;

function show(card){
  if(!layer)return;
  current=card;
  layer.innerHTML=`<div class="spotlight-card tcg-card card-preview-face" style="${card.getAttribute('style')||''}">${card.innerHTML}</div>`;
  layer.querySelectorAll('[title]').forEach(el=>el.removeAttribute('title'));
  layer.classList.add('is-on');
}
function hide(){clearTimeout(timer);current=null;layer?.classList.remove('is-on');}
function cancelHold(){clearTimeout(hold?.timer);hold=null;}

export function initCardPreview(root){
  layer=document.createElement('div');
  layer.className='card-preview';layer.setAttribute('aria-hidden','true');
  played=document.createElement('div');
  played.className='card-preview is-played';played.setAttribute('role','status');
  root.append(layer,played);
  // Mouse and pen: hover.
  document.addEventListener('pointerover',e=>{
    if(e.pointerType==='touch')return;
    const card=cardOf(e.target);
    if(card===current)return;
    clearTimeout(timer);
    if(!card){if(current&&!cardOf(e.relatedTarget))hide();return;}
    // Already previewing a card: switch straight away; otherwise wait a moment so passing over the hand stays quiet.
    if(current)show(card);else timer=setTimeout(()=>show(card),HOVER_DELAY);
  },true);
  document.addEventListener('pointerout',e=>{if(e.pointerType==='touch')return;const card=cardOf(e.target);if(card&&!card.contains(e.relatedTarget)&&!cardOf(e.relatedTarget)){clearTimeout(timer);hide();}},true);
  // Touch: press and hold.
  document.addEventListener('pointerdown',e=>{
    swallowClick=false;
    if(e.pointerType!=='touch'){hide();return;}
    const card=cardOf(e.target);cancelHold();
    if(!card)return;
    hold={x:e.clientX,y:e.clientY,timer:setTimeout(()=>{show(card);swallowClick=true;navigator.vibrate?.(10);},HOLD_DELAY)};
  },true);
  document.addEventListener('pointermove',e=>{if(hold&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>HOLD_SLOP)cancelHold();},{capture:true,passive:true});
  const release=e=>{if(e.pointerType!=='touch')return;cancelHold();if(current)hide();};
  document.addEventListener('pointerup',release,true);
  document.addEventListener('pointercancel',release,true);
  // A long press is for looking, not playing: drop the click that follows it, and the phone's long-press menu.
  document.addEventListener('click',e=>{if(swallowClick){swallowClick=false;e.preventDefault();e.stopPropagation();}},true);
  document.addEventListener('contextmenu',e=>{if(cardOf(e.target))e.preventDefault();},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&current)hide();});
  window.addEventListener('blur',hide);
  // The UI re-renders often; close the preview if its card left the page.
  new MutationObserver(()=>{if(current&&!current.isConnected)hide();}).observe(root,{childList:true,subtree:true});
}

// A rival's card (v0.91): the same big card, with who played it, shown for a moment by the app.
// The fade-in waits a frame; hiding cancels it. A background tab runs timers but not frames, so without
// the cancel a hide could land before the show and leave the card stuck on screen once you come back.
let playedFrame=0;
export function showPlayedCard(html){if(!played)return;hide();cancelAnimationFrame(playedFrame);played.innerHTML=html;played.querySelectorAll('[title]').forEach(el=>el.removeAttribute('title'));playedFrame=requestAnimationFrame(()=>played.classList.add('is-on'));}
export function hidePlayedCard(){cancelAnimationFrame(playedFrame);played?.classList.remove('is-on');}
