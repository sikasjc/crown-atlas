// The lord's own demesne: the counties he holds himself, what he builds in them, the taxes they pay, and the
// courtiers he raises to hold a county for him as vassals.
import {R,clamp,SEASON,BUILDINGS,BUILD_COST,BUILD_DAYS,hasPerk,hasLegacy} from './realm-state.js';
import {fiefsOf,holderOf,person,alive,adult,courtList,spouseId,skillOf,honor,placeName,playerHeir} from './nobility.js';
import {SEATS} from './nobles.js';
import {changeFavor} from './diplomacy.js';
import {gainPiety} from './dynasty.js';

const ok=(message,extra={})=>({ok:true,message,...extra});
const no=message=>({ok:false,message});
const CHURCH='晨钟教团';

export function domainLimit(s){
  const held=book=>Object.values(book||{}).filter(v=>v?.id==='player').length;
  return 2+Math.floor(skillOf(s,'player','ste')/4)+(hasPerk(s,'domain')?2:0)+held(s.titles?.duchy)+2*held(s.titles?.kingdom);
}
export const demesneOf=s=>s.tutorial?[]:fiefsOf(s,'player');
export const vassalsOf=s=>Object.entries(R(s).vassals).filter(([site,id])=>alive(s,id)&&holderOf(s,site)===id).map(([site,id])=>({site,id}));
const level=(s,site,k)=>R(s).buildings[site]?.[k]?.level||0;
export const buildingLevel=level;
export function buildCost(s,site,k){
  const next=level(s,site,k)+1;if(next>3)return 0;
  return Math.round(BUILD_COST[next]*(1-(hasPerk(s,'thrift')?.15:0)-(hasLegacy(s,'law')?.1:0)));
}
export function buildBar(s,site,k){
  if(s.tutorial)return '新手教程中不营建';
  if(!BUILDINGS[k])return '没有这种建筑';
  if(holderOf(s,site)!=='player')return '只能在亲领的封地营建';
  const b=R(s).buildings[site]?.[k];
  if(b?.until>s.day)return '正在施工，还需 '+(b.until-s.day)+' 日';
  if(level(s,site,k)>=3)return '已经扩建到最高一级';
  if(Object.values(R(s).buildings[site]||{}).some(x=>x.until>s.day))return '这块封地上已有工程在建';
  const cost=buildCost(s,site,k);
  if(s.player.silver<cost)return '尚缺 '+(cost-s.player.silver)+' 银币（需 '+cost+'）';
  return '';
}
export function build(s,site,k,record=()=>{}){
  const bar=buildBar(s,site,k);if(bar)return no(bar+'。');
  const r=R(s),next=level(s,site,k)+1,cost=buildCost(s,site,k),days=BUILD_DAYS[next];
  s.player.silver-=cost;
  const b=((r.buildings[site]??={})[k]??={level:0,until:0});b.until=s.day+days;
  const msg='你在'+placeName(site)+'动工'+(next>1?'扩建':'兴建')+BUILDINGS[k].name+'（'+next+' 级），花费 '+cost+' 银币，'+days+' 日后完工。';
  record(s,msg,'council');
  return ok(msg);
}
const textOf=(k,n)=>BUILDINGS[k].text.replace(/\{(\d*)n\}/g,(_,m)=>String((Number(m)||1)*n));

// Courtiers who could hold a county: grown, alive, not the lord's spouse or heir.
export function vassalCandidates(s){
  const heir=playerHeir(s),spouse=spouseId(s);
  return courtList(s).filter(id=>alive(s,id)&&adult(s,id)&&id!==spouse&&id!==heir&&!Object.values(R(s).vassals).includes(id));
}
export function grantFief(s,site,id,record=()=>{}){
  if(s.tutorial)return no('新手教程中不分封。');
  if(holderOf(s,site)!=='player')return no('只能分封亲领的封地。');
  if(!vassalCandidates(s).includes(id))return no('此人不能受封。');
  if(demesneOf(s).length<=1)return no('须至少保留一块亲领封地。');
  const r=R(s);r.vassals[site]=id;delete r.buildings[site];
  honor(s,id,40,'受封'+placeName(site));s.player.renown+=2;
  const msg='你把'+placeName(site)+'封给'+person(s,id).name+'，他成了你的封臣，每周缴纳贡金（好感 +40，威望 +2）。';
  record(s,msg,'council');
  return ok(msg);
}
export function revokeFief(s,site,record=()=>{}){
  const r=R(s),id=r.vassals[site];
  if(!id||holderOf(s,site)!==id)return no('这块封地不在你的封臣手里。');
  delete r.vassals[site];
  honor(s,id,-60,'被收回封地');s.player.renown=Math.max(0,s.player.renown-5);
  const msg='你收回了'+person(s,id).name+'手里的'+placeName(site)+'。他怀恨在心（好感 −60），诸侯议论你专断（威望 −5）。';
  record(s,msg,'council');
  return ok(msg);
}

