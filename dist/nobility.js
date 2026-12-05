// Rules for the peers of the Raven Marches: kinship, opinion, councils, marriage, births, deaths and succession.
// Everything that changes during play lives in state.nobility. A damaged entry is dropped rather than refusing the save.
import {charmOf} from './gear-data.js';
import {CHARACTERS,HOUSES,REALMS,REALM_ORDER,COUNCIL,TRAITS,SKILLS,CANDIDATES,CHILD_NAMES,SEATS,PLACES} from './nobles.js';
import {standing,changeFavor,makeAlliance} from './diplomacy.js';
import {audienceBar} from './renown.js';
import {roll as fate,hasPerk,hasLegacy,giftFactor,chancelloryFactor,YEAR as Y_DAYS} from './realm-state.js';

export const BASE_YEAR=1124,YEAR_DAYS=28,SEASON_DAYS=7,ADULT_AGE=16;
const CROWN='瓦伦家族',NORTH='灰杉家族',LEAGUE='潮汐商盟',CHURCH='晨钟教团',BANNER='鸦旗领';
const DIPLOMATIC=[CROWN,NORTH,LEAGUE,CHURCH,'苍岭王国','琥珀王国'];
export const COURT_LIMIT=6,FRIEND_LIMIT=3,GIFT_COST=25,RULER_GIFT_COST=40,INVITE_COST=20,BRIDE_PRICE=60;
export const yearOf=day=>BASE_YEAR+Math.floor((day-1)/YEAR_DAYS);
export const seasonOf=day=>Math.floor((day-1)/SEASON_DAYS);
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const skillNames=Object.fromEntries(SKILLS);
const seatById=Object.fromEntries(COUNCIL.map(seat=>[seat.id,seat]));
const PATRICIANS=['tide','silveranchor','saltshore'];

// A stable hash keeps births, deaths and table talk the same after a save is reloaded.
function roll(...parts){
  let h=2166136261;
  for(const ch of parts.join('|')){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}
  return ((h>>>0)%100000)/100000;
}

const DEFAULT_OFFICES={};
for(const [id,c] of Object.entries(CHARACTERS))if(c.office&&c.faction&&!c.died)(DEFAULT_OFFICES[c.faction]??={})[c.office]=id;

function fresh(s){
  return {version:1,year:yearOf(s.day),season:seasonOf(s.day),dead:{},rulers:{},offices:{},court:[],council:{},bonds:{},chats:{},
    talked:{},gifted:{},friends:[],memory:{},children:[],grants:{},crowned:!!s.won,wedding:null,nextChild:1};
}
const known=id=>Object.hasOwn(CHARACTERS,id);
const whole=n=>Number.isSafeInteger(n);
const record=value=>!!value&&typeof value==='object'&&!Array.isArray(value);

// A missing record starts a fresh court. Each field is checked on its own so one bad entry cannot cost the rest.
export function restoreNobility(s){
  const saved=record(s.nobility)?s.nobility:{},n=fresh(s);
  if(whole(saved.year)&&saved.year>=BASE_YEAR&&saved.year<=n.year)n.year=saved.year;
  if(whole(saved.season)&&saved.season>=0&&saved.season<=n.season)n.season=saved.season;
  n.crowned=saved.crowned===true||(saved.crowned===undefined&&!!s.won);
  if(whole(saved.nextChild)&&saved.nextChild>0)n.nextChild=saved.nextChild;
  if(whole(saved.wedding)&&saved.wedding>=1&&saved.wedding<=s.day)n.wedding=saved.wedding;
  if(Array.isArray(saved.children))for(const k of saved.children.slice(0,16)){
    if(record(k)&&/^heir\d+$/.test(k.id)&&!n.children.some(c=>c.id===k.id)&&typeof k.name==='string'&&k.name.length<=16&&['m','f'].includes(k.gender)
      &&whole(k.born)&&k.born>=1&&k.born<=s.day&&(known(k.mother)||/^suit\d+$/.test(k.mother))&&Object.hasOwn(TRAITS,k.trait)&&(k.father===undefined||/^anc\d+$/.test(k.father)))
      n.children.push({id:k.id,name:k.name,gender:k.gender,born:k.born,mother:k.mother,trait:k.trait,...(k.father?{father:k.father}:{})});
  }
  const ids=new Set([...Object.keys(CHARACTERS),...n.children.map(k=>k.id)]);
  if(record(saved.dead))for(const [id,day] of Object.entries(saved.dead))if(known(id)&&!CHARACTERS[id].died&&id!=='player'&&whole(day)&&day>=1&&day<=s.day)n.dead[id]=day;
  if(record(saved.rulers))for(const [f,id] of Object.entries(saved.rulers))if(Object.hasOwn(REALMS,f)&&(id===null||ids.has(id)))n.rulers[f]=id;
  if(record(saved.offices))for(const [f,seats] of Object.entries(saved.offices)){
    if(!Object.hasOwn(REALMS,f)||!record(seats))continue;
    for(const [seat,id] of Object.entries(seats))if(seatById[seat]&&(id===null||known(id)))(n.offices[f]??={})[seat]=id;
  }
  if(Array.isArray(saved.court))n.court=[...new Set(saved.court.filter(id=>known(id)&&(CHARACTERS[id].wanderer||CHARACTERS[id].invitable)))].slice(0,COURT_LIMIT);
  if(record(saved.council))for(const [seat,id] of Object.entries(saved.council))if(seatById[seat]&&ids.has(id)&&!Object.values(n.council).includes(id))n.council[seat]=id;
  for(const key of ['bonds','chats','talked','gifted']){
    if(!record(saved[key]))continue;
    for(const [id,value] of Object.entries(saved[key])){
      if(!ids.has(id)||!whole(value))continue;
      if(key==='bonds'&&Math.abs(value)<=100)n.bonds[id]=value;
      if(key==='chats'&&value>=0&&value<=999)n.chats[id]=value;
      if((key==='talked'||key==='gifted')&&value>=0&&value<=n.season)n[key][id]=value;
    }
  }
  if(Array.isArray(saved.friends))n.friends=[...new Set(saved.friends.filter(id=>ids.has(id)))].slice(0,FRIEND_LIMIT);
  if(record(saved.memory))for(const [id,list] of Object.entries(saved.memory)){
    if(!ids.has(id)||!Array.isArray(list))continue;
    const kept=list.filter(m=>Array.isArray(m)&&whole(m[0])&&Math.abs(m[0])<=60&&typeof m[1]==='string'&&m[1].length<=24).slice(-4).map(([v,r])=>[v,r]);
    if(kept.length)n.memory[id]=kept;
  }
  if(record(saved.grants))for(const [site,who] of Object.entries(saved.grants))if(Object.hasOwn(SEATS,site)&&who==='player')n.grants[site]='player';
  s.nobility=n;
  return n;
}
const N=s=>s.nobility||restoreNobility(s);

