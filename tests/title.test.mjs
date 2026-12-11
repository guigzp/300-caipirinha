// The title screen (v0.84): Play locally leads to the Lobby, Play online waits for a later version,
// and the settings page mirrors the saved switches.
import test from 'node:test';
import assert from 'node:assert/strict';
import { titleScreen } from '../src/title.js';
import { CHARACTERS } from '../src/engine.js';

const base={view:'menu',sound:true,music:true,pace:1,skipFights:false};

test('the menu offers local play and a disabled online button',()=>{
 const html=titleScreen(base);
 assert.match(html,/data-action="title-play"/);
 assert.match(html,/<button class="ts-online" data-action="title-online" disabled/);
 for(const action of ['rules','title-settings'])assert.match(html,new RegExp(`data-action="${action}"`));
 assert.equal((html.match(/class="ts-pal"/g)||[]).length,Math.min(6,CHARACTERS.length)); // the lineup shows the first six
});

test('settings show the current switches and pace',()=>{
 const html=titleScreen({...base,view:'settings',music:false,pace:2,skipFights:true});
 assert.match(html,/aria-checked="true" aria-labelledby="ts-sound"/);
 assert.match(html,/aria-checked="false" aria-labelledby="ts-music"/);
 assert.match(html,/aria-checked="false" aria-labelledby="ts-toggle-fights"/);
 assert.match(html,/aria-checked="true" data-action="pace-set" data-index="2"/);
});

test('an unknown page falls back to the menu, and the title steps aside for the rules',()=>{
 assert.match(titleScreen({...base,view:'nope'}),/data-action="title-play"/);
 const hidden=titleScreen({...base,hidden:true});
 assert.doesNotMatch(hidden,/modal-backdrop/);assert.match(hidden,/ inert>/);
});

test('the Pick my roll switch is off by default and mirrors the saved setting',()=>{
 assert.match(titleScreen({...base,view:'settings'}),/aria-checked="false" aria-labelledby="ts-toggle-pick-roll"/);
 assert.match(titleScreen({...base,view:'settings',pickRoll:true}),/aria-checked="true" aria-labelledby="ts-toggle-pick-roll"/);
});
