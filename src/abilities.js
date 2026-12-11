// Character abilities, referenced by id from src/characters.json. This file is the only place a
// character's behaviour is coded: a new character is a JSON entry that picks a passive and a
// signature from here and sets their parameters. Each entry also writes its own rules text
// from those parameters, so the card always says what it does; JSON "text" overrides it.
//
// Engine helpers come in as k: {log, distance, forwardDistance, homeDistance, qualified, BOARD},
// so this file needs no engine import.

const plural=(n,word)=>`${n} ${word}${n===1?'':'s'}`;

// Signature moves: played from the special card, before rolling.
//   run(s,p,params,k)       does the move.
//   botWants(s,p,params,k)  whether a bot plays it right now.
export const SIGNATURES={
  heal_all:{
    params:{amount:1},
    text:({amount},c)=>`Everyone alive heals ${amount} HP. ${c.name} gains 1 star for each rival who healed.`,
    run(s,p,{amount},k){let healed=0;for(const q of s.players)if(q.hp>0&&q.hp<q.maxHp){q.hp=Math.min(q.maxHp,q.hp+amount);if(q!==p)healed++;}p.stars+=healed;k.log(s,`${p.name} plays ${p.move}: everyone heals ${amount} HP, +${healed} stars for ${p.name}.`);},
    botWants:(s,p)=>s.players.filter(q=>q.hp>0&&q.hp<q.maxHp).length>=2||p.hp<=p.maxHp-2,
  },
  pitch_tent:{
    params:{},
    text:()=>'Pitch a beach tent on this panel. The next rival to reach it must stop there.',
    run(s,p,_,k){s.tents[p.pos]={owner:p.player};k.log(s,`${p.name} pitches a beach tent on panel ${p.pos+1}.`);},
    botWants:(s,p,_,k)=>!s.tents[p.pos]&&s.players.some(q=>q!==p&&k.forwardDistance(s,q.pos,id=>id===p.pos)<=9),
  },
  ferry_warp:{
    params:{},
    text:()=>'Catch a wave to a random warp panel, then roll as normal.',
    run(s,p,_,k){const from=p.pos,exits=k.BOARD.filter(t=>t.type==='warp'&&t.id!==from);p.pos=exits[Math.floor(s.rng()*exits.length)].id;s.warp={player:p.player,from,to:p.pos};k.log(s,`${p.name} catches a wave to warp panel ${p.pos+1}.`);},
    botWants:(s,p,_,k)=>k.qualified(p)?k.homeDistance(p.pos,s)>8:s.rng()<.25,
  },
  area_damage:{
    params:{radius:2,amount:1},
    text:({radius,amount})=>`Every rival within ${plural(radius,'panel')} loses ${amount} HP (never below 1).`,
    run(s,p,{radius,amount},k){let hit=0;for(const q of s.players){if(q===p||q.hp<=1||k.distance(p.pos,q.pos)>radius)continue;q.hp=Math.max(1,q.hp-amount);hit++;}k.log(s,`${p.name} plays ${p.move}: ${hit} ${hit===1?'rival loses':'rivals lose'} ${amount} HP.`);},
    botWants:(s,p,{radius},k)=>s.players.some(q=>q!==p&&q.hp>1&&k.distance(p.pos,q.pos)<=radius),
  },
};

// Passives: always on. Each is a set of modifiers the engine reads at fixed points:
//   bonusStars  extra stars on a bonus panel
//   homeHeal    extra HP when stopping at home
//   homeStars   stars when stopping at home
// A passive with no modifiers ("none") is pure flavour; the character's stats do the work.
export const PASSIVES={
  none:{params:{},text:()=>''},
  bonus_stars:{params:{amount:1},text:({amount})=>`Gain ${plural(amount,'extra star')} on bonus panels.`,bonusStars:({amount})=>amount},
  home_heal:{params:{amount:1},text:({amount})=>`Heal ${amount} extra HP when stopping at home.`,homeHeal:({amount})=>amount},
  home_stars:{params:{amount:2},text:({amount})=>`Gain ${plural(amount,'star')} when stopping at home.`,homeStars:({amount})=>amount},
};

// A player's passive modifier (0 when its passive has none).
export function passiveMod(p,key){const a=p.abilities?.passive,fn=PASSIVES[a?.id]?.[key];return fn?fn(a.params):0;}
export function runSignature(s,p,k){const a=p.abilities?.signature,sig=SIGNATURES[a?.id];if(sig)sig.run(s,p,a.params,k);}
export function botWantsSignature(s,p,k){const a=p.abilities?.signature,sig=SIGNATURES[a?.id];return sig?!!sig.botWants(s,p,a.params,k):false;}