// —— People ——
// Childhood tempers settle into an adult temperament; one more trait comes from a parent.
const GROWN={好奇:['勤勉','狡诈'],顽皮:['勇敢','急躁'],端庄:['公正','耐心']};
const NATURAL_FOCUS={好奇:'lea',顽皮:'mar',端庄:'dip'};
export function focusOf(s,k){return s.realm?.education?.[k.id]||NATURAL_FOCUS[k.trait]||'dip';}
// The schooling a child receives is fixed on the day it comes of age (see dynasty.js); before then it is a forecast.
export function schoolingOf(s,k){
  const fixed=s.realm?.schooled?.[k.id];if(fixed)return fixed;
  const focus=focusOf(s,k),father=person(s,k.father||'player'),tutor=(father?.skills?.[focus]??6);
  const level=Math.max(1,Math.min(4,1+Math.floor((tutor+fate('school',k.id)*10)/9)+(hasPerk(s,'tutor')?1:0)+(hasLegacy(s,'erudition')?1:0)));
  return [focus,level];
}
function grownTraits(s,k,father,mother){
  const pair=GROWN[k.trait]||['勤勉','耐心'],first=pair[fate('temper',k.id)<.5?0:1];
  const pool=[...(father?.traits||[]),...(mother?.traits||[])].filter(t=>TRAITS[t]&&!TRAITS[t].child&&t!==first&&TRAITS[first]?.opposite!==t);
  const second=pool.length?pool[Math.floor(fate('blood',k.id)*pool.length)]:null;
  return second?[first,second]:[first];
}
function childPerson(s,k){
  const fid=k.father||'player',mother=person(s,k.mother)||{},father=person(s,fid)||CHARACTERS.player,age=Math.floor((s.day-k.born)/YEAR_DAYS);
  const grown=Math.min(1,(age+2)/(ADULT_AGE+2)),adultNow=age>=ADULT_AGE,school=adultNow?schoolingOf(s,k):null;
  const skills=Object.fromEntries(SKILLS.map(([key])=>[key,Math.max(1,Math.round((father.skills[key]+(mother.skills?.[key]??6))/2*grown)+(school&&school[0]===key?school[1]*2:0))]));
  const royal=!!s.won,son=k.gender==='m',ours=fid==='player';
  return {id:k.id,name:k.name,house:'valen',gender:k.gender,born:yearOf(k.born),bornDay:k.born,father:fid,mother:k.mother,
    faction:s.player.faction,title:royal?(ours?(son?'王子':'公主'):(son?'王弟':'王妹')):(son?'公子':'小姐'),traits:adultNow?grownTraits(s,k,father,mother):[k.trait],edu:school,skills,
    look:adultNow?(son?'lord':'lady'):'youth',coat:son?'#813f48':'#9a4652',skin:mother.skin||'#c99171',hair:Number(k.id.slice(4))%2?father.hair:(mother.hair||father.hair),
    crown:royal?'circlet':null,beard:adultNow&&son,
    place:'随行营地',opening:adultNow?'有什么吩咐？':{好奇:'你的马叫什么名字？它为什么总要甩尾巴？',顽皮:'嘘——别告诉乳母我在这儿。',端庄:'父亲，今日的功课我已经背完了。'}[k.trait],
    question:adultNow?'近来如何？':'今天学了什么？',answer:adultNow?'一切都好。家里的事，我会替你多看着些。':{好奇:'学了怎样数星星。先生说北边那颗不会动，我就盯着它看到了半夜。',顽皮:'学了爬墙。先生说那不算功课，可我爬得比谁都高。',端庄:'学了诸领的家训。瓦伦家的是“鸦羽所至，誓约不毁”。'}[k.trait]};
}
// The head of the house is always "player". After a succession the chair holds a former child or kinsman;
// the static roll describes only the first lord. Perks and old wounds show in the abilities the ledger reads.
function rulerPerson(s){
  const base=CHARACTERS.player,r=s.realm?.ruler,src=r||base,skills={...src.skills};
  const wise=hasPerk(s,'polymath'),maimed=!!s.realm?.conditions&&Object.hasOwn(s.realm.conditions,'maimed');
  if(!r&&!wise&&!maimed)return base;
  if(wise)for(const k of Object.keys(skills))skills[k]++;
  if(maimed)skills.pro=Math.max(0,skills.pro-2);
  const female=(r?.gender||base.gender)==='f';
  return {...base,id:'player',...(r?{name:r.name,gender:r.gender,traits:r.traits,edu:r.edu||null,father:r.father,mother:r.mother,born:r.born,bornDay:r.bornDay,
    look:female?'lady':'lord',beard:!female}:{}),skills};
}
const ancestorPerson=a=>({...CHARACTERS.player,id:a.id,name:a.name,gender:a.gender,born:a.born??yearOf(a.bornDay||1),died:a.died,traits:a.traits,skills:a.skills,edu:a.edu||null,
  father:a.father,mother:a.mother,spouse:a.spouse||null,faction:null,title:a.title||'先代家主',look:a.gender==='f'?'lady':'lord',beard:a.gender==='m',crown:null});
const suitorPerson=m=>({id:m.id,name:m.name,house:m.house,gender:m.gender,born:m.born,faction:null,title:m.title,traits:m.traits,skills:m.skills,edu:m.edu||null,
  look:m.gender==='f'?'lady':'lord',coat:HOUSES[m.house]?.colors?.[0]||'#5b4a3a',skin:'#c99171',hair:m.gender==='f'?'#6a4a32':'#4b3526',crown:null,beard:m.gender==='m',
  place:'客舍',opening:'幸会。家父说你会来。',question:'近来可好？',answer:'还过得去。'});
export function person(s,id){
  if(id==='player')return rulerPerson(s);
  if(Object.hasOwn(CHARACTERS,id))return CHARACTERS[id];
  const k=N(s).children.find(c=>c.id===id);
  if(k)return childPerson(s,k);
  const a=s.realm?.ancestors?.find(v=>v.id===id);if(a)return ancestorPerson(a);
  const m=s.realm?.suitors?.find(v=>v.id===id);if(m)return suitorPerson(m);
  return null;
}
// Kinsmen who stepped into the chair are the player now and no longer appear on their own.
const absorbed=s=>new Set([s.realm?.ruler?.from,...(s.realm?.ancestors||[]).map(a=>a.from)].filter(Boolean));
export const everyone=s=>{const gone=absorbed(s);return [...Object.keys(CHARACTERS).filter(k=>!gone.has(k)),...N(s).children.map(k=>k.id),...(s.realm?.ancestors||[]).map(a=>a.id),
  ...(s.realm?.suitors||[]).filter(m=>m.married).map(m=>m.id)];};
export function alive(s,id){const c=person(s,id);return !!c&&!c.died&&!N(s).dead[id];}
const birth=(s,id)=>{const c=person(s,id);return c.bornDay?yearOf(c.bornDay)+((c.bornDay-1)%YEAR_DAYS)/YEAR_DAYS:c.born;};
export function ageOf(s,id){
  const c=person(s,id);if(!c)return 0;
  if(c.bornDay)return Math.floor((s.day-c.bornDay)/YEAR_DAYS);
  const end=c.died??(N(s).dead[id]?yearOf(N(s).dead[id]):yearOf(s.day));
  return end-c.born;
}
export const adult=(s,id)=>ageOf(s,id)>=ADULT_AGE;
export function skillOf(s,id,key){return person(s,id)?.skills?.[key]??0;}

