// 头衔与法理 —— the realm as its charters draw it: every holding is a county, counties make duchies,
// duchies make kingdoms. Who holds a title by right and who holds the land in fact are two questions,
// and most quarrels between crowns begin where the answers differ.
import {SEATS,PLACES,REALMS,HOUSES,CHARACTERS} from './nobles.js';
import {person,alive,rulerOf,holderOf,fiefsOf,officesOf,lineOf,seasonOf,councilHolder} from './nobility.js';
import {changeFavor,standing} from './diplomacy.js';

const CROWN='瓦伦家族',NORTH='灰杉家族',LEAGUE='潮汐商盟',CHURCH='晨钟教团',WEST='苍岭王国',SOUTH='琥珀王国',BANNER='鸦旗领';
export const KINGDOMS={
  raven:{name:'鸦境王国',style:'鸦境国王',duchies:['ravencrown','north','frostsea','tide','dawn'],story:true,
    note:'先王死后王位空悬。北境公爵、商盟总督与大院长在法理上都是这顶王冠的封臣，如今各行其是。'},
  cangling:{name:'苍岭王国',style:'苍岭国王',duchies:['eyrie','highmoor'],realm:WEST,
    note:'界岭以西的山地王国。王室直领鹰巢公爵领，高沼公爵领的法理一直伸到蜜谷。'},
  amber:{name:'琥珀王国',style:'琥珀国王',duchies:['amber','goldthorn'],realm:SOUTH,
    note:'琥珀海峡以南的王国。长支为王，次支为金棘公爵；蜜谷在事实上归它，在法理上不归它。'}
};
export const DUCHIES={
  ravencrown:{color:'#8b3d46',name:'鸦冠公爵领',style:'鸦冠公爵',kingdom:'raven',counties:['ravenhold','ashford','goldfield','westmead','whitesail'],realm:CROWN},
  north:{color:'#49677b',name:'北境公爵领',style:'北境公爵',kingdom:'raven',counties:['frostwatch','westgate','ironvale'],realm:NORTH},
  frostsea:{color:'#5f8f96',name:'霜海公爵领',style:'霜海公爵',kingdom:'raven',counties:['northhaven','cedarfall','icebay'],holder:null},
  tide:{color:'#36766d',name:'潮汐公爵领',style:'潮汐公爵',kingdom:'raven',counties:['saltport','reedmoor','southbay','saltpans'],realm:LEAGUE},
  dawn:{color:'#b08a3a',name:'晨钟教区',style:'晨钟教区主教',kingdom:'raven',counties:['dawnabbey','vinehill'],realm:CHURCH},
  eyrie:{color:'#3d86a0',name:'鹰巢公爵领',style:'鹰巢公爵',kingdom:'cangling',counties:['eyrie','stonewell','thornpass','pinehold','manefold','staghaven','pinehaven'],realm:WEST},
  highmoor:{color:'#6a5a7c',name:'高沼公爵领',style:'高沼公爵',kingdom:'cangling',counties:['highmoor','larkfield','millbrook','honeyvale','stonecrown'],holder:'aldric'},
  amber:{color:'#a9552f',name:'琥珀公爵领',style:'琥珀公爵',kingdom:'amber',counties:['amberhall','oliveford','sunmarch','mistmere','goldsail','pearlhaven'],realm:SOUTH},
  goldthorn:{color:'#c08a2e',name:'金棘公爵领',style:'金棘公爵',kingdom:'amber',counties:['thornwick','lampabbey','reedmere','twinmoon'],holder:'dragan'}
};
export const DUCHY_OF={};
for(const [key,d] of Object.entries(DUCHIES))for(const site of d.counties)DUCHY_OF[site]=key;
export const countyName=site=>PLACES[site]+'伯爵领';
export const CREATE_COST=120,USURP_COST=180,CROWN_COST=400,FORGE_COST=60,DUCHY_RENOWN=30,USURP_RENOWN=40,CROWN_RENOWN=60,FORGE_RENOWN=15;
export const DUCHY_MEN=6,KINGDOM_MEN=12,TRIBUTE=3,CLAIM_RELIEF=25;
// Only the two younger crowns go to war with each other over a charter; the Marches settle theirs through the main story.
const BORDER=[WEST,SOUTH],WAR_SEASONS=3,TRUCE_SEASONS=16,PRESS=.18;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const known=id=>id==='player'||Object.hasOwn(CHARACTERS,id);
function roll(...parts){
  let h=2166136261;
  for(const ch of parts.join('|')){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}
  return ((h>>>0)%100000)/100000;
}

