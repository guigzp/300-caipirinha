import { BOARD } from './data.js';
import { edgesFrom, stepEffect } from './engine.js';

// Project movement only. Landing effects (including random ferries) resolve on arrival.
// Pass the game so flooded detours (high tide) are excluded.
export function movementRoutes(from,steps,game=null){
 if(!BOARD[from]||!Number.isInteger(steps)||steps<1)return [];
 const choices=[],edges=id=>game?edgesFrom(game,id):BOARD[id].next;
 // Field events: slick seaweed costs no step, quicksand ends the move where it is.
 function walk(at,left,path,slides){
  if(!left){choices.push({key:path.join('-'),destination:at,path});return;}
  for(const next of edges(at)){const how=game?stepEffect(game,next,slides):null,route=[...path,next];
   if(how==='slide')walk(next,left,route,slides+1);else if(how==='stop')choices.push({key:route.join('-'),destination:next,path:route});else walk(next,left-1,route,slides);}
 }
 walk(from,steps,[],game?.slides||0);
 return choices;
}

export function nextPlannedStep(game,plan){
 const p=game.players[game.turn];
 return game.turn===0&&plan?.from===p.pos&&fits(game,plan.path)&&edgesFrom(game,p.pos).includes(plan.path[0])?plan.path[0]:null;
}

// Steps a planned path uses up, counting seaweed slides as free (quicksand can only be its last panel).
export function pathCost(game,path){let slides=game.slides||0,n=0;for(const id of path){if(stepEffect(game,id,slides)==='slide')slides++;else n++;}return n;}
function fits(game,path){const cost=pathCost(game,path);return cost===game.remaining||(cost<game.remaining&&stepEffect(game,path[path.length-1])==='stop');}
