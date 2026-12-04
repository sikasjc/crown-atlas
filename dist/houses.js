// 家族之争 —— every realm is shared by several houses. One of them rules; the others hold fiefs and
// council seats, and press their claims against each other season by season. A strong house may
// wrest a fief from a weaker one, and in the duchy and the league it may unseat the ruling house itself.
import {HOUSES,REALMS,SEATS,PLACES,CHARACTERS,COUNCIL} from './nobles.js';
import {person,alive,adult,rulerOf,capitalOf,holderOf,officesOf,houseMembers,seasonOf} from './nobility.js';
import {changeFavor} from './diplomacy.js';

const CROWN='瓦伦家族',NORTH='灰杉家族',LEAGUE='潮汐商盟',BANNER='鸦旗领';
export const HOUSE_REALMS=[CROWN,NORTH,LEAGUE,'苍岭王国','琥珀王国'];
// Only the duchy and the league let a rival house take the rule itself; the crown is settled by the main story.
const CONTEST={[NORTH]:{verb:'逼宫',win:'在霜峭堡的长厅里接过了公爵的指环',keep:'公爵的指环没有易手'},
  [LEAGUE]:{verb:'改选',win:'在船主议会的改选里拿到了多数的票',keep:'船主议会的票数没有翻过来'}};
export const EMPIRE_SEATS=10,BACK_COST=30,BACK_RENOWN=20,FEUD_SEASONS=2;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
function roll(...parts){
  let h=2166136261;
  for(const ch of parts.join('|')){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}
  return ((h>>>0)%100000)/100000;
}

export function restoreHouses(s){
  const saved=plain(s.houses)?s.houses:{},book={season:seasonOf(s.day),influence:{},seats:{},feuds:{}};
  if(Number.isSafeInteger(saved.season)&&saved.season>=0&&saved.season<=book.season)book.season=saved.season;
  if(plain(saved.influence))for(const [key,n] of Object.entries(saved.influence))if(HOUSES[key]?.faction&&Number.isSafeInteger(n)&&n)book.influence[key]=clamp(n,-30,60);
  if(plain(saved.seats))for(const [site,id] of Object.entries(saved.seats))if(Object.hasOwn(SEATS,site)&&id!=='player'&&Object.hasOwn(CHARACTERS,id))book.seats[site]=id;
  if(plain(saved.feuds))for(const [f,q] of Object.entries(saved.feuds)){
    if(!HOUSE_REALMS.includes(f)||!plain(q)||!['fief','rule'].includes(q.kind)||!BRANCHES[q.a]?.has(f)||!BRANCHES[q.b]?.has(f)||q.a===q.b)continue;
    if(!Object.hasOwn(SEATS,q.site)||!Number.isSafeInteger(q.since)||!Number.isSafeInteger(q.ends)||q.ends<q.since)continue;
    book.feuds[f]={kind:q.kind,a:q.a,b:q.b,site:q.site,since:q.since,ends:q.ends,back:['a','b'].includes(q.back)?q.back:null};
  }
  s.houses=book;
  return book;
}
const H=s=>s.houses||restoreHouses(s);

