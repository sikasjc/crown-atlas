// The lord's own life and reign, kept in state.realm: who sits in the chair now and who sat there before,
// health and stress, the lifestyle he studies, piety and dynasty renown, his schemes and the plots against him,
// his wars and truces, and what he has built in his own holdings. Everything here is plain data and checks;
// the rules that move it live in dynasty.js, schemes.js, wars.js and demesne.js. A damaged entry is dropped
// rather than refusing the save.

export const YEAR=28,SEASON=7,ADULT=16;
export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
// A stable hash keeps every chance the same after a save is reloaded.
export function roll(...parts){
  let h=2166136261;
  for(const ch of parts.join('|')){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}
  return ((h>>>0)%100000)/100000;
}
const whole=n=>Number.isSafeInteger(n);
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const text=(v,max=24)=>typeof v==='string'&&v.length>0&&v.length<=max;

export const SKILL_KEYS=['dip','mar','ste','int','lea','pro'];
export const LIFESTYLES={
  dip:{name:'外交',icon:'banner',blurb:'结交诸侯、斡旋和战，以言辞代替刀剑。'},
  mar:{name:'军事',icon:'swords',blurb:'治军、用兵、亲临阵前。'},
  ste:{name:'管理',icon:'coin',blurb:'理财、征税、经营自己的领地。'},
  int:{name:'谋略',icon:'feather',blurb:'耳目、把柄与暗处的刀。'},
  lea:{name:'学识',icon:'book',blurb:'医术、经义与教子之道。'}
};
// Each lifestyle is a chain of six perks bought in order with lifestyle experience.
const P=(key,tree,name,text)=>({key,tree,name,text});
export const PERKS=[
  P('amiable','dip','亲和','所有人物对你的好感 +5。'),
  P('envoy','dip','能言善辩','缔结盟约所需的势力好感由 30 降为 20。'),
  P('gifts','dip','礼尚往来','向人物赠礼的花费 −40%，赠礼所得好感 +50%。'),
  P('peacemaker','dip','和平使者','强制和约所需战争分数由 50 降为 35；敌方在战争分数 −60 以上即肯白和平。'),
  P('chancery','dip','远交近攻','宰相每季带来的势力好感 ×1.5（至少 +1）。'),
  P('fame','dip','名动天下','每七日威望 +1。'),
  P('discipline','mar','治军严明','队伍士气每日 +2。'),
  P('tactics','mar','兵法','野战与攻守战中全军战力 +6%。'),
  P('logistics','mar','养兵有方','队伍每日粮草消耗与每周军饷 −25%。'),
  P('siegecraft','mar','攻城专家','围攻设防城池时全军战力 +10%。'),
  P('renowned','mar','威名远扬','队伍人数上限 +10。'),
  P('champion','mar','万夫莫敌','领主亲自上阵时生命 +20%、劈砍伤害 +15%。'),
  P('thrift','ste','精打细算','领地建筑的造价 −15%。'),
  P('taxman','ste','税吏','领地建筑产出的银币与封臣的贡金 +25%。'),
  P('granary','ste','屯田','每日粮草 +2（尚无封地时 +1）。'),
  P('trader','ste','商贸通达','市集买价再 −5%，卖价再 +5%。'),
  P('domain','ste','王室领地','亲领封地上限 +2。'),
  P('treasury','ste','国库充盈','每日银币 +3。'),
  P('eyes','int','耳目','阴谋实力 +3；每日识破针对你的密谋的机会 +5%。'),
  P('shadows','int','隐秘','你的阴谋每日败露的机会 −40%。'),
  P('forger','int','罗织','“罗织把柄”的进展 ×1.5。'),
  P('dread','int','恐惧之名','心怀不满的人物对你发起密谋的机会减半。'),
  P('assassin','int','暗杀','“暗杀”得手的机会 +15%。'),
  P('omniscient','int','无所不知','针对你的密谋一经发起即被识破。'),
  P('scholar','lea','博闻','生活方式经验获取 +20%。'),
  P('tutor','lea','良师','子女成年时所受教育高一等。'),
  P('physician','lea','医术','健康 +10，伤病恢复快一倍。'),
  P('devout','lea','虔信','虔诚获取 +50%。'),
  P('polymath','lea','学者','六项能力各 +1。'),
  P('sage','lea','智者传承','王朝声望获取 +50%。')
];
export const PERK=Object.fromEntries(PERKS.map(p=>[p.key,p]));
export const perkCost=owned=>100+owned*35;

