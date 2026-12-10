// Update a persistent element without detaching it or restarting its animations.
export function syncAttributes(target,source){
 for(const name of target.getAttributeNames())if(!source.hasAttribute(name))target.removeAttribute(name);
 for(const {name,value} of source.attributes)if(target.getAttribute(name)!==value)target.setAttribute(name,value);
}
// Re-created elements restart their CSS animations. Pin every looping animation to the page clock
// so idle bobs, breathing and the KO ghost keep their rhythm across re-renders instead of resetting.
export function syncLoops(root){
 for(const a of root.getAnimations?.({subtree:true})||[])if(a.effect?.getTiming().iterations===Infinity&&a.startTime!==0)a.startTime=0;
}
// Patch `root` to match `html` while keeping every unchanged element in place, so scroll positions,
// hover, focus and open panels survive a game update. Each element remembers the markup it was last
// rendered from; an identical subtree is skipped outright.
const rendered=new WeakMap();
export function patchHTML(root,html){
 const tpl=document.createElement('template');tpl.innerHTML=html;
 patchChildren(root,tpl.content);
}
function patchChildren(target,source){
 const next=[...source.childNodes].filter(n=>n.nodeType!==3||n.nodeValue.trim()),now=[...target.childNodes].filter(n=>n.nodeType!==3||n.nodeValue.trim());
 for(const n of target.childNodes)if(n.nodeType===3&&!n.nodeValue.trim())n.remove();
 next.forEach((src,i)=>{
  const cur=now[i];
  if(!cur){target.append(src);mark(src);return;}
  if(cur.nodeType!==src.nodeType||cur.nodeName!==src.nodeName||(cur.nodeType===1&&cur.namespaceURI!==src.namespaceURI)){cur.replaceWith(src);mark(src);return;}
  if(cur.nodeType===3){if(cur.nodeValue!==src.nodeValue)cur.nodeValue=src.nodeValue;return;}
  if(cur.nodeType!==1){cur.replaceWith(src);return;}
  const html=src.outerHTML;
  if(rendered.get(cur)===html)return;
  patchAttributes(cur,src);
  patchChildren(cur,src);
  rendered.set(cur,html);
 });
 for(let i=next.length;i<now.length;i++)now[i].remove();
}
function mark(node){if(node.nodeType===1){rendered.set(node,node.outerHTML);for(const el of node.querySelectorAll('*'))rendered.set(el,el.outerHTML);}}
function patchAttributes(target,source){
 for(const name of target.getAttributeNames()){
  if(source.hasAttribute(name))continue;
  // A tooltip moved this element's title into data-tip; keep it while the title is unchanged.
  if(name==='data-tip'&&source.getAttribute('title')===target.dataset.tip)continue;
  if(name==='inert')continue;
  target.removeAttribute(name);
 }
 for(const {name,value} of source.attributes){
  if(name==='title'&&target.dataset.tip===value&&!target.hasAttribute('title'))continue;
  if(target.getAttribute(name)!==value)target.setAttribute(name,value);
 }
}