// A house belongs to its home realm, and to every other realm where one of its members was born to a fief.
const BRANCHES={};
for(const [key,h] of Object.entries(HOUSES))if(h.faction)(BRANCHES[key]??=new Set()).add(h.faction);
for(const c of Object.values(CHARACTERS))if(c.house&&c.seat&&HOUSES[c.house]?.faction&&SEATS[c.seat])BRANCHES[c.house].add(SEATS[c.seat].faction);
export const branchesOf=key=>[...(BRANCHES[key]||[])];
export const housesOf=faction=>Object.keys(HOUSES).filter(key=>BRANCHES[key]?.has(faction));
// The living adults of a house who still serve its realm; the eldest landed one leads it.
function kin(s,key,f=HOUSES[key].faction){
  return houseMembers(s,key).filter(id=>alive(s,id)&&adult(s,id)&&(id==='player'?s.player.faction===f:person(s,id).faction===f&&!person(s,id).wanderer));
}
export function rulingHouse(s,faction){
  if(faction===CROWN||faction===BANNER)return 'valen';
  const ruler=rulerOf(s,faction),house=ruler&&ruler!=='player'?person(s,ruler).house:null;
  return house&&BRANCHES[house]?.has(faction)?house:REALMS[faction]?.house||null;
}
// Lands held by the ruler in person count for the ruling house.
export function seatHouse(s,site){
  const f=s.sites?.[site]?.faction,holder=holderOf(s,site);
  if(!holder||!f)return null;
  if(holder===rulerOf(s,f))return rulingHouse(s,f);
  return holder==='player'?null:person(s,holder).house||null;
}
export const houseFiefs=(s,key,f=HOUSES[key].faction)=>Object.keys(SEATS).filter(site=>s.sites?.[site]?.faction===f&&seatHouse(s,site)===key);
// Every fief of a house, whichever crown it answers to.
export const houseLands=(s,key)=>Object.keys(SEATS).filter(site=>seatHouse(s,site)===key);
export function headOf(s,key,f=HOUSES[key].faction){
  const ruler=f&&rulerOf(s,f),members=kin(s,key,f);
  if(ruler&&members.includes(ruler))return ruler;
  const lands=id=>Object.keys(SEATS).filter(site=>holderOf(s,site)===id).length;
  return members.sort((a,b)=>lands(b)-lands(a)||(person(s,a).born??9999)-(person(s,b).born??9999))[0]||null;
}
export function housePower(s,key,f=HOUSES[key]?.faction){
  if(!f)return {fiefs:0,offices:0,talent:0,ruling:0,influence:0,total:0};
  const members=kin(s,key,f),seats=Object.values(officesOf(s,f));
  const fiefs=houseFiefs(s,key,f).length,offices=seats.filter(id=>id&&members.includes(id)).length;
  const best=id=>Math.max(...['dip','mar','ste','int'].map(k=>person(s,id).skills?.[k]??0));
  const talent=Math.round(members.reduce((sum,id)=>sum+best(id),0)/4),ruling=rulingHouse(s,f)===key?12:0,influence=f===HOUSES[key].faction?H(s).influence[key]||0:0;
  return {fiefs,offices,talent,ruling,influence,total:Math.max(0,fiefs*10+offices*4+talent+ruling+influence)};
}

// —— What a seat of power is called ——
export function tierOf(s,faction){
  const base=REALMS[faction]?.tier||'';
  const held=Object.keys(SEATS).filter(site=>s.sites?.[site]?.faction===faction).length;
  return ['王国','公国'].includes(base)&&held>=EMPIRE_SEATS?'帝国':base;
}
const CAPITALS={帝国:['帝都','皇帝的朝廷所在，诸王国的贡使都往这里来'],王国:['王都','王廷与王座所在'],公国:['首府','公爵的宫廷所在'],共和国:['首邑','船主议会的议事厅所在'],
  神权领:['圣座','大院长的座堂所在'],自立领:['主城','鸦旗领主升旗理事的地方'],佣兵团:['大营','佣兵团扎营分饷的地方']};
const RANKED={公爵:['公爵府','公爵的本堡'],院长:['修院领','院长代管的教产'],伯爵:['郡治','伯爵领的治所'],男爵:['采邑','男爵的封地'],爵士:['采邑','骑士的封地'],庄主:['采邑','庄主的封地'],船主:['采邑','船主的港埠封地']};
export function seatStyle(s,site){
  const f=s.sites?.[site]?.faction;
  if(!f||!Object.hasOwn(SEATS,site))return null;
  if(capitalOf(s,f)===site){
    const [style,note]=CAPITALS[tierOf(s,f)]||['首府','领主的宫廷所在'];
    return {style,note:(REALMS[f]?.title||f)+'的'+style+' · '+note,capital:true};
  }
  const holder=holderOf(s,site);
  if(!holder||holder===rulerOf(s,f))return {style:'直辖领',note:(REALMS[f]?.title||f)+'的直辖领 · 由'+(REALMS[f]?.rulerTitle||'领主')+'派员代管',capital:false};
  if(holder==='player')return {style:'采邑',note:'你的封地',capital:false};
  const c=person(s,holder),[style,note]=RANKED[c.rank]||['采邑','封臣的封地'];
  return {style,note:(HOUSES[c.house]?.dynasty||'')+' · '+c.name+' · '+note,capital:false};
}
export const capitalName=(s,faction)=>(CAPITALS[tierOf(s,faction)]||['首府'])[0];