// Dynasty renown is earned by every head of the house and spent once on each legacy, which outlives its buyer.
export const LEGACIES=[
  {key:'blood',name:'血脉强健',cost:180,text:'历代家主健康 +10；配偶每季怀胎的机会 +15%。'},
  {key:'warfare',name:'尚武家风',cost:240,text:'野战与攻守战中全军战力 +5%；队伍人数上限 +6。'},
  {key:'law',name:'守土之道',cost:240,text:'亲领封地的守军每日多补充 1 人；领地建筑造价 −10%。'},
  {key:'kin',name:'纵横之术',cost:300,text:'所有人物对你的好感 +5；新君即位的不满减半。'},
  {key:'erudition',name:'治学传家',cost:300,text:'生活方式经验获取 +25%；子女成年时所受教育高一等。'},
  {key:'glory',name:'王者之风',cost:420,text:'每七日威望 +2；压力每日多消退 1 点。'}
];
export const LEGACY=Object.fromEntries(LEGACIES.map(l=>[l.key,l]));

// Lasting marks a reign can leave on the lord's body and mind.
export const CONDITIONS={
  wound:{name:'轻伤',health:-15,note:'刀口尚未愈合。'},
  grave:{name:'重伤',health:-30,note:'伤及筋骨，需要静养。'},
  maimed:{name:'伤残',health:-10,note:'旧伤落下了病根，武艺 −2。',lasting:true},
  ill:{name:'染病',health:-20,note:'高烧不退。'},
  drunk:{name:'嗜酒',health:-8,note:'压力之下借酒浇愁。压力每日多消退 1 点。',lasting:true},
  gloom:{name:'忧郁',health:-4,note:'郁郁寡欢，生活方式经验 −20%。',lasting:true}
};
export const SCHEME_KINDS=['sway','fabricate','murder'];
export const CASUS=['claim','conquest','defense','reclaim'];
export const BUILDINGS={
  farms:{name:'农庄',icon:'wheat',text:'每日粮草 +{n}，当地存粮 +{n}。'},
  market:{name:'市集',icon:'coin',text:'每七日银币 +{6n}，当地繁荣成交 +{2n}。'},
  barracks:{name:'兵营',icon:'swords',text:'守军上限 +{10n}，每日补充 +{n}。'},
  chapel:{name:'圣堂',icon:'star',text:'每七日虔诚 +{2n}，晨钟教团好感每季 +{n}。'}
};
export const BUILD_COST=[0,60,120,200],BUILD_DAYS=[0,5,9,14];

function blank(s){
  return {v:1,ruler:null,ancestors:[],dowager:null,regent:null,since:1,generation:1,ended:null,
    conditions:{},stress:0,lifestyle:{focus:null,xp:0,perks:[]},piety:0,renown:0,legacies:[],
    activities:{},education:{},schooled:{},suitors:[],matches:{},
    hooks:{},held:{},scheme:null,plots:[],schemeSerial:0,
    wars:[],truces:{},warSerial:0,
    buildings:{},vassals:{},
    noted:{},taxDay:0};
}
const skillsOk=v=>plain(v)&&SKILL_KEYS.every(k=>whole(v[k])&&v[k]>=0&&v[k]<=40);
const traitsOk=v=>Array.isArray(v)&&v.length<=6&&v.every(t=>text(t,6));
function personOk(v){
  return plain(v)&&text(v.name,16)&&['m','f'].includes(v.gender)&&traitsOk(v.traits)&&skillsOk(v.skills)&&
    (v.born===undefined||whole(v.born))&&(v.bornDay===undefined||whole(v.bornDay))&&(v.born!==undefined||v.bornDay!==undefined);
}
const copyPerson=v=>{
  const out={name:v.name,gender:v.gender,traits:[...v.traits],skills:{...v.skills}};
  for(const k of ['born','bornDay','died','diedDay'])if(whole(v[k]))out[k]=v[k];
  for(const k of ['father','mother','spouse','from','title'])if(text(v[k],16))out[k]=v[k];
  if(Array.isArray(v.edu)&&SKILL_KEYS.includes(v.edu[0])&&whole(v.edu[1])&&v.edu[1]>=1&&v.edu[1]<=4)out.edu=[v.edu[0],v.edu[1]];
  return out;
};

