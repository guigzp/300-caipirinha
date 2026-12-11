// A fixed, fully specified island for engine tests: panel ids and types never change,
// so rule tests can name exact panels. It is hidden from the map picker.
import { MAPS, useMap } from '../src/data.js';
MAPS.fixture={name:'Test Ring',hidden:true,start:[0,0],loop:'S8 E8 N8 W8',homes:[0,8,16,24],
 types:['home','bonus','draw','encounter','sprint','bonus','kiosk','drop','home','bonus','warp','draw','sprint','party','encounter','bonus',
  'home','draw','bonus','encounter','kiosk','bonus','sprint','drop','home','bonus','warp','draw','party','encounter','kiosk','bonus'],
 detours:[{name:'Hill Trail',from:[0,2],path:'E8',types:['party','encounter','bonus','warp','draw','sprint','bonus']},
  {name:'Street Market',from:[0,6],path:'E8',types:['kiosk','party','draw','encounter','drop','bonus','sprint']},
  {name:'Old Dock',from:[8,4],path:'W8',types:['drop','kiosk','sprint','encounter','party','bonus','draw']}]};
useMap('fixture');
