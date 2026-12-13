'use strict';
/* Gear & Garden — The Clockwork Conservatory.
   A seeded roguelike deckbuilder: climb a branching glasshouse, draft cards,
   collect relics, and stop the Ever-Winding Keeper from winding spring shut.
   No network, no assets: everything is drawn with CSS and unicode glyphs. */

// ---------- seeded RNG ----------
function hashSeed(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// ---------- card catalogue (42 cards, 40 draftable) ----------
// play(c,u): c = combat helpers, u = upgraded?
const CARDS={
 strike:{name:'Pruning Strike',cost:1,rarity:'starter',type:'attack',icon:'✂',text:u=>`Deal ${u?10:7} damage.`,play:(c,u)=>c.dmg(u?10:7)},
 defend:{name:'Hedge Guard',cost:1,rarity:'starter',type:'skill',icon:'♣',text:u=>`Gain ${u?9:6} Block.`,play:(c,u)=>c.blk(u?9:6)},
 thorn_jab:{name:'Thorn Jab',cost:0,rarity:'common',type:'attack',icon:'🌵',text:u=>`Deal ${u?5:3} damage. Draw 1 card.`,play:(c,u)=>{c.dmg(u?5:3);c.draw(1)}},
 pruning_shear:{name:'Pruning Shear',cost:1,rarity:'common',type:'attack',icon:'✂',text:u=>`Deal ${u?12:9} damage.`,play:(c,u)=>c.dmg(u?12:9)},
 watering_can:{name:'Watering Can',cost:1,rarity:'common',type:'skill',icon:'💧',text:u=>`Gain ${u?9:6} Block. Draw 1 card.`,play:(c,u)=>{c.blk(u?9:6);c.draw(1)}},
 seed_bomb:{name:'Seed Bomb',cost:1,rarity:'common',type:'attack',icon:'🌰',text:u=>`Deal ${u?7:5} damage to ALL enemies.`,play:(c,u)=>c.aoe(u?7:5)},
 compost:{name:'Compost Heap',cost:1,rarity:'common',type:'skill',icon:'🍂',text:u=>`Gain ${u?11:8} Block and ${u?2:1} Energy next turn.`,play:(c,u)=>{c.blk(u?11:8);c.nextEnergy(u?2:1)}},
 hedge_wall:{name:'Hedge Wall',cost:2,rarity:'common',type:'skill',icon:'🌿',text:u=>`Gain ${u?16:12} Block.`,play:(c,u)=>c.blk(u?16:12)},
 rake_sweep:{name:'Rake Sweep',cost:1,rarity:'common',type:'attack',icon:'🧹',text:u=>`Deal ${u?6:4} damage twice.`,play:(c,u)=>{c.dmg(u?6:4);c.dmg(u?6:4)}},
 pollen_puff:{name:'Pollen Puff',cost:1,rarity:'common',type:'skill',icon:'🌼',text:u=>`Apply ${u?3:2} Weak. Deal ${u?6:4} damage.`,play:(c,u)=>{c.status('weak',u?3:2);c.dmg(u?6:4)}},
 sunbeam:{name:'Sunbeam',cost:1,rarity:'common',type:'attack',icon:'☀',text:u=>`Deal ${u?10:7} damage. Gain ${u?5:3} Block.`,play:(c,u)=>{c.dmg(u?10:7);c.blk(u?5:3)}},
 dew_drop:{name:'Dew Drop',cost:1,rarity:'common',type:'skill',icon:'💦',text:u=>`Heal ${u?6:4} HP. Draw 1 card.`,play:(c,u)=>{c.heal(u?6:4);c.draw(1)}},
 vine_lash:{name:'Vine Lash',cost:1,rarity:'common',type:'attack',icon:'🪴',text:u=>`Deal ${u?7:5} damage. Apply ${u?4:3} Poison.`,play:(c,u)=>{c.dmg(u?7:5);c.status('poison',u?4:3)}},
 gear_toss:{name:'Gear Toss',cost:1,rarity:'common',type:'attack',icon:'⚙',text:u=>`Deal ${u?8:6} damage. If it kills, gain 1 Energy.`,play:(c,u)=>{const t=c.target();c.dmg(u?8:6);if(t&&t.hp<=0)c.energy(1)}},
 sprout_shield:{name:'Sprout Shield',cost:0,rarity:'common',type:'skill',icon:'🌱',text:u=>`Gain ${u?6:4} Block.`,play:(c,u)=>c.blk(u?6:4)},
 quick_snip:{name:'Quick Snip',cost:0,rarity:'common',type:'skill',icon:'✂',text:u=>`Draw ${u?2:1} card${u?'s':''}.`,play:(c,u)=>c.draw(u?2:1)},
 mulch:{name:'Mulch',cost:1,rarity:'common',type:'skill',icon:'🪵',text:u=>`Gain ${u?9:7} Block. Apply ${u?3:2} Poison to ALL enemies.`,play:(c,u)=>{c.blk(u?9:7);c.aoeStatus('poison',u?3:2)}},
 bee_swarm:{name:'Bee Swarm',cost:2,rarity:'common',type:'attack',icon:'🐝',text:u=>`Deal ${u?4:3} damage 3 times to random enemies.`,play:(c,u)=>{for(let i=0;i<3;i++)c.dmgRandom(u?4:3)}},
 rose_thorn:{name:'Rose Thorn',cost:1,rarity:'uncommon',type:'attack',icon:'🌹',text:u=>`Deal ${u?9:7} damage. Apply ${u?3:2} Vulnerable.`,play:(c,u)=>{c.dmg(u?9:7);c.status('vuln',u?3:2)}},
 clockwork_owl:{name:'Clockwork Owl',cost:1,rarity:'uncommon',type:'skill',icon:'🦉',text:u=>`Draw ${u?3:2} cards. Gain 1 Energy.`,play:(c,u)=>{c.draw(u?3:2);c.energy(1)}},
 iron_trellis:{name:'Iron Trellis',cost:2,rarity:'uncommon',type:'skill',icon:'🛡',text:u=>`Gain ${u?14:10} Block and ${u?5:3} Thorns.`,play:(c,u)=>{c.blk(u?14:10);c.self('thorns',u?5:3)}},
 acid_rain:{name:'Acid Rain',cost:2,rarity:'uncommon',type:'attack',icon:'🌧',text:u=>`Apply ${u?6:4} Poison to ALL enemies. Deal ${u?6:4} damage to ALL.`,play:(c,u)=>{c.aoeStatus('poison',u?6:4);c.aoe(u?6:4)}},
 photosynthesis:{name:'Photosynthesis',cost:1,rarity:'uncommon',type:'power',icon:'☀',text:u=>`Gain ${u?3:2} Strength.`,play:(c,u)=>c.self('str',u?3:2)},
 overwind:{name:'Overwind',cost:0,rarity:'uncommon',type:'skill',icon:'🕰',text:u=>`Gain ${u?3:2} Energy. Draw 1 card. Exhaust.`,exhaust:true,play:(c,u)=>{c.energy(u?3:2);c.draw(1)}},
 bramble_armor:{name:'Bramble Armor',cost:1,rarity:'uncommon',type:'power',icon:'🌵',text:u=>`Gain ${u?6:4} Thorns and ${u?8:5} Block.`,play:(c,u)=>{c.self('thorns',u?6:4);c.blk(u?8:5)}},
 harvest:{name:'Harvest',cost:2,rarity:'uncommon',type:'attack',icon:'🌾',text:u=>`Deal ${u?15:11} damage. Heal ${u?7:5} HP.`,play:(c,u)=>{c.dmg(u?15:11);c.heal(u?7:5)}},
 mirror_petal:{name:'Mirror Petal',cost:1,rarity:'uncommon',type:'skill',icon:'🪞',text:u=>`Gain Block equal to ${u?'twice ':''}the enemy intent. (min ${u?10:6})`,play:(c,u)=>{const t=c.target();const n=t&&t.intent.kind==='attack'?t.intent.n*(t.intent.hits||1):0;c.blk(Math.max(u?10:6,n*(u?2:1)))}},
 tempest_prune:{name:'Tempest Prune',cost:2,rarity:'uncommon',type:'attack',icon:'🌪',text:u=>`Deal ${u?13:10} damage to ALL enemies.`,play:(c,u)=>c.aoe(u?13:10)},
 poison_ivy:{name:'Poison Ivy',cost:1,rarity:'uncommon',type:'skill',icon:'🍃',text:u=>`Apply ${u?8:6} Poison.`,play:(c,u)=>c.status('poison',u?8:6)},
 gear_sentinel:{name:'Gear Sentinel',cost:2,rarity:'uncommon',type:'power',icon:'⚙',text:u=>`At the start of your turn, gain ${u?7:5} Block.`,play:(c,u)=>c.power('sentinel',u?7:5)},
 second_spring:{name:'Second Spring',cost:1,rarity:'uncommon',type:'skill',icon:'🌸',text:u=>`Heal ${u?9:6} HP. Draw 2 cards. Exhaust.`,exhaust:true,play:(c,u)=>{c.heal(u?9:6);c.draw(2)}},
 thorn_crown:{name:'Thorn Crown',cost:2,rarity:'uncommon',type:'power',icon:'👑',text:u=>`Gain ${u?8:5} Thorns. Enemies that hit you take Poison 2.`,play:(c,u)=>{c.self('thorns',u?8:5);c.power('thornpoison',2)}},
 deep_roots:{name:'Deep Roots',cost:1,rarity:'uncommon',type:'power',icon:'🌳',text:u=>`Gain ${u?3:2} Dexterity (Block cards give more).`,play:(c,u)=>c.self('dex',u?3:2)},
 grand_bloom:{name:'Grand Bloom',cost:3,rarity:'rare',type:'attack',icon:'🌺',text:u=>`Deal ${u?24:18} damage to ALL enemies. Heal ${u?10:7} HP.`,play:(c,u)=>{c.aoe(u?24:18);c.heal(u?10:7)}},
 time_stop:{name:'Time Stop',cost:2,rarity:'rare',type:'skill',icon:'⏳',text:u=>`Gain ${u?3:2} Energy, draw ${u?4:3} cards, gain ${u?14:10} Block. Exhaust.`,exhaust:true,play:(c,u)=>{c.energy(u?3:2);c.draw(u?4:3);c.blk(u?14:10)}},
 world_tree:{name:'World Tree',cost:3,rarity:'rare',type:'power',icon:'🌳',text:u=>`Gain ${u?4:3} Strength and Regen ${u?5:3}.`,play:(c,u)=>{c.self('str',u?4:3);c.self('regen',u?5:3)}},
 meteor_seed:{name:'Meteor Seed',cost:3,rarity:'rare',type:'attack',icon:'☄',text:u=>`Deal ${u?34:26} damage.`,play:(c,u)=>c.dmg(u?34:26)},
 queen_bee:{name:'Queen Bee',cost:2,rarity:'rare',type:'attack',icon:'🐝',text:u=>`Deal ${u?5:4} damage 4 times to random enemies. Gain ${u?3:2} Strength.`,play:(c,u)=>{for(let i=0;i<4;i++)c.dmgRandom(u?5:4);c.self('str',u?3:2)}},
 golden_shears:{name:'Golden Shears',cost:2,rarity:'rare',type:'attack',icon:'✂',text:u=>`Deal ${u?18:14} damage. Gain ${u?35:25} gold.`,play:(c,u)=>{c.dmg(u?18:14);c.gold(u?35:25)}},
 eternal_spring:{name:'Eternal Spring',cost:2,rarity:'rare',type:'power',icon:'⛲',text:u=>`Regen ${u?7:5}. Draw 1 extra card each turn.`,play:(c,u)=>{c.self('regen',u?7:5);c.power('drawplus',1)}},
 singularity_gear:{name:'Singularity Gear',cost:2,rarity:'rare',type:'attack',icon:'⚙',text:u=>`Deal damage equal to your deck size ${u?'+12':'+6'}.`,play:(c,u)=>c.dmg(c.deckSize()+(u?12:6))},
 phoenix_fern:{name:'Phoenix Fern',cost:2,rarity:'rare',type:'skill',icon:'🔥',text:u=>`Heal ${u?24:18} HP. Gain ${u?12:8} Block. Exhaust.`,exhaust:true,play:(c,u)=>{c.heal(u?24:18);c.blk(u?12:8)}},
 crown_of_seasons:{name:'Crown of Seasons',cost:3,rarity:'rare',type:'skill',icon:'👑',text:u=>`Apply ${u?4:3} Weak, Vulnerable and Poison to ALL enemies. Gain ${u?16:12} Block.`,play:(c,u)=>{const n=u?4:3;c.aoeStatus('weak',n);c.aoeStatus('vuln',n);c.aoeStatus('poison',n);c.blk(u?16:12)}},
};
const DRAFTABLE=Object.keys(CARDS).filter(id=>CARDS[id].rarity!=='starter');

const RELICS={
 brass_key:{name:'Brass Key',icon:'🗝',text:'+1 Energy on the first turn of each fight.'},
 watering_globe:{name:'Watering Globe',icon:'🔮',text:'Heal 6 HP after each fight.'},
 thorn_locket:{name:'Thorn Locket',icon:'🌹',text:'Start each fight with 3 Thorns.'},
 seed_pouch:{name:'Seed Pouch',icon:'👛',text:'Gain 40% more gold from fights.'},
 glass_bee:{name:'Glass Bee',icon:'🐝',text:'Draw 2 extra cards on turn 1.'},
 iron_root:{name:'Iron Root',icon:'🌳',text:'+14 Max HP (and heal 14).'},
 sun_dial:{name:'Sun Dial',icon:'☀',text:'Gain 4 Block at the start of each turn.'},
 lucky_clover:{name:'Lucky Clover',icon:'🍀',text:'Card rewards are luckier (more rares).'},
 pruning_gloves:{name:'Pruning Gloves',icon:'🧤',text:'Start each fight with 1 Strength.'},
 dew_vial:{name:'Dew Vial',icon:'💧',text:'Heal 8 HP at the start of each fight.'},
 gear_heart:{name:'Gear Heart',icon:'⚙',text:'Block no longer expires between turns (half is kept).'},
 merchant_bell:{name:'Merchant Bell',icon:'🔔',text:'Shop prices are 25% cheaper.'},
};

const ENEMIES={
 aphid:{name:'Aphid Imp',icon:'🦗',hp:30,pattern:[{kind:'attack',n:6},{kind:'attack',n:8},{kind:'buff',n:2,label:'grows'}]},
 rust_mite:{name:'Rust Mite',icon:'🪲',hp:26,pattern:[{kind:'attack',n:5,hits:2},{kind:'debuff',label:'Weakens you'},{kind:'attack',n:9}]},
 hedge_hound:{name:'Hedge Hound',icon:'🐺',hp:42,pattern:[{kind:'attack',n:10},{kind:'defend',n:10},{kind:'attack',n:12}]},
 crow:{name:'Clockwork Crow',icon:'🐦‍⬛',hp:34,pattern:[{kind:'attack',n:7,hits:2},{kind:'buff',n:2,label:'winds up'},{kind:'attack',n:13}]},
 wraith:{name:'Watering Wraith',icon:'👻',hp:38,pattern:[{kind:'debuff',label:'Weakens you'},{kind:'attack',n:11},{kind:'defend',n:12}]},
 topiary:{name:'Topiary Brute',icon:'🦏',hp:56,pattern:[{kind:'attack',n:13},{kind:'attack',n:9,hits:2},{kind:'buff',n:3,label:'grows'}]},
 moss:{name:'Moss Golem',icon:'🗿',hp:64,pattern:[{kind:'defend',n:14},{kind:'attack',n:15},{kind:'attack',n:11}]},
 witch:{name:'Thorn Witch',icon:'🧙',hp:46,pattern:[{kind:'debuff',label:'Weakens you'},{kind:'attack',n:8,hits:2},{kind:'buff',n:2,label:'chants'}]},
 spider:{name:'Gear Spider',icon:'🕷',hp:44,pattern:[{kind:'attack',n:6,hits:3},{kind:'defend',n:10},{kind:'attack',n:14}]},
 iron_gardener:{name:'The Iron Gardener',icon:'🤖',hp:86,elite:true,pattern:[{kind:'attack',n:14},{kind:'buff',n:3,label:'sharpens shears'},{kind:'attack',n:9,hits:2},{kind:'defend',n:16}]},
 warden:{name:'Glasshouse Warden',icon:'🦉',hp:92,elite:true,pattern:[{kind:'debuff',label:'Weakens you'},{kind:'attack',n:16},{kind:'attack',n:8,hits:3},{kind:'defend',n:18}]},
 keeper:{name:'The Ever-Winding Keeper',icon:'🕰',hp:158,boss:true,pattern:[{kind:'attack',n:15},{kind:'buff',n:3,label:'winds the great key'},{kind:'attack',n:10,hits:2},{kind:'debuff',label:'Weakens you'},{kind:'attack',n:19},{kind:'defend',n:20}]},
};
const NORMAL_POOL=['aphid','rust_mite','hedge_hound','crow','wraith','topiary','moss','witch','spider'];
const ELITE_POOL=['iron_gardener','warden'];

const EVENTS=[
 {title:'The Singing Fountain',icon:'⛲',text:'A fountain hums a tune from before the glasshouse was wound. Its water glitters with loose gears.',
  choices:[{label:'Drink deep',desc:'Heal 18 HP.',apply:g=>{healPlayer(18);return 'The water tastes of rain and honey. +18 HP.'}},
           {label:'Fish for gears',desc:'Gain 70 gold, lose 6 HP.',apply:g=>{g.gold+=70;g.hp-=6;return 'You pry out a fistful of brass. +70 gold, −6 HP.'}}]},
 {title:'A Door of Living Wood',icon:'🚪',text:'The door has a face in its grain. "A card for a card," it creaks. "Or simply rest in my shade."',
  choices:[{label:'Trade a memory',desc:'Gain a random rare card.',apply:g=>{const id=pickCard('rare');g.deck.push({id,up:false});return `The door sighs open. You gain ${CARDS[id].name}.`}},
           {label:'Rest in the shade',desc:'Heal 12 HP.',apply:g=>{healPlayer(12);return 'You nap under whispering leaves. +12 HP.'}}]},
 {title:'The Abandoned Tool Shed',icon:'🧰',text:'Tools hang in perfect rows, oiled and waiting for a gardener who never came back.',
  choices:[{label:'Take the good shears',desc:'Upgrade a random card.',apply:g=>{const c=g.deck.filter(x=>!x.up);if(c.length){const t=c[Math.floor(g.rng()*c.length)];t.up=true;return `${CARDS[t.id].name} is now upgraded!`}return 'Everything is already sharp.'}},
           {label:'Search the drawers',desc:'Gain 55 gold.',apply:g=>{g.gold+=55;return 'A tin of coins under the twine. +55 gold.'}}]},
 {title:'Moonlight Moths',icon:'🦋',text:'A spiral of pale moths circles a single white rose. They seem to be waiting for you to choose.',
  choices:[{label:'Follow the moths',desc:'Gain a random relic.',apply:g=>{const r=gainRandomRelic();return r?`The moths settle on your shoulder. Relic: ${RELICS[r].name}!`:'The moths drift away. You already carry their gifts.'}},
           {label:'Pick the white rose',desc:'+8 Max HP.',apply:g=>{g.maxhp+=8;healPlayer(8);return 'The rose never wilts. +8 Max HP.'}}]},
 {title:'The Cracked Hourglass',icon:'⏳',text:'Sand leaks upward. For a moment you see yourself, older, still climbing. Then the moment is yours to spend.',
  choices:[{label:'Step through',desc:'Lose 8 HP, gain 2 random cards.',apply:g=>{g.hp-=8;const a=pickCard(),b=pickCard();g.deck.push({id:a,up:false},{id:b,up:false});return `Time stings. You gain ${CARDS[a].name} and ${CARDS[b].name}.`}},
           {label:'Walk on',desc:'Heal 8 HP.',apply:g=>{healPlayer(8);return 'Some doors are best left shut. +8 HP.'}}]},
];

// ---------- game state ----------
let G=null;
const $=s=>document.querySelector(s);
function newRun(seedStr){
  const seed=(seedStr||'').trim()||String(Math.floor(Math.random()*900000)+100000);
  G={screen:'map',seed,rng:mulberry32(hashSeed(seed)),hp:88,maxhp:88,gold:60,
     deck:[...Array(5)].map(()=>({id:'strike',up:false})).concat([...Array(4)].map(()=>({id:'defend',up:false})),[{id:'vine_lash',up:false}]),
     relics:[],map:[],floor:-1,node:null,combat:null,reward:null,shop:null,event:null,eventResult:null,
     restMsg:null,muted:false,log:'',tutorial:0,fights:0,stats:{kills:0,cardsPlayed:0,goldEarned:0,damageDealt:0},summary:null};
  buildMap();
  return G;
}
function buildMap(){
  const typesByFloor=[['fight'],null,null,['fight','event','shop'],null,['rest','fight','elite'],null,['shop','event','fight'],null,['elite','rest','fight'],['rest'],['boss']];
  for(let f=0;f<12;f++){
    const count=f===0||f===11?1:(f===10?2:2+Math.floor(G.rng()*3)); // 2..4
    const row=[];
    for(let i=0;i<count;i++){
      let type;
      if(f===0)type='fight'; else if(f===11)type='boss'; else if(f===10)type='rest';
      else{
        const r=G.rng();
        type=r<0.52?'fight':r<0.64?'event':r<0.76?'shop':r<0.88?'rest':'elite';
        if(f<3&&type==='elite')type='fight';
        const forced=typesByFloor[f]; if(forced&&i<forced.length&&G.rng()<0.75)type=forced[i];
      }
      row.push({id:f+'-'+i,floor:f,idx:i,type,next:[],done:false});
    }
    G.map.push(row);
  }
  for(let f=0;f<11;f++){
    const cur=G.map[f],nxt=G.map[f+1];
    cur.forEach((node,i)=>{
      const frac=cur.length===1?0.5:i/(cur.length-1);
      const center=Math.round(frac*(nxt.length-1));
      [center-1,center,center+1].forEach(j=>{if(j>=0&&j<nxt.length&&G.rng()<0.72&&!node.next.includes(j))node.next.push(j)});
      if(!node.next.length)node.next.push(Math.min(nxt.length-1,Math.max(0,center)));
      node.next.sort();
    });
    // guarantee every next node is reachable from somewhere
    nxt.forEach((node,j)=>{if(!cur.some(n=>n.next.includes(j)))cur[Math.floor(G.rng()*cur.length)].next.push(j)});
    cur.forEach(n=>n.next=[...new Set(n.next)].sort());
  }
}
function reachableNodes(){
  if(G.floor<0)return G.map[0];
  const cur=G.map[G.floor].find(n=>n.id===G.node);
  if(!cur||G.floor>=11)return[];
  return cur.next.map(j=>G.map[G.floor+1][j]);
}
function healPlayer(n){G.hp=Math.min(G.maxhp,G.hp+n)}
function hasRelic(id){return G.relics.includes(id)}
function gainRandomRelic(){
  const pool=Object.keys(RELICS).filter(r=>!hasRelic(r));
  if(!pool.length)return null;
  const id=pool[Math.floor(G.rng()*pool.length)];
  G.relics.push(id);
  if(id==='iron_root'){G.maxhp+=14;healPlayer(14)}
  return id;
}
function pickCard(forceRarity){
  let rarity=forceRarity;
  if(!rarity){
    const r=G.rng()+(hasRelic('lucky_clover')?0.06:0);
    rarity=r>0.93?'rare':r>0.62?'uncommon':'common';
  }
  const pool=DRAFTABLE.filter(id=>CARDS[id].rarity===rarity);
  return pool[Math.floor(G.rng()*pool.length)];
}
function cardRewardChoices(n){
  const out=[];let guard=0;
  while(out.length<n&&guard++<60){const id=pickCard();if(!out.includes(id))out.push(id)}
  return out;
}

// ---------- audio ----------
let AC=null;
function tone(freq,dur=0.12,type='triangle',vol=0.12){
  if(!G||G.muted)return;
  try{
    AC=AC||new (window.AudioContext||window.webkitAudioContext)();
    const o=AC.createOscillator(),g=AC.createGain();
    o.type=type;o.frequency.value=freq;
    g.gain.setValueAtTime(vol,AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001,AC.currentTime+dur);
    o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+dur);
  }catch(e){/* audio is a garnish, never a blocker */}
}
const sfx={play:()=>tone(520,.1),hit:()=>tone(160,.14,'sawtooth',.1),block:()=>tone(300,.1,'sine'),gold:()=>{tone(880,.09);setTimeout(()=>tone(1320,.12),70)},win:()=>[523,659,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,.22),i*130)),lose:()=>[392,330,262,196].forEach((f,i)=>setTimeout(()=>tone(f,.3,'sine'),i*180))};