// —— Family ——
export function spouseId(s){
  const name=s.court?.spouse;
  if(!name)return null;
  return CANDIDATES.map(c=>c.id).find(id=>CHARACTERS[id].name===name)||s.realm?.suitors?.find(m=>m.married==='player'&&m.name===name)?.id||null;
}
export function spouseOf(s,id){
  if(id==='player')return spouseId(s);
  if(id&&spouseId(s)===id)return 'player';
  if(id&&s.realm?.dowager===id)return s.realm.ancestors.at(-1)?.id||null;
  const wed=s.realm?.suitors?.find(m=>m.id===id&&m.married);if(wed)return wed.married;
  const anc=s.realm?.ancestors?.find(a=>a.id===id);if(anc)return anc.spouse||null;
  const c=person(s,id);if(c?.spouse)return c.spouse;
  return Object.keys(CHARACTERS).find(k=>CHARACTERS[k].spouse===id)||null;
}
export const parentsOf=(s,id)=>{const c=person(s,id);return c?[c.father,c.mother].filter(Boolean):[];};
export const childrenOf=(s,id)=>everyone(s).filter(k=>{const c=person(s,k);return c.father===id||c.mother===id;});
export function siblingsOf(s,id){
  const c=person(s,id);if(!c)return [];
  const mine=parentsOf(s,id),out=new Set(c.siblings||[]);
  for(const k of everyone(s)){
    if(k===id)continue;
    const other=person(s,k);
    if(other.siblings?.includes(id)||(mine.length&&parentsOf(s,k).some(p=>mine.includes(p))))out.add(k);
  }
  return [...out];
}
function links(s,id){
  const out=parentsOf(s,id).map(k=>['P',k]);
  for(const k of childrenOf(s,id))out.push(['C',k]);
  for(const k of siblingsOf(s,id))out.push(['S',k]);
  const w=spouseOf(s,id);if(w)out.push(['W',w]);
  return out;
}
export function relationPath(s,from,to,limit=4){
  if(from===to)return null;
  const seen=new Map([[from,{path:'',via:[]}]]),queue=[from];
  while(queue.length){
    const at=queue.shift(),{path,via}=seen.get(at);
    if(path.length>=limit)continue;
    for(const [edge,next] of links(s,at)){
      if(seen.has(next))continue;
      const step={path:path+edge,via:[...via,next]};
      if(next===to)return step;
      seen.set(next,step);queue.push(next);
    }
  }
  return null;
}
// How the player would address a relative. Paths read P parent, C child, S sibling, W spouse.
export function kinLabel(s,id,from='player'){
  const r=relationPath(s,from,id);if(!r)return '';
  const t=person(s,id),male=t.gender==='m',older=(a,b)=>birth(s,a)<birth(s,b),[first,second]=r.via;
  const is=k=>person(s,k).gender==='m';
  switch(r.path){
    case 'P':return male?'父亲':'母亲';
    case 'C':return male?'儿子':'女儿';
    case 'W':return male?'丈夫':'妻子';
    case 'S':return older(id,from)?(male?'兄长':'姐姐'):(male?'弟弟':'妹妹');
    case 'PP':return is(first)?(male?'祖父':'祖母'):(male?'外祖父':'外祖母');
    case 'CC':return male?'孙子':'孙女';
    case 'PS':return is(first)?(male?(older(id,first)?'伯父':'叔父'):'姑母'):(male?'舅父':'姨母');
    case 'PSW':return is(first)?(is(second)?(older(second,first)?'伯母':'婶母'):'姑父'):(is(second)?'舅母':'姨父');
    case 'PSC':return (is(first)&&is(second)?'堂':'表')+(older(id,from)?(male?'兄':'姐'):(male?'弟':'妹'));
    case 'SC':return is(first)?(male?'侄子':'侄女'):(male?'外甥':'外甥女');
    case 'WP':return male?'岳父':'岳母';
    case 'WS':return older(id,first)?(male?'内兄':'妻姐'):(male?'内弟':'妻妹');
    case 'CW':return male?'女婿':'儿媳';
    case 'PW':return male?'继父':'继母';
  }
  return r.path.includes('W')?'姻亲':'远亲';
}
export function kinClass(path){
  if(!path)return null;
  if(path==='W')return 'spouse';
  if(['P','C','S'].includes(path))return 'close';
  if(path.length<=3)return path.includes('W')?'law':'blood';
  return null;
}

// —— Courts and holdings ——
export function courtList(s){
  const n=N(s),spouse=spouseId(s);
  const dowager=s.realm?.dowager;
  return [...new Set([...(spouse&&alive(s,spouse)?[spouse]:[]),...(dowager&&alive(s,dowager)?[dowager]:[]),...n.children.map(k=>k.id).filter(k=>alive(s,k)),...n.court.filter(k=>alive(s,k))])];
}
export const inCourt=(s,id)=>courtList(s).includes(id);
export const guests=s=>N(s).court.filter(id=>alive(s,id));

export function rulerOf(s,faction){
  if((faction===BANNER&&s.player?.faction===BANNER)||(faction===CROWN&&s.won))return 'player';
  if(faction===BANNER)return null;
  const n=N(s),id=Object.hasOwn(n.rulers,faction)?n.rulers[faction]:REALMS[faction]?.ruler;
  return id&&alive(s,id)?id:null;
}
export const realmOf=(s,id)=>REALM_ORDER.concat(BANNER).find(f=>rulerOf(s,f)===id)||null;
export function capitalOf(s,faction){
  const home=REALMS[faction]?.capital;
  if(home&&s.sites?.[home]?.faction===faction)return home;
  return Object.keys(SEATS).find(site=>s.sites?.[site]?.faction===faction)||null;
}
export function holderOf(s,site){
  const seat=SEATS[site],market=s.sites?.[site];
  if(!seat||!market)return null;
  if(market.faction===seat.faction){
    // A fief won in a struggle between houses stays with the winner (see houses.js).
    const won=s.houses?.seats?.[site];
    if(won&&alive(s,won)&&person(s,won)?.faction===seat.faction)return won;
    if(!seat.holder||alive(s,seat.holder))return seat.holder||rulerOf(s,market.faction);
    // A dead holder's county passes down his own line before it escheats to the crown.
    const heir=lineOf(s,seat.holder).find(k=>CHARACTERS[k]&&!CHARACTERS[k].wanderer&&CHARACTERS[k].faction===seat.faction);
    return heir||rulerOf(s,market.faction);
  }
  // A county taken in a war over its charter is held by the lord it was taken for (see titles.js).
  const taken=s.titles?.seats?.[site];
  if(taken&&alive(s,taken)&&person(s,taken)?.faction===market.faction)return taken;
  const mineHere=market.faction===BANNER||(market.faction===s.player.faction&&N(s).grants[site]==='player');
  // A county the lord has granted to one of his courtiers is held by that vassal (see demesne.js).
  const vassal=s.realm?.vassals?.[site];
  if(mineHere&&vassal&&alive(s,vassal))return vassal;
  if(mineHere)return 'player';
  return rulerOf(s,market.faction);
}
export const fiefsOf=(s,id)=>Object.keys(SEATS).filter(site=>holderOf(s,site)===id);
export const landless=(s,id)=>{const c=person(s,id);return !!c?.seat&&alive(s,id)&&holderOf(s,c.seat)!==id;};
// The player grants himself a fief he takes by arms while sworn to another house.
export function grantSeat(s,site){if(Object.hasOwn(SEATS,site))N(s).grants[site]='player';}

