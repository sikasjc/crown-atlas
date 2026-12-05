// Wars between the lord and a realm. A war needs a cause (a claim on a county, an old grievance, or plain conquest),
// keeps a score from battles and occupations, and ends in a treaty that leaves a truce behind it.
// The armies themselves are the ones already on the map: while a war lasts, that realm's companies are hostile.
import {R,roll,clamp,YEAR,SEASON,hasPerk} from './realm-state.js';
import {standing,changeFavor} from './diplomacy.js';
import {claimOn} from './titles.js';
import {PLACES} from './nobles.js';

export const WAR_FACTIONS=['瓦伦家族','灰杉家族','潮汐商盟','晨钟教团','苍岭王国','琥珀王国'];
export const CB_INFO={
  claim:{name:'法理宣称',text:'凭你对该伯爵领的宣称开战。得胜后伯爵领归你。'},
  reclaim:{name:'收复失地',text:'夺回从你手里抢走的领地。'},
  conquest:{name:'征服',text:'以武力扩张。需“有名之士”名望（20 威望），开战即失 5 威望，诸侯侧目。'},
  defense:{name:'保卫领土',text:'对方向你宣战。守住目标即可。'}
};
const TRUCE=YEAR;
const ok=(message,extra={})=>({ok:true,message,...extra});
const no=message=>({ok:false,message});
const enforceNeed=s=>hasPerk(s,'peacemaker')?35:50;
const whiteFloor=s=>hasPerk(s,'peacemaker')?-60:-20;
const placeName=id=>PLACES[id]||id;

export const atWar=(s,f)=>!s.tutorial&&!!f&&!!s.realm?.wars?.some(w=>w.enemy===f);
export const warWith=(s,f)=>s.realm?.wars?.find(w=>w.enemy===f)||null;
export const truceWith=(s,f)=>{const d=s.realm?.truces?.[f];return d&&d>s.day?d:0;};

function sitesOf(s,f,sites){return sites.filter(site=>s.sites[site.id]?.faction===f);}
// Every reason the lord has to march on a realm right now, each naming the county it is about.
export function casusBelli(s,f,sites,focus=null){
  const p=s.player,out=[];
  if(!p.faction||f===p.faction)return out;
  for(const site of sitesOf(s,f,sites)){
    const m=s.sites[site.id];
    const claim=claimOn(s,site.id);
    if(claim)out.push({cb:'claim',target:site.id,label:CB_INFO.claim.name+' · '+site.name,note:claim});
    else if(m.counterclaim?.faction===p.faction)out.push({cb:'reclaim',target:site.id,label:CB_INFO.reclaim.name+' · '+site.name,note:site.name+'原属'+p.faction+'，被'+f+'夺走'});
  }
  const own=sitesOf(s,f,sites),fiercest=own.find(site=>site.id===focus)||own.sort((a,b)=>s.sites[a.id].garrison-s.sites[b.id].garrison)[0];
  if(fiercest)out.push({cb:'conquest',target:fiercest.id,label:CB_INFO.conquest.name+' · '+fiercest.name,note:CB_INFO.conquest.text,conquest:true});
  return out;
}
export function warBar(s,f){
  const p=s.player;
  if(s.tutorial)return '新手教程中不宣战';
  if(!p.faction)return '须先宣誓效忠或自立旗号';
  if(f===p.faction)return '不能向本家宣战';
  if(atWar(s,f))return '已与'+f+'交战';
  const t=truceWith(s,f);if(t)return '与'+f+'的停战协议尚有 '+(t-s.day)+' 日';
  if(R(s).wars.length>=3)return '同时至多进行三场战争';
  if(s.realm?.ended)return '王朝已经终结';
  return '';
}
export function declareWar(s,f,cb,target,sites,record=()=>{}){
  const bar=warBar(s,f);if(bar)return no(bar+'。');
  const option=casusBelli(s,f,sites,target).find(o=>o.cb===cb&&o.target===target);
  if(!option)return no('没有对'+f+'开战的正当理由。');
  const p=s.player,r=R(s);
  if(cb==='conquest'){
    if(p.renown<20)return no('征服战需要“有名之士”的名望（20 威望）。');
    p.renown-=5;
    for(const other of WAR_FACTIONS)if(other!==f&&other!==p.faction)changeFavor(s,other,-5);
  }
  const allied=!!s.relations?.[f];
  if(allied){delete s.relations[f];p.renown=Math.max(0,p.renown-8);}
  changeFavor(s,f,-(allied?50:30));
  const war={id:'war'+(++r.warSerial),enemy:f,cb,attacker:true,target,score:0,start:s.day,taken:[],lost:[],battles:0,offer:0};
  r.wars.push(war);
  const msg='你以“'+CB_INFO[cb].name+'”为名向'+f+'宣战，目标：'+placeName(target)+'。'+(allied?'你撕毁了与对方的盟约，威望 −8。':'')+(cb==='conquest'?'以征服为名兴兵，威望 −5，诸侯好感 −5。':'')+'在战争期间，'+f+'的部队与你为敌。';
  record(s,msg,'war');
  return ok(msg,{war});
}