export function restoreTitles(s){
  const saved=plain(s.titles)?s.titles:{},season=seasonOf(s.day);
  const book={season,week:Math.floor((s.day-1)/7),duchy:{},kingdom:{},claims:{},seats:{},wars:{},truce:{},forged:-1};
  if(Number.isSafeInteger(saved.season)&&saved.season>=0&&saved.season<=season)book.season=saved.season;
  if(Number.isSafeInteger(saved.week)&&saved.week>=0&&saved.week<=book.week)book.week=saved.week;
  if(Number.isSafeInteger(saved.forged)&&saved.forged<=season)book.forged=saved.forged;
  for(const [kind,table] of [['duchy',DUCHIES],['kingdom',KINGDOMS]])
    if(plain(saved[kind]))for(const [key,v] of Object.entries(saved[kind]))
      if(Object.hasOwn(table,key)&&(v===null||(plain(v)&&known(v.id))))book[kind][key]=v===null?null:{id:v.id};
  if(plain(saved.claims))for(const site of Object.keys(saved.claims))if(Object.hasOwn(SEATS,site)&&saved.claims[site])book.claims[site]=true;
  if(plain(saved.seats))for(const [site,id] of Object.entries(saved.seats))if(Object.hasOwn(SEATS,site)&&id!=='player'&&Object.hasOwn(CHARACTERS,id))book.seats[site]=id;
  if(plain(saved.truce))for(const [site,n] of Object.entries(saved.truce))if(Object.hasOwn(SEATS,site)&&Number.isSafeInteger(n))book.truce[site]=n;
  if(plain(saved.wars))for(const [site,w] of Object.entries(saved.wars)){
    if(!Object.hasOwn(SEATS,site)||!plain(w)||!BORDER.includes(w.a)||!BORDER.includes(w.b)||w.a===w.b)continue;
    if(!Number.isSafeInteger(w.since)||!Number.isSafeInteger(w.ends)||w.ends<w.since)continue;
    book.wars[site]={a:w.a,b:w.b,why:w.why==='lost'?'lost':'dejure',lord:Object.hasOwn(CHARACTERS,w.lord)?w.lord:null,since:w.since,ends:w.ends};
  }
  s.titles=book;
  return book;
}
const T=s=>s.titles&&s.titles.duchy?s.titles:restoreTitles(s);