function aiOffices(s,faction){
  const base=DEFAULT_OFFICES[faction]||{},over=N(s).offices[faction]||{};
  return Object.fromEntries(COUNCIL.map(({id})=>{const k=Object.hasOwn(over,id)?over[id]:base[id];return [id,k&&alive(s,k)?k:null];}));
}
export function officesOf(s,faction){
  if(faction===BANNER||(faction===CROWN&&s.won))return Object.fromEntries(COUNCIL.map(({id})=>[id,councilHolder(s,id)]));
  return aiOffices(s,faction);
}
export function officeOf(s,id){
  const own=COUNCIL.find(seat=>councilHolder(s,seat.id)===id);
  if(own)return {faction:null,own:true,seat:own.id,name:own.name};
  for(const f of REALM_ORDER){
    if(f===CROWN&&s.won)continue;
    const seats=aiOffices(s,f);
    for(const seat of COUNCIL)if(seats[seat.id]===id)return {faction:f,own:false,seat:seat.id,name:seat.name};
  }
  return null;
}

export function whereIs(s,id){
  const c=person(s,id);
  if(!c||!alive(s,id))return null;
  if(id==='player')return {party:'player'};
  if(c.resident)return {site:c.site};
  if(inCourt(s,id))return {party:'player'};
  if(c.party&&s.npcs?.some(n=>n.id===c.party))return {party:c.party};
  const realm=realmOf(s,id);
  if(realm){const home=capitalOf(s,realm);if(home)return {site:home};}
  if(c.seat){
    if(holderOf(s,c.seat)===id)return {site:c.seat};
    const refuge=capitalOf(s,c.faction);
    return refuge?{site:refuge}:null;
  }
  if(c.itinerary)return {site:c.itinerary[seasonOf(s.day)%c.itinerary.length]};
  return c.site?{site:c.site}:null;
}
export const placeName=site=>PLACES[site]||'';
export function whereLabel(s,id){
  if(id==='player')return s.sea?.aboard?'率船队航行':s.player.at?placeName(s.player.at):'率队行军途中';
  const at=whereIs(s,id);
  if(!at)return alive(s,id)?'行踪不明':'已故';
  if(at.party==='player')return '随你同行';
  if(at.party){const n=s.npcs.find(v=>v.id===at.party);return n?n.name+' · 行军途中':'行军途中';}
  return placeName(at.site);
}
// Peers present at a settlement, apart from residents who keep their own list.
export function peersAt(s,site){
  return everyone(s).filter(id=>id!=='player'&&!person(s,id).resident&&whereIs(s,id)?.site===site);
}

export function titleOf(s,id){
  if(id==='player'){
    const p=s.player;
    return s.won?REALMS[CROWN].crownTitle:p.faction===BANNER?REALMS[BANNER].rulerTitle:p.faction?p.faction+'封臣':'自由骑手';
  }
  const c=person(s,id);if(!c)return '';
  const realm=alive(s,id)&&realmOf(s,id);
  if(realm&&realm!==CROWN)return REALMS[realm].rulerTitle;
  if(id==='isolde'&&s.won)return '宰相';
  if(alive(s,id)&&REALMS[c.faction]?.ruler===id&&c.faction!==CROWN&&rulerOf(s,c.faction)!==id)return '前'+REALMS[c.faction].rulerTitle;
  if(landless(s,id))return '失地的'+c.title;
  return c.title;
}

// —— Opinion ——
export function opinionOf(s,id){
  const c=person(s,id),lines=[],p=s.player,n=N(s);
  if(!c||id==='player'||!alive(s,id))return {value:0,lines};
  const mine=person(s,'player').traits;
  const shared=c.traits.filter(t=>mine.includes(t)),clash=c.traits.filter(t=>mine.some(m=>TRAITS[m]?.opposite===t));
  if(shared.length)lines.push(['性格相合 · '+shared.join('、'),shared.length*8]);
  if(clash.length)lines.push(['性格相冲 · '+clash.join('、'),-clash.length*8]);
  const kin=kinClass(relationPath(s,'player',id)?.path);
  if(kin==='spouse')lines.push(['配偶',40]);
  else if(kin==='close')lines.push(['至亲 · '+kinLabel(s,id),25]);
  else if(kin==='blood')lines.push(['亲族 · '+kinLabel(s,id),15]);
  else if(kin==='law')lines.push(['姻亲 · '+kinLabel(s,id),10]);
  else if(c.house==='valen')lines.push(['同出瓦伦王朝',5]);
  if(n.court.includes(id))lines.push(['你的宫廷成员',15]);
  const f=c.faction;
  if(DIPLOMATIC.includes(f)){
    if(p.faction===f)lines.push(['同一阵营',10]);
    else if(s.relations?.[f])lines.push(['盟友',5]);
    const regard=Math.round(standing(s,f)/4);
    if(regard)lines.push([f+'对你的好感',regard]);
  }
  const fame=Math.min(10,Math.floor(p.renown/10));
  if(fame)lines.push(['威望',fame]);
  const charm=s.tutorial?0:charmOf(s);
  if(charm)lines.push(['仪容出众 · 行装体面',charm]);
  if(c.traits.includes('傲慢')&&p.renown<30)lines.push(['看轻声名未显之人',-5]);
  if(c.bias&&(c.bias[2]===undefined||s.stage<c.bias[2]))lines.push([c.bias[1],c.bias[0]]);
  if(c.wanderer&&!n.court.includes(id))lines.push(['盼望觅得恩主',10]);
  if(c.seat&&holderOf(s,c.seat)==='player')lines.push(['你夺走了其封地',-30]);
  if(n.bonds[id])lines.push(['往来交情',n.bonds[id]]);
  for(const [value,reason] of n.memory[id]||[])lines.push([reason,value]);
  if(n.friends.includes(id))lines.push(['挚友',25]);
  if(hasPerk(s,'amiable'))lines.push(['亲和',5]);
  if(hasLegacy(s,'kin'))lines.push(['王朝 · 纵横之术',5]);
  const reign=s.realm?.ruler&&s.day-(s.realm.since||1)<Y_DAYS*2;
  if(reign)lines.push(['新君初立',hasLegacy(s,'kin')?-5:-10]);
  if(s.realm?.hooks?.[id])lines.push([s.realm.hooks[id].strong?'被你握有重大把柄':'被你握有把柄',-5]);
  return {value:clamp(lines.reduce((sum,[,v])=>sum+v,0),-100,100),lines};
}
export const opinionLabel=v=>v>=60?'敬爱':v>=30?'友善':v>=10?'和睦':v>-10?'平淡':v>-30?'冷淡':'敌视';
function remember(s,id,value,reason){
  const n=N(s),list=(n.memory[id]||[]).filter(m=>m[1]!==reason);
  list.push([value,reason]);n.memory[id]=list.slice(-4);
}
export function honor(s,id,value,reason){remember(s,id,value,reason);}
function bond(s,id,amount){const n=N(s);n.bonds[id]=clamp((n.bonds[id]||0)+amount,-100,100);}

