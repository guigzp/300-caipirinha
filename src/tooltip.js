// Game-styled tooltips. Replaces the browser's native title tooltips everywhere: on hover (or keyboard
// focus) the nearest element with a title attribute, data-tip or an SVG <title> child gets its text
// moved into data-tip, so the native tooltip never shows, and a themed bubble appears next to it.
let bubble=null,current=null,timer=0;

function tipHost(node){
  for(let el=node;el&&el!==document;el=el.parentNode){
    if(el.nodeType!==1)continue;
    if(el.hasAttribute('title')){const text=el.getAttribute('title');el.removeAttribute('title');if(text){el.dataset.tip=text;if(!el.hasAttribute('aria-label')&&!el.textContent.trim())el.setAttribute('aria-label',text);}}
    const svgTitle=[...el.children].find(c=>c.tagName.toLowerCase()==='title');
    if(svgTitle){el.dataset.tip=svgTitle.textContent;svgTitle.remove();}
    if(el.dataset?.tip)return el;
  }
  return null;
}

function place(el){
  const r=el.getBoundingClientRect(),b=bubble.getBoundingClientRect(),pad=10;
  let top=r.top-b.height-10,below=false;
  if(top<pad){top=r.bottom+10;below=true;}
  const left=Math.min(window.innerWidth-b.width-pad,Math.max(pad,r.left+r.width/2-b.width/2));
  bubble.style.transform=`translate(${Math.round(left)}px,${Math.round(top)}px)`;
  bubble.style.setProperty('--arrow',`${Math.round(Math.min(b.width-14,Math.max(14,r.left+r.width/2-left)))}px`);
  bubble.classList.toggle('below',below);
}

let px=-1,py=-1,hideTimer=0;
function show(el){
  if(!bubble){bubble=document.createElement('div');bubble.className='game-tip';bubble.setAttribute('role','tooltip');document.body.append(bubble);}
  clearTimeout(hideTimer);
  // Same text already showing (the UI re-rendered under the pointer): just re-anchor, no fade.
  if(bubble.classList.contains('is-on')&&bubble.textContent===el.dataset.tip){current=el;place(el);return;}
  current=el;bubble.textContent=el.dataset.tip;bubble.classList.remove('is-on');
  requestAnimationFrame(()=>{if(current!==el)return;place(el);bubble.classList.add('is-on');});
}
function hide(){current=null;clearTimeout(timer);clearTimeout(hideTimer);bubble?.classList.remove('is-on');}
// Leaving is confirmed a moment later, so a re-render that swaps the element under the pointer does not flicker.
function softHide(){clearTimeout(hideTimer);hideTimer=setTimeout(()=>{const el=px>=0?tipHost(document.elementFromPoint(px,py)):null;if(el&&bubble?.classList.contains('is-on')&&el.dataset.tip===bubble.textContent){current=el;place(el);}else hide();},90);}

export function initTooltips(){
  document.addEventListener('pointermove',e=>{px=e.clientX;py=e.clientY;},{capture:true,passive:true});
  document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const el=tipHost(e.target);if(el===current)return;clearTimeout(timer);
    if(el&&bubble?.classList.contains('is-on')&&el.dataset.tip===bubble.textContent){show(el);return;}
    if(!el){softHide();return;}
    clearTimeout(hideTimer);if(current)hide();timer=setTimeout(()=>show(el),180);},true);
  document.addEventListener('pointerout',e=>{if(current&&!current.contains(e.relatedTarget))softHide();else if(!current)clearTimeout(timer);},true);
  // Keyboard focus shows a tip; focus moved by a re-render is ignored so a hovered tip stays put.
  document.addEventListener('focusin',e=>{if(!e.target.matches?.(':focus-visible'))return;const el=tipHost(e.target);if(el)show(el);});
  document.addEventListener('pointerdown',hide,true);
  window.addEventListener('scroll',hide,true);
  // The UI re-renders often; re-anchor to whatever now sits under the pointer.
  new MutationObserver(()=>{if(current&&!current.isConnected)softHide();}).observe(document.body,{childList:true,subtree:true});
}
