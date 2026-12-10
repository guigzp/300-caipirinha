const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

export function bindMapCamera(map,{get,set,enabled,onDragEnd}){
 const points=new Map();let drag=null,pinch=null;
 const [worldX,worldY,worldWidth,worldHeight]=map.dataset.panBounds.split(' ').map(Number);
 function paint(zoom,pan){map.style.setProperty('--map-zoom',zoom);map.style.setProperty('--pan-x',pan.x+'px');map.style.setProperty('--pan-y',pan.y+'px');}
 function apply(zoom,pan){
  paint(zoom,pan);
  // Measure the island, not the SVG's intentionally endless ocean background.
  // The screen matrix includes SVG letterboxing, CSS zoom, and phone framing.
  const matrix=map.getScreenCTM(),view=map.parentElement.getBoundingClientRect();
  if(matrix&&view.width&&view.height){
   const corners=[[worldX,worldY],[worldX+worldWidth,worldY],[worldX,worldY+worldHeight],[worldX+worldWidth,worldY+worldHeight]].map(([x,y])=>new DOMPoint(x,y).matrixTransform(matrix));
   const padding=Math.min(24,view.width*.04,view.height*.04),slack=Math.min(48,view.width*.06,view.height*.06);
   function limitAxis(value,start,end,viewStart,viewEnd){
    const near=viewStart+padding-(start-value),far=viewEnd-padding-(end-value);
    // Zoomed in, let the island edges slide past the screen edges so panels
    // hidden under the HUD (player cards, top bar) can be dragged into view.
    // Ramps in from 1x to 1.5x so normal framing stays as it was.
    const over=(viewEnd-viewStart)*.3*clamp((zoom-1)/.5,0,1);
    if(near<=far){
     // Keep a small nudge at normal zoom; allow more framing room when enlarged.
     const center=clamp(0,near,far);
     const room=slack+Math.max(0,zoom-1)*(end-start)*.4;
     return clamp(value,Math.max(near,center-room)-over,Math.min(far,center+room)+over);
    }
    // Island bigger than the view: pan to either edge, plus the overscroll.
    return clamp(value,far-over,near+over);
   }
   pan={x:limitAxis(pan.x,Math.min(...corners.map(p=>p.x)),Math.max(...corners.map(p=>p.x)),view.left,view.right),y:limitAxis(pan.y,Math.min(...corners.map(p=>p.y)),Math.max(...corners.map(p=>p.y)),view.top,view.bottom)};
  }
  paint(zoom,pan);set({zoom,pan});
 }
 function zoomAt(nextZoom,x,y){
  const state=get(),zoom=clamp(nextZoom,.75,2);if(zoom===state.zoom)return;
  const bounds=map.getBoundingClientRect(),style=getComputedStyle(map),origin=style.transformOrigin.split(' ').map(parseFloat);
  const anchor={x:bounds.left+origin[0]*bounds.width/map.clientWidth,y:bounds.top+origin[1]*bounds.height/map.clientHeight};
  const ratio=zoom/state.zoom;
  apply(zoom,{x:state.pan.x+(x-anchor.x)*(1-ratio),y:state.pan.y+(y-anchor.y)*(1-ratio)});
 }
 const reset=()=>apply(1,{x:0,y:0});
 map.addEventListener('wheel',e=>{
  if(!enabled()||!e.deltaY)return;
  e.preventDefault();
  const unit=e.deltaMode===1?16:e.deltaMode===2?map.clientHeight:1;
  zoomAt(get().zoom*Math.exp(-clamp(e.deltaY*unit,-400,400)*.0015),e.clientX,e.clientY);
 },{passive:false});
 map.addEventListener('dblclick',e=>{if(enabled()&&!e.target.closest('.world-tile')){e.preventDefault();reset();}});
 map.addEventListener('keydown',e=>{
  if(!enabled()||e.ctrlKey||e.metaKey||!['+','=','-','0'].includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  if(e.key==='0')reset();else{const r=map.getBoundingClientRect();zoomAt(get().zoom*(e.key==='-'?1/1.2:1.2),r.left+r.width/2,r.top+r.height/2);}
 });
 const pair=()=>{const [a,b]=[...points.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.hypot(a.x-b.x,a.y-b.y)};};
 map.addEventListener('pointerdown',e=>{
  if(!enabled()||e.button!==0)return;
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(points.size===2){pinch=pair();drag=null;for(const id of points.keys())map.setPointerCapture(id);}
  else if(points.size===1)drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:{...get().pan},moved:false};
 });
 map.addEventListener('pointermove',e=>{
  if(!points.has(e.pointerId))return;
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(points.size>=2){
   const next=pair();
   if(pinch&&pinch.distance>0&&next.distance>0){zoomAt(get().zoom*next.distance/pinch.distance,pinch.x,pinch.y);const state=get();apply(state.zoom,{x:state.pan.x+next.x-pinch.x,y:state.pan.y+next.y-pinch.y});}
   pinch=next;map.classList.add('is-dragging');return;
  }
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<6)return;
  drag.moved=true;map.setPointerCapture(e.pointerId);apply(get().zoom,{x:drag.start.x+dx,y:drag.start.y+dy});map.classList.add('is-dragging');
 });
 function end(e){
  const moved=drag?.moved||!!pinch;points.delete(e.pointerId);pinch=null;
  if(moved)onDragEnd();
  if(points.size===1){const [id,p]=[...points.entries()][0];drag={id,x:p.x,y:p.y,start:{...get().pan},moved:!!moved};}
  else drag=null;
  if(!points.size)map.classList.remove('is-dragging');
 }
 map.addEventListener('pointerup',end);map.addEventListener('pointercancel',end);
 const reframe=()=>apply(get().zoom,get().pan);
 window.addEventListener('resize',reframe);
 reframe();
 return ()=>window.removeEventListener('resize',reframe);
}