// A peer's regard for another peer, used when the realm weighs heirs and candidates.
function affinity(s,a,b){
  const A=person(s,a),B=person(s,b);let v=0;
  for(const t of A.traits){if(B.traits.includes(t))v+=8;if(B.traits.some(x=>TRAITS[x]?.opposite===t))v-=8;}
  const kin=kinClass(relationPath(s,a,b,3)?.path);
  if(kin)v+=kin==='spouse'?40:kin==='law'?8:15;
  if(A.faction&&A.faction===B.faction)v+=5;
  return v;
}

// —— Succession ——
export function lineOf(s,id){
  const order=list=>list.filter(k=>alive(s,k)).sort((a,b)=>(person(s,a).gender==='m'?0:1)-(person(s,b).gender==='m'?0:1)||birth(s,a)-birth(s,b));
  const kids=order(childrenOf(s,id));
  if(kids.length)return kids;
  const kin=order(siblingsOf(s,id).filter(k=>adult(s,k)));
  return [...kin,...order(siblingsOf(s,id).flatMap(k=>childrenOf(s,k)))];
}
export const playerHeir=s=>lineOf(s,'player').find(k=>N(s).children.some(c=>c.id===k))||null;
function crownElectors(s){
  const seats=aiOffices(s,CROWN),out=Object.values(seats).filter(Boolean);
  for(const site of Object.keys(SEATS)){
    const seat=SEATS[site];
    if(seat.faction===CROWN&&seat.holder&&alive(s,seat.holder)&&s.sites?.[site]?.faction===CROWN&&!out.includes(seat.holder))out.push(seat.holder);
  }
  return out;
}
// Before the coronation the ministers and vassals of the crown each name a Valen claimant.
export function crownElection(s){
  const candidates=['player','eileen','roland'].filter(k=>alive(s,k));
  const claim={eileen:10,roland:18};
  const score=(e,k)=>k==='player'?opinionOf(s,e).value+s.stage*4:affinity(s,e,k)+claim[k]-(adult(s,k)?0:20);
  const votes=crownElectors(s).map(e=>[e,candidates.reduce((best,k)=>score(e,k)>score(e,best)?k:best)]);
  return {votes,candidates:candidates.map(id=>({id,electors:votes.filter(([,k])=>k===id).map(([e])=>e)})).sort((a,b)=>b.electors.length-a.electors.length)};
}
function successorOf(s,faction,ruler){
  const n=N(s),members=everyone(s).filter(k=>k!==ruler&&k!=='player'&&alive(s,k)&&adult(s,k)&&person(s,k).faction===faction);
  switch(REALMS[faction]?.law){
    case 'primogeniture':return lineOf(s,ruler).find(k=>person(s,k).faction===faction||person(s,k).house===person(s,ruler).house)
      ||members.sort((a,b)=>(fiefsOf(s,b).length-fiefsOf(s,a).length)||skillOf(s,b,'mar')-skillOf(s,a,'mar'))[0]||null;
    case 'republic':return members.filter(k=>PATRICIANS.includes(person(s,k).house)&&!person(s,k).wanderer)
      .sort((a,b)=>skillOf(s,b,'dip')+skillOf(s,b,'ste')-skillOf(s,a,'dip')-skillOf(s,a,'ste')||birth(s,a)-birth(s,b))[0]||null;
    case 'theocracy':return members.filter(k=>person(s,k).traits.includes('虔诚'))
      .sort((a,b)=>skillOf(s,b,'lea')-skillOf(s,a,'lea')||birth(s,a)-birth(s,b))[0]||null;
    case 'elective':return s.won?playerHeir(s):crownElection(s).candidates[0]?.id||null;
    case 'banner':return playerHeir(s);
    default:return null;
  }
}
export function heirOf(s,faction){
  const ruler=rulerOf(s,faction);
  if(ruler==='player')return playerHeir(s);
  return ruler?successorOf(s,faction,ruler):null;
}

// —— Council ——
export function councilPool(s){
  const pool=courtList(s).filter(k=>adult(s,k));
  if(s.won)for(const k of Object.keys(CHARACTERS))
    if(CHARACTERS[k].faction===CROWN&&k!=='player'&&alive(s,k)&&adult(s,k)&&!pool.includes(k))pool.push(k);
  return pool;
}
export function councilHolder(s,seat){
  const id=N(s).council[seat];
  return id&&alive(s,id)&&councilPool(s).includes(id)?id:null;
}
export function seatEffect(seat,value){
  switch(seat){
    case 'chancellor':{const n=Math.ceil(value/6);return {amount:n,text:'每季各势力好感 +'+n};}
    case 'marshal':return {amount:value*.006,text:'野战战力 +'+Math.round(value*6)/10+'%'};
    case 'steward':return {amount:value*2,text:'每季银币 +'+value*2};
    case 'spymaster':{const reach=Math.min(5,value*.25);return {amount:reach,text:'赤枪游骑追击范围缩小 '+Math.round(reach*4)+' 里'};}
    case 'chaplain':{const n=Math.ceil(value/4);return {amount:n,text:'每季威望 +'+n+'、晨钟教团好感 +2'};}
  }
  return {amount:0,text:''};
}
export function councilView(s){
  return COUNCIL.map(seat=>{
    const holder=councilHolder(s,seat.id),value=holder?skillOf(s,holder,seat.skill):0;
    return {...seat,skillName:skillNames[seat.skill],holder,value,effect:holder?seatEffect(seat.id,value).text:'空缺 · 暂无加成'};
  });
}
export function councilCandidates(s,seat){
  const key=seatById[seat]?.skill;
  return councilPool(s).map(id=>({id,value:skillOf(s,id,key),seat:Object.keys(N(s).council).find(k=>N(s).council[k]===id&&councilHolder(s,k)===id)||null}))
    .sort((a,b)=>b.value-a.value);
}
export function appoint(s,seat,id){
  const n=N(s),info=seatById[seat];
  if(!info)return {ok:false,message:'没有这个议会职位。'};
  if(!id){
    const former=councilHolder(s,seat);delete n.council[seat];
    return {ok:true,message:former?person(s,former).name+'卸任'+info.name+'。':info.name+'之位保持空缺。'};
  }
  if(!councilPool(s).includes(id))return {ok:false,message:'只有你的配偶、成年子女与宫廷宾客可以入选议会。'};
  for(const k of Object.keys(n.council))if(n.council[k]===id)delete n.council[k];
  n.council[seat]=id;
  const value=skillOf(s,id,info.skill);
  return {ok:true,message:'你任命'+person(s,id).name+'为'+info.name+'（'+skillNames[info.skill]+' '+value+'）：'+seatEffect(seat,value).text+'。'};
}
export const marshalBonus=s=>{const id=councilHolder(s,'marshal');return id?seatEffect('marshal',skillOf(s,id,'mar')).amount:0;};
export const scoutCover=s=>{const id=councilHolder(s,'spymaster');return id?seatEffect('spymaster',skillOf(s,id,'int')).amount:0;};

