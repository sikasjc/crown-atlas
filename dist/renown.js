// 威望 —— how far the lord's name has travelled. One number decides how the markets price his coin,
// how many spears will follow him, which doors open to him and which matters people dare to bring him.
import {haggleOf} from './gear-data.js';
import {relationPath,kinClass,rulerOf,realmOf,officeOf,person,whereIs} from './nobility.js';

// buy and sell are multipliers on the market's own quote; a sale never pays more than the same goods cost.
const R=(id,min,name,blurb,buy,sell,cap,volunteers)=>({id,min,name,blurb,buy,sell,cap,volunteers});
export const RANKS=[
  R('nameless',0,'无名浪人','没人听说过你。掌柜先收钱后交货，守门人只当你是又一个过路的。',1.2,.62,12,0),
  R('rider',10,'生面骑手','酒馆里有人能叫出你的姓，却说不清你做过什么。',1.1,.72,20,0),
  R('known',20,'有名之士','驿道上的人见了你的旗会让一让路，市集按公道价与你交易。',1,.8,32,0),
  R('lord',35,'知名领主','诸侯的管家记得你的名字，征兵时会有人自己站出来。',.97,.83,46,1),
  R('magnate',55,'一方豪强','你的许诺可以当银币用。商人争着与你做买卖。',.94,.86,62,2),
  R('legend',80,'鸦境名望','孩子们在游戏里争着扮你。你的旗帜走到哪里，哪里就有人愿意跟上。',.92,.88,80,3)
];
export const rankIndex=renown=>{let i=0;while(i<RANKS.length-1&&renown>=RANKS[i+1].min)i++;return i;};
export const rankOf=s=>RANKS[rankIndex(s.player.renown)];
export const nextRank=s=>RANKS[rankIndex(s.player.renown)+1]||null;
const need=(s,n,what)=>s.player.renown>=n?'':'需 '+n+' 威望'+(what?what:'')+'（当前 '+s.player.renown+'）';
export const renownNeed=need;

// —— Trade ——
export const buyPrice=(s,quote)=>Math.max(1,Math.ceil(quote*rankOf(s).buy*(1-haggleOf(s))));
export const sellPrice=(s,quote)=>Math.max(0,Math.floor(quote*rankOf(s).sell*(1+haggleOf(s)/2)));
export function tradeNote(s){
  const r=rankOf(s),up=Math.round((r.buy-1)*100);
  return up>0?'声名未显 · 买价 +'+up+'%，卖价压低':up<0?'声名在外 · 买价 '+up+'%，卖价上浮':'';
}
// A stranger is only trusted with small lots.
export const NAMELESS_LOT='掌柜不肯把整车货交给无名之人（需 10 威望）';
export const clothBar=s=>rankIndex(s.player.renown)===0?NAMELESS_LOT:'';

// —— Following ——
// The crown and every outpost the lord has raised add to the company he can keep.
export function companyCap(s){
  const posts=Object.values(s.outposts||{}).filter(o=>o.mine&&o.built&&o.faction===s.player.faction).length;
  const held=book=>Object.values(book||{}).filter(v=>v?.id==='player').length;
  return rankOf(s).cap+posts*4+(s.won?20:0)+held(s.titles?.duchy)*6+held(s.titles?.kingdom)*12;
}
export const companyRoom=s=>Math.max(0,companyCap(s)-s.player.troops);
// Empty when the lord may take on `count` more men; quest rewards never ask.
export function musterBar(s,count=1){
  if(s.tutorial)return '';
  const cap=companyCap(s);
  if(s.player.troops+count<=cap)return '';
  const next=nextRank(s);
  return '以你的声望，队伍至多 '+cap+' 人（当前 '+s.player.troops+' 人）'+(next?' · '+next.min+' 威望可扩至 '+(cap-rankOf(s).cap+next.cap)+' 人':'');
}
export const volunteers=s=>s.tutorial?0:rankOf(s).volunteers;

// —— Audiences ——
// Kin, the lord's own companions and his own liege's court never keep him waiting.
export function audienceNeed(s,id){
  if(s.tutorial||s.won)return 0;
  const c=person(s,id);
  // The townsfolk who keep a post, a granary or a quay talk to anyone who walks in.
  if(!c||c.resident)return 0;
  if(whereIs(s,id)?.party==='player')return 0;
  if(kinClass(relationPath(s,'player',id)?.path))return 0;
  let n=0;
  if(realmOf(s,id))n=30;
  else if(c.rank==='伯爵'||officeOf(s,id))n=20;
  else if(c.traits?.includes('傲慢'))n=16;
  if(n&&c.faction&&c.faction===s.player.faction)n-=10;
  return Math.max(0,n);
}
export function audienceBar(s,id){
  const n=audienceNeed(s,id),c=person(s,id);
  if(s.player.renown>=n)return '';
  const name=c.name.split('·')[0];
  return (realmOf(s,id)?name+'的门官不为无名之人通传':name+'的侍从请你改日再来')+' · 需 '+n+' 威望（当前 '+s.player.renown+'）';
}

// —— Standing changes ——
export function restoreFame(s){
  const saved=s.fame&&typeof s.fame==='object'&&!Array.isArray(s.fame)?s.fame:{};
  s.fame={rank:Number.isSafeInteger(saved.rank)&&saved.rank>=0&&saved.rank<RANKS.length?saved.rank:rankIndex(s.player.renown)};
  return s.fame;
}
// Notes a change of standing once, in the chronicle. Returns the new rank when it changed.
export function witnessFame(s,record){
  const fame=s.fame||restoreFame(s),now=rankIndex(s.player.renown);
  if(now===fame.rank)return null;
  const rose=now>fame.rank,r=RANKS[now];
  fame.rank=now;
  if(!s.tutorial)record(s,rose?'你的名声传开了——人们如今称你为「'+r.name+'」。'+perks(s):'你的名声黯淡下去，人们只当你是「'+r.name+'」。'+perks(s),'council');
  return {rose,rank:r};
}
export function perks(s,r=rankOf(s)){
  const up=Math.round((r.buy-1)*100);
  return '市集买价'+(up?(up>0?' +':' ')+up+'%':'公道')+'，卖价按 '+Math.round(r.sell*100)+'% 折算；队伍上限 '+(companyCap(s)-rankOf(s).cap+r.cap)+' 人'+(r.volunteers?'；征兵时另有 '+r.volunteers+' 人自愿相随':'')+'。';
}
// What the next rank will open, for the lord's page.
export function fameView(s){
  const i=rankIndex(s.player.renown),r=RANKS[i],next=RANKS[i+1]||null;
  return {index:i,rank:r,next,renown:s.player.renown,cap:companyCap(s),troops:s.player.troops,
    progress:next?(s.player.renown-r.min)/(next.min-r.min):1,perks:perks(s),nextPerks:next?perks(s,next):''};
}