export function restoreRealm(s){
  const saved=plain(s.realm)?s.realm:{},r=blank(s),day=n=>whole(n)&&n>=0&&n<=s.day;
  if(personOk(saved.ruler))r.ruler=copyPerson(saved.ruler);
  if(Array.isArray(saved.ancestors))r.ancestors=saved.ancestors.filter(a=>personOk(a)&&/^anc\d+$/.test(a.id)).slice(0,24).map(a=>({id:a.id,...copyPerson(a),reign:Array.isArray(a.reign)&&a.reign.length===2&&a.reign.every(day)?[...a.reign]:[1,1],cause:text(a.cause,12)?a.cause:'辞世'}));
  if(text(saved.dowager,16))r.dowager=saved.dowager;
  if(text(saved.regent,16))r.regent=saved.regent;
  if(day(saved.since)&&saved.since>=1)r.since=saved.since;
  if(whole(saved.generation)&&saved.generation>=1&&saved.generation<=40)r.generation=saved.generation;
  if(plain(saved.ended)&&day(saved.ended.day)&&text(saved.ended.cause,40))r.ended={day:saved.ended.day,cause:saved.ended.cause};
  if(plain(saved.conditions))for(const [k,until] of Object.entries(saved.conditions))if(CONDITIONS[k]&&whole(until)&&until>=0)r.conditions[k]=until;
  if(whole(saved.stress))r.stress=clamp(saved.stress,0,400);
  const life=plain(saved.lifestyle)?saved.lifestyle:{};
  if(LIFESTYLES[life.focus])r.lifestyle.focus=life.focus;
  if(whole(life.xp)&&life.xp>=0)r.lifestyle.xp=Math.min(life.xp,99999);
  if(Array.isArray(life.perks))r.lifestyle.perks=[...new Set(life.perks.filter(k=>PERK[k]))];
  for(const k of ['piety','renown'])if(whole(saved[k])&&saved[k]>=0)r[k]=Math.min(saved[k],999999);
  if(Array.isArray(saved.legacies))r.legacies=[...new Set(saved.legacies.filter(k=>LEGACY[k]))];
  if(plain(saved.activities))for(const [k,d] of Object.entries(saved.activities))if(text(k,12)&&day(d))r.activities[k]=d;
  if(plain(saved.education))for(const [k,f] of Object.entries(saved.education))if(/^heir\d+$/.test(k)&&LIFESTYLES[f])r.education[k]=f;
  if(plain(saved.schooled))for(const [k,v] of Object.entries(saved.schooled))if(/^heir\d+$/.test(k)&&Array.isArray(v)&&LIFESTYLES[v[0]]&&whole(v[1])&&v[1]>=1&&v[1]<=4)r.schooled[k]=[v[0],v[1]];
  if(Array.isArray(saved.suitors))r.suitors=saved.suitors.filter(v=>personOk(v)&&/^suit\d+$/.test(v.id)&&text(v.house,12)&&text(v.faction,8)&&whole(v.dowry)).slice(0,16)
    .map(v=>({id:v.id,...copyPerson(v),house:v.house,faction:v.faction,dowry:v.dowry,title:text(v.title,8)?v.title:'贵族',married:text(v.married,16)?v.married:null}));
  if(plain(saved.matches))for(const [k,v] of Object.entries(saved.matches))if(/^heir\d+$/.test(k)&&text(v,16))r.matches[k]=v;
  for(const key of ['hooks','held'])if(plain(saved[key]))for(const [id,h] of Object.entries(saved[key]))
    if(text(id,16)&&plain(h)&&typeof h.strong==='boolean'&&whole(h.until)&&text(h.why,24))r[key][id]={strong:h.strong,until:h.until,why:h.why,...(whole(h.last)?{last:h.last}:{})};
  const sc=saved.scheme;
  if(plain(sc)&&SCHEME_KINDS.includes(sc.kind)&&text(sc.target,16)&&whole(sc.progress)&&sc.progress>=0&&sc.progress<=100&&day(sc.start))
    r.scheme={kind:sc.kind,target:sc.target,progress:sc.progress,start:sc.start};
  if(Array.isArray(saved.plots))r.plots=saved.plots.filter(v=>plain(v)&&['murder','fabricate'].includes(v.kind)&&text(v.by,16)&&whole(v.progress)&&v.progress>=0&&v.progress<=100&&typeof v.found==='boolean'&&day(v.start))
    .slice(0,4).map(v=>({kind:v.kind,by:v.by,progress:v.progress,found:v.found,start:v.start}));
  if(whole(saved.schemeSerial)&&saved.schemeSerial>=0)r.schemeSerial=saved.schemeSerial;
  if(Array.isArray(saved.wars))r.wars=saved.wars.filter(w=>plain(w)&&/^war\d+$/.test(w.id)&&text(w.enemy,8)&&CASUS.includes(w.cb)&&typeof w.attacker==='boolean'&&
    (w.target===null||text(w.target,16))&&whole(w.score)&&Math.abs(w.score)<=100&&day(w.start)&&Array.isArray(w.taken)&&Array.isArray(w.lost))
    .slice(0,6).map(w=>({id:w.id,enemy:w.enemy,cb:w.cb,attacker:w.attacker,target:w.target,score:w.score,start:w.start,
      taken:w.taken.filter(x=>text(x,16)).slice(0,40),lost:w.lost.filter(x=>text(x,16)).slice(0,40),battles:whole(w.battles)?w.battles:0,offer:day(w.offer)?w.offer:0}));
  if(plain(saved.truces))for(const [f,d] of Object.entries(saved.truces))if(text(f,8)&&whole(d)&&d>s.day)r.truces[f]=d;
  if(whole(saved.warSerial)&&saved.warSerial>=0)r.warSerial=saved.warSerial;
  if(plain(saved.buildings))for(const [site,list] of Object.entries(saved.buildings)){
    if(!text(site,16)||!plain(list))continue;
    for(const [k,b] of Object.entries(list))if(BUILDINGS[k]&&plain(b)&&whole(b.level)&&b.level>=0&&b.level<=3&&whole(b.until)&&b.until>=0&&(b.level>0||b.until>0))
      (r.buildings[site]??={})[k]={level:b.level,until:b.until};
  }
  if(plain(saved.vassals))for(const [site,id] of Object.entries(saved.vassals))if(text(site,16)&&text(id,16))r.vassals[site]=id;
  if(plain(saved.noted))for(const [k,d] of Object.entries(saved.noted))if(text(k,24)&&day(d))r.noted[k]=d;
  if(day(saved.taxDay))r.taxDay=saved.taxDay;
  s.realm=r;
  return r;
}
export const R=s=>s.realm||restoreRealm(s);