// —— The seasonal struggle ——
const nameOf=key=>HOUSES[key].dynasty;
const short=(s,id)=>person(s,id).name;
function shift(s,key,n){const h=H(s),v=clamp((h.influence[key]||0)+n,-30,60);if(v)h.influence[key]=v;else delete h.influence[key];}
function bond(s,id,n){const bonds=s.nobility?.bonds;if(bonds&&id&&id!=='player')bonds[id]=clamp((bonds[id]||0)+n,-100,100);}
function chance(s,q,f){
  const a=housePower(s,q.a,f).total,b=housePower(s,q.b,f).total;
  // The other houses grow wary of a claimant who already holds much land.
  const wary=q.kind==='fief'?houseFiefs(s,q.a,f).length*.08:0;
  return clamp(.5+(a-b)/60-wary-(q.kind==='rule'?.1:0)+(q.back==='a'?.2:q.back==='b'?-.2:0),.1,.9);
}
function standingFeud(s,f,q){
  if(s.sites?.[q.site]?.faction!==f||!headOf(s,q.a,f)||!headOf(s,q.b,f))return false;
  return q.kind==='rule'?rulingHouse(s,f)===q.b&&rulerOf(s,f)!=='player':seatHouse(s,q.site)===q.b&&holderOf(s,q.site)!=='player';
}
function settle(s,f,q,log){
  const h=H(s),won=roll('settle',f,q.since,q.a,q.site)<chance(s,q,f),a=headOf(s,q.a,f),b=headOf(s,q.b,f),place=PLACES[q.site];
  let text;
  if(q.kind==='rule'){
    const rule=CONTEST[f],title=REALMS[f].rulerTitle;
    if(won){
      s.nobility.rulers[f]=a;
      for(const seat of COUNCIL)if(officesOf(s,f)[seat.id]===a)(s.nobility.offices[f]??={})[seat.id]=null;
      shift(s,q.a,4);shift(s,q.b,-6);
      text=nameOf(q.a)+'的'+short(s,a)+rule.win+'，成为新任'+title+'；'+nameOf(q.b)+'的'+short(s,b)+'退出'+place+'的主座，'+nameOf(q.b)+'从此只是'+REALMS[f].title+'的一家封臣。';
    }else{
      shift(s,q.a,-5);shift(s,q.b,3);
      text=nameOf(q.a)+'的'+rule.verb+'落了空：'+rule.keep+'，'+short(s,b)+'仍是'+title+'。';
    }
  }else if(won){
    h.seats[q.site]=a;shift(s,q.a,3);shift(s,q.b,-2);
    text=nameOf(q.a)+'在'+place+'之争中胜出：'+short(s,a)+'入主'+place+'，'+nameOf(q.b)+'失去了这块封地。';
  }else{
    shift(s,q.a,-2);shift(s,q.b,2);
    text=nameOf(q.b)+'守住了'+place+'：'+nameOf(q.a)+'的'+short(s,a)+'空手而归。';
  }
  if(q.back){
    const mine=(q.back==='a')===won,friend=q.back==='a'?a:b;
    if(mine){s.player.renown+=2;bond(s,friend,8);if(f!==s.player.faction)changeFavor(s,f,q.kind==='rule'?4:2);text+='你押对了一边：威望 +2，'+short(s,friend)+'记下了这份情。';}
    else text+='你支持的一方输了，银子算是白花了。';
  }
  delete h.feuds[f];
  log('家族之争 · '+text);
}
function stir(s,f,log){
  const h=H(s),ruling=rulingHouse(s,f),ruler=rulerOf(s,f),capital=capitalOf(s,f);
  if(!capital||roll('stir',f,h.season)>=.5)return;
  const rivals=housesOf(f).filter(key=>key!==ruling&&headOf(s,key,f)&&headOf(s,key,f)!=='player'&&headOf(s,key,f)!==ruler);
  if(!rivals.length)return;
  const power=Object.fromEntries(housesOf(f).map(key=>[key,housePower(s,key,f)]));
  const strongest=[...rivals].sort((a,b)=>power[b].total-power[a].total)[0];
  if(CONTEST[f]&&ruler&&ruler!=='player'&&headOf(s,ruling,f)&&power[strongest].total>=power[ruling].total*.8&&roll('bid',f,h.season)<.5){
    h.feuds[f]={kind:'rule',a:strongest,b:ruling,site:capital,since:h.season,ends:h.season+FEUD_SEASONS,back:null};
    log('家族之争 · '+nameOf(strongest)+'的'+short(s,headOf(s,strongest,f))+'公开'+CONTEST[f].verb+'，要从'+nameOf(ruling)+'手里夺走'+REALMS[f].rulerTitle+'之位。两季之内必见分晓。');
    return;
  }
  const hungry=[...rivals].sort((a,b)=>(power[b].total-power[b].fiefs*12+roll('hunger',b,h.season)*8)-(power[a].total-power[a].fiefs*12+roll('hunger',a,h.season)*8))[0];
  const targets=Object.keys(SEATS).filter(site=>{
    const owner=s.sites?.[site]?.faction===f&&site!==capital?seatHouse(s,site):null;
    return owner&&power[owner]&&owner!==hungry&&owner!==ruling&&holderOf(s,site)!=='player'&&headOf(s,owner,f);
  }).sort((a,b)=>power[seatHouse(s,a)].total-power[seatHouse(s,b)].total);
  if(!targets.length)return;
  const site=targets[0],owner=seatHouse(s,site);
  h.feuds[f]={kind:'fief',a:hungry,b:owner,site,since:h.season,ends:h.season+FEUD_SEASONS,back:null};
  log('家族之争 · '+nameOf(hungry)+'向'+nameOf(owner)+'提出了对'+PLACES[site]+'的权利主张，双方各自召集亲族与门客。两季之内必见分晓。');
}
// A seat won by a house passes to its next head when the winner dies, and lapses when the house leaves the realm.
function upkeep(s){
  const h=H(s);
  for(const [site,id] of Object.entries(h.seats)){
    const f=SEATS[site].faction,c=CHARACTERS[id];
    if(s.sites?.[site]?.faction!==f||!BRANCHES[c.house]?.has(f)){delete h.seats[site];continue;}
    if(alive(s,id))continue;
    const next=headOf(s,c.house,f);
    if(next&&next!=='player'&&next!==rulerOf(s,f))h.seats[site]=next;else delete h.seats[site];
  }
}
export function housesDay(s,record){
  const h=H(s),season=seasonOf(s.day);
  if(s.tutorial){h.season=season;return;}
  upkeep(s);
  if(season<=h.season)return;
  h.season=season;
  const log=text=>record(s,text,'council');
  for(const f of HOUSE_REALMS){
    const q=h.feuds[f];
    if(!q)stir(s,f,log);
    else if(!standingFeud(s,f,q))delete h.feuds[f];
    else if(season>=q.ends)settle(s,f,q,log);
  }
}