// Battles, sieges and lost holdings move the score of the war with the realm concerned.
export function warEvent(s,f,kind,site=null,record=()=>{}){
  const w=warWith(s,f);if(!w||s.tutorial)return '';
  let delta=0,why='';
  if(kind==='field-win'){delta=10;w.battles++;why='野战得胜';}
  if(kind==='field-loss'){delta=-10;w.battles++;why='野战失利';}
  if(kind==='take'){delta=site===w.target?30:12;if(site&&!w.taken.includes(site))w.taken.push(site);w.lost=w.lost.filter(x=>x!==site);why='攻占'+placeName(site);}
  if(kind==='lose'){delta=site===w.target?-30:-15;if(site&&!w.lost.includes(site))w.lost.push(site);w.taken=w.taken.filter(x=>x!==site);why='失去'+placeName(site);}
  if(!delta)return '';
  w.score=clamp(w.score+delta,-100,100);
  return ' 对'+f+'的战争分数 '+(delta>0?'+':'')+delta+'（'+why+'），现为 '+w.score+'。';
}

function endWar(s,w,record,text){
  const r=R(s);r.wars=r.wars.filter(x=>x!==w);r.truces[w.enemy]=s.day+TRUCE;
  record(s,text+' 双方停战 '+TRUCE+' 日。','war');
  return text;
}
export function peaceTerms(s,w){
  const need=enforceNeed(s),floor=whiteFloor(s),age=s.day-w.start;
  return [
    {key:'enforce',label:w.attacker?'强迫对方签约':'迫使对方罢兵',note:w.attacker?placeName(w.target)+'割让给你，威望 +8':'对方放弃对'+placeName(w.target)+'的要求，威望 +6，赔款 40 银币',
      reason:w.score>=need?'':'战争分数需达 '+need+'（现为 '+w.score+'）'},
    {key:'white',label:'白和平',note:'各自罢兵，战果维持现状',reason:age<SEASON?'开战未满 '+SEASON+' 日，对方不肯议和':w.score<floor?'对方占优，不肯白和平（分数需在 '+floor+' 以上）':''},
    {key:'surrender',label:'认输求和',note:w.attacker?'交还攻占的领地，赔款至多 60 银币，威望 −10':'交出'+placeName(w.target)+'，威望 −10',reason:''}
  ];
}
export function makePeace(s,id,key,transfer,record=()=>{}){
  const w=R(s).wars.find(x=>x.id===id);if(!w)return no('这场战争已经结束。');
  const term=peaceTerms(s,w).find(t=>t.key===key);if(!term)return no('没有这项和约。');
  if(term.reason)return no(term.reason+'。');
  const p=s.player;
  if(key==='enforce'){
    if(s.ambitions&&!s.tutorial)s.ambitions.flags.victory=true;
    if(w.attacker){
      const m=s.sites[w.target],note=m&&m.faction!==p.faction?transfer(w.target,p.faction):'';
      p.renown+=8;changeFavor(s,w.enemy,-10);
      return ok(endWar(s,w,record,w.enemy+'在和约上落印，'+placeName(w.target)+'归你所有。'+(note||'')+'威望 +8。'));
    }
    p.renown+=6;p.silver+=40;
    return ok(endWar(s,w,record,w.enemy+'罢兵求和，放弃了对'+placeName(w.target)+'的要求，赔款 40 银币，威望 +6。'));
  }
  if(key==='white')return ok(endWar(s,w,record,'你与'+w.enemy+'议定白和平，各自收兵。'));
  // Surrender
  p.renown=Math.max(0,p.renown-10);
  if(w.attacker){
    const fine=Math.min(60,p.silver);p.silver-=fine;
    const back=w.taken.filter(site=>s.sites[site]?.faction===p.faction).map(site=>transfer(site,w.enemy)).join('');
    return ok(endWar(s,w,record,'你向'+w.enemy+'认输，赔款 '+fine+' 银币，威望 −10。'+back));
  }
  const lost=s.sites[w.target]?.faction===p.faction?transfer(w.target,w.enemy):'';
  return ok(endWar(s,w,record,'你向'+w.enemy+'认输求和，威望 −10。'+lost));
}