export function demesneDay(s,sites,record){
  if(s.tutorial)return;
  const r=R(s),p=s.player,mine=demesneOf(s),limit=domainLimit(s);
  for(const [site,list] of Object.entries(r.buildings)){
    for(const [k,b] of Object.entries(list)){
      if(b.until&&b.until<=s.day){b.level=Math.min(3,b.level+1);b.until=0;record(s,placeName(site)+'的'+BUILDINGS[k].name+'落成（'+b.level+' 级）：'+textOf(k,b.level),'council');}
    }
  }
  for(const [site,id] of Object.entries(r.vassals))if(!alive(s,id)||!s.sites[site]||(s.sites[site].faction!==p.faction))delete r.vassals[site];
  let food=0,refill=0;
  for(const site of mine){
    const m=s.sites[site];if(!m)continue;
    const n=k=>level(s,site,k);
    food+=n('farms');m.stock+=n('farms');
    if(n('barracks'))refill+=n('barracks'),m.garrison=Math.min(m.garrison+n('barracks')+(hasLegacy(s,'law')?1:0),40+10*n('barracks'));
  }
  if(food)p.food+=food;
  if((s.day-1)%SEASON!==0)return;
  // Weekly reckoning: taxes from the lord's own counties, tribute from his vassals, and what the buildings yield.
  const tax=hasPerk(s,'taxman')?1.25:1,lines=[];
  const full=mine.slice(0,limit),over=mine.slice(limit);
  let silver=Math.round((full.length*5+over.length*2)*tax);
  let market=0,piety=0;
  for(const site of mine){
    market+=level(s,site,'market')*6;
    piety+=level(s,site,'chapel')*2;
  }
  market=Math.round(market*tax);silver+=market;
  const tribute=Math.round(vassalsOf(s).length*4*tax);silver+=tribute;
  if(silver){p.silver+=silver;lines.push('银币 +'+silver+'（亲领 '+mine.length+' 处'+(over.length?'，超出上限 '+over.length+' 处只收半税':'')+(market?'，市集 '+market:'')+(tribute?'，封臣贡金 '+tribute:'')+'）');}
  if(piety){const g=gainPiety(s,piety);lines.push('圣堂虔诚 +'+g);}
  const chapels=mine.reduce((n,site)=>n+level(s,site,'chapel'),0);
  if(chapels&&(s.day-1)%(SEASON*4)===0)changeFavor(s,CHURCH,chapels);
  if(over.length)r.stress=clamp(r.stress+over.length*3,0,400);
  if(lines.length)record(s,'领地周账：'+lines.join('；')+'。','trade');
}
export function demesneView(s){
  const r=R(s),mine=demesneOf(s);
  return {limit:domainLimit(s),
    fiefs:mine.map(site=>({site,name:placeName(site),buildings:Object.keys(BUILDINGS).map(k=>{
      const b=r.buildings[site]?.[k];
      return {key:k,...BUILDINGS[k],level:b?.level||0,building:b?.until>s.day?b.until-s.day:0,cost:buildCost(s,site,k),effect:b?.level?textOf(k,b.level):'',next:level(s,site,k)<3?textOf(k,level(s,site,k)+1):'',reason:buildBar(s,site,k)};
    })})),
    vassals:vassalsOf(s).map(v=>({...v,name:person(s,v.id).name,placeName:placeName(v.site)})),
    candidates:vassalCandidates(s).map(id=>({id,name:person(s,id).name}))};
}