// —— What the ledger shows, and the lord's own hand in it ——
export function feudView(s,faction){
  const q=H(s).feuds[faction];
  if(!q||!standingFeud(s,faction,q))return null;
  const a=headOf(s,q.a,faction),b=headOf(s,q.b,faction),odds=Math.round(chance(s,q,faction)*100),left=Math.max(0,(q.ends)*7+1-s.day);
  const p=s.player,reason=q.back?'你已经表过态':p.renown<BACK_RENOWN?'须 '+BACK_RENOWN+' 威望，说话才有人听（当前 '+p.renown+'）':p.silver<BACK_COST?'尚缺 '+(BACK_COST-p.silver)+' 银币（需 '+BACK_COST+' 银币）':'';
  const title=q.kind==='rule'?REALMS[faction].rulerTitle+'之位':PLACES[q.site];
  return {faction,kind:q.kind,site:q.site,title,a:{key:q.a,name:nameOf(q.a),head:a},b:{key:q.b,name:nameOf(q.b),head:b},odds,left,back:q.back,reason,
    text:q.kind==='rule'?nameOf(q.a)+'正在'+CONTEST[faction].verb+'，要取代'+nameOf(q.b)+'执掌'+REALMS[faction].title+'。':nameOf(q.a)+'主张对'+PLACES[q.site]+'的权利，'+nameOf(q.b)+'不肯让出。'};
}
export function houseBoard(s,faction){
  const ruling=rulingHouse(s,faction);
  const houses=housesOf(faction).map(key=>({key,name:nameOf(key),head:headOf(s,key,faction),ruling:key===ruling,fiefs:houseFiefs(s,key,faction),power:housePower(s,key,faction),guest:HOUSES[key].faction!==faction}))
    .sort((a,b)=>b.ruling-a.ruling||b.power.total-a.power.total);
  return {faction,ruling,houses,top:Math.max(1,...houses.map(h=>h.power.total)),feud:feudView(s,faction)};
}
export function standingOf(s,key,f=HOUSES[key]?.faction){
  if(!f||!HOUSE_REALMS.includes(f))return null;
  const board=houseBoard(s,f),entry=board.houses.find(h=>h.key===key);
  return entry?{...entry,place:board.houses.findIndex(h=>h.key===key)+1,count:board.houses.length,top:board.top,faction:f}:null;
}
export function backFeud(s,faction,side,record){
  const q=H(s).feuds[faction],view=feudView(s,faction);
  if(s.tutorial||!q||!view||!['a','b'].includes(side))return {ok:false,message:'眼下没有可以插手的家族之争。'};
  if(view.reason)return {ok:false,message:view.reason+'。'};
  const mine=view[side],other=view[side==='a'?'b':'a'];
  s.player.silver-=BACK_COST;q.back=side;
  bond(s,mine.head,12);bond(s,other.head,-10);
  const message='你出 '+BACK_COST+' 银币，在'+view.title+'之争中公开支持'+mine.name+'。'+short(s,mine.head)+'交情 +12，'+short(s,other.head)+'交情 -10。';
  record(s,message,'council');
  return {ok:true,message};
}

// One line of the political map's legend for each power that still holds land.
export function realmLegend(s){
  const held={},posts={};
  for(const site of Object.keys(SEATS)){const f=s.sites?.[site]?.faction;if(f)(held[f]??=[]).push(site);}
  for(const o of Object.values(s.outposts||{}))if(o.built)posts[o.faction]=(posts[o.faction]||0)+1;
  return Object.keys(held).sort((a,b)=>held[b].length-held[a].length).map(f=>{
    const capital=capitalOf(s,f),house=REALMS[f]?.house!==undefined?rulingHouse(s,f):null,ruler=rulerOf(s,f);
    return {faction:f,title:f===CROWN&&tierOf(s,f)==='帝国'?'鸦境帝国':REALMS[f]?.title||f,tier:tierOf(s,f),house:house&&HOUSES[house]?HOUSES[house].dynasty:'',
      ruler:ruler?person(s,ruler).name:'',capital,capitalName:capital?PLACES[capital]:'',style:capitalName(s,f),seats:held[f].length,posts:posts[f]||0,mine:f===s.player.faction};
  });
}