// —— Who holds what ——
// A title held in person passes down its holder's line; one with no heir left falls vacant.
function inherit(s,id){
  if(id==='player')return 'player';
  for(let i=0;i<4&&id&&!alive(s,id);i++)id=lineOf(s,id).find(k=>CHARACTERS[k]&&!CHARACTERS[k].wanderer)||null;
  return id&&alive(s,id)?id:null;
}
export function titleHolder(s,key){
  const t=T(s);
  if(Object.hasOwn(KINGDOMS,key)){
    const k=KINGDOMS[key];
    if(Object.hasOwn(t.kingdom,key))return t.kingdom[key]?inherit(s,t.kingdom[key].id):null;
    if(k.story)return s.won?'player':null;
    return rulerOf(s,k.realm);
  }
  const d=DUCHIES[key];
  if(!d)return null;
  if(Object.hasOwn(t.duchy,key))return t.duchy[key]?inherit(s,t.duchy[key].id):null;
  if(d.realm)return rulerOf(s,d.realm);
  return d.holder?inherit(s,d.holder):null;
}
export const duchiesOf=(s,id)=>Object.keys(DUCHIES).filter(key=>titleHolder(s,key)===id);
export const kingdomsOf=(s,id)=>Object.keys(KINGDOMS).filter(key=>titleHolder(s,key)===id);
// The crown a person answers to in fact: where their land lies, or failing that the court they serve.
export function realmFor(s,id){
  if(id==='player')return s.player.faction||null;
  const lands=fiefsOf(s,id);
  if(lands.length)return s.sites[lands[0]].faction;
  return person(s,id)?.faction||null;
}
export function liegeOf(s,id){
  const f=realmFor(s,id);
  if(!f||(id!=='player'&&!alive(s,id)))return null;
  const ruler=rulerOf(s,f);
  if(!ruler||ruler===id)return null;
  if(duchiesOf(s,id).length)return ruler;
  const lands=fiefsOf(s,id);
  if(lands.length){
    const duke=titleHolder(s,DUCHY_OF[lands[0]]);
    if(duke&&duke!==id&&duke!==ruler&&realmFor(s,duke)===f)return duke;
  }
  return ruler;
}
function landed(s){
  const out=new Set();
  for(const site of Object.keys(SEATS)){const h=holderOf(s,site);if(h)out.add(h);}
  for(const key of Object.keys(DUCHIES)){const h=titleHolder(s,key);if(h)out.add(h);}
  return [...out];
}
export const vassalsOf=(s,id)=>landed(s).filter(k=>k!==id&&liegeOf(s,k)===id);
export function rankOf(s,id){
  if(id!=='player'&&!alive(s,id))return null;
  if(kingdomsOf(s,id).length)return 'king';
  const f=Object.keys(REALMS).find(k=>rulerOf(s,k)===id);
  if(f&&['王国','帝国'].includes(REALMS[f].tier))return 'king';
  if(duchiesOf(s,id).length||(f&&f!==BANNER&&REALMS[f].tier!=='佣兵团'))return 'duke';
  return fiefsOf(s,id).length?'count':null;
}
export const RANK_NAMES={king:'国王',duke:'公爵',count:'伯爵'};
// Every title a person holds, highest first.
export function titlesOf(s,id){
  const out=[];
  for(const key of kingdomsOf(s,id))out.push({kind:'kingdom',key,name:KINGDOMS[key].name,style:KINGDOMS[key].style});
  for(const key of duchiesOf(s,id))out.push({kind:'duchy',key,name:DUCHIES[key].name,style:DUCHIES[key].style});
  for(const site of fiefsOf(s,id))out.push({kind:'county',key:site,name:countyName(site),style:PLACES[site]+'伯爵'});
  return out;
}
const nameOf=(s,id)=>id==='player'?'你':person(s,id)?.name||'';