// ---------- combat ----------
function makeEnemy(id,floor){
  const t=ENEMIES[id];
  const scale=1+floor*0.028;
  const hp=Math.round(t.hp*scale*(0.92+G.rng()*0.16));
  return {id,name:t.name,icon:t.icon,hp,maxhp:hp,block:0,str:0,vuln:0,weak:0,poison:0,
          pattern:t.pattern,turn:Math.floor(G.rng()*t.pattern.length),intent:null,elite:!!t.elite,boss:!!t.boss};
}
function rollIntent(e){
  const base=e.pattern[e.turn%e.pattern.length];
  e.intent={...base};
  if(e.intent.kind==='attack')e.intent.n=Math.max(1,Math.round(base.n*(0.88+G.floor*0.022))+e.str);
}
function startCombat(kind){
  G.fights++;
  let ids=[];
  if(kind==='boss')ids=['keeper'];
  else if(kind==='elite')ids=[ELITE_POOL[Math.floor(G.rng()*ELITE_POOL.length)]];
  else{
    const n=G.floor===0?1:(G.rng()<0.34?2:1)+(G.floor>=7&&G.rng()<0.3?1:0);
    for(let i=0;i<n;i++)ids.push(NORMAL_POOL[Math.floor(G.rng()*Math.min(NORMAL_POOL.length,4+G.floor))]);
  }
  const deck=G.deck.map(c=>({...c}));
  shuffle(deck);
  G.combat={kind,enemies:ids.map(id=>makeEnemy(id,G.floor)),drawPile:deck,hand:[],discard:[],exhaustPile:[],
    energy:3,maxEnergy:3,block:0,str:hasRelic('pruning_gloves')?1:0,dex:0,thorns:hasRelic('thorn_locket')?3:0,
    regen:0,weak:0,vuln:0,powers:{},nextEnergy:0,turn:0,selected:0,over:false};
  if(hasRelic('dew_vial'))healPlayer(8);
  G.combat.enemies.forEach(rollIntent);
  G.screen='combat';
  startPlayerTurn(true);
  G.log=kind==='boss'?'The Keeper turns its great key toward you.':kind==='elite'?'An elite guardian blocks the path!':'Something rustles in the leaves…';
}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(G.rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function drawCards(n){
  const c=G.combat;
  for(let i=0;i<n;i++){
    if(!c.drawPile.length){if(!c.discard.length)break;c.drawPile=shuffle(c.discard);c.discard=[]}
    if(c.hand.length<10)c.hand.push(c.drawPile.pop());
  }
}
function startPlayerTurn(first=false){
  const c=G.combat;c.turn++;
  c.block=hasRelic('gear_heart')&&!first?Math.floor(c.block/2):0;
  if(hasRelic('sun_dial'))c.block+=4;
  if(c.powers.sentinel)c.block+=c.powers.sentinel;
  if(c.regen>0)healPlayer(c.regen);
  c.energy=c.maxEnergy+c.nextEnergy+(first&&hasRelic('brass_key')?1:0);
  c.nextEnergy=0;
  drawCards(5+(c.powers.drawplus||0)+(first&&hasRelic('glass_bee')?2:0));
  if(c.weak>0&&!first)c.weak--;
  if(c.vuln>0&&!first)c.vuln--;
}
function aliveEnemies(){return G.combat.enemies.filter(e=>e.hp>0)}
function selectedEnemy(){
  const c=G.combat;
  if(!c.enemies[c.selected]||c.enemies[c.selected].hp<=0){
    const i=c.enemies.findIndex(e=>e.hp>0);c.selected=i<0?0:i;
  }
  return c.enemies[c.selected];
}
function damageEnemy(e,raw){
  const c=G.combat;
  if(!e||e.hp<=0)return 0;
  let n=raw+c.str;
  if(c.weak>0)n=Math.floor(n*0.75);
  if(e.vuln>0)n=Math.floor(n*1.5);
  n=Math.max(0,n);
  const blocked=Math.min(e.block,n);e.block-=blocked;n-=blocked;
  e.hp-=n;G.stats.damageDealt+=n;
  if(e.hp<=0){e.hp=0;G.stats.kills++;G.log=`${e.name} crumbles into leaves and springs!`}
  return n;
}
function damagePlayer(raw,attacker){
  const c=G.combat;
  let n=raw;
  if(attacker&&attacker.weak>0)n=Math.floor(n*0.75);
  if(c.vuln>0)n=Math.floor(n*1.5);
  n=Math.max(0,n);
  const blocked=Math.min(c.block,n);c.block-=blocked;n-=blocked;
  G.hp-=n;
  if(attacker&&c.thorns>0&&attacker.hp>0){
    attacker.hp-=c.thorns;
    if(c.powers.thornpoison)attacker.poison+=c.powers.thornpoison;
    if(attacker.hp<=0){attacker.hp=0;G.stats.kills++}
  }
  return n;
}
function combatHelpers(){
  const c=G.combat;
  return {
    target:()=>selectedEnemy(),
    dmg:n=>{damageEnemy(selectedEnemy(),n);sfx.hit()},
    aoe:n=>{aliveEnemies().forEach(e=>damageEnemy(e,n));sfx.hit()},
    dmgRandom:n=>{const a=aliveEnemies();if(a.length)damageEnemy(a[Math.floor(G.rng()*a.length)],n);sfx.hit()},
    blk:n=>{c.block+=n+c.dex;sfx.block()},
    draw:n=>drawCards(n),
    energy:n=>{c.energy+=n},
    nextEnergy:n=>{c.nextEnergy+=n},
    heal:n=>healPlayer(n),
    gold:n=>{G.gold+=n;G.stats.goldEarned+=n;sfx.gold()},
    status:(kind,n)=>{const e=selectedEnemy();if(e)e[kind]+=n},
    aoeStatus:(kind,n)=>aliveEnemies().forEach(e=>e[kind]+=n),
    self:(kind,n)=>{c[kind]+=n},
    power:(id,n)=>{c.powers[id]=(c.powers[id]||0)+n},
    deckSize:()=>G.deck.length,
  };
}
function playCard(handIdx){
  const c=G.combat;
  if(!c||c.over)return false;
  const card=c.hand[handIdx];if(!card)return false;
  const def=CARDS[card.id];
  if(def.cost>c.energy)return false;
  c.energy-=def.cost;
  c.hand.splice(handIdx,1);
  G.stats.cardsPlayed++;
  sfx.play();
  def.play(combatHelpers(),card.up);
  if(def.type==='power'||def.exhaust)c.exhaustPile.push(card);else c.discard.push(card);
  if(G.tutorial===1)G.tutorial=2;
  checkCombatEnd();
  render();
  return true;
}
function endTurn(){
  const c=G.combat;
  if(!c||c.over)return;
  c.discard.push(...c.hand);c.hand=[];
  if(G.tutorial===2)G.tutorial=3;
  // enemy phase
  for(const e of c.enemies){
    if(e.hp<=0)continue;
    if(e.poison>0){e.hp-=e.poison;e.poison--;if(e.hp<=0){e.hp=0;G.stats.kills++;G.log=`Poison finishes ${e.name}.`;continue}}
    const it=e.intent;
    if(it.kind==='attack'){
      const hits=it.hits||1;
      for(let i=0;i<hits&&G.hp>0&&e.hp>0;i++)damagePlayer(it.n,e);
      G.log=`${e.name} hits you${hits>1?' '+hits+' times':''} for ${it.n}${hits>1?' each':''}.`;
    }else if(it.kind==='defend'){e.block+=it.n;G.log=`${e.name} braces behind brass and bark (+${it.n} Block).`}
    else if(it.kind==='buff'){e.str+=it.n;G.log=`${e.name} ${it.label} (+${it.n} Strength).`}
    else if(it.kind==='debuff'){c.weak+=2;G.log=`${e.name} ${it.label} (you are Weak for 2 turns).`}
    if(e.vuln>0)e.vuln--;
    if(e.weak>0)e.weak--;
    e.turn++;rollIntent(e);
    if(G.hp<=0)break;
  }
  if(!checkCombatEnd()){startPlayerTurn();render()}
}
function checkCombatEnd(){
  const c=G.combat;
  if(G.hp<=0){G.hp=0;c.over=true;finishRun(false);return true}
  if(aliveEnemies().length===0){
    c.over=true;
    healPlayer(3);if(hasRelic('watering_globe'))healPlayer(6);
    if(c.kind==='boss'){finishRun(true);return true}
    const base=c.kind==='elite'?55+Math.floor(G.rng()*30):22+Math.floor(G.rng()*22)+G.floor*2;
    const gold=Math.round(base*(hasRelic('seed_pouch')?1.4:1));
    G.gold+=gold;G.stats.goldEarned+=gold;sfx.gold();
    G.reward={gold,cards:cardRewardChoices(3),relic:c.kind==='elite'?gainRandomRelic():null};
    G.screen='reward';render();
    return true;
  }
  return false;
}
function finishRun(won){
  G.summary={won,floor:G.floor+1,deck:G.deck.length,relics:G.relics.length,gold:G.gold,
             kills:G.stats.kills,cardsPlayed:G.stats.cardsPlayed,damage:G.stats.damageDealt,seed:G.seed};
  G.screen='summary';
  if(won)sfx.win();else sfx.lose();
  render();
}

// ---------- node visits ----------
function visitNode(node){
  if(!reachableNodes().includes(node))return;
  G.floor=node.floor;G.node=node.id;node.done=true;G.eventResult=null;G.restMsg=null;
  tone(440,.1);
  if(node.type==='fight'||node.type==='elite'||node.type==='boss')startCombat(node.type);
  else if(node.type==='shop')openShop();
  else if(node.type==='rest'){G.screen='rest'}
  else if(node.type==='event'){G.event=EVENTS[Math.floor(G.rng()*EVENTS.length)];G.screen='event'}
  render();
}
function backToMap(){G.screen='map';G.reward=null;G.shop=null;G.event=null;render()}
function openShop(){
  const disc=hasRelic('merchant_bell')?0.75:1;
  const price=r=>Math.round((r==='rare'?150:r==='uncommon'?85:50)*disc);
  G.shop={cards:cardRewardChoices(4).map(id=>({id,price:price(CARDS[id].rarity),sold:false})),
          relic:(()=>{const pool=Object.keys(RELICS).filter(r=>!hasRelic(r));return pool.length?{id:pool[Math.floor(G.rng()*pool.length)],price:Math.round(160*disc),sold:false}:null})(),
          healPrice:Math.round(45*disc),removePrice:Math.round(60*disc),msg:'“Mind the thorns, dear. Everything is priced to move.”'};
  G.screen='shop';
}

// ---------- rendering ----------
const esc=s=>String(s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
function hud(){
  if(!G)return'';
  const pct=Math.max(0,Math.round(100*G.hp/G.maxhp));
  return `<div class="hud"><span class="brand">⚙ Gear &amp; Garden</span>
    <span class="pill">❤ <b>${G.hp}/${G.maxhp}</b> <span class="hpbar"><i style="width:${pct}%"></i></span></span>
    <span class="pill">🪙 <b>${G.gold}</b> gold</span>
    <span class="pill">🌿 Floor <b>${Math.max(1,G.floor+1)}/12</b></span>
    <span class="pill">🎴 Deck <b>${G.deck.length}</b></span>
    <span class="pill">🎲 Seed <b>${esc(G.seed)}</b></span>
    <span class="relics" title="${G.relics.map(r=>RELICS[r].name+': '+RELICS[r].text).join(' | ')}">${G.relics.map(r=>RELICS[r].icon).join('')}</span>
    <span class="spacer"></span>
    <button class="iconbtn" data-act="deck">View deck (D)</button>
    <button class="iconbtn" data-act="mute">${G.muted?'🔇 Sound off':'🔊 Sound on'} (M)</button></div>`;
}
function cardHTML(card,opts={}){
  const def=CARDS[card.id];
  const afford=!opts.combat||def.cost<=G.combat.energy;
  return `<button class="card ${def.rarity}" ${opts.attrs||''} ${afford?'':'disabled'} title="${esc(def.name)}">
    <span class="cost">${def.cost}</span>${opts.key?`<span class="key">${opts.key}</span>`:''}
    <span class="cname">${def.name}${card.up?'+':''}</span>
    <span class="cart">${def.icon}</span>
    <span class="ctype">${def.type}${def.exhaust?' · exhaust':''}</span>
    <span class="ctext">${def.text(card.up)}</span>
    <span class="rarity">${def.rarity}</span></button>`;
}
function badgesFor(e){
  const b=[];
  if(e.block>0)b.push(`<span class="badge block">🛡 ${e.block} Block</span>`);
  if(e.str>0)b.push(`<span class="badge buff">💪 +${e.str} Str</span>`);
  if(e.vuln>0)b.push(`<span class="badge debuff">🎯 Vulnerable ${e.vuln}</span>`);
  if(e.weak>0)b.push(`<span class="badge debuff">🥀 Weak ${e.weak}</span>`);
  if(e.poison>0)b.push(`<span class="badge poison">☠ Poison ${e.poison}</span>`);
  return b.join('');
}
function intentText(e){
  const it=e.intent;
  if(it.kind==='attack')return `⚔ Will attack ${it.n}${it.hits>1?' × '+it.hits:''}`;
  if(it.kind==='defend')return `🛡 Will gain ${it.n} Block`;
  if(it.kind==='buff')return `⬆ Will ${it.label} (+${it.n} Str)`;
  return `🥀 ${it.label}`;
}
function renderTitle(){
  return `<div class="title-wrap">
    <div class="kicker">A roguelike deckbuilder in a haunted glasshouse</div>
    <h1 class="game-title">Gear &amp; Garden</h1>
    <div class="subtitle">— The Clockwork Conservatory —</div>
    <div class="title-art"><span class="gear">⚙</span><span class="bloom">✿</span>🌳<span class="bloom">❀</span><span class="gear">⚙</span></div>
    <p class="blurb">The Ever-Winding Keeper has locked spring inside the conservatory and wound the
    seasons shut. Climb <b>12 branching floors</b>, draft from <b>40 cards</b>, gather relics, and
    prune the Keeper before the last petal falls.</p>
    <button class="bigbtn" data-act="start">▶ &nbsp;START RUN</button>
    <div class="seedrow">Seed (optional, for repeatable runs): <input id="seedInput" placeholder="random" maxlength="24">
    &nbsp;·&nbsp; <button class="iconbtn" data-act="mute">${G&&G.muted?'🔇 Sound off':'🔊 Sound on'}</button></div>
    <div class="howto"><h3>How to play (30 seconds)</h3>
    <p>🗺 <b>Pick a glowing room</b> on the map — fights, elites, rests, shops and strange events all branch upward to the boss.<br>
    🎴 In combat you draw <b>5 cards</b> and have <b>3 Energy</b> each turn. <b>Click a card</b> (or press <b>1–9</b>) to play it; click an enemy to target it.<br>
    ⚔ Enemies <b>telegraph their intent</b> — block the big hits, race the buffs. <b>Weak</b> cuts damage, <b>Vulnerable</b> amplifies it, <b>Poison</b> ticks every turn.<br>
    🌸 Win fights to <b>draft new cards</b>, spend gold in shops, heal or upgrade at rests. Press <b>E</b> to end your turn, <b>D</b> to view your deck, <b>M</b> to mute.</p></div>
  </div>`;
}
function renderMap(){
  const reach=new Set(reachableNodes().map(n=>n.id));
  const icons={fight:'⚔',elite:'👹',rest:'🔥',shop:'🛒',event:'❓',boss:'🕰'};
  const rows=[...G.map].reverse().map(row=>`<div class="maprow"><span class="floor-tag">FLOOR ${row[0].floor+1}</span>${
    row.map(n=>`<button class="node ${n.type} ${reach.has(n.id)?'reachable':''} ${n.done?'done':''} ${G.node===n.id?'current':''}"
      data-act="node" data-id="${n.id}" ${reach.has(n.id)?'':'disabled'} title="${n.type}">
      <span class="disc">${icons[n.type]}</span><span class="lbl">${n.type}</span></button>`).join('')
  }</div>`).join('');
  return hud()+`<div class="screen-head"><h2>The Conservatory</h2>
    <p>${G.floor<0?'Your climb begins. Choose your first room — the glowing one.':'Choose your next room. Every path winds up to the Keeper.'}</p></div>
    <div class="mapwrap">${rows}</div>
    <div class="legend">⚔ fight &nbsp;·&nbsp; 👹 elite (relic!) &nbsp;·&nbsp; 🔥 rest &nbsp;·&nbsp; 🛒 shop &nbsp;·&nbsp; ❓ event &nbsp;·&nbsp; 🕰 the Keeper (boss)</div>`;
}
function tutorialHTML(){
  if(G.fights>1||G.tutorial>=3)return'';
  const msgs={0:'👋 <b>First fight!</b> The badge above the enemy shows what it will do next. <b>Click a card</b> below to play it — attacks hit the outlined enemy.',
              1:'👋 <b>First fight!</b> Click a card below to play it (or press 1–9). Cards cost Energy ⚡ — the brass orb.',
              2:'👋 Nice. Play more cards if you can afford them, then press <b>End Turn</b> (or E). Unplayed cards are discarded.'};
  return `<div class="tutorial">${msgs[G.tutorial]||msgs[0]}</div>`;
}
function renderCombat(){
  const c=G.combat;
  if(G.tutorial===0)G.tutorial=1;
  const heroBadges=[];
  if(c.block>0)heroBadges.push(`<span class="badge block">🛡 ${c.block} Block</span>`);
  if(c.str>0)heroBadges.push(`<span class="badge buff">💪 +${c.str} Str</span>`);
  if(c.dex>0)heroBadges.push(`<span class="badge buff">🌿 +${c.dex} Dex</span>`);
  if(c.thorns>0)heroBadges.push(`<span class="badge buff">🌵 ${c.thorns} Thorns</span>`);
  if(c.regen>0)heroBadges.push(`<span class="badge buff">🌸 Regen ${c.regen}</span>`);
  if(c.weak>0)heroBadges.push(`<span class="badge debuff">🥀 Weak ${c.weak}</span>`);
  const enemies=c.enemies.map((e,i)=>`<button class="enemy ${i===c.selected&&e.hp>0?'selected':''} ${e.hp<=0?'dead':''}" data-act="target" data-i="${i}">
      ${e.hp>0?`<span class="intent ${e.intent.kind==='attack'?'':'calm'}">${intentText(e)}</span>`:'<span class="intent calm">✿ defeated</span>'}
      <div class="portrait">${e.icon}</div><div class="name">${e.name}${e.elite?' ⭐':''}${e.boss?' 👑':''}</div>
      <div class="ehp"><i style="width:${Math.max(0,100*e.hp/e.maxhp)}%"></i><span>${e.hp} / ${e.maxhp} HP</span></div>
      <div class="badges">${badgesFor(e)}</div></button>`).join('');
  const hand=c.hand.map((card,i)=>cardHTML(card,{combat:true,key:i+1,attrs:`data-act="play" data-i="${i}"`})).join('')
    ||'<p style="align-self:center;color:var(--dim);font-size:18px">No cards in hand — end your turn.</p>';
  return hud()+tutorialHTML()+`<div class="arena">
    <div class="hero"><div class="portrait">🧑‍🌾</div><div class="name">You, the Gardener</div>
      <div class="statline">❤ ${G.hp}/${G.maxhp} HP</div><div class="badges">${heroBadges.join('')}</div></div>
    <div class="enemies">${enemies}</div></div>
    <div class="log">${esc(G.log||'')}</div>
    <div class="handbar">
      <div class="energy"><span class="n">${c.energy}</span><span class="t">ENERGY</span></div>
      <div class="piles">Draw<b>${c.drawPile.length}</b>Discard<b>${c.discard.length}</b></div>
      <div class="hand">${hand}</div>
      <div class="endturn"><button class="btn warn" data-act="end">End Turn ⏭</button><div class="hint">or press E / Space</div></div>
    </div>`;
}
function renderReward(){
  const r=G.reward;
  return hud()+`<div class="screen-head"><h2>Victory! 🌸</h2>
    <p>You gain <b style="color:var(--brass2)">🪙 ${r.gold} gold</b>${r.relic?` and the relic <b style="color:var(--brass2)">${RELICS[r.relic].icon} ${RELICS[r.relic].name}</b> — ${RELICS[r.relic].text}`:''}.<br>Draft one card into your deck:</p></div>
    <div class="choices">${r.cards.map((id,i)=>cardHTML({id,up:false},{attrs:`data-act="draft" data-i="${i}"`})).join('')}</div>
    <div class="center"><button class="btn" data-act="skip">Skip — keep the deck lean</button></div>`;
}
function renderShop(){
  const s=G.shop;
  const items=s.cards.map((it,i)=>`<div class="shopitem">${cardHTML({id:it.id,up:false},{attrs:`data-act="buy" data-i="${i}" ${it.sold||G.gold<it.price?'disabled':''}`})}
    <div class="price">${it.sold?'SOLD':'🪙 '+it.price}</div></div>`).join('');
  const relic=s.relic?`<div class="choice"><div class="big">${RELICS[s.relic.id].icon}</div><h3>${RELICS[s.relic.id].name}</h3>
    <p>${RELICS[s.relic.id].text}</p><div class="center"><button class="btn" data-act="buyrelic" ${s.relic.sold||G.gold<s.relic.price?'disabled':''}>${s.relic.sold?'SOLD':'Buy · 🪙 '+s.relic.price}</button></div></div>`:'';
  return hud()+`<div class="screen-head"><h2>The Potting Shed Shop</h2><p>${esc(s.msg)}</p></div>
    <div class="shopgrid">${items}</div>
    <div class="choices">${relic}
      <div class="choice"><div class="big">🍵</div><h3>Herbal Tea</h3><p>Heal 25 HP right now.</p>
        <div class="center"><button class="btn" data-act="buyheal" ${G.gold<s.healPrice?'disabled':''}>Drink · 🪙 ${s.healPrice}</button></div></div>
      <div class="choice"><div class="big">🔥</div><h3>Compost a Card</h3><p>Remove a random basic card (Strike/Defend) from your deck forever.</p>
        <div class="center"><button class="btn" data-act="buyremove" ${G.gold<s.removePrice?'disabled':''}>Compost · 🪙 ${s.removePrice}</button></div></div>
    </div>
    <div class="center"><button class="bigbtn" style="font-size:22px;padding:12px 36px" data-act="leave">Leave shop →</button></div>`;
}
function renderRest(){
  if(G.restMsg)return hud()+`<div class="screen-head"><h2>🔥 A Quiet Alcove</h2><p>${esc(G.restMsg)}</p></div>
    <div class="center"><button class="bigbtn" style="font-size:22px;padding:12px 36px" data-act="leave">Climb on →</button></div>`;
  const upgradable=G.deck.map((c,i)=>({c,i})).filter(x=>!x.c.up);
  return hud()+`<div class="screen-head"><h2>🔥 A Quiet Alcove</h2><p>Fireflies. Warm soil. A moment to breathe before the next floor.</p></div>
    <div class="choices">
      <button class="choice" data-act="restheal"><div class="big">😴</div><h3>Rest</h3><p>Heal ${Math.round(G.maxhp*0.3)} HP (30% of max).</p></button>
      <div class="choice" style="width:auto;max-width:640px"><div class="big">🔨</div><h3>Sharpen</h3><p>Upgrade one card forever:</p>
        <div class="deckgrid" style="margin-top:12px">${upgradable.slice(0,8).map(x=>cardHTML(x.c,{attrs:`data-act="restupgrade" data-i="${x.i}"`})).join('')||'<p>Every card is already upgraded.</p>'}</div></div>
    </div>`;
}
function renderEvent(){
  const ev=G.event;
  if(G.eventResult)return hud()+`<div class="screen-head"><h2>${ev.icon} ${ev.title}</h2><p>${esc(G.eventResult)}</p></div>
    <div class="center"><button class="bigbtn" style="font-size:22px;padding:12px 36px" data-act="leave">Climb on →</button></div>`;
  return hud()+`<div class="screen-head"><h2>${ev.icon} ${ev.title}</h2><p style="max-width:720px;margin:0 auto">${esc(ev.text)}</p></div>
    <div class="choices">${ev.choices.map((ch,i)=>`<button class="choice" data-act="event" data-i="${i}"><h3>${ch.label}</h3><p>${ch.desc}</p></button>`).join('')}</div>`;
}
function renderSummary(){
  const s=G.summary;
  return hud()+`<div class="summary"><div style="font-size:84px">${s.won?'🌸👑🌸':'🥀'}</div>
    <h2>${s.won?'Spring Returns!':'The Garden Claims You'}</h2>
    <p style="color:var(--dim);font-size:18px">${s.won?'The Keeper\'s key stops turning. Petals open like windows, and the conservatory breathes again. You win!':'Your shears rust where they fell. But seeds remember — plant another run.'}</p>
    <table>
      <tr><td>Result</td><td>${s.won?'🏆 VICTORY':'💀 Defeat'}</td></tr>
      <tr><td>Floor reached</td><td>${s.floor} / 12</td></tr>
      <tr><td>Enemies pruned</td><td>${s.kills}</td></tr>
      <tr><td>Cards played</td><td>${s.cardsPlayed}</td></tr>
      <tr><td>Damage dealt</td><td>${s.damage}</td></tr>
      <tr><td>Final deck</td><td>${s.deck} cards · ${s.relics} relics</td></tr>
      <tr><td>Gold held</td><td>🪙 ${s.gold}</td></tr>
      <tr><td>Seed</td><td>${esc(s.seed)}</td></tr>
    </table>
    <button class="bigbtn" data-act="again">↻ &nbsp;NEW RUN</button></div>`;
}
function render(){
  const app=$('#app');
  if(!G||G.screen==='title'){app.innerHTML=renderTitle();return}
  app.innerHTML={map:renderMap,combat:renderCombat,reward:renderReward,shop:renderShop,
                 rest:renderRest,event:renderEvent,summary:renderSummary}[G.screen]();
}
function showDeck(){
  const m=$('#modal');
  const sorted=[...G.deck].sort((a,b)=>CARDS[a.id].name.localeCompare(CARDS[b.id].name));
  m.innerHTML=`<div class="modal-box"><h2>🎴 Your Deck (${G.deck.length} cards)</h2>
    <div class="deckgrid">${sorted.map(c=>cardHTML(c)).join('')}</div>
    ${G.relics.length?`<h2 style="margin-top:18px">Relics</h2><p style="text-align:center;font-size:17px">${G.relics.map(r=>`${RELICS[r].icon} <b>${RELICS[r].name}</b> — ${RELICS[r].text}`).join('<br>')}</p>`:''}
    <div class="center"><button class="btn" data-act="close">Close (Esc)</button></div></div>`;
  m.classList.remove('hidden');
}

// ---------- input ----------
document.addEventListener('click',ev=>{
  const el=ev.target.closest('[data-act]');
  if(!el||el.disabled)return;
  const act=el.dataset.act;
  if(act==='start'){const inp=$('#seedInput');const muted=G?G.muted:false;newRun(inp?inp.value:'');G.muted=muted;tone(660,.15);render()}
  else if(act==='again'){const muted=G.muted;G=null;render();if(G)G.muted=muted}
  else if(act==='mute'){if(!G)G={muted:false,screen:'title'};G.muted=!G.muted;render()}
  else if(act==='deck')showDeck();
  else if(act==='close')$('#modal').classList.add('hidden');
  else if(act==='node'){const n=G.map.flat().find(x=>x.id===el.dataset.id);if(n)visitNode(n)}
  else if(act==='target'){G.combat.selected=+el.dataset.i;render()}
  else if(act==='play')playCard(+el.dataset.i);
  else if(act==='end')endTurn();
  else if(act==='draft'){const id=G.reward.cards[+el.dataset.i];G.deck.push({id,up:false});tone(784,.15);backToMap()}
  else if(act==='skip')backToMap();
  else if(act==='leave')backToMap();
  else if(act==='buy'){const it=G.shop.cards[+el.dataset.i];if(G.gold>=it.price&&!it.sold){G.gold-=it.price;it.sold=true;G.deck.push({id:it.id,up:false});G.shop.msg=`“${CARDS[it.id].name}. A fine choice.”`;sfx.gold();render()}}
  else if(act==='buyrelic'){const r=G.shop.relic;if(r&&G.gold>=r.price&&!r.sold){G.gold-=r.price;r.sold=true;G.relics.push(r.id);if(r.id==='iron_root'){G.maxhp+=14;healPlayer(14)}G.shop.msg=`“${RELICS[r.id].name}. It suits you.”`;sfx.gold();render()}}
  else if(act==='buyheal'){if(G.gold>=G.shop.healPrice){G.gold-=G.shop.healPrice;healPlayer(25);G.shop.msg='“Drink up. The climb is thirsty work.”';render()}}
  else if(act==='buyremove'){if(G.gold>=G.shop.removePrice){const i=G.deck.findIndex(c=>CARDS[c.id].rarity==='starter');if(i>=0){G.gold-=G.shop.removePrice;const[rm]=G.deck.splice(i,1);G.shop.msg=`“${CARDS[rm.id].name}, composted. Your deck breathes easier.”`}else G.shop.msg='“Nothing basic left to compost, dear.”';render()}}
  else if(act==='restheal'){const n=Math.round(G.maxhp*0.3);healPlayer(n);G.restMsg=`You sleep among the ferns and wake mended. +${n} HP.`;render()}
  else if(act==='restupgrade'){const c=G.deck[+el.dataset.i];if(c&&!c.up){c.up=true;G.restMsg=`${CARDS[c.id].name} gleams, sharper than before. Upgraded!`;tone(880,.15);render()}}
  else if(act==='event'){const ch=G.event.choices[+el.dataset.i];G.eventResult=ch.apply(G);if(G.hp<=0){G.hp=0;finishRun(false)}else render()}
});
document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'){$('#modal').classList.add('hidden');return}
  if(ev.target&&ev.target.tagName==='INPUT'){if(ev.key==='Enter')$('[data-act="start"]').click();return}
  if(!G)return;
  const k=ev.key.toLowerCase();
  if(k==='m'){G.muted=!G.muted;render();return}
  if(G.screen==='title'&&(ev.key==='Enter'||ev.key===' ')){ev.preventDefault();newRun('');render();return}
  if(k==='d'&&G.deck){showDeck();return}
  if(G.screen==='combat'){
    if(k==='e'||ev.key===' '){ev.preventDefault();endTurn()}
    else if(/^[1-9]$/.test(k))playCard(+k-1);
  }
});