// —— Meeting in person ——
export function presence(s,id){
  if(!alive(s,id))return '此人已不在人世。';
  if(s.sea?.aboard)return '请先下船，再与岸上的人会面。';
  const at=whereIs(s,id);
  if(!at)return '眼下打听不到此人的行踪。';
  if(at.party==='player')return '';
  if(at.party){
    const party=s.npcs.find(v=>v.id===at.party);
    return party&&Math.hypot(party.x-s.player.x,party.z-s.player.z)<=9?'':'请先率队靠近'+(party?.name||'对方的队伍')+'。';
  }
  return s.player.at===at.site?'':'请先前往'+placeName(at.site)+'。';
}
const chatGain=c=>5+(c.traits.includes('合群')?3:0)-(c.traits.includes('孤僻')?2:0);
const giftGain=(c,s)=>Math.round((c.traits.includes('贪婪')?18:c.traits.includes('慷慨')?8:12)*(s?giftFactor(s).gain:1));
const giftCost=(s,realm)=>Math.round((realm?RULER_GIFT_COST:GIFT_COST)*giftFactor(s).cost);
const candidate=id=>CANDIDATES.find(c=>c.id===id);

export function marriageOffer(s,id,{reason:outside=''}={}){
  const c=CHARACTERS[id],deal=candidate(id);
  if(!c||!deal)return null;
  const realm=c.faction,royal=[c.father,c.mother].some(k=>k&&rulerOf(s,realm)===k),fame=royal?15:10;
  const opinion=alive(s,id)?opinionOf(s,id).value:0;
  const detail=titleOf(s,id)+' · 好感 '+opinion+' · '+(royal?'与'+realm+'结盟':realm+'好感 +20')+' · 聘礼 '+BRIDE_PRICE+'、随嫁 '+deal.dowry+' 银币（净耗 '+(BRIDE_PRICE-deal.dowry)+'）· 威望 +4';
  const reason=!alive(s,id)?'对方已不在人世':spouseId(s)?'家族已有婚约':outside||
    (s.player.renown<fame?'需 '+fame+' 威望（当前 '+s.player.renown+'）':s.player.silver<BRIDE_PRICE?'尚缺 '+(BRIDE_PRICE-s.player.silver)+' 银币（需 '+BRIDE_PRICE+' 银币聘礼）':
      opinion<0?c.name+'无意于你（好感 '+opinion+'，需达 0）':'');
  return {title:'与'+c.name+'联姻',detail,reason,royal,apply(){
    s.player.silver+=deal.dowry-BRIDE_PRICE;s.player.renown+=4;
    if(royal)makeAlliance(s,realm);else changeFavor(s,realm,20);
    s.court??={spouse:null,lastCouncil:-1};s.court.spouse=c.name;
    N(s).wedding=s.day;
    for(const k of [c.father,c.mother])if(k&&known(k)&&alive(s,k))remember(s,k,royal?10:20,'结为姻亲');
    return c.name+'与你缔结婚约，'+(royal?'你与'+realm+'正式结盟':realm+'好感 +20')+'（威望 +4）。'+
      (royal?'此后可在姻亲领地安置流民与拨粮赈济。':'她将随你同行，可在家族议会中担任职位。');
  }};
}

export function interactions(s,id){
  const c=person(s,id);
  if(!c||id==='player'||!alive(s,id))return [];
  const n=N(s),here=presence(s,id)||audienceBar(s,id),season=seasonOf(s.day),opinion=opinionOf(s,id).value,grown=adult(s,id);
  const list=[{key:'chat',label:grown?'闲谈叙旧':'陪孩子说说话',note:'好感 +'+chatGain(c),reason:here||(n.talked[id]===season?'本季已经叙谈过':'')}];
  if(!grown)return list;
  const realm=realmOf(s,id),cost=giftCost(s,realm);
  list.push({key:'gift',label:'奉上礼物',note:'银币 −'+cost+' · 好感 +'+giftGain(c,s)+(realm&&DIPLOMATIC.includes(realm)?' · '+realm+'好感 +6':''),
    reason:here||(n.gifted[id]===season?'本季已经赠过礼':s.player.silver<cost?'尚缺 '+(cost-s.player.silver)+' 银币（需 '+cost+' 银币）':'')});
  if(candidate(id)&&!spouseId(s)){const offer=marriageOffer(s,id,{reason:here});list.push({key:'propose',label:'提亲',note:offer.detail,reason:offer.reason});}
  if((c.wanderer||c.invitable)&&!n.court.includes(id))list.push({key:'invite',label:'邀请加入宫廷',note:'银币 −'+INVITE_COST+' · 随你同行，可任命为议会成员',
    reason:here||(guests(s).length>=COURT_LIMIT?'宫廷已满（至多 '+COURT_LIMIT+' 位宾客）':opinion<10?'对方好感需达 10（当前 '+opinion+'）':
      s.player.silver<INVITE_COST?'尚缺 '+(INVITE_COST-s.player.silver)+' 银币（需 '+INVITE_COST+' 银币）':'')});
  if(!n.friends.includes(id)){
    const talks=n.chats[id]||0;
    list.push({key:'befriend',label:'结为挚友',note:'好感 +25 · '+(DIPLOMATIC.includes(c.faction)?'每季'+c.faction+'好感 +2':'彼此照应'),
      reason:n.friends.length>=FRIEND_LIMIT?'挚友至多三位':opinion<60?'对方好感需达 60（当前 '+opinion+'）':talks<2?'还需叙谈 '+(2-talks)+' 次':here});
  }
  if(n.court.includes(id))list.push({key:'dismiss',label:'请其离开宫廷',note:'对方好感 −20 · 卸下议会职位',reason:''});
  return list;
}
const replies={
  chat:{合群:'难得有人肯坐下来听我说完。再来一杯吧，今晚的炉火正好。',孤僻:'……好吧，再坐一会儿。只是别让旁人进来。',
    傲慢:'你的谈吐比我想的要体面些。',虔诚:'愿晨钟护佑你的路。下次进修院，替我点一盏灯。',贪婪:'说了这么久，你倒没提钱。难得。',
    坦诚:'我喜欢说话不绕弯子的人。下次直接来找我。',default:'这番话我记下了。路上若听到什么，也捎个信来。'},
  gift:{贪婪:'这份礼……我收下了。往后在我这里，你的事好商量。',慷慨:'你太客气了。下回该我回礼。',傲慢:'礼数周全，看来你懂得规矩。',default:'多谢厚礼。我会记得是谁送来的。'}
};
const voice=(c,table)=>table[c.traits.find(t=>table[t])]||table.default;