// —— De jure ——
export function dejure(s,site){
  const dk=DUCHY_OF[site];
  if(!dk)return null;
  const d=DUCHIES[dk],k=KINGDOMS[d.kingdom],duke=titleHolder(s,dk),king=titleHolder(s,d.kingdom),now=s.sites?.[site]?.faction||null;
  // The charter is broken when the duke by right serves a different crown from the one that holds the county.
  const rightful=duke?realmFor(s,duke):null,disputed=!!duke&&!!now&&rightful!==now;
  return {duchy:dk,duchyName:d.name,kingdom:d.kingdom,kingdomName:k.name,duke,king,faction:now,disputed,rightful:disputed?rightful:null,
    line:k.name+' · '+d.name+(disputed?' · 法理归'+nameOf(s,duke)+(duke==='player'?'':'（'+(REALMS[rightful]?.title||rightful)+'）'):'')};
}
// Why the lord may take a county with a clean name; empty when he has no right to it.
export function claimOn(s,site){
  const dk=DUCHY_OF[site];
  if(!dk||s.tutorial)return '';
  if(titleHolder(s,dk)==='player')return '身为'+DUCHIES[dk].style+'，'+PLACES[site]+'在你的法理之内';
  if(titleHolder(s,DUCHIES[dk].kingdom)==='player')return '身为'+KINGDOMS[DUCHIES[dk].kingdom].style+'，'+PLACES[site]+'是王国的法理领土';
  return T(s).claims[site]?'你握有一份'+PLACES[site]+'的权利文书':'';
}
// Called when the lord takes a county by force: a rightful claim softens the grievance.
export function justCause(s,site,former){
  const reason=claimOn(s,site);
  if(!reason||!former)return '';
  changeFavor(s,former,CLAIM_RELIEF);
  delete T(s).claims[site];
  return ' 你师出有名（'+reason+'），'+former+'的怨气消了一些：好感回升至 '+standing(s,former)+'。';
}
function mine(s,site){
  const h=holderOf(s,site);
  if(h==='player')return true;
  for(let k=h,i=0;k&&i<4;i++){k=liegeOf(s,k);if(k==='player')return true;}
  return false;
}
const need=n=>Math.floor(n/2)+1;
function bar(s,cost,renown,word){
  const p=s.player;
  return p.renown<renown?'须 '+renown+' 威望，'+word+'（当前 '+p.renown+'）':p.silver<cost?'尚缺 '+(cost-p.silver)+' 银币（需 '+cost+' 银币）':'';
}
export function duchyOffer(s,key){
  const d=DUCHIES[key],holder=titleHolder(s,key),held=d.counties.filter(site=>mine(s,site)).length,want=need(d.counties.length);
  if(holder==='player')return {kind:'held',held,want,cost:0,reason:'你已持有这个头衔'};
  const kind=holder?'usurp':'create',cost=kind==='usurp'?USURP_COST:CREATE_COST,renown=kind==='usurp'?USURP_RENOWN:DUCHY_RENOWN;
  let reason='';
  if(s.tutorial)reason='修业期间不议头衔';
  else if(holder&&liegeOf(s,'player')===holder)reason='不能篡夺自己封君的头衔';
  else if(held<want)reason='须实际控制其中 '+want+' 处伯爵领（当前 '+held+' / '+d.counties.length+'）';
  else reason=bar(s,cost,renown,kind==='usurp'?'诸侯才认这次易主':'才配得上一顶公爵冠');
  return {kind,held,want,cost,renown,reason};
}
export function kingdomOffer(s,key){
  const k=KINGDOMS[key],holder=titleHolder(s,key),all=k.duchies.flatMap(d=>DUCHIES[d].counties),held=all.filter(site=>mine(s,site)).length,want=need(all.length);
  if(holder==='player')return {kind:'held',held,want,cost:0,reason:'你已持有这顶王冠'};
  const kind=holder?'usurp':'create';
  let reason='';
  if(s.tutorial)reason='修业期间不议头衔';
  else if(k.story)reason='鸦境的王冠只在王都的加冕礼上授予（完成主线）';
  else if(holder&&liegeOf(s,'player')===holder)reason='不能篡夺自己封君的王冠';
  else if(!k.duchies.some(d=>titleHolder(s,d)==='player'))reason='须先持有其下至少一个公爵头衔';
  else if(held<want)reason='须实际控制其中 '+want+' 处伯爵领（当前 '+held+' / '+all.length+'）';
  else reason=bar(s,CROWN_COST,CROWN_RENOWN,'才压得住一顶王冠');
  return {kind,held,want,cost:CROWN_COST,renown:CROWN_RENOWN,reason};
}
function slight(s,id,n){const bonds=s.nobility?.bonds;if(bonds&&id&&id!=='player')bonds[id]=clamp((bonds[id]||0)+n,-100,100);}
export function takeDuchy(s,key,record=()=>{}){
  if(!Object.hasOwn(DUCHIES,key))return {ok:false,message:'没有这个头衔。'};
  const d=DUCHIES[key],offer=duchyOffer(s,key),former=titleHolder(s,key);
  if(offer.reason)return {ok:false,message:offer.reason+'。'};
  s.player.silver-=offer.cost;s.player.renown+=offer.kind==='usurp'?8:6;
  let message;
  if(former){
    const f=realmFor(s,former);
    slight(s,former,-30);
    if(f&&f!==s.player.faction)changeFavor(s,f,-15);
    message='你在 '+d.counties.length+' 处伯爵领中握有 '+offer.held+' 处，出 '+offer.cost+' 银币请人重写了谱牒：'+d.style+'的头衔由'+nameOf(s,former)+'转到你的名下。威望 +8，'+nameOf(s,former)+'交情 −30'+(f&&f!==s.player.faction?'，'+f+'好感 −15':'')+'。';
  }else message='你出 '+offer.cost+' 银币备下冠冕与文书，在'+PLACES[d.counties[0]]+'受封为'+d.style+'。威望 +6，队伍上限 +'+DUCHY_MEN+'，'+d.name+'内尚不属于你的伯爵领从此是你的法理宣称。';
  T(s).duchy[key]={id:'player'};
  record(s,'头衔 · '+message,'council');
  return {ok:true,message};
}
export function takeKingdom(s,key,record=()=>{}){
  if(!Object.hasOwn(KINGDOMS,key))return {ok:false,message:'没有这顶王冠。'};
  const k=KINGDOMS[key],offer=kingdomOffer(s,key),former=titleHolder(s,key);
  if(offer.reason)return {ok:false,message:offer.reason+'。'};
  s.player.silver-=offer.cost;s.player.renown+=15;
  let message='你出 '+offer.cost+' 银币，在 '+offer.held+' 处伯爵领的见证下加冕为'+k.style+'。威望 +15，队伍上限 +'+KINGDOM_MEN+'。';
  if(former){
    const f=realmFor(s,former);
    slight(s,former,-50);
    if(f&&f!==s.player.faction){changeFavor(s,f,-40);delete s.relations?.[f];}
    message+=nameOf(s,former)+'失去了王冠，从此与你势不两立。';
  }
  T(s).kingdom[key]={id:'player'};
  record(s,'头衔 · '+message,'council');
  return {ok:true,message};
}
export function forgeOffer(s,site){
  const t=T(s),p=s.player,cost=FORGE_COST-(councilHolder(s,'chancellor')?15:0),season=seasonOf(s.day);
  let reason='';
  if(s.tutorial)reason='修业期间不议头衔';
  else if(mine(s,site)||s.sites[site].faction===p.faction)reason='这处伯爵领已在你的阵营之内';
  else if(claimOn(s,site))reason='你对此地已有宣称';
  else if(t.forged===season)reason='本周已请人拟过一份文书，下周再来';
  else reason=bar(s,cost,FORGE_RENOWN,'抄写员才肯替你落笔');
  return {cost,reason};
}
export function forgeClaim(s,site,record=()=>{}){
  if(!Object.hasOwn(SEATS,site)||!s.sites?.[site])return {ok:false,message:'没有这处伯爵领。'};
  const offer=forgeOffer(s,site);
  if(offer.reason)return {ok:false,message:offer.reason+'。'};
  s.player.silver-=offer.cost;T(s).claims[site]=true;T(s).forged=seasonOf(s.day);
  const message='你出 '+offer.cost+' 银币，请人从旧谱牒里“找出”了一份'+countyName(site)+'的权利文书。凭它出兵，'+s.sites[site].faction+'的怨气会少 '+CLAIM_RELIEF+' 点。';
  record(s,'头衔 · '+message,'council');
  return {ok:true,message};
}
export function titleMen(s){
  const t=s.titles;
  if(!t||!t.duchy)return 0;
  const count=book=>Object.values(book||{}).filter(v=>v?.id==='player').length;
  return count(t.duchy)*DUCHY_MEN+count(t.kingdom)*KINGDOM_MEN;
}
export function tributeOf(s){
  const rows=vassalsOf(s,'player').filter(k=>k!=='player').map(k=>({id:k,fiefs:fiefsOf(s,k).length})).filter(v=>v.fiefs);
  return {rows,total:rows.reduce((sum,v)=>sum+v.fiefs*TRIBUTE,0)};
}