// Each week a held objective tells in the score; realms with a grievance and the strength for it declare on the lord.
export function warsDay(s,sites,transfer,record){
  if(s.tutorial)return;
  const r=R(s),p=s.player;
  for(const f of Object.keys(r.truces))if(r.truces[f]<=s.day)delete r.truces[f];
  if((s.day-1)%SEASON!==0)return;
  for(const w of [...r.wars]){
    if(w.enemy===p.faction||!p.faction){r.wars=r.wars.filter(x=>x!==w);continue;}
    const held=s.sites[w.target]?.faction===p.faction;
    w.score=clamp(w.score+(w.attacker?(held?6:-2):(held?4:-6)),-100,100);
    if(w.score<=-100){
      record(s,w.enemy+'在战场上彻底压倒了你。',"war");
      makePeace(s,w.id,'surrender',transfer,record);continue;
    }
    if(w.score>=100){
      record(s,w.enemy+'已无力再战，被迫接受你的条件。','war');
      makePeace(s,w.id,'enforce',transfer,record);continue;
    }
    // The defender's own commanders press for terms once the war goes their way.
    if(!w.attacker&&w.score<=-enforceNeed(s)-10){
      record(s,w.enemy+'挟战果逼你签约。','war');
      makePeace(s,w.id,'surrender',transfer,record);
    }
  }
  if(!p.faction||r.wars.length>=2||s.day<YEAR)return;
  for(const f of WAR_FACTIONS){
    if(f===p.faction||atWar(s,f)||truceWith(s,f)||s.relations?.[f])continue;
    if(standing(s,f)>-45)continue;
    const grievance=sites.find(site=>s.sites[site.id]?.faction===p.faction&&s.sites[site.id]?.counterclaim?.faction===f);
    if(!grievance||roll('declare',f,s.day)>.35)continue;
    const war={id:'war'+(++r.warSerial),enemy:f,cb:'defense',attacker:false,target:grievance.id,score:0,start:s.day,taken:[],lost:[],battles:0,offer:0};
    r.wars.push(war);
    record(s,f+'以收复'+grievance.name+'为名向你宣战！守住'+grievance.name+'、击败来犯之敌，或在“王朝与生活 → 战争”中议和。','war');
    break;
  }
}
export function warView(s,sites){
  const r=R(s);
  return {wars:r.wars.map(w=>({...w,cbName:CB_INFO[w.cb].name,targetName:placeName(w.target),terms:peaceTerms(s,w)})),
    truces:Object.entries(r.truces).filter(([,d])=>d>s.day).map(([f,d])=>({faction:f,days:d-s.day})),
    targets:WAR_FACTIONS.filter(f=>f!==s.player.faction&&sites.some(site=>s.sites[site.id]?.faction===f))
      .map(f=>({faction:f,standing:standing(s,f),bar:warBar(s,f),causes:casusBelli(s,f,sites)}))};
}