// ---------- bot playtest (also handy as a demo autopilot) ----------
function botScoreCard(card){
  const def=CARDS[card.id],c=G.combat;
  const incoming=aliveEnemies().reduce((s,e)=>s+(e.intent.kind==='attack'?e.intent.n*(e.intent.hits||1):0),0);
  let score=def.cost*2;
  if(def.type==='attack')score+=14;
  if(def.type==='power')score+=16;
  if(/Block/.test(def.text(card.up)))score+=incoming>c.block?13:5;
  if(/Heal/.test(def.text(card.up)))score+=G.hp<G.maxhp*0.6?12:3;
  if(/Draw|Energy/.test(def.text(card.up)))score+=8;
  if(def.rarity==='rare')score+=6;else if(def.rarity==='uncommon')score+=3;
  return score;
}
function botPlay(seed){
  newRun(String(seed));G.muted=true;
  let steps=0;
  while(G.screen!=='summary'&&steps++<4000){
    if(G.screen==='map'){
      const opts=reachableNodes();
      if(!opts.length)break;
      const pick=opts.sort((a,b)=>{
        const w=n=>n.type==='boss'?100:n.type==='rest'?(G.hp<G.maxhp*0.55?90:20):n.type==='shop'?(G.gold>=90?70:25)
                  :n.type==='elite'?(G.hp>G.maxhp*0.7?60:5):n.type==='event'?45:50;
        return w(b)-w(a);
      })[0];
      visitNode(pick);
    }else if(G.screen==='combat'){
      let guard=0;
      while(G.screen==='combat'&&guard++<30){
        const c=G.combat;
        // target the weakest enemy
        let best=-1,bestHp=1e9;
        c.enemies.forEach((e,i)=>{if(e.hp>0&&e.hp<bestHp){bestHp=e.hp;best=i}});
        c.selected=best<0?0:best;
        const playable=c.hand.map((card,i)=>({card,i})).filter(x=>CARDS[x.card.id].cost<=c.energy)
                              .sort((a,b)=>botScoreCard(b.card)-botScoreCard(a.card));
        if(!playable.length)break;
        if(!playCard(playable[0].i))break;
      }
      if(G.screen==='combat')endTurn();
    }else if(G.screen==='reward'){
      const rank={rare:3,uncommon:2,common:1};
      const best=[...G.reward.cards].sort((a,b)=>rank[CARDS[b].rarity]-rank[CARDS[a].rarity])[0];
      G.deck.push({id:best,up:false});backToMap();
    }else if(G.screen==='shop'){
      const s=G.shop;
      if(s.relic&&!s.relic.sold&&G.gold>=s.relic.price){G.gold-=s.relic.price;s.relic.sold=true;G.relics.push(s.relic.id);if(s.relic.id==='iron_root'){G.maxhp+=14;healPlayer(14)}}
      const affordable=s.cards.filter(it=>!it.sold&&G.gold>=it.price)
        .sort((a,b)=>({rare:3,uncommon:2,common:1}[CARDS[b.id].rarity]-{rare:3,uncommon:2,common:1}[CARDS[a.id].rarity]));
      if(affordable.length&&CARDS[affordable[0].id].rarity!=='common'){const it=affordable[0];G.gold-=it.price;it.sold=true;G.deck.push({id:it.id,up:false})}
      if(G.hp<G.maxhp*0.5&&G.gold>=s.healPrice){G.gold-=s.healPrice;healPlayer(25)}
      backToMap();
    }else if(G.screen==='rest'){
      if(G.hp<G.maxhp*0.62){healPlayer(Math.round(G.maxhp*0.3))}
      else{const c=G.deck.find(x=>!x.up&&CARDS[x.id].rarity!=='starter')||G.deck.find(x=>!x.up);if(c)c.up=true}
      backToMap();
    }else if(G.screen==='event'){
      const idx=G.hp<G.maxhp*0.5?G.event.choices.findIndex(ch=>/Heal|Rest|shade/i.test(ch.label+ch.desc)):0;
      G.eventResult=G.event.choices[idx<0?0:idx].apply(G);
      if(G.hp<=0){G.hp=0;finishRun(false)}else backToMap();
    }else break;
  }
  return {...G.summary,steps};
}

