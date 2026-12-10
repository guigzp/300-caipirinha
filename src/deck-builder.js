// Deck building: pick 10 cards (up to 3 copies each, fewer when a card says so).
// The four players' decks and one Golden Shell each are shuffled into the shared center deck.
// Pure templates: they read only their arguments and static card data.
import { CARDS,DECK_CARDS,DECK_LIMIT,maxCopies,validDeck,STARTER_DECK } from './data.js';
import { icon,cardArt } from './art.js';

export const TYPES=[['all','All'],['boost','Boost'],['battle','Battle'],['trap','Trap']];
const TYPE_ORDER=['boost','battle','trap','hyper'];
const count=(deck,id)=>deck.filter(x=>x===id).length;
export function sortDeck(deck){return [...deck].sort((a,b)=>TYPE_ORDER.indexOf(CARDS[a].type)-TYPE_ORDER.indexOf(CARDS[b].type)||CARDS[a].level-CARDS[b].level||CARDS[a].name.localeCompare(CARDS[b].name));}
export function loadDeck(storage){try{const d=JSON.parse(storage.getItem('caipirinha-deck'));return validDeck(d)?d:[...STARTER_DECK];}catch{return [...STARTER_DECK];}}
const sameDeck=(a,b)=>sortDeck(a).join()===sortDeck(b).join();

// The compact "Your deck" strip on the character select screen.
export function deckStrip(deck){const types=TYPE_ORDER.slice(0,4).map(t=>[t,deck.filter(id=>CARDS[id].type===t).length]).filter(([,n])=>n);
 return `<div class="cs-deck"><div class="cs-deck-head"><em>YOUR DECK</em><span class="cs-tag">${deck.length} cards${sameDeck(deck,STARTER_DECK)?' · Starter':''}</span>${types.map(([t,n])=>`<span class="deck-type-pill is-${t}">${n} ${t}</span>`).join('')}</div>
 <div class="cs-deck-row"><div class="cs-deck-chips" aria-hidden="true">${sortDeck(deck).map(id=>`<span class="deck-chip" style="--card:${CARDS[id].color}" title="${CARDS[id].name}">${icon(CARDS[id].icon)}</span>`).join('')}</div><button class="cs-deck-edit" data-action="deck-open">${icon('cards')} Build deck</button></div></div>`;}

function poolCard(id,deck){const c=CARDS[id],n=count(deck,id),max=maxCopies(id),full=deck.length>=DECK_LIMIT;
 return `<article class="pool-card ${n?'is-picked':''}" style="--card:${c.color}" data-type="${c.type}">
 <div class="pool-top"><span>${c.type.toUpperCase()} · LV ${c.level}</span><b>${c.cost} ${icon('star')}</b></div>
 <div class="pool-art">${cardArt(id,c.color)}</div>
 <div class="pool-copy"><h3>${c.name}</h3><p>${c.text}</p></div>
 <div class="pool-count"><button class="pool-btn" data-action="deck-remove" data-card="${id}" ${n?'':'disabled'} aria-label="Remove one ${c.name}">−</button><span aria-label="${n} of ${max} copies"><b>${n}</b>/${max}</span><button class="pool-btn" data-action="deck-add" data-card="${id}" ${n<max&&!full?'':'disabled'} aria-label="Add one ${c.name}">+</button></div></article>`;}

export function deckBuilderModal(deck,filter='all'){const ids=DECK_CARDS.filter(id=>filter==='all'||CARDS[id].type===filter);
 const rows=[...new Set(sortDeck(deck))];
 return `<div class="modal-backdrop deck-backdrop"><section class="deck-modal" role="dialog" aria-modal="true" aria-labelledby="deck-title">
 <header class="deck-header"><div><span class="eyebrow">BUILD YOUR DECK · ${DECK_LIMIT} CARDS · UP TO 3 OF EACH</span><h2 id="deck-title">Pack your beach bag.</h2></div>
 <div class="deck-tabs" role="tablist" aria-label="Card type">${TYPES.map(([k,l])=>`<button role="tab" aria-selected="${k===filter}" class="deck-tab ${k===filter?'is-on':''} is-${k}" data-action="deck-filter" data-filter="${k}">${l}</button>`).join('')}</div></header>
 <div class="deck-body"><div class="deck-pool">${ids.map(id=>poolCard(id,deck)).join('')}</div>
 <aside class="deck-side"><div class="deck-meter"><b>${deck.length}</b><span>/ ${DECK_LIMIT} cards</span></div><div class="deck-bar"><i style="width:${deck.length/DECK_LIMIT*100}%"></i></div>
 <ul class="deck-list">${rows.length?rows.map(id=>`<li style="--card:${CARDS[id].color}"><span class="deck-list-icon">${icon(CARDS[id].icon)}</span><span class="deck-list-name">${CARDS[id].name}<small>${CARDS[id].type} · ${CARDS[id].cost}★ · LV ${CARDS[id].level}</small></span><b>×${count(deck,id)}</b><button data-action="deck-remove" data-card="${id}" aria-label="Remove one ${CARDS[id].name}">${icon('close')}</button></li>`).join(''):'<li class="deck-empty">Tap + on a card to pack it.</li>'}</ul>
 <p class="deck-note">${icon('star')} You also add one <b>Golden Shell</b>: drawn, it trades itself for your special card. All four decks are shuffled into one ${4*(DECK_LIMIT+1)}-card center deck, so you may draw your rivals’ cards too.</p>
 <div class="deck-actions"><button data-action="deck-starter">Starter</button><button data-action="deck-random">${icon('dice')} Random</button><button data-action="deck-clear">Clear</button></div>
 <div class="deck-actions is-main"><button class="deck-cancel" data-action="deck-cancel">Cancel</button><button class="primary deck-done" data-action="deck-done" ${deck.length===DECK_LIMIT?'':'disabled'}>${deck.length===DECK_LIMIT?'Save deck':`Add ${DECK_LIMIT-deck.length} more`}</button></div></aside></div>
 </section></div>`;}