export function interact(s,key,id){
  const c=person(s,id),option=interactions(s,id).find(o=>o.key===key);
  if(!option)return {ok:false,message:'眼下无法与对方这样往来。'};
  if(option.reason)return {ok:false,message:option.reason};
  const n=N(s),season=seasonOf(s.day);
  if(key==='chat'){
    const gain=chatGain(c);bond(s,id,gain);n.talked[id]=season;n.chats[id]=(n.chats[id]||0)+1;
    return {ok:true,message:'你与'+c.name+'叙谈良久，对方好感 +'+gain+'。',line:adult(s,id)?voice(c,replies.chat):'再给我讲一个骑马的故事吧！'};
  }
  if(key==='gift'){
    const realm=realmOf(s,id),cost=giftCost(s,realm),gain=giftGain(c,s);
    s.player.silver-=cost;bond(s,id,gain);n.gifted[id]=season;
    if(realm&&DIPLOMATIC.includes(realm))changeFavor(s,realm,6);
    return {ok:true,message:'你向'+c.name+'奉上 '+cost+' 银币的礼物，对方好感 +'+gain+(realm&&DIPLOMATIC.includes(realm)?'，'+realm+'好感 +6':'')+'。',line:voice(c,replies.gift)};
  }
  if(key==='propose'){
    const offer=marriageOffer(s,id),message=offer.apply();
    return {ok:true,message,line:'既然你肯亲自来提，我便答应。往后的路，我们一起走。'};
  }
  if(key==='invite'){
    s.player.silver-=INVITE_COST;n.court.push(id);
    return {ok:true,message:c.name+'接受邀请，加入你的宫廷（银币 −'+INVITE_COST+'）。可在家族议会中任命其担任职位。',line:'有一张桌子、一份差事就够了。我这就收拾行装，随你走。'};
  }
  if(key==='befriend'){
    n.friends.push(id);
    return {ok:true,message:'你与'+c.name+'结为挚友。',line:'往后你有事，派人捎一句话就够了，不必写信。'};
  }
  if(key==='dismiss'){
    n.court=n.court.filter(k=>k!==id);
    for(const seat of Object.keys(n.council))if(n.council[seat]===id)delete n.council[seat];
    remember(s,id,-20,'遭到遣散');
    return {ok:true,message:c.name+'离开了你的宫廷，对你的好感 −20。',line:'也好。路还长，我们各走各的。'};
  }
  return {ok:false,message:'眼下无法与对方这样往来。'};
}

// —— Seasons and years ——
function seasonal(s,log){
  const n=N(s),notes=[],p=s.player;
  const holder=seat=>{const id=councilHolder(s,seat);return id?[id,seatEffect(seat,skillOf(s,id,seatById[seat].skill)).amount]:[null,0];};
  const [chancellor,regard]=holder('chancellor');
  if(chancellor){
    const touched=DIPLOMATIC.filter(f=>f!==p.faction&&standing(s,f)>-30);
    const gain=chancelloryFactor(s)>1?Math.max(regard+1,Math.round(regard*chancelloryFactor(s))):regard;
    for(const f of touched)changeFavor(s,f,gain);
    if(touched.length)notes.push('宰相'+person(s,chancellor).name+'斡旋诸侯，'+touched.join('、')+'好感 +'+gain);
  }
  const [steward,income]=holder('steward');
  if(steward){p.silver+=income;notes.push('总管'+person(s,steward).name+'入账银币 +'+income);}
  const [chaplain,fame]=holder('chaplain');
  if(chaplain){p.renown+=fame;changeFavor(s,CHURCH,2);notes.push('司铎'+person(s,chaplain).name+'宣讲教化，威望 +'+fame+'、晨钟教团好感 +2');}
  for(const id of n.friends){
    const f=person(s,id)?.faction;
    if(alive(s,id)&&DIPLOMATIC.includes(f)&&f!==p.faction&&standing(s,f)>-30){changeFavor(s,f,2);notes.push('挚友'+person(s,id).name+'为你美言，'+f+'好感 +2');}
  }
  if(notes.length)log('家族议会本季奏报：'+notes.join('；')+'。');
  const spouse=spouseId(s);
  const mine=n.children.filter(k=>(k.father||'player')==='player');
  const fertile=spouse&&alive(s,spouse)&&ageOf(s,spouse)<=44&&ageOf(s,'player')<=60&&ageOf(s,'player')>=ADULT_AGE;
  if(fertile&&mine.length<4&&n.children.length<16){
    const since=mine.length?mine.at(-1).born:n.wedding??0,wait=mine.length?YEAR_DAYS:SEASON_DAYS;
    if(s.day-since>=wait&&roll('birth',s.day,n.children.length)<.45+(hasLegacy(s,'blood')?.15:0)){
      const index=n.children.length,gender=roll('sex',s.day,index)<.5?'m':'f';
      const names=CHILD_NAMES[gender],used=n.children.filter(k=>k.gender===gender).length;
      const child={id:'heir'+n.nextChild++,name:names[used%names.length]+'·瓦伦',gender,born:s.day,mother:spouse,trait:['好奇','顽皮','端庄'][Math.floor(roll('trait',s.day,index)*3)]};
      n.children.push(child);
      log(person(s,spouse).name+'诞下'+(gender==='m'?'儿子':'女儿')+child.name+'。'+(index===0?'瓦伦家族有了新的继承人。':''));
    }
  }
}
export const protectedPerson=(s,id)=>id==="player"||!!CHARACTERS[id]?.resident||!!CHARACTERS[id]?.party||spouseId(s)===id;
const safe=(s,id)=>id==='player'||!!CHARACTERS[id]?.resident||!!CHARACTERS[id]?.party||spouseId(s)===id;
function refill(s,faction,seat){
  const n=N(s),taken=Object.values(aiOffices(s,faction)),key=seatById[seat].skill;
  const pick=everyone(s).filter(k=>k!=='player'&&alive(s,k)&&adult(s,k)&&person(s,k).faction===faction&&!person(s,k).wanderer&&!taken.includes(k)&&rulerOf(s,faction)!==k)
    .sort((a,b)=>skillOf(s,b,key)-skillOf(s,a,key))[0]||null;
  (n.offices[faction]??={})[seat]=pick;
  return pick;
}
function die(s,id,log){
  const n=N(s),c=person(s,id),age=ageOf(s,id),title=titleOf(s,id),realms=[...REALM_ORDER].filter(f=>rulerOf(s,f)===id);
  const held=REALM_ORDER.flatMap(f=>COUNCIL.filter(seat=>aiOffices(s,f)[seat.id]===id).map(seat=>[f,seat.id]));
  const fiefs=fiefsOf(s,id).filter(site=>SEATS[site].holder===id);
  n.dead[id]=s.day;
  n.court=n.court.filter(k=>k!==id);n.friends=n.friends.filter(k=>k!==id);
  for(const seat of Object.keys(n.council))if(n.council[seat]===id)delete n.council[seat];
  let text=title+c.name+'辞世，享年 '+age+' 岁。';
  for(const f of realms){
    const heir=successorOf(s,f,id);
    n.rulers[f]=heir;
    if(!heir){text+=REALMS[f].title+'后继无人，暂由议会摄理。';continue;}
    for(const seat of COUNCIL)if(aiOffices(s,f)[seat.id]===heir){(n.offices[f]??={})[seat.id]=null;held.push([f,seat.id]);}
    const law=REALMS[f].law;
    text+=law==='republic'?'船主议会推举'+person(s,heir).name+'为新任'+REALMS[f].rulerTitle+'。':
      law==='theocracy'?'晨钟诸修院推选'+person(s,heir).name+'为新任'+REALMS[f].rulerTitle+'。':
      person(s,heir).name+'继承'+REALMS[f].title+'，成为'+REALMS[f].rulerTitle+'。';
  }
  for(const [f,seat] of held){
    const next=refill(s,f,seat);
    if(next)text+=person(s,next).name+'接任'+f+seatById[seat].name+'。';
  }
  for(const site of fiefs)if(s.sites?.[site]?.faction===SEATS[site].faction){const lord=holderOf(s,site),kin=lord&&lord!==rulerOf(s,SEATS[site].faction);text+=placeName(site)+(kin?'由'+person(s,lord).name+'继承。':'收归'+(lord?person(s,lord).name:SEATS[site].faction)+'。');}
  log(text);
}
// Ends a peer's life at once and settles the succession. Campaign events and tests call it; the player cannot die here.
export function passAway(s,id,record=()=>{}){
  if(id==='player'||!alive(s,id))return false;
  die(s,id,text=>record(s,text,'council'));
  return true;
}
function yearly(s,log){
  const year=yearOf(s.day),n=N(s);
  for(const id of Object.keys(CHARACTERS)){
    const c=CHARACTERS[id];
    if(!alive(s,id))continue;
    const age=year-c.born;
    if(age===ADULT_AGE)log(c.name+'年满十六岁，已经成年。');
    if(safe(s,id))continue;
    const chance=age<50?0:age<60?.02+(age-50)*.006:Math.min(.5,.08+(age-60)*.02);
    if(chance&&roll('death',id,year)<chance)die(s,id,log);
  }
  for(const k of n.children)if(Math.floor((s.day-k.born)/YEAR_DAYS)===ADULT_AGE&&(s.day-k.born)%YEAR_DAYS<SEASON_DAYS)log(k.name+'年满十六岁，已经成年。');
}
function crown(s,log){
  const n=N(s);n.crowned=true;
  const {votes}=crownElection(s);let backers=0;
  for(const [e,pick] of votes){
    if(pick==='player'){remember(s,e,15,'拥立之功');backers++;}
    else remember(s,e,-10,'推举时属意他人');
  }
  const base=aiOffices(s,CROWN),filled=[];
  for(const seat of COUNCIL){
    const id=base[seat.id];
    if(!councilHolder(s,seat.id)&&id&&!Object.values(n.council).includes(id)){n.council[seat.id]=id;filled.push(seat.name+person(s,id).name);}
  }
  log('推举时 '+votes.length+' 位选侯中有 '+backers+' 位拥立了你。'+(filled.length?'王廷大臣转入你的议会：'+filled.join('、')+'。':''));
}
export function nobilityDay(s,record){
  const n=N(s),log=text=>record(s,text,'council');
  if(s.won&&!n.crowned)crown(s,log);
  const season=seasonOf(s.day),year=yearOf(s.day);
  if(year>n.year){n.year=year;yearly(s,log);}
  if(season>n.season){n.season=season;seasonal(s,log);}
}

