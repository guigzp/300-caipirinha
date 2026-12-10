import { createGame,dispatch,botAction,finishBattle,canPlay,specialOffer,qualified,progress,CHARACTERS,CARDS,BOARD,ORDERS,DETOURS,MAP_IDS,bounty,eventOn,nextEvent } from './engine.js';
import { PANEL,FIELD_EVENTS,cardView } from './data.js';
import { movementRoutes,nextPlannedStep } from './routes.js';
import { renderBoard,ferryStatus } from './board.js';
import { icon,portrait,figure,preloadSprites } from './art.js';
import { rollOverlay } from './dice.js';
import { combatOverlay,renderCombat } from './combat.js';
import { bindMapCamera } from './camera.js';
import { sound } from './sound.js';
import { PACES } from './pacing.js';
import { cardRevealDialog,discardDialog,cardFrame } from './card-dialog.js';
import { juice } from './juice.js';
import { initTooltips } from './tooltip.js';
import { initCardPreview, showPlayedCard, hidePlayedCard } from './card-preview.js';
import { patchHTML } from './dom.js';
import { music } from './music.js';
import { mountMinigame,minigameResult } from './minigame.js';
import { seaLife } from './sealife.js';
initTooltips();
import { rulesModal,victoryModal } from './screens.js';
import { lobbyModal,loadLobby,saveLobby,cycleLobby,togglePool,rosterModal,rosterList,pickLobby } from './lobby.js';
import { titleScreen,VERSION } from './title.js';
import { deckBuilderModal,loadDeck,sortDeck } from './deck-builder.js';
import { STARTER_DECK,randomDeck,maxCopies,DECK_LIMIT,validDeck,useMap } from './data.js';
import { demoGame,demoAction,demoBeat,demoDone,demoCaption } from './demo.js';

// The lobby's picks (v0.83): island, your character, three bots and three events; Random where left open.
let lobby=loadLobby(localStorage);
// The roster sheet (v0.104), open over the Lobby for one slot: {slot, query, sort, trait, peek}. UI only, not saved.
let roster=null,focusNext=null;
let game=createGame(lobby.character,Date.now(),lobby.map,undefined,lobby), setup=true, started=false, rules=false, paceIndex=Number(localStorage.getItem('caipirinha-pace')??1)||0, timer, previous={}, inspected=null;
let rolling=null;
// The title screen (v0.84) shows before the Lobby; titleView is its menu, settings or credits page.
let title=true,titleView='menu';
// Which full-screen menu is open; the Lobby opens at its top and a title panel scrolls into view, so Back is on screen.
let screenKey='';
// The guided demo (v0.85): an all-bot match with captions. demo holds the captions seen so far and the
// table it replaced (stash), which comes back when the demo ends.
let demo=null;
// Deck building: the saved deck, and the draft being edited while the builder is open.
let myDeck=loadDeck(localStorage),deckDraft=null,deckFilter='all';
// Bot-vs-bot fights show in a compact corner window; they can be skipped once or always.
let skipBotFights=localStorage.getItem('caipirinha-skip-fights')==='1';
// Pick my roll (v0.94): a testing switch. When on, your turn prompt offers numbered buttons to choose the movement die.
let pickRoll=localStorage.getItem('caipirinha-pick-roll')==='1';
let ferry=null;
let cardReveal=null,discardSelection=null,rivalCard=null,rivalTimer=0;
let battleClosing=false, previousCombat='', previousPhase='', previousExchange='';
let routePlan=null,previousRouteChoice='';
let cameraCleanup,boundMap;
const pace=()=>demo?PACES[1]:PACES[paceIndex];
let turnCards=false,choiceMin=false,battlePick=false,logOpen=false, legendOpen=false, zoom=1, pan={x:0,y:0}, suppressTileClick=false;
const app=document.querySelector('#app');
app.className='fullscreen-game';
const boardScene=document.createElement('section');boardScene.className='board-area';boardScene.setAttribute('aria-label','Game board');
const interfaceRoot=document.createElement('div');interfaceRoot.className='game-interface';
const combatRoot=document.createElement('div');combatRoot.className='combat-interface';
// The human's mini-game runs in its own layer, so HUD re-renders never reset it (v0.92).
const minigameRoot=document.createElement('div');minigameRoot.className='minigame-interface';let minigameKey='',minigameStop=null;
const [seaBelow,seaAbove]=seaLife();
app.replaceChildren(seaBelow,boardScene,seaAbove,interfaceRoot,combatRoot,minigameRoot);
initCardPreview(app);
music.start();
const player=()=>game.players[game.turn];
const isBattle=()=>['battle-card','attack','defense','battle-end'].includes(game.phase);
const humanBattle=()=>!demo&&game.battle&&(game.battle.first.player===0||game.battle.second.player===0);
// Mini-game results wait for you whoever landed on the panel, since everyone played (v0.93).
const needsChoice=()=>!demo&&(game.turn===0&&(game.phase==='ready'&&!game.battle||['kiosk','party','home','challenge','norma','discard','special','sprint'].includes(game.phase))||game.phase==='minigame'&&!!game.minigame?.over);