export const hasPerk=(s,key)=>!s.tutorial&&!!s.realm?.lifestyle?.perks?.includes(key);
export const hasLegacy=(s,key)=>!s.tutorial&&!!s.realm?.legacies?.includes(key);
export const condition=(s,key)=>!!s.realm&&Object.hasOwn(s.realm.conditions,key);
// Effects other modules read. Each one returns a neutral value in a practice lesson.
export const combatBonus=s=>(hasPerk(s,'tactics')?.06:0)+(hasLegacy(s,'warfare')?.05:0);
export const siegeBonus=s=>hasPerk(s,'siegecraft')?.1:0;
export const capBonus=s=>(hasPerk(s,'renowned')?10:0)+(hasLegacy(s,'warfare')?6:0);
export const upkeepFactor=s=>hasPerk(s,'logistics')?.75:1;
export const tradeEdge=s=>hasPerk(s,'trader')?.05:0;
export const allianceNeed=s=>hasPerk(s,'envoy')?20:30;
export const giftFactor=s=>hasPerk(s,'gifts')?{cost:.6,gain:1.5}:{cost:1,gain:1};
export const chancelloryFactor=s=>hasPerk(s,'chancery')?1.5:1;
export function heroEdge(s){
  const champion=hasPerk(s,'champion'),maimed=condition(s,'maimed');
  return {hp:champion?1.2:1,strike:(champion?1.15:1)*(maimed?.9:1)};
}