// —— Wars over a charter between the two younger crowns ——
function rights(s,site){
  const now=s.sites[site].faction,out=[],duke=titleHolder(s,DUCHY_OF[site]);
  const f=duke&&duke!=='player'?realmFor(s,duke):null;
  if(f&&f!==now)out.push({faction:f,why:'dejure',lord:duke});
  const old=SEATS[site].faction;
  if(old!==now&&!out.some(c=>c.faction===old)){
    const lord=SEATS[site].holder&&alive(s,SEATS[site].holder)?SEATS[site].holder:rulerOf(s,old);
    out.push({faction:old,why:'lost',lord:lord==='player'?null:lord});
  }
  return out;
}
function might(s,f,site,defending,season){
  let men=0;
  for(const k of Object.keys(SEATS))if(s.sites[k]?.faction===f)men+=s.sites[k].garrison||0;
  const marshal=officesOf(s,f).marshal,skill=marshal&&alive(s,marshal)?person(s,marshal).skills?.mar||0:4;
  return men/10+skill*2+roll('might',f,site,season)*30+(defending?(s.sites[site].garrison||0)/20:9);
}
function settleWar(s,site,w,log){
  const t=T(s),m=s.sites[site],season=seasonOf(s.day),place=PLACES[site];
  delete t.wars[site];t.truce[site]=season+TRUCE_SEASONS;
  if(m.faction!==w.b||!rulerOf(s,w.a)||[w.a,w.b].includes(s.player.faction))return;
  const a=might(s,w.a,site,false,w.since),b=might(s,w.b,site,true,w.since);
  const A=REALMS[w.a].title,B=REALMS[w.b].title;
  if(a>b){
    m.faction=w.a;m.garrison=Math.max(12,Math.round((m.garrison||0)*.5));m.lastOccupiedDay=s.day;
    delete m.guardRoster;delete m.counterclaim;
    const lord=w.lord&&alive(s,w.lord)&&realmFor(s,w.lord)===w.a?w.lord:null;
    if(lord&&SEATS[site].faction!==w.a)t.seats[site]=lord;else delete t.seats[site];
    log('法理之战 · '+A+'的军队攻下了'+place+'。'+(w.why==='dejure'?'谱牒上的线终于和地上的旗对上了':B+'夺去的土地物归原主')+'，'+place+'转归'+A+(lord?'，由'+person(s,lord).name+'领有':'')+'。');
  }else{
    for(const k of Object.keys(SEATS))if(s.sites[k]?.faction===w.a)s.sites[k].garrison=Math.max(8,Math.round((s.sites[k].garrison||0)*.92));
    log('法理之战 · '+A+'在'+place+'城下无功而返，'+B+'守住了这处伯爵领。两国约定数年之内不再为此动兵。');
  }
}
function stirWars(s,season,log){
  const t=T(s);
  if(Object.keys(t.wars).length)return;
  for(const site of Object.keys(SEATS)){
    const now=s.sites[site]?.faction;
    if(!BORDER.includes(now)||now===s.player.faction||(t.truce[site]||0)>season||holderOf(s,site)==='player')continue;
    const c=rights(s,site).find(r=>BORDER.includes(r.faction)&&r.faction!==s.player.faction&&rulerOf(s,r.faction));
    if(!c||roll('press',site,season)>=PRESS)continue;
    t.wars[site]={a:c.faction,b:now,why:c.why,lord:c.lord||null,since:season,ends:season+WAR_SEASONS};
    const who=c.lord?person(s,c.lord).name:REALMS[c.faction].rulerTitle;
    log('法理之战 · '+who+(c.why==='dejure'?'以'+DUCHIES[DUCHY_OF[site]].name+'的法理为名':'以收复失地为名')+'，向'+REALMS[now].title+'索要'+PLACES[site]+'。'+REALMS[c.faction].title+'的军队正在边境集结，三周之内必见分晓。');
    return;
  }
}
export function titlesDay(s,record){
  const t=T(s),season=seasonOf(s.day),week=Math.floor((s.day-1)/7);
  if(s.tutorial){t.season=season;t.week=week;return;}
  for(const [site,id] of Object.entries(t.seats))if(!alive(s,id)||s.sites[site]?.faction===SEATS[site].faction||realmFor(s,id)!==s.sites[site]?.faction)delete t.seats[site];
  if(week>t.week){
    t.week=week;
    const due=tributeOf(s);
    if(due.total){s.player.silver+=due.total;record(s,'封臣贡赋 · '+due.rows.length+' 位封臣解来本周贡金：银币 +'+due.total+'。','trade');}
  }
  if(season<=t.season)return;
  t.season=season;
  const log=text=>record(s,text,'council');
  for(const [site,w] of Object.entries(t.wars))if(season>=w.ends)settleWar(s,site,w,log);
  stirWars(s,season,log);
}