function render(){
 if(demo?.leaving&&!rolling&&!ferry&&!cardReveal)finishDemo();
 if(demo&&game.phase==='won')demo.finale=true;
 app.classList.toggle('is-demo',!!demo);
 const choice=needsChoice(),showChoice=choice&&!setup&&!rules&&!rolling&&!ferry&&!cardReveal;
 if(!showChoice)choiceMin=false;
 app.classList.toggle('is-choice',choice&&!choiceMin);
 // Sea Fog: every card face is hidden until the fog lifts (you can still play them, blind).
 document.body.classList.toggle('is-foggy',started&&eventOn(game,'fog'));
 const routeChoices=game.phase==='route'&&game.turn===0&&!routePlan?movementRoutes(player().pos,game.remaining,game):game.phase==='pier'&&game.turn===0&&!ferry?game.piers.map(id=>({key:'pier-'+id,destination:id,path:[id],pier:true})):[];
 const routeChoiceKey=routeChoices.map(c=>c.key).join('/'),routeEntry=!!routeChoiceKey&&routeChoiceKey!==previousRouteChoice;
 previousRouteChoice=routeChoiceKey;
 app.classList.toggle('is-choosing-route',!!routeChoices.length); app.classList.toggle('is-rolling',!!rolling);
 const combatKey=game.battle?`${game.seed}/${game.chapter}/${game.turn}/${game.battle.first.id}/${game.battle.second.id}`:'';
 const phaseKey=combatKey?`${combatKey}/${game.phase}/${game.battle.round}/${rolling?'rolling':'choices'}`:'';
 const exchangeKey=combatKey?`${combatKey}/${game.battle.exchanges.length}`:'';
 const presentation={entry:!!combatKey&&combatKey!==previousCombat,phaseChanged:phaseKey!==previousPhase,newDamage:!!game.battle?.exchanges.length&&exchangeKey!==previousExchange,closing:battleClosing,fade:pace().fade};
 previousCombat=combatKey;previousPhase=phaseKey;previousExchange=exchangeKey;
 app.classList.toggle('is-battle',isBattle());
 const scrolls={characters:document.querySelector('.character-grid')?.scrollLeft||0,hand:document.querySelector('.hand')?.scrollLeft||0};
 const focused=document.activeElement?.dataset;
 const focusSelector=focusNext||(focused?.routeKey?`[data-route-key="${focused.routeKey}"]`:focused?.rosterSearch!==undefined?'[data-roster-search]':focused?.action?`[data-action="${focused.action}"]${['character','map','index','slot','dir','sort','trait'].map(k=>focused[k]!==undefined?`[data-${k}="${focused[k]}"]`:'').join('')}`:null);focusNext=null;
 clearTimeout(timer);
 renderBoard(boardScene,game,{previous:window.matchMedia('(prefers-reduced-motion: reduce)').matches?{}:previous,inspected,zoom,pan,legendOpen,routeChoices,stepDuration:pace().step*.7,ferry,poses:boardPoses()});
 // The log reads oldest to newest; it follows new entries only when you are already at the bottom.
 const logBox=document.querySelector('.log'),logAtEnd=!logBox||logBox.scrollHeight-logBox.scrollTop-logBox.clientHeight<12;
 patchHTML(interfaceRoot,`<header class="topbar"><a class="brand" href="./" aria-label="300% Caipirinha home">${icon('lime')}<span><b>300<span>%</span></b><strong>CAIPIRINHA</strong></span></a><div class="session-label"><span class="session-dot"></span>${demo?'DEMO MATCH <span class="divider">/</span> 4 BOTS':'LOCAL TABLE <span class="divider">/</span> YOU + 3 BOTS'}</div><nav><button class="quiet" data-action="fullscreen" title="Toggle fullscreen">⛶ <span>Fullscreen</span></button><button class="quiet" data-action="log" aria-label="Toggle event log" aria-expanded="${logOpen}">${icon('cards')}<span>Log</span></button><button class="quiet" data-action="speed" aria-label="Change game pace, currently ${pace().label}" title="Game pace: ${pace().label}. Click to change.">${pace().label} <span>pace</span></button><button class="quiet" data-action="toggle-fights" aria-pressed="${skipBotFights}" title="${skipBotFights?'Bot fights are skipped. Click to watch them.':'Bot fights play in a small window. Click to skip them.'}">${icon(skipBotFights?'skip':'eye')}<span>${skipBotFights?'Skip bot fights':'Watch bot fights'}</span></button><button class="quiet" data-action="music" aria-pressed="${music.on}" title="${music.on?'Music is on. Click to turn it off.':'Music is off. Click to turn it on.'}">${icon(music.on?'music':'music-off')}<span>Music</span></button><button class="quiet" data-action="rules" aria-label="How to play">${icon('help')}<span>How to play</span></button><button class="outline" data-action="new">New match</button></nav></header>
 <main class="game-shell">${tableBar()}
 <div class="table-layout">
 <aside class="right-rail"><section class="activity ${logOpen?'is-open':''}"><div class="section-label"><span>TABLE TALK</span>${icon('cards')}</div><div class="log" role="log">${game.log.slice(0,60).reverse().map((x,i,all)=>`<p class="${i===all.length-1?'latest':''}"><span>${String(x.chapter).padStart(2,'0')}</span>${x.text}</p>`).join('')}</div></section></aside></div>
 <section class="hand-area ${game.players[0].hand.length?'':'is-empty'}" aria-label="Your hand"><div class="hand">${handCards()}</div></section>
 </main><footer class="footer"><span>300% CAIPIRINHA <span class="version">ISLAND MIX · ${VERSION}</span></span><span>Made for a laid-back, luck-filled little rivalry.</span></footer>
 ${setup&&title?titleScreen({view:titleView,sound:!sound.muted&&sound.volume>0,music:music.on,pace:paceIndex,skipFights:skipBotFights,pickRoll,hidden:rules}):''}${setup&&!title&&!deckDraft?lobbyModal(lobby,myDeck):''}${setup&&!title&&!deckDraft&&roster?rosterModal(lobby,roster):''}${setup&&deckDraft?deckBuilderModal(deckDraft,deckFilter):''}${rules?rulesModal({demo:!(rolling||ferry||cardReveal),inMatch:started&&!setup}):''}${game.phase==='won'&&!setup&&!demo?victoryModal(game):''}${demo&&!demo.leaving&&(demo.caption||demo.finale)?demoCaption({...demo.caption,seen:demo.seen,holding:demo.holding,finale:demo.finale,backToMatch:demo.stash.started&&!demo.stash.setup}):''}${showChoice?(choiceMin?choicePeek():choiceModal()):''}${demo&&game.phase==='minigame'&&game.minigame?.over?`<div class="modal-backdrop choice-backdrop spectator-layer"><section class="choice-dialog phase-minigame" aria-labelledby="choice-title">${minigameResult(game,{spectator:true})}</section></div>`:''}${rollOverlay(rolling)}${ferry?ferryStatus(game,ferry):''}${cardRevealDialog(cardReveal,game.players[0])}`);
 {const box=document.querySelector('.log');if(box&&logAtEnd)box.scrollTop=box.scrollHeight;}
 syncMinigame();
 renderCombat(combatRoot,isBattle()&&!setup&&!rules?battleModal(presentation):'');
 bind();
 const key=setup?(title?'title-'+titleView:deckDraft?'deck':'lobby'):'';
 if(key!==screenKey){screenKey=key;if(key==='lobby')document.querySelector('.lobby-backdrop')?.scrollTo(0,0);else document.querySelector('.ts-panel')?.scrollIntoView({block:'nearest'});}
 for(const el of document.querySelectorAll('.demo-focus'))el.classList.remove('demo-focus');
 if(demo?.holding&&demo.caption.focus)document.querySelector(demo.caption.focus)?.classList.add('demo-focus');
 previous=Object.fromEntries(game.players.map(p=>{const t=BOARD[p.pos],same=game.players.filter(q=>q.pos===p.pos);return [p.player,{pos:p.pos,x:t.x+(same.indexOf(p)-(same.length-1)/2)*26,y:t.y-2}];}));
 if(document.querySelector('.character-grid'))document.querySelector('.character-grid').scrollLeft=scrolls.characters;
 document.querySelector('.hand').scrollLeft=scrolls.hand;
 const modal=document.querySelector('.roster-backdrop')||document.querySelector('.modal-backdrop:not(.spectator-layer)');
 boardScene.inert=!!modal||!!rolling||!!ferry||!!cardReveal;
 // Clear last render's locks (patched elements persist), then lock what this state needs.
 for(const el of document.querySelectorAll('.topbar,.game-shell,.footer,.hand-area,.table-bar,.modal-backdrop'))el.inert=false;
 const busy=!!(rolling||ferry||cardReveal),blocking=modal&&!(busy&&!showChoice&&!rules&&!setup)&&!modal.classList.contains('choice-backdrop');
 if(modal?.classList.contains('roster-backdrop'))document.querySelector('.lobby-backdrop').inert=true;
 if(blocking){document.querySelector('.topbar').inert=true;document.querySelector('.game-shell').inert=true;document.querySelector('.footer').inert=true;}
 const focusTarget=(focusSelector&&(modal||document).querySelector(focusSelector+':not(:disabled)'))||modal?.querySelector('button:not(:disabled)')||(presentation.entry?modal?.querySelector('[role="dialog"]'):null)||(!modal&&!rolling&&routeEntry?document.querySelector('[data-route-key]'):null);
 focusTarget?.focus({preventScroll:true});
 // Board banners (event effects, landings) sit just under the chapter and event chips (v0.91).
 const bar=document.querySelector('.table-bar');if(bar)app.style.setProperty('--bar-bottom',Math.round(bar.getBoundingClientRect().bottom)+'px');
 // While dice, ferries or card reveals animate, only the game controls wait; the menu, log and hovers stay live.
 if(busy)document.querySelectorAll('.hand-area').forEach(el=>{el.inert=true;});
 juice(game,{sound,paused:setup||rules||!started});
 schedule();
}
// Mount the human's mini-game while it is being played, and take it down once the score is in.
function syncMinigame(){const m=game.minigame,want=!demo&&started&&!setup&&game.phase==='minigame'&&m&&!m.over&&m.pending.includes(0);
 const key=want?`${game.seed}/${game.chapter}/${game.turn}/${m.id}`:'';
 if(want&&minigameKey===key){minigameRoot.hidden=rules||!!cardReveal;return;}
 if(minigameKey){minigameStop?.();minigameStop=null;minigameKey='';}
 if(want){minigameKey=key;minigameStop=mountMinigame(minigameRoot,game,score=>act({type:'minigame',move:'score',player:0,score}));}
 minigameRoot.hidden=rules||!!cardReveal;}