// —— Presentation helpers shared by the ledger, the dialogue and the map ——
export function figureAt(s,site){
  const rank=id=>{
    const c=person(s,id);
    return (realmOf(s,id)?6:holderOf(s,site)===id?5:officeOf(s,id)||c.general?2:c.wanderer?0:1)+(c.figure?2:0);
  };
  return peersAt(s,site).filter(id=>adult(s,id)||person(s,id).figure).sort((a,b)=>rank(b)-rank(a))[0]||null;
}
export function profile(s,id){
  const c=person(s,id);if(!c)return null;
  const at=whereIs(s,id),site=at?.site||(at?.party==='player'?s.player.at:null);
  const place=c.place||(site?placeName(site)+' · '+(c.haunt||'客舍'):'随行营地');
  const house=c.house?HOUSES[c.house]:null;
  return {id,name:c.name,role:titleOf(s,id),place,look:c.look,coat:c.coat,skin:c.skin,hair:c.hair,crown:c.crown,beard:c.beard,gender:c.gender,
    aged:ageOf(s,id)>=45,trim:house?.colors[1],
    opening:c.opening||'幸会。路上辛苦了。',question:c.question||'近来可好？',answer:c.answer||'还过得去。诸领都不太平，能平安见面就是好事。',site};
}
export function houseOf(id){const c=CHARACTERS[id];return c?.house?HOUSES[c.house]:null;}
export function educationOf(c){return c.edu?skillNames[c.edu[0]]+'教育 · '+['','平庸','良好','优秀','卓越'][c.edu[1]]:'';}
export function playerSpouseName(s){const id=spouseId(s);return id?CHARACTERS[id].name:'';}
export function peerParty(s,partyId){return Object.keys(CHARACTERS).find(id=>CHARACTERS[id].party===partyId&&alive(s,id))||null;}
export function houseMembers(s,key){return everyone(s).filter(id=>person(s,id).house===key);}
export function houseHead(s,key){
  const members=houseMembers(s,key).filter(k=>alive(s,k)&&adult(s,k));
  const realm=members.find(k=>realmOf(s,k));if(realm)return realm;
  return members.sort((a,b)=>fiefsOf(s,b).length-fiefsOf(s,a).length||(person(s,a).gender==='m'?0:1)-(person(s,b).gender==='m'?0:1)||birth(s,a)-birth(s,b))[0]||null;
}

// The campaign's handle on the peers. Every change is written to the chronicle.
export function createNobility(game,record){
  const s=game.state;
  restoreNobility(s);
  const log=(text,kind='council')=>record(s,text,kind);
  return {
    profile:id=>profile(s,id),presence:id=>presence(s,id),interactions:id=>interactions(s,id),
    interact(key,id){const r=interact(s,key,id);if(r.ok)log(r.message);return r;},
    appoint(seat,id){const r=appoint(s,seat,id);if(r.ok)log(r.message);return r;},
    proposal:(id,reason)=>marriageOffer(s,id,{reason}),
    opinion:id=>opinionOf(s,id).value,kin:id=>kinLabel(s,'player',id),house:id=>houseOf(id),
    sync(){nobilityDay(s,record);}
  };
}