// ---------- screenshot staging (?shot=combat|map|title|reward) ----------
function stageShot(kind,seed){
  if(kind==='title'){G=null;render();return}
  newRun(seed||'7');G.muted=true;
  if(kind==='map'){
    // walk two floors so the map shows progress + glowing choices
    const first=G.map[0][0];G.floor=0;G.node=first.id;first.done=true;
    const second=G.map[1][first.next[0]];G.floor=1;G.node=second.id;second.done=true;
    G.gold=132;G.hp=61;G.relics=['brass_key','thorn_locket'];
    G.deck.push({id:'rose_thorn',up:true},{id:'bee_swarm',up:false});
    G.screen='map';render();return;
  }
  if(kind==='reward'){
    G.floor=4;G.gold=148;G.hp=57;G.relics=['seed_pouch','glass_bee'];
    G.reward={gold:64,cards:['grand_bloom','clockwork_owl','vine_lash'],relic:null};
    G.screen='reward';render();return;
  }
  // combat cover: mid-run, two enemies, rich hand, tutorial visible
  G.floor=3;G.gold=96;G.hp=63;G.relics=['brass_key','thorn_locket','sun_dial'];
  G.deck.push({id:'rose_thorn',up:true},{id:'tempest_prune',up:false},{id:'iron_trellis',up:false},{id:'bee_swarm',up:false});
  startCombat('fight');
  // force a photogenic, readable state
  G.combat.enemies=[makeEnemy('hedge_hound',3),makeEnemy('witch',3)];
  G.combat.enemies[0].hp=31;G.combat.enemies[0].vuln=2;G.combat.enemies[0].intent={kind:'attack',n:12};
  G.combat.enemies[1].hp=38;G.combat.enemies[1].poison=4;G.combat.enemies[1].intent={kind:'debuff',label:'Weakens you'};
  G.combat.hand=[{id:'rose_thorn',up:true},{id:'hedge_wall',up:false},{id:'bee_swarm',up:false},{id:'watering_can',up:false},{id:'vine_lash',up:false}];
  G.combat.energy=3;G.combat.block=6;G.combat.thorns=3;G.combat.selected=0;
  G.fights=1;G.tutorial=1;
  G.log='The Hedge Hound is Vulnerable — your attacks hit 50% harder!';
  render();
}

// ---------- boot ----------
(function boot(){
  const q=new URLSearchParams(location.search);
  if(q.has('bot')){
    const seeds=(q.get('bot')||'1').split(',');
    const results=seeds.map(s=>botPlay(s));
    document.body.innerHTML='<pre id="botresult">BOTRESULT '+JSON.stringify(results)+'</pre>';
    return;
  }
  if(q.has('shot')){stageShot(q.get('shot'),q.get('seed'));return}
  G={muted:false,screen:'title'};
  render();
})();
window.GAME={get state(){return G},newRun,botPlay,CARDS,RELICS,ENEMIES,DRAFTABLE};