function tableBar(){const flood=game.flood!=null?DETOURS[game.flood]:null,nextTide=3-((game.chapter-1)%3);
 return `<section class="table-bar" aria-label="Table status"><div class="bar-chapter"><span>CHAPTER</span><b>${String(game.chapter).padStart(2,'0')}</b></div><div class="player-chips" role="list">${game.players.map(playerChip).join('')}</div><div class="bar-status">${eventChips()}${game.boss?.hp>0?`<span class="status-chip boss-chip" title="Boss Encounter: ${game.boss.name} is out (${game.boss.hp} of ${game.boss.maxHp} HP). Every Encounter panel is a Boss panel until someone beats it for 3 wins and ${bounty(game,'boss')+game.boss.stars} stars.">${icon('boss')}<span><b>Boss: ${game.boss.name}</b><small>${game.boss.hp}/${game.boss.maxHp} HP · ${bounty(game,'boss')+game.boss.stars}★ · 3 wins</small></span></span>`:game.bossReturn?`<span class="status-chip boss-chip is-away" title="Kingfin returns at the start of chapter ${game.bossReturn}.">${icon('boss')}<span><b>Boss returns</b><small>in ${Math.max(1,game.bossReturn-game.chapter)} ch · ${bounty(game,'boss')}★</small></span></span>`:''}<span class="status-chip tide-chip ${flood?'is-high':''}" title="${flood?`High tide: the ${flood.name} entrance is flooded.`:'Low tide: every detour is open.'} The tide turns in ${nextTide} ${nextTide===1?'chapter':'chapters'}.">${icon('tide')}<span><b>${flood?'High tide':'Low tide'}</b><small>${flood?`${flood.name} closed`:'All detours open'} · ${nextTide}ch</small></span></span></div></section>`;}
// Field events: one chip per running event (or Sun and Calm), and the next event's chapter. The tooltip lists this match's beats.
function eventChips(){const live=(game.events||[]).filter(e=>e.until>=game.chapter),soon=nextEvent(game),plan=(game.fieldSlots||[]).map(x=>`${FIELD_EVENTS[x.id].name} every ${x.every} chapters`).join(', ');
 const chip=(id,left)=>{const e=FIELD_EVENTS[id];return `<span class="status-chip event-chip" style="--event:${e.color}" title="${e.name}: ${e.text}${left?` ${left} chapters left.`:''} This match: ${plan}.">${icon(e.icon)}<span><b>${e.name}</b><small>${e.text}</small></span></span>`;};
 const next=soon?`<span class="status-chip event-chip is-next" style="--event:${FIELD_EVENTS[soon.ids[0]].color}" title="Next beach event${soon.ids.length>1?'s':''} at chapter ${soon.chapter}: ${soon.ids.map(id=>`${FIELD_EVENTS[id].name} (${FIELD_EVENTS[id].text})`).join(' and ')}. This match: ${plan}.">${icon('sun')}<span><b>Next: ${FIELD_EVENTS[soon.ids[0]].name}${soon.ids.length>1?` +${soon.ids.length-1}`:''}</b><small>chapter ${soon.chapter}</small></span></span>`:'';
 if(live.length<2)return (live.length?chip(live[0].id,live[0].until>game.chapter?live[0].until-game.chapter+1:0):chip('calm'))+next;
 // Several at once share one chip; the tooltip spells each one out.
 const all=live.map(e=>FIELD_EVENTS[e.id]);return `<span class="status-chip event-chip" style="--event:${all[0].color}" title="${all.map(e=>`${e.name}: ${e.text}`).join(' ')} This match: ${plan}.">${icon(all[0].icon)}<span><b>${all.map(e=>e.name).join(' + ')}</b><small>${all.length} beach events at once</small></span></span>${next}`;}
function playerChip(p){const o=p.order,done=o&&qualified(p),prog=o?Math.min(progress(p),o.need):0,info=o?ORDERS[o.type]:null;
 const label=`${p.name}${p.player===0?' (you)':''}: ${p.hp} of ${p.maxHp} HP, ${p.stars} stars, ${p.wins} wins, level ${p.norma} of 5.${o?` ${info.name} goal: ${info.text(o.need)} ${done?'Done: stop at any home to level up.':`Progress ${prog} of ${o.need}.`}`:''}${p.hp===0?` KO, recovers on ${p.recovery}+.`:''}`;
 return `<article role="listitem" data-chip="${p.player}" class="player-chip theme-${p.id} ${p.player===game.turn?'active':''} ${p.hp===0?'knocked':''} ${p.player===0?'is-you':''}" style="--player:${p.color}" aria-label="${label}" title="${label}"><span class="chip-motif" aria-hidden="true">${icon(p.moveIcon)}</span><div class="chip-avatar">${portrait(p)}${p.player===game.turn?'<span class="turn-indicator"></span>':''}</div><span class="chip-num" aria-hidden="true">P${p.player+1}</span><div class="chip-main"><div class="chip-name"><b>${p.name}</b>${p.player===0?'<small>YOU</small>':''}${p.hp===0?`<small class="ko">KO ${p.recovery}+</small>`:''}</div><div class="chip-stats"><span class="chip-hp" title="HP">${icon('heart')}${p.hp}<small>/${p.maxHp}</small></span><span class="chip-stars">${icon('star')}<span data-stars="${p.player}">${p.stars}</span></span><span>${icon('trophy')}${p.wins}</span>${chipSpecial(p)}</div></div><div class="chip-order ${done?'ready':''} goal-${o?.type||'none'}"><div class="chip-lv"><b>${p.norma>5?'WINNER':'LV '+p.norma}</b><small>${o?info.name.toUpperCase():''}</small></div>${o?`<div class="order-line">${icon(info.icon)}<span>${done?'Level up!':`${prog}/${o.need}`}</span></div><div class="order-meter"><i style="width:${Math.round(prog/o.need*100)}%"></i></div>`:''}</div></article>`;}