// —— What the ledger shows ——
export function titlesView(s){
  const t=T(s),p=s.player;
  const who=id=>id?{id,name:id==='player'?'你':person(s,id).name,house:id==='player'?'valen':person(s,id).house||null}:null;
  const kingdoms=Object.entries(KINGDOMS).map(([key,k])=>{
    const duchies=k.duchies.map(dk=>{
      const d=DUCHIES[dk],counties=d.counties.map(site=>{
        const law=dejure(s,site),holder=holderOf(s,site),forge=forgeOffer(s,site);
        return {site,name:countyName(site),place:PLACES[site],holder:who(holder),faction:s.sites[site].faction,mine:mine(s,site),disputed:law.disputed,
          claim:mine(s,site)?'':claimOn(s,site),forge,war:t.wars[site]||null};
      });
      return {key:dk,name:d.name,style:d.style,holder:who(titleHolder(s,dk)),counties,offer:duchyOffer(s,dk)};
    });
    return {key,name:k.name,style:k.style,note:k.note,holder:who(titleHolder(s,key)),duchies,offer:kingdomOffer(s,key)};
  });
  const liege=liegeOf(s,'player'),due=tributeOf(s),rank=rankOf(s,'player');
  return {kingdoms,me:{rank,rankName:rank?RANK_NAMES[rank]:'',titles:titlesOf(s,'player'),liege:who(liege),vassals:due.rows.map(v=>({...who(v.id),fiefs:v.fiefs})),
    tribute:due.total,men:titleMen(s),silver:p.silver,renown:p.renown},
    wars:Object.entries(t.wars).map(([site,w])=>({site,place:PLACES[site],a:REALMS[w.a].title,b:REALMS[w.b].title,why:w.why,left:Math.max(0,w.ends*7+1-s.day)}))};
}
// One person's place in the feudal ladder, for the character page.
export function standingIn(s,id){
  if(id!=='player'&&!alive(s,id))return null;
  const liege=liegeOf(s,id),vassals=vassalsOf(s,id),rank=rankOf(s,id);
  return {rank,rankName:rank?RANK_NAMES[rank]:'',titles:titlesOf(s,id),liege,vassals};
}
// The de jure map's legend: each crown, then its duchies with their holders and how many counties lie in other hands.
export function dejureLegend(s){
  return Object.entries(KINGDOMS).map(([key,k])=>({key,name:k.name,holder:nameOf(s,titleHolder(s,key))||'王位空悬',duchies:k.duchies.map(dk=>{
    const d=DUCHIES[dk],duke=titleHolder(s,dk);
    return {key:dk,name:d.name,color:d.color,holder:duke?nameOf(s,duke):'空缺',site:d.counties[0],counties:d.counties.length,disputed:d.counties.filter(site=>dejure(s,site).disputed).length,mine:duke==='player'};
  })}));
}
