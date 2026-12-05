// Shared bookkeeping for quest chains, road events, landmarks and outposts: what a choice costs,
// what it pays, and how the outcome is written for the player.
import {changeFavor} from './diplomacy.js';
import {enlistTroops,playerRoster,TROOP_TREE} from './troop-tree.js';
import {CHARACTERS} from './nobles.js';
import {LORE,learnLore} from './lore.js';

const names={silver:'银币',food:'粮草',cloth:'织布',renown:'威望',morale:'士气'};
// The lord's own life (state.realm, see realm-state.js) can be touched by the same choices.
const inner={stress:'压力',piety:'虔诚',xp:'修习经验',dynasty:'王朝声望'};
const realmKey={stress:'stress',piety:'piety',dynasty:'renown'};
const signed=n=>(n>0?'+':'')+n;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

// A cost names what must be in hand before the choice can be made.
export function lacking(s,cost={}){
  const p=s.player;
  for(const key of ['silver','food','cloth'])if(cost[key]&&p[key]<cost[key])return '尚缺 '+(cost[key]-p[key])+' '+names[key]+'（需 '+cost[key]+' '+names[key]+'）';
  if(cost.renown&&p.renown<cost.renown)return '需 '+cost.renown+' 威望（当前 '+p.renown+'）';
  if(cost.piety&&(s.realm?.piety||0)<cost.piety)return '虔诚不足（需 '+cost.piety+'，现有 '+(s.realm?.piety||0)+'）';
  if(cost.troops&&p.troops<cost.troops)return '至少需要 '+cost.troops+' 名随从（当前 '+p.troops+' 人）';
  return '';
}
export function effectText(fx={},cost={}){
  const parts=[];
  for(const key of ['silver','food','cloth']){const n=(fx[key]||0)-(cost[key]||0);if(n)parts.push(names[key]+' '+signed(n));}
  for(const key of ['renown','morale'])if(fx[key])parts.push(names[key]+' '+signed(fx[key]));
  for(const key of Object.keys(inner)){const n=(fx[key]||0)-(cost[key]||0);if(n)parts.push(inner[key]+' '+signed(n));}
  for(const [house,n] of Object.entries(fx.favor||{}))parts.push(house+'好感 '+signed(n));
  for(const [id,n] of Object.entries(fx.bond||{}))if(CHARACTERS[id])parts.push(CHARACTERS[id].name.split('·')[0]+'交情 '+signed(n));
  for(const [id,n] of Object.entries(fx.troops||{}))parts.push((TROOP_TREE[id]?.name||'随从')+' '+signed(n));
  if(fx.lore?.length)parts.push('鸦境志 +'+fx.lore.length);
  return parts.join(' · ');
}
// Pays the cost and the effects together and returns the amounts that actually changed hands.
export function applyEffects(s,fx={},cost={},record=()=>{}){
  const p=s.player,done={favor:{},bond:{},troops:{}};
  for(const key of ['silver','food','cloth','renown']){
    const n=(fx[key]||0)-(cost[key]||0);
    if(!n)continue;
    const before=p[key];p[key]=Math.max(0,before+n);done[key]=p[key]-before;
  }
  if(fx.morale){const before=p.morale;p.morale=clamp(before+fx.morale,20,100);done.morale=Math.round(p.morale-before);}
  if(s.realm&&!s.tutorial)for(const key of Object.keys(inner)){
    const n=(fx[key]||0)-(cost[key]||0);if(!n)continue;
    if(key==='xp'){if(!s.realm.lifestyle.focus)continue;s.realm.lifestyle.xp=Math.max(0,s.realm.lifestyle.xp+n);done.xp=n;continue;}
    const k=realmKey[key],before=s.realm[k];s.realm[k]=key==='stress'?clamp(before+n,0,400):Math.max(0,before+n);done[key]=s.realm[k]-before;
  }
  for(const [house,n] of Object.entries(fx.favor||{})){changeFavor(s,house,n);done.favor[house]=n;}
  for(const [id,n] of Object.entries(fx.bond||{})){
    const bonds=s.nobility?.bonds;
    if(bonds&&CHARACTERS[id]){bonds[id]=clamp((bonds[id]||0)+n,-100,100);done.bond[id]=n;}
  }
  for(const [id,n] of Object.entries(fx.troops||{})){
    if(n>0){enlistTroops(s,id,n);done.troops[id]=n;}
    else{const lost=Math.min(-n,Math.max(0,p.troops-1));p.troops-=lost;playerRoster(s);if(lost)done.troops[id]=-lost;}
  }
  const fresh=(fx.lore||[]).filter(id=>learnLore(s,id));
  if(fresh.length)done.lore=fresh;
  let text=effectText(done);
  if(fresh.length)text=text.replace(/鸦境志 \+\d+/,'鸦境志新增「'+fresh.map(id=>LORE[id].title).join('」「')+'」');
  return text;
}