function dice(value=game.lastRoll?.value){return `<div class="die" aria-label="${value?'Die: '+value:'Ready to roll'}">${[1,2,3,4,5,6,7,8,9].map((n)=>`<i class="${({1:[5],2:[1,9],3:[1,5,9],4:[1,3,7,9],5:[1,3,5,7,9],6:[1,3,4,6,7,9]})[value||5].includes(n)?'pip':''}"></i>`).join('')}</div>`;}
function actionPanel(centered=false){const p=player(),human=game.turn===0;let title='',text='',buttons='';
 if(game.phase==='ready'){title=human?(p.hp?'Make your move.':'Time to recover.'):`${p.name}’s turn`;text=human?(p.hp?'Play a card, or let the dice decide.':`Roll ${p.recovery} or higher to get back in.`):'A little scheming is happening…';buttons='';if(human)text='Choose in the middle of the screen.';}
 if(game.phase==='moving'){title=`${p.name} is on the move`;text=`${game.remaining} ${game.remaining===1?'step':'steps'} to go. Enjoy the sea breeze.`;}
 if(game.phase==='party'){title='One more dance?';text=`Pocket ${3*p.norma} stars, or roll: 1–2 lose ${3*p.norma}, 3–4 gain ${5*p.norma}, 5–6 gain ${8*p.norma}.`;buttons=human?`<button class="primary" data-action="party" data-choice="risk">${icon('party')} Let’s go! Roll for it</button><button class="outline" data-action="party" data-choice="safe">Take ${3*p.norma} stars safely</button>`:'';}
 if(game.phase==='sprint'){title=game.sprinted>1?`Sprint x${game.sprinted}!`:'Sprint!';text=`Pick how far you dash${eventOn(game,'bloco')?' (doubled by the Street Party)':''}, or roll for it.`;buttons=human?`${rollPicker(false,'sprint')}<button class="outline" data-action="sprint">${icon('dice')} Roll it</button>`:'';}
 if(game.phase==='kiosk'){title='Ice-cold coconut!';text='The vendor owes you a favor. Pick a free refreshment or a fresh card.';buttons=human?`<button class="primary" data-action="kiosk" data-choice="heal">${icon('coconut')} Heal 2 HP</button><button class="outline" data-action="kiosk" data-choice="draw">${icon('cards')} Draw a card</button>`:'';}
 if(game.phase==='home'){title='Home, sweet home.';const pick=specialOffer(game,p);text=`${game.remaining} steps left. Stop to heal${qualified(p)?' and level up':''}${pick==='free'?' and pick up your free special card':pick==='trade'?' (you can trade a card for your special card)':''}?`;buttons=human?'<button class="primary" data-action="home" data-stop="true">Stop at home</button><button class="outline" data-action="home" data-stop="false">Keep moving</button>':'';}
 if(game.phase==='challenge'){title='Fancy a little rivalry?';text='Stop here to battle, or keep moving.';buttons=human?game.challengers.map(i=>`<button class="primary" data-action="challenge" data-player="${i}">Challenge ${game.players[i].name}</button>`).join('')+'<button class="outline" data-action="challenge">Pass peacefully</button>':'';}
 if(game.phase==='norma'){title=`Level ${p.norma}!`;text=p.norma>=5?'Last level. Pick your final goal: finish it and stop at any home to win.':`Pick your goal for level ${p.norma}. Finish it, then stop at any home to reach level ${p.norma+1}.`;buttons=human&&p.offers?p.offers.map((o,i)=>{const info=ORDERS[o.type],now=progress(p,o),met=now>=o.need;return `<button class="order-option goal-${o.type}" data-action="norma" data-pick="${i}"><span class="order-icon">${icon(info.icon)}</span><b>${info.name.toUpperCase()}</b><strong>${o.type==='stars'?`${o.need}★`:`${o.need} ${o.need===1?'win':'wins'}`}</strong><span>${info.text(o.need)}</span><small class="${met?'is-met':''}">${met?'Already met ✓':o.type==='stars'?`You hold ${now} now`:`You have ${now} ${now===1?'win':'wins'}`}</small></button>`;}).join(''):'';}
 if(game.phase==='special'){title=human?`Your special card: ${p.move}`:`${p.name} is at home`;text=human?`${p.moveText} Trade one card from your hand for it, or keep your hand as it is.`:'Thinking about a special card.';buttons=human?'<button class="outline" data-action="special-skip">Keep my hand</button>':'';}
 if(game.phase==='discard'){title=human?'Travel a little lighter.':`${p.name} is discarding`;text=human?`Choose ${p.hand.length-3} ${p.hand.length-3===1?'card':'cards'} to discard. Keep 3.`:'Making a little room for good luck.';}
 if(game.phase==='end'){title='Turn complete.';text=`Passing the good vibes to ${game.players[(game.turn+1)%4].name}…`;}
 if(isBattle()){title='A pinch of trouble.';text=humanBattle()?'You’re in a battle. Make it count.':`${game.battle.first.name} vs ${game.battle.second.name}.`;}if(game.phase==='won'){title='What a night.';text=`${game.players[game.winner].name} wins the table!`;}
 if(centered&&game.phase==='ready')return turnPrompt(p);
 if(centered&&game.phase==='minigame'&&game.minigame?.over)return minigameResult(game);
 if(centered){const symbol={kiosk:'coconut',party:'party',home:'home',challenge:'sword',norma:'order',sprint:'feather',discard:'cards',special:p.moveIcon}[game.phase];return `<span class="eyebrow">YOUR CHOICE</span><div class="choice-symbol">${icon(symbol)}</div><h2 id="choice-title">${title}</h2><p id="choice-description">${text}</p>${game.phase==='discard'||game.phase==='special'?`<div class="choice-hand">${handCards()}</div>`:''}${game.phase==='discard'?'':`<div class="choice-buttons">${buttons}</div>`}`;}
 return '';
}
function turnPrompt(p){
 if(!p.hp)return `<span class="eyebrow">YOUR TURN · KO</span><div class="choice-symbol">${icon('heart')}</div><h2 id="choice-title">Time to recover.</h2><p id="choice-description">Roll ${p.recovery} or higher to get back in.</p><div class="choice-buttons"><button class="primary" data-action="roll">${icon('dice')} Roll to recover <kbd>SPACE</kbd></button></div>`;
 const bonus=p.boost,tailwind=eventOn(game,'breeze'),playable=p.hand.filter((_,i)=>canPlay(game,p,i)).length;
 if(turnCards&&playable)return `<span class="eyebrow">USE A CARD</span><h2 id="choice-title">Pick a card to play</h2><p id="choice-description">One boost, trap, Golden Shell or special card before you roll. Cards you can't use now are grayed out.</p><div class="choice-hand turn-hand">${handCards()}</div><button class="turn-back" data-action="turn-cards">← Back</button>`;
 const why=game.usedCard?'Already played one this turn':!p.hand.length?'Your hand is empty':playable?`${playable} of ${p.hand.length} playable`:'None playable right now';
 return `<span class="eyebrow">YOUR TURN · CHAPTER ${game.chapter}</span><h2 id="choice-title">What's the move?</h2><p id="choice-description">Roll to move, or play a card first.</p><div class="turn-options"><button class="turn-option is-roll" data-action="roll"><kbd class="to-key">SPACE</kbd><span class="to-icon">${dice(5)}</span><b>Roll the ${tailwind?'two dice':'dice'}</b><small>Move ${tailwind?'2–12':'1–6'} steps${bonus?` +${bonus} bonus`:''}${eventOn(game,'backwash')?' · backwards':''}</small></button><button class="turn-option is-card" data-action="turn-cards" ${playable?'':'disabled'}><kbd class="to-key">${p.hand.length} IN HAND</kbd><span class="to-icon to-fan"><i></i><i></i><i></i></span><b>Use a card</b><small>${why}</small></button></div>${pickRoll?rollPicker(tailwind):''}${p.order?orderSummary(p):''}`;}
function rollPicker(tailwind,action='roll'){const [lo,hi]=tailwind?[2,12]:[1,6];return `<div class="roll-picker" role="group" aria-labelledby="roll-picker-label"><span id="roll-picker-label">Pick your roll</span><div>${Array.from({length:hi-lo+1},(_,i)=>`<button data-action="${action}" data-pick="${lo+i}" aria-label="Move with a ${lo+i}">${lo+i}</button>`).join('')}</div></div>`;}
function chipSpecial(p){const held=p.hand.includes('special'),how=held?'In hand.':p.freeSpecial?'Stop at home to pick it up for free.':'Stop at home and trade a card to pick it up.';return `<span class="chip-special ${held?'is-ready':''}" title="Special card: ${p.move}. ${p.moveText} ${how}">${icon(p.moveIcon)}</span>`;}
function orderSummary(p){const o=p.order,info=ORDERS[o.type],done=qualified(p),prog=Math.min(progress(p),o.need);return `<div class="order-summary goal-${o.type} ${done?'ready':''}">${icon(info.icon)}<div><span class="eyebrow">LEVEL ${p.norma} OF 5 · ${info.name.toUpperCase()} GOAL</span><b>${done?'Goal done!':info.text(o.need)}</b><small>${done?'Stop at any home to level up.':(p.norma>=5?'Then stop at any home to win the match.':`Then stop at any home to reach level ${p.norma+1}.`)}</small></div><strong>${done?icon('check'):`${prog}/${o.need}`}</strong></div>`;}
function choiceModal(){if(game.phase==='discard')return discardDialog(game,discardSelection);return `<div class="modal-backdrop choice-backdrop"><section class="choice-dialog phase-${game.phase} ${game.phase==='discard'?'discard-dialog':''}" role="dialog" aria-modal="true" aria-labelledby="choice-title" aria-describedby="choice-description"><button class="choice-min" data-action="choice-min" aria-label="Hide to look at the board" title="Hide to look at the board">–</button>${actionPanel(true)}</section></div>`;}
function choicePeek(){return `<button class="choice-peek" data-action="choice-min" aria-label="Show your turn options">▴ ${game.phase==='ready'&&game.turn===0?'Your move':'Your choice'}</button>`;}
function handCards(){const p=game.players[0];if(!p.hand.length)return '';return p.hand.map((id,i)=>{const c=cardView(id,p),discard=game.phase==='discard'&&game.turn===0,trade=game.phase==='special'&&game.turn===0;const usable=discard||(trade&&id!=='special')||(game.turn===0&&game.phase==='ready'&&canPlay(game,p,i))||(game.phase==='battle-card'&&canPlay(game,p,i,true));return `<button class="game-card tcg-card ${usable?'playable':''}" data-action="card" data-index="${i}" ${usable?'':'disabled'} style="--card:${c.color}">${cardFrame(id,c,discard?'Click to discard':trade?(usable?'Click to trade':'Already yours'):usable?'Click to play':c.type==='battle'?'During battle':'Before moving')}</button>`;}).join('');}
// While a board die (movement, recovery, bonus…) is in the air, its roller shows the "rolled" sprite.
function boardPoses(){const r=rolling?.rolls[rolling.index];if(!r||['Attack','Defense','Evasion'].includes(r.label)||rolling.stage==='between')return {};const p=game.players.find(q=>q.name===r.actor);return p?{[p.player]:'rolled'}:{};}
function battleModal(presentation){return combatOverlay(game,canPlay,rolling,{...presentation,cardPicker:battlePick});}
function act(action){
 if(rolling||ferry||cardReveal||rivalCard)return;
 battlePick=false;
 const before=structuredClone({...game,rng:undefined});before.rng=game.rng;
 game.pickRoll=pickRoll;
 dispatch(game,action);
 // A rival's card (v0.91): show it big in the middle first, then play out what it did.
 const seen=before.cardPlays?.at(-1)?.n||0,rivals=(game.cardPlays||[]).filter(c=>c.n>seen&&c.player!==undefined&&c.player!==0);
 if(rivals.length){const after=game;game=before;rivalCard=rivals[0];render();showRivalCards(rivals,()=>{if(game!==before)return;game=after;present(before,action);});return;}
 present(before,action);
}
function showRivalCards(cards,done){
 const [first,...rest]=cards,p=game.players[first.player],c=cardView(first.id,p);
 rivalCard=first;sound.play('card');
 showPlayedCard(`<div class="played-by" style="--player:${p.color}"><span class="played-face">${portrait(p)}</span><span><small>CARD PLAYED</small><b>${p.name}</b></span></div><div class="spotlight-card tcg-card card-preview-face" style="--card:${c.color}">${cardFrame(first.id,c,'Played by '+p.name)}</div>`);
 // Its own timer: render() clears the shared one. If the match is swapped meanwhile, done() sees that and does nothing.
 rivalTimer=setTimeout(()=>{hidePlayedCard();rivalTimer=setTimeout(()=>{if(rest.length)return showRivalCards(rest,done);rivalCard=null;done();render();},180);},pace().cardRead);
}
function present(before,action){
 if(routePlan){
  if(game.remaining<before.remaining){
   routePlan=before.players[0].pos===routePlan.from&&game.players[0].pos===routePlan.path[0]?{from:game.players[0].pos,path:routePlan.path.slice(1)}:null;
  }
  if(game.turn!==0||!game.remaining||!['moving','route','home','challenge'].includes(game.phase))routePlan=null;
 }
 sound.action(before,game,action);
 // A discard just closes the picker: no extra animation.
 if(action.type==='discard')discardSelection=null;
 const drawn=game.draws?.filter(draw=>draw.player===0).map(draw=>draw.card)||[];
 if(drawn.length){animateDraw(before,game,action,drawn);return;}
 if(game.ferry){animateFerry(before,game,action);return;}
 if(!game.rolls?.length){sound.transition(before,game,action);render();return;}
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 rolling={rolls:game.rolls,index:0,next:game,before,action,stage:'intent',reduced,timing:{...pace()},duration:reduced?0:pace().roll};
 if(game.rolls.some(r=>['Bonus','Drop','Sprint'].includes(r.label))){
  // Show the final movement before revealing a panel die or changing stars.
  const arrived={...before,phase:'landing',remaining:game.remaining,players:before.players.map((p,i)=>i===game.turn?{...p,pos:game.players[i].pos}:p)};
  sound.transition(before,arrived,action);
  rolling.before=arrived;rolling.stage='arriving';game=arrived;render();
  setTimeout(animateRoll,(reduced?0:rolling.timing.step)+rolling.timing.gap);
  return;
 }
 game=before;
 animateRoll();
}
function animateDraw(before,next,action,cards){
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 cardReveal={kind:'draw',cards,index:0,stage:'arriving',duration:reduced?200:pace().cardExit,timing:{...pace()},next};
 // Keep the new cards out of the dock until each one has flown in.
 game={...next,phase:'card-reveal',players:next.players.map(p=>p.player===0?{...p,hand:p.hand.slice(0,-cards.length)}:p)};
 inspected=null;discardSelection=null;
 sound.transition(before,game,action);render();
 const moved=before.players[0].pos!==next.players[0].pos;
 timer=setTimeout(showDrawCard,moved&&!reduced?cardReveal.timing.step:0);
}
function showDrawCard(){
 cardReveal.stage='reading';sound.play('card');render();
 timer=setTimeout(leaveDrawCard,cardReveal.timing.cardRead);
}
function leaveDrawCard(){
 if(!cardReveal||cardReveal.kind!=='draw'||cardReveal.stage!=='reading')return;
 cardReveal.stage='leaving';render();
 const face=document.querySelector('.card-reveal-face'),dock=document.querySelector('.hand');
 let flight=null;
 if(face&&dock&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  const from=face.getBoundingClientRect(),box=dock.getBoundingClientRect();
  // An empty hand is hidden, so aim at the bottom centre where the first card will appear.
  const to=box.width?box:{x:innerWidth/2,y:innerHeight-70,width:0,height:0};
  flight=face.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${to.x+to.width/2-from.x-from.width/2}px,${to.y+to.height/2-from.y-from.height/2}px) scale(.12)`,opacity:.15}],{duration:cardReveal.duration,easing:'cubic-bezier(.5,0,.6,1)',fill:'forwards'});
 }
 timer=setTimeout(()=>{
  // The flight keeps its end frame (fill: forwards). Cancel it, or a re-render that reuses this
  // element (the discard grid, for one) stays shrunk to a speck near the hand.
  flight?.cancel();
  const reveal=cardReveal;reveal.index++;
  if(reveal.index<reveal.cards.length){
   game={...game,players:game.players.map(p=>p.player===0?{...p,hand:reveal.next.players[0].hand.slice(0,reveal.next.players[0].hand.length-reveal.cards.length+reveal.index)}:p)};
   showDrawCard();
  }else{game=reveal.next;cardReveal=null;render();if(game.phase!=='discard')document.querySelector('.hand .game-card:not(:disabled)')?.focus({preventScroll:true});}
 },cardReveal.duration);
}
function animateFerry(before,next,action){
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches,timing={...pace()};
 ferry={...next.ferry,stage:'boarding',duration:timing.ferryBoard,reduced};
 inspected=null;
 // Keep landing effects (including destination traps) hidden until disembarking.
 const atPier=pos=>({...before,phase:'landing',remaining:0,feedback:null,players:before.players.map(p=>p.player===ferry.player?{...p,pos}:p)});
 game=atPier(ferry.from);sound.transition(before,game,action);render();
 timer=setTimeout(()=>{
  ferry.stage='departing';ferry.duration=timing.ferryDepart;render();
  timer=setTimeout(()=>{
   ferry.stage='sailing';ferry.duration=timing.ferrySail;
   sound.play('warp');game=atPier(ferry.to);render();
   timer=setTimeout(()=>{
    ferry.stage='arriving';ferry.duration=timing.ferryArrive;render();
    timer=setTimeout(()=>{
     // The ferry sound already played at departure; still announce trap/KO effects.
     const silentFerry={...next,feedback:next.feedback?.kind==='boat'?null:next.feedback};
     sound.transition(before,silentFerry,action);game=next;ferry=null;render();
    },timing.ferryArrive);
   },timing.ferrySail);
  },timing.ferryDepart);
 },(reduced?0:timing.step)+timing.ferryBoard);
}
function animateRoll(){
 rolling.stage='intent';render();
 setTimeout(()=>{
  rolling.stage=rolling.reduced?'landed':'tumbling';
  if(!rolling.reduced)sound.play('roll',{duration:rolling.duration/1000});
  render();
  setTimeout(()=>{
   sound.play('land');rolling.stage='landed';render();
   setTimeout(()=>{
    rolling.stage='exiting';render();
    setTimeout(()=>{
     rolling.index++;
     if(rolling.index<rolling.rolls.length){rolling.stage='between';render();setTimeout(animateRoll,rolling.timing.gap);}
     else {sound.transition(rolling.before,rolling.next,rolling.action);game=rolling.next;rolling=null;render();}
    },rolling.reduced?0:rolling.timing.rollExit);
   },rolling.timing.result);
  },rolling.duration);
 },rolling.timing.intent);
}
function fastForwardBattle(){
 // Resolve a bot-vs-bot fight instantly with the same engine actions and dice.
 const before=structuredClone({...game,rng:undefined});
 while(isBattle()&&!humanBattle()){if(game.phase==='attack')dispatch(game,{type:'attack'});else if(game.phase==='battle-end'){finishBattle(game);break;}else break;}
 game.rolls=[];sound.transition(before,game,{type:'skip'});render();
}
function schedule(){if(rolling||ferry||cardReveal||rivalCard||battleClosing||setup||rules||game.phase==='won')return;
 if(demo){if(demo.holding||demo.finale||demo.leaving)return;const beat=demoBeat(game,demo.seen);if(beat){showBeat(beat);return;}}
 const phase=game.phase,timing=pace();let fn=null,delay=timing.bot;
 // A mini-game waits for your score and then for you to close the results, even on a bot's turn.
 if(!demo&&phase==='minigame')return;
 // The demo watches its first battle, then skips the rest between bots to keep things short.
 if(isBattle()&&!humanBattle()&&(demo?demo.seen.includes('battle')&&game.battle.first.player!==0&&game.battle.second.player!==0:skipBotFights)){timer=setTimeout(fastForwardBattle,Math.min(timing.bot,500));return;}
 if(phase==='moving'){fn=()=>act({type:'step'});delay=timing.step;}
 else if(phase==='route'&&game.turn===0&&routePlan){const to=nextPlannedStep(game,routePlan);if(to!==null){fn=()=>act({type:'route',to});delay=timing.step;}else{routePlan=null;render();return;}}
 else if(phase==='battle-end'){fn=()=>{battleClosing=true;render();timer=setTimeout(()=>{battleClosing=false;act({type:'battle-close'});},window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:timing.fade);};delay=timing.battleEnd;}
 else if(phase==='end'){fn=()=>act({type:'next'});delay=timing.turn;}
 else if(phase==='attack'&&(demo||!humanBattle()||game.battle.attacker.player!==0)){fn=()=>act({type:'attack'});delay=timing.counter;}
 else if(demo){const action=demoAction(game);if(action)fn=()=>act(action);if(phase==='minigame'&&game.minigame?.over)delay=timing.battleEnd+1500;}
 else if(game.turn!==0&&!humanBattle()){const action=botAction(game);if(action)fn=()=>act(action);}
 if(fn)timer=setTimeout(fn,delay);
}
// A caption holds the match for a moment (longer for longer text), or until Next.
function showBeat(beat){demo.seen.push(beat.id);demo.caption={icon:beat.icon,top:!!beat.top,title:beat.title,text:beat.text(game),focus:beat.focus(game)};demo.holding=true;sound.play('select');render();
 const hold=window.matchMedia('(prefers-reduced-motion: reduce)').matches?9000:2200+demo.caption.text.length*38;
 document.querySelector('.demo-timer')?.animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:hold,easing:'linear',fill:'forwards'});
 clearTimeout(demo.hold);demo.hold=setTimeout(releaseBeat,hold);}
function releaseBeat(){if(!demo)return;clearTimeout(demo.hold);demo.holding=false;if(!demo.more&&demoDone(demo.seen))demo.finale=true;render();}
function startDemo(){if(rolling||ferry||cardReveal)return;
 clearTimeout(timer);sound.stop();
 const stash={game,setup,started,title,titleView,zoom,pan,inspected,routePlan};
 demo={seen:[],caption:null,holding:false,finale:false,more:false,stash};
 game=demoGame();preloadSprites(game.players);setup=false;started=true;rules=false;battleClosing=false;routePlan=null;previous={};inspected=null;zoom=1;pan={x:0,y:0};turnCards=false;battlePick=false;
 render();}
// Ending waits for a roll, ferry or card in flight to finish (their timers write to game), then swaps the table back.
function exitDemo(to='back'){if(!demo)return;clearTimeout(demo.hold);demo.leaving=to;demo.holding=false;render();}
function finishDemo(){const st=demo.stash,to=demo.leaving;clearTimeout(demo.hold);clearTimeout(timer);demo=null;
 game=st.game;useMap(game.map);setup=st.setup;started=st.started;title=st.title;titleView=st.titleView;zoom=st.zoom;pan=st.pan;inspected=st.inspected;routePlan=st.routePlan;
 battleClosing=false;battlePick=false;turnCards=false;previous={};rules=false;
 if(to==='lobby'){setup=true;title=false;started=false;}}
async function toggleFullscreen(){
 try {if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
 catch {const button=document.querySelector('[data-action="fullscreen"]');if(button){button.title='Use your browser’s fullscreen shortcut';button.setAttribute('aria-label','Use your browser’s fullscreen shortcut');}}
}
function syncFullscreenButton(){const button=document.querySelector('[data-action="fullscreen"]');if(button){const active=!!document.fullscreenElement;button.setAttribute('aria-pressed',String(active));button.setAttribute('aria-label',active?'Exit fullscreen':'Enter fullscreen');button.innerHTML=`⛶ <span>${active?'Windowed':'Fullscreen'}</span>`;}}
document.addEventListener('fullscreenchange',syncFullscreenButton);
function closeRoster(){if(!roster)return;focusNext=`[data-action="roster-open"][data-slot="${roster.slot}"]`;roster=null;render();}
// Roster search, the hover/focus preview, arrow keys across the grid and a click on the backdrop.
document.addEventListener('input',e=>{if(roster&&e.target.matches?.('[data-roster-search]')){roster={...roster,query:e.target.value};render();}});
function peekRoster(e){const tile=e.target.closest?.('.roster [data-peek]');if(!roster||!tile||tile.disabled)return;const id=tile.dataset.peek||null;if(roster.peek!==id){roster={...roster,peek:id};render();}}
document.addEventListener('pointerover',peekRoster);document.addEventListener('focusin',peekRoster);
document.addEventListener('click',e=>{if(roster&&e.target.classList?.contains('roster-backdrop'))closeRoster();});
document.addEventListener('keydown',e=>{if(!roster)return;
 if(e.key==='Enter'&&e.target.matches?.('[data-roster-search]')){e.preventDefault();document.querySelector('.rs-grid .rs-tile:not(.is-random):not(:disabled)')?.click();return;}
 if(e.key==='ArrowDown'&&e.target.matches?.('[data-roster-search]')){e.preventDefault();document.querySelector('.rs-grid .rs-tile:not(:disabled)')?.focus();return;}
 const tile=e.target.closest?.('.rs-tile');if(!tile||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
 const tiles=[...document.querySelectorAll('.rs-grid .rs-tile')],cols=getComputedStyle(tile.parentElement).gridTemplateColumns.split(' ').length,i=tiles.indexOf(tile);
 const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols}[e.key];let j=e.key==='Home'?0:e.key==='End'?tiles.length-1:i+step;
 if(e.key==='ArrowUp'&&j<0){e.preventDefault();document.querySelector('[data-roster-search]')?.focus();return;}
 j=Math.max(0,Math.min(tiles.length-1,j));while(tiles[j]?.disabled&&j!==i)j+=Math.sign(step||1)||1;
 e.preventDefault();tiles[j]?.focus();tiles[j]?.scrollIntoView({block:'nearest'});});
function toggleSound(){sound.toggle();if(!sound.muted)sound.play('select');}
document.addEventListener('pointerdown',e=>{if(e.isTrusted)sound.unlock();},{capture:true});
document.addEventListener('keydown',e=>{if(e.isTrusted)sound.unlock();if(e.key.toLowerCase()==='m'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat&&!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)&&!e.target.isContentEditable){e.preventDefault();toggleSound();if(setup&&title)render();}},{capture:true});
document.addEventListener('visibilitychange',()=>sound.visibility(document.hidden));
// Elements now persist across renders, so each one is wired exactly once.
const wired={action:new WeakSet(),route:new WeakSet(),tile:new WeakSet()};
function bind(){
 syncFullscreenButton();
 const map=document.querySelector('.world-board');
 if(boundMap!==map){cameraCleanup?.();boundMap=map;cameraCleanup=bindMapCamera(map,{get:()=>({zoom,pan}),set:state=>{zoom=state.zoom;pan=state.pan;},enabled:()=>!rolling&&!ferry&&!cardReveal&&!setup&&!rules&&!humanBattle(),onDragEnd:()=>{suppressTileClick=true;setTimeout(()=>{suppressTileClick=false;},0);}});}
document.querySelectorAll('[data-action]').forEach(el=>{if(wired.action.has(el))return;wired.action.add(el);el.addEventListener('click',()=>{const {action,index,to,stop,goal,character,map}=el.dataset;
 const menu=['fullscreen','log','speed','toggle-fights','music','rules'].includes(action);
 // During the demo the table plays itself: only its own buttons and the view toggles answer.
 if(demo&&!['demo-next','demo-exit','demo-play','demo-more','fullscreen','music','log','legend','close-inspector'].includes(action))return;
 if(action==='demo-next'){releaseBeat();return;}
 if(action==='demo-exit'){exitDemo();return;}
 if(action==='demo-play'){exitDemo(demo.stash.started&&!demo.stash.setup?'back':'lobby');return;}
 if(action==='demo-more'){demo.finale=false;demo.more=true;render();return;}
 if(action==='demo'){startDemo();return;}
 if((cardReveal||rolling||ferry)&&!menu)return;
 if(action==='select-discard'&&game.phase==='discard'&&game.turn===0){discardSelection=Number(index);render();return;}
 if(action==='confirm-discard'&&game.phase==='discard'&&game.turn===0){if(discardSelection!==null&&game.players[0].hand[discardSelection])act({type:'discard',index:discardSelection});return;}
 if(action==='fullscreen'){toggleFullscreen();return;}
 if(action==='log'){logOpen=!logOpen;render();return;}
 if(action==='battle-pick'){battlePick=!battlePick;sound.play('select');render();return;}
 if(action==='choice-min'){choiceMin=!choiceMin;sound.play('select');render();if(!choiceMin)document.querySelector('.choice-dialog button:not(.choice-min)')?.focus();return;}
 if(action==='turn-cards'){turnCards=!turnCards;sound.play('select');render();return;}
 if(action==='legend'){legendOpen=!legendOpen;render();return;}
 if(action==='close-inspector'){inspected=null;render();return;}
 if(action?.startsWith('deck-')){const id=el.dataset.card;
  if(action==='deck-open'){deckDraft=[...myDeck];deckFilter='all';}
  if(action==='deck-filter')deckFilter=el.dataset.filter;
  if(action==='deck-add'&&deckDraft.length<DECK_LIMIT&&deckDraft.filter(x=>x===id).length<maxCopies(id))deckDraft.push(id);
  if(action==='deck-remove'){const i=deckDraft.lastIndexOf(id);if(i>=0)deckDraft.splice(i,1);}
  if(action==='deck-starter')deckDraft=[...STARTER_DECK];
  if(action==='deck-random')deckDraft=sortDeck(randomDeck());
  if(action==='deck-clear')deckDraft=[];
  if(action==='deck-cancel')deckDraft=null;
  if(action==='deck-done'&&validDeck(deckDraft)){myDeck=sortDeck(deckDraft);localStorage.setItem('caipirinha-deck',JSON.stringify(myDeck));deckDraft=null;}
  sound.play('select');render();return;}
 if(action==='lobby'||action==='lobby-random'||action==='lobby-pool'){lobby=action==='lobby'?cycleLobby(lobby,el.dataset.slot,Number(el.dataset.dir)||1):action==='lobby-pool'?togglePool(lobby,el.dataset.event):{...lobby,events:[null,null,null]};saveLobby(localStorage,lobby);sound.play('select');render();return;}
 if(action?.startsWith('roster-')){
  if(action==='roster-open'){roster={slot:el.dataset.slot,query:'',sort:'name',trait:null};focusNext='[data-roster-search]';}
  if(action==='roster-close'){closeRoster();return;}
  if(action==='roster-sort')roster={...roster,sort:el.dataset.sort};
  if(action==='roster-trait')roster={...roster,trait:roster.trait===el.dataset.trait?null:el.dataset.trait};
  if(action==='roster-clear'){roster={...roster,query:'',trait:null};focusNext='[data-roster-search]';}
  if(action==='roster-pick'||action==='roster-random'){let id=el.dataset.character||null;
   if(action==='roster-random'){const open=rosterList(roster).filter(c=>c.id!==lobby.character||roster.slot==='you');if(!open.length)return;id=open[Math.floor(Math.random()*open.length)].id;}
   lobby=pickLobby(lobby,roster.slot,id);saveLobby(localStorage,lobby);sound.play('select');closeRoster();return;}
  sound.play('select');render();return;}
 if(action==='title-play'){title=false;titleView='menu';sound.play('select');render();return;}
 if(action==='title'){roster=null;title=true;titleView='menu';sound.play('select');render();return;}
 if(['title-menu','title-settings','title-credits'].includes(action)){titleView=action.slice(6);sound.play('select');render();return;}
 if(action==='sound'){toggleSound();render();return;}
 if(action==='pace-set'){paceIndex=Number(index)||0;localStorage.setItem('caipirinha-pace',paceIndex);sound.play('select');render();return;}
 if(action==='start'){discardSelection=null;sound.stop();sound.play('start');game=createGame(lobby.character,Date.now(),lobby.map,myDeck,lobby);preloadSprites(game.players);routePlan=null;previous={};inspected=null;pan={x:0,y:0};zoom=1;setup=false;started=true;render();return;}
 if(action==='new'){sound.stop();clearTimeout(timer);setup=true;started=false;render();return;}
 if(action==='rules'){rules=!rules;if(rules)sound.stop();render();return;}
 if(action==='music'){music.toggle();if(music.on)sound.play('select');render();return;}
if(action==='speed'){paceIndex=(paceIndex+1)%PACES.length;localStorage.setItem('caipirinha-pace',paceIndex);render();return;}
 if(action==='toggle-pick-roll'){pickRoll=!pickRoll;localStorage.setItem('caipirinha-pick-roll',pickRoll?'1':'0');sound.play('select');render();return;}
 if(action==='toggle-fights'){skipBotFights=!skipBotFights;localStorage.setItem('caipirinha-skip-fights',skipBotFights?'1':'0');render();return;}
 if(action==='card'){turnCards=false;act({type:game.phase==='discard'?'discard':game.phase==='special'?'special':game.phase==='battle-card'?'battle-card':'card',index:Number(index)});return;}
 if(action==='special-skip'&&game.phase==='special'&&game.turn===0){act({type:'special'});return;}
 act({type:action,...(index!==undefined?{index:Number(index)}:{}),...(to!==undefined?{to:Number(to)}:{}),...(stop!==undefined?{stop:stop==='true'}:{}),...(goal?{goal}:{}),...(el.dataset.choice?{choice:el.dataset.choice}:{}),...(el.dataset.pick!==undefined?{pick:Number(el.dataset.pick)}:{}),...(el.dataset.player!==undefined?{player:Number(el.dataset.player)}:{}),...(el.dataset.mode?{mode:el.dataset.mode}:{}),...(el.dataset.move?{move:el.dataset.move}:{})});
 });});
 document.querySelectorAll('[data-route-key]').forEach(el=>{if(wired.route.has(el))return;wired.route.add(el);const choose=()=>{if(rolling||ferry||cardReveal||suppressTileClick||game.turn!==0)return;if(game.phase==='pier'){inspected=null;act({type:'pier',to:Number(el.dataset.destination)});return;}if(game.phase!=='route')return;const choice=movementRoutes(player().pos,game.remaining,game).find(c=>c.key===el.dataset.routeKey);if(!choice)return;inspected=null;routePlan={from:player().pos,path:choice.path};act({type:'route',to:choice.path[0]});};el.addEventListener('click',choose);el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();choose();}});});
 document.querySelectorAll('[data-tile]').forEach(el=>{if(wired.tile.has(el))return;wired.tile.add(el);const inspect=()=>{if(rolling||ferry||cardReveal||suppressTileClick||(['route','pier'].includes(game.phase)&&game.turn===0))return;inspected=Number(el.dataset.tile);render();};el.addEventListener('click',inspect);el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();inspect();}});});
}
// Number keys pick a highlighted destination (1 = first route).
document.addEventListener('keydown',e=>{if(demo||!/^[1-9]$/.test(e.key)||e.ctrlKey||e.metaKey||e.altKey||rolling||ferry||cardReveal||setup||rules||!['route','pier'].includes(game.phase)||game.turn!==0||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;const el=document.querySelectorAll('[data-route-key]')[Number(e.key)-1];if(el){e.preventDefault();el.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
document.addEventListener('keydown',e=>{if(rolling||ferry){if(e.code==='Space'||e.key==='Enter')e.preventDefault();return;}if(e.key==='Tab'){const modal=document.querySelector('.roster-backdrop')||document.querySelector('.modal-backdrop');if(modal){const buttons=[...modal.querySelectorAll('button:not(:disabled)')];const first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}}if(e.key==='Escape'){if(demo){exitDemo();}else if(rules){rules=false;render();}else if(roster&&setup){closeRoster();}else if(setup&&title&&titleView!=='menu'){titleView='menu';render();}return;}if(e.code==='Space'&&!demo&&!e.repeat&&!setup&&!rules&&!cardReveal&&!isBattle()&&game.turn===0&&!['BUTTON','A','INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)){e.preventDefault();if(game.phase==='ready')act({type:'roll'});}});
// QA hook for browser checks only (open the game with #qa).
if(location.hash==='#qa')window.__qa={get game(){return game;},get demo(){return demo;},get busy(){return {rolling:!!rolling,ferry:!!ferry,cardReveal:!!cardReveal};},set game(g){game=g;},render,act,start(id='abacaxi',seed=7,map='lime',deck=myDeck,picks={}){game=createGame(id,seed,map,deck,picks);setup=false;title=false;started=true;render();}};
render();
