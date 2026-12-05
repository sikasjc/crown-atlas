// The life of the head of house Valen: health and stress, the lifestyle he studies, piety and pastimes,
// the education of his children, matches for the family, and what happens to the house when he dies.
import {R,roll,clamp,YEAR,SEASON,ADULT,LIFESTYLES,PERKS,PERK,perkCost,LEGACIES,LEGACY,CONDITIONS,hasPerk,hasLegacy,condition} from './realm-state.js';
import {person,alive,ageOf,adult,lineOf,everyone,spouseId,titleOf,councilHolder,courtList,peersAt,honor,holderOf,yearOf,schoolingOf,focusOf,fiefsOf,kinClass,kinLabel,relationPath} from './nobility.js';
import {CHARACTERS,HOUSES,TRAITS,PLACES} from './nobles.js';
import {changeFavor,standing} from './diplomacy.js';
import {titleHolder} from './titles.js';

const CHURCH='晨钟教团';
const DIPLOMATIC=['瓦伦家族','灰杉家族','潮汐商盟','晨钟教团','苍岭王国','琥珀王国'];
const ok=(message,extra={})=>({ok:true,message,...extra});
const no=message=>({ok:false,message});

// —— Health and stress ——
export const stressLevel=s=>{const v=R(s).stress;return v>=300?3:v>=200?2:v>=100?1:0;};
export const STRESS_NAMES=['平静','焦虑','心力交瘁','濒临崩溃'];
export function healthOf(s){
  const r=R(s),age=ageOf(s,'player'),lines=[['底子',100]];
  if(age>35)lines.push(['年岁 '+age,-Math.round((age-35)*1.6)]);
  for(const [k,until] of Object.entries(r.conditions))if(CONDITIONS[k]&&(until===0||until>=s.day))lines.push([CONDITIONS[k].name,CONDITIONS[k].health]);
  const level=stressLevel(s);if(level)lines.push(['压力 · '+STRESS_NAMES[level],-level*6]);
  if(hasPerk(s,'physician'))lines.push(['医术',10]);
  if(hasLegacy(s,'blood'))lines.push(['王朝 · 血脉强健',10]);
  const value=clamp(lines.reduce((n,[,v])=>n+v,0),0,100);
  return {value,label:value>=80?'强健':value>=60?'良好':value>=40?'尚可':value>=20?'虚弱':'垂危',lines};
}
// Acting against one's own nature wears a lord down. Callers pass the traits that object and the weight.
export function strain(s,amount,reason,record){
  if(s.tutorial||!amount)return '';
  const r=R(s);r.stress=clamp(r.stress+amount,0,400);
  const note=reason+(amount>0?'，压力 +'+amount:'，压力 '+amount);
  return note;
}
export function traitStrain(s,table){
  const traits=person(s,'player').traits;let total=0;const why=[];
  for(const [trait,n] of Object.entries(table))if(traits.includes(trait)){total+=n;why.push(trait);}
  return {total,why};
}
function heal(s,record){
  const r=R(s);
  for(const [k,until] of Object.entries(r.conditions)){
    if(until===0||until>=s.day)continue;
    delete r.conditions[k];
    record(s,'领主的'+CONDITIONS[k].name+'已经痊愈。','council');
  }
}
export function wound(s,severity,record=()=>{}){
  if(s.tutorial)return '';
  const r=R(s),slow=hasPerk(s,'physician')?.5:1;
  if(severity==='grave'||severity==='maim'){r.conditions.grave=s.day+Math.round(28*slow);delete r.conditions.wound;}
  else r.conditions.wound=Math.max(r.conditions.wound||0,s.day+Math.round(10*slow));
  if(severity==='maim')r.conditions.maimed=0;
  const text={light:'领主受了轻伤，需休养十日。',grave:'领主身负重伤，伤筋动骨。',maim:'领主身负重伤，落下了终身的伤残。'}[severity]||'';
  record(s,text,'war');
  return text;
}
// A lord who fell on the field may not get up again. The chance is small and grows with old wounds and age.
export function fallInBattle(s,record=()=>{}){
  if(s.tutorial)return '';
  const r=R(s),h=roll('fall',s.day,s.battleSerial,r.generation),graveBefore=condition(s,'grave')&&r.conditions.grave>=s.day;
  const lethal=.012+(graveBefore?.08:0)+(ageOf(s,'player')>50?.02:0);
  if(h<lethal){rulerDies(s,'阵亡',record);return ' 领主倒在了阵中，再也没有起来。';}
  const severity=h<lethal+.05?'maim':h<lethal+.3?'grave':'light';
  return ' '+wound(s,severity);
}
function breakdown(s,record){
  const r=R(s),traits=person(s,'player').traits;
  const kind=(traits.includes('勇敢')||traits.includes('暴躁')||traits.includes('合群'))&&!r.conditions.drunk?'drunk':!r.conditions.gloom?'gloom':null;
  r.stress=150;
  if(kind)r.conditions[kind]=0;
  record(s,'重压之下，领主终于崩溃了。'+(kind==='drunk'?'他开始借酒浇愁（嗜酒）。':kind==='gloom'?'从此郁郁寡欢（忧郁）。':'这一次只是大病了一场。'),'council');
  if(!kind)r.conditions.ill=s.day+10;
}

// —— Lifestyle ——
export function xpRate(s){
  const r=R(s),focus=r.lifestyle.focus;if(!focus)return 0;
  const skill=person(s,'player').skills[focus]||0;
  let rate=(3+skill*.5)*(hasPerk(s,'scholar')?1.2:1)*(hasLegacy(s,'erudition')?1.25:1)*(condition(s,'gloom')?.8:1);
  return Math.max(1,Math.floor(rate));
}
export function lifestyleView(s){
  const r=R(s),owned=r.lifestyle.perks,next=perkCost(owned.length);
  return {focus:r.lifestyle.focus,xp:r.lifestyle.xp,next,rate:xpRate(s),trees:Object.entries(LIFESTYLES).map(([key,info])=>{
    const perks=PERKS.filter(p=>p.tree===key),have=perks.filter(p=>owned.includes(p.key)).length;
    return {key,...info,skill:person(s,'player').skills[key],perks:perks.map((p,i)=>({...p,owned:owned.includes(p.key),ready:i===have,locked:i>have}))};
  })};
}
export function setFocus(s,key){
  if(s.tutorial)return no('新手教程中不修习生活方式。');
  if(!LIFESTYLES[key])return no('没有这种生活方式。');
  const r=R(s);
  if(r.lifestyle.focus===key)return no('你已经在修习'+LIFESTYLES[key].name+'。');
  r.lifestyle.focus=key;
  return ok('你开始专注于'+LIFESTYLES[key].name+'之道。每日积累经验，可用来领悟'+LIFESTYLES[key].name+'专长。');
}
export function takePerk(s,key){
  const r=R(s),p=PERK[key];
  if(s.tutorial||!p)return no('没有这项专长。');
  if(r.lifestyle.perks.includes(key))return no('你已经领悟了'+p.name+'。');
  const chain=PERKS.filter(x=>x.tree===p.tree),index=chain.indexOf(p);
  if(chain.slice(0,index).some(x=>!r.lifestyle.perks.includes(x.key)))return no('须先领悟'+chain[index-1].name+'。');
  const cost=perkCost(r.lifestyle.perks.length);
  if(r.lifestyle.xp<cost)return no('生活方式经验不足（需 '+cost+'，现有 '+r.lifestyle.xp+'）。');
  r.lifestyle.xp-=cost;r.lifestyle.perks.push(key);
  return ok('你领悟了'+LIFESTYLES[p.tree].name+'专长「'+p.name+'」：'+p.text);
}
export function takeLegacy(s,key){
  const r=R(s),l=LEGACY[key];
  if(s.tutorial||!l)return no('没有这项王朝传承。');
  if(r.legacies.includes(key))return no('瓦伦王朝已经确立了'+l.name+'。');
  if(r.renown<l.cost)return no('王朝声望不足（需 '+l.cost+'，现有 '+r.renown+'）。');
  r.renown-=l.cost;r.legacies.push(key);
  return ok('瓦伦王朝确立传承「'+l.name+'」：'+l.text+' 此后历代家主都将受益。');
}
export function dynastyIncome(s){
  const held=book=>Object.values(book||{}).filter(v=>v?.id==='player').length;
  const n=1+held(s.titles?.duchy)+2*held(s.titles?.kingdom)+(s.won?2:0)+Math.floor(fiefsOf(s,'player').length/3);
  return Math.round(n*(hasPerk(s,'sage')?1.5:1));
}

// —— Piety and pastimes ——
const pietyGain=(s,n)=>Math.round(n*(hasPerk(s,'devout')?1.5:1));
export function gainPiety(s,n){const r=R(s),g=pietyGain(s,n);r.piety+=g;return g;}
const ACTIVITY_INFO={
  feast:{name:'设宴款待',cool:14,cost:{silver:50,food:15},text:'宴请宫廷与在场诸侯：宾客好感 +10、威望 +5、压力大减。'},
  hunt:{name:'出城狩猎',cool:10,cost:{silver:20},text:'策马行猎：压力下降，可能猎得珍兽扬名，也可能受伤。'},
  pilgrimage:{name:'修院朝圣',cool:28,cost:{silver:40},text:'在修院祈祷静修：虔诚 +40、晨钟教团好感 +5、压力大减，或可戒除恶习。'},
  alms:{name:'施舍贫民',cool:7,cost:{silver:30},text:'向穷人施粥舍衣：虔诚 +15、威望 +2、压力 −20。'},
  blessing:{name:'请教团祝福',cool:21,cost:{piety:60},text:'晨钟修士为你的旗帜祝圣：士气 +10，二十一日内全军战力 +4%。'}
};
export const ACTIVITIES=ACTIVITY_INFO;
export const blessed=s=>!s.tutorial&&s.day-(R(s).activities.blessing??-99)<21;
function where(s){
  const p=s.player;
  if(s.sea?.aboard)return '请先在港口下船。';
  return '';
}
function activityBar(s,key){
  const r=R(s),info=ACTIVITY_INFO[key],p=s.player;
  if(s.tutorial)return '新手教程中不举办活动';
  if(r.ended)return '王朝已经终结';
  const last=r.activities[key];
  if(last!==undefined&&s.day-last<info.cool)return '距上次'+info.name+'不足 '+info.cool+' 日（还需 '+(info.cool-(s.day-last))+' 日）';
  const away=where(s);if(away)return away;
  if(key==='feast'){
    const here=p.at&&s.sites[p.at];
    if(!here)return '须在聚落中设宴';
    if(!(holderOf(s,p.at)==='player'||(p.faction&&here.faction===p.faction)))return '须在本家或亲领的聚落设宴';
  }
  if(key==='pilgrimage'&&!['dawnabbey','lampabbey'].includes(p.at))return '须前往晨钟修院或长明修院';
  if(key==='alms'&&!p.at)return '须在聚落中施舍';
  if(info.cost.silver&&p.silver<info.cost.silver)return '尚缺 '+(info.cost.silver-p.silver)+' 银币（需 '+info.cost.silver+'）';
  if(info.cost.food&&p.food<info.cost.food)return '尚缺 '+(info.cost.food-p.food)+' 粮草（需 '+info.cost.food+'）';
  if(info.cost.piety&&r.piety<info.cost.piety)return '虔诚不足（需 '+info.cost.piety+'，现有 '+r.piety+'）';
  return '';
}
export function activityView(s){
  return Object.entries(ACTIVITY_INFO).map(([key,info])=>({key,...info,reason:activityBar(s,key),last:R(s).activities[key]??null}));
}
function guestsOf(s){
  const here=s.player.at?peersAt(s,s.player.at):[];
  return [...new Set([...courtList(s),...here])].filter(id=>id!=='player'&&alive(s,id)&&adult(s,id)).slice(0,8);
}
export function holdActivity(s,key,record=()=>{}){
  const info=ACTIVITY_INFO[key];if(!info)return no('没有这项活动。');
  const reason=activityBar(s,key);if(reason)return no(reason+'。');
  const r=R(s),p=s.player,traits=person(s,'player').traits,luck=roll(key,s.day,r.generation,p.renown);
  if(info.cost.silver)p.silver-=info.cost.silver;if(info.cost.food)p.food-=info.cost.food;if(info.cost.piety)r.piety-=info.cost.piety;
  r.activities[key]=s.day;
  const lines=[];let relief=0;
  if(key==='feast'){
    const guests=guestsOf(s);
    for(const id of guests)honor(s,id,10,'宴会款待');
    p.renown+=5;r.lifestyle.xp+=r.lifestyle.focus==='dip'?40:0;
    relief=traits.includes('孤僻')?-15:traits.includes('合群')?90:60;
    lines.push('你在'+(s.sites[p.at]?placeName(s,p.at):'营中')+'大宴宾客，'+(guests.length?guests.length+' 位宾客好感 +10':'可惜没有贵客赴宴')+'，威望 +5。');
    const outsider=guests.find(id=>!courtList(s).includes(id));
    if(luck<.28&&outsider){r.hooks[outsider]={strong:false,until:s.day+YEAR*2,why:'宴间失言'};lines.push(person(s,outsider).name+'酒后失言，被你抓住了把柄。');}
    else if(luck<.48){p.renown+=3;lines.push('席间举行了比武助兴，你的骑士拔得头筹（威望 +3）。');}
    else if(luck<.62&&guests.length>1){const sour=guests[Math.floor(luck*100)%guests.length];honor(s,sour,-10,'席间失和');lines.push(person(s,sour).name+'与旁人争执，愤而离席（好感 −10）。');}
  }
  if(key==='hunt'){
    const pro=person(s,'player').skills.pro||0;
    relief=traits.includes('懦弱')?20:traits.includes('勇敢')?65:45;r.lifestyle.xp+=r.lifestyle.focus==='mar'?30:0;
    if(luck<.07+Math.max(0,.06-pro*.003)){lines.push('马在林间失蹄。'+wound(s,'light',()=>{}));}
    else if(luck<.27+pro*.015){p.renown+=6;lines.push('你亲手猎得一头白鹿，猎犬与侍从的欢呼传遍了林子（威望 +6）。');}
    else {p.food+=12;lines.push('猎获颇丰，带回的野味足够队伍吃上几天（粮草 +12）。');}
  }
  if(key==='pilgrimage'){
    const cynic=traits.includes('愤世嫉俗');
    relief=cynic?-15:traits.includes('虔诚')?100:70;
    const g=gainPiety(s,40);changeFavor(s,CHURCH,5);r.lifestyle.xp+=r.lifestyle.focus==='lea'?40:0;
    lines.push('你在修院的灯下静修了一夜（虔诚 +'+g+'，晨钟教团好感 +5）。');
    for(const k of ['drunk','gloom'])if(r.conditions[k]!==undefined&&luck<.55){delete r.conditions[k];lines.push('修士的劝诫起了作用，你摆脱了'+CONDITIONS[k].name+'。');break;}
  }
  if(key==='alms'){const g=gainPiety(s,15);p.renown+=2;relief=20;lines.push('你在'+placeName(s,p.at)+'向穷人施粥舍衣（虔诚 +'+g+'，威望 +2）。');}
  if(key==='blessing'){p.morale=Math.min(100,p.morale+10);lines.push('晨钟修士为你的旗帜祝圣（士气 +10，二十一日内全军战力 +4%）。');}
  if(relief){r.stress=clamp(r.stress-relief,0,400);lines.push(relief>0?'压力 −'+relief+'。':'你在其中如坐针毡，压力 +'+(-relief)+'。');}
  const message=lines.join('');record(s,message,'council');
  return ok(message);
}
const placeName=(s,id)=>PLACES[id]||'营中';

// —— Children and matches ——
export function setEducation(s,id,focus){
  const k=s.nobility?.children?.find(c=>c.id===id);
  if(!k||!LIFESTYLES[focus])return no('无法安排这位子女的教育。');
  if(adult(s,id))return no(k.name+'已经成年，教育已定。');
  R(s).education[id]=focus;
  return ok('你为'+k.name+'安排了'+LIFESTYLES[focus].name+'方面的教育。');
}
const GIVEN={m:['奥托','康拉德','贝尔特朗','莱昂','维克多','格雷戈','马蒂亚斯','罗德里克','乌尔里希','塞德里克'],f:['阿黛尔','布兰卡','科拉','黛芙妮','伊芙琳','法莉达','吉赛尔','希尔德','莉娅','玛蒂娜']};
const SUITOR_HOUSES=Object.keys(HOUSES).filter(k=>k!=='valen'&&k!=='grey'&&HOUSES[k].faction);
const PERSONAL=Object.keys(TRAITS).filter(t=>!TRAITS[t].child);
function makeSuitor(s,serial,gender,age){
  const h=SUITOR_HOUSES[Math.floor(roll('house',serial)*SUITOR_HOUSES.length)],given=GIVEN[gender][Math.floor(roll('given',serial)*GIVEN[gender].length)];
  const a=PERSONAL[Math.floor(roll('t1',serial)*PERSONAL.length)];
  const rest=PERSONAL.filter(t=>t!==a&&TRAITS[a].opposite!==t),b=rest[Math.floor(roll('t2',serial)*rest.length)];
  const skills=Object.fromEntries(['dip','mar','ste','int','lea','pro'].map(k=>[k,3+Math.floor(roll('sk',k,serial)*10)]));
  return {id:'suit'+serial,name:given+'·'+HOUSES[h].name,gender,born:yearOf(s.day)-age,house:h,faction:HOUSES[h].faction,traits:[a,b],skills,
    dowry:10+Math.floor(roll('dowry',serial)*31),title:gender==='m'?'公子':'小姐',married:null};
}
// Each year a few eligible sons and daughters of the great houses are put forward to the house of Valen.
export function refreshSuitors(s){
  const r=R(s),year=yearOf(s.day);
  if(r.noted.suitors!==undefined&&yearOf(r.noted.suitors)===year&&r.suitors.some(m=>!m.married))return;
  r.noted.suitors=s.day;
  r.suitors=r.suitors.filter(m=>m.married||year-m.born<=40).slice(-12);
  const wanted=[];
  const me=person(s,'player'),myAge=ageOf(s,'player');
  if(!spouseId(s)&&myAge>=ADULT-2)wanted.push([me.gender==='m'?'f':'m',clamp(myAge-3,ADULT,38)]);
  for(const k of s.nobility?.children||[]){
    if((k.father||'player')!=='player'||r.matches[k.id])continue;
    const age=ageOf(s,k.id);if(age>=ADULT-4)wanted.push([k.gender==='m'?'f':'m',clamp(age,ADULT,30)]);
  }
  if(!wanted.length)wanted.push([me.gender==='m'?'f':'m',clamp(myAge-3,ADULT,38)]);
  let serial=Math.max(0,...r.suitors.map(m=>Number(m.id.slice(4))));
  const fresh=r.suitors.filter(m=>!m.married).length;
  for(let i=0;i<Math.max(0,5-fresh);i++){
    const [gender,age]=wanted[i%wanted.length];
    r.suitors.push(makeSuitor(s,++serial,gender,age+Math.floor(roll('age',serial)*5)-2));
  }
}
export function matchView(s){
  refreshSuitors(s);
  const r=R(s),me=person(s,'player'),kids=(s.nobility?.children||[]).filter(k=>(k.father||'player')==='player');
  const open=r.suitors.filter(m=>!m.married&&year(s)-m.born>=ADULT);
  const self=spouseId(s)?null:open.filter(m=>m.gender!==me.gender);
  return {self,children:kids.map(k=>({id:k.id,name:k.name,age:ageOf(s,k.id),matched:r.matches[k.id]||null,
    options:adult(s,k.id)&&!r.matches[k.id]?open.filter(m=>m.gender!==k.gender):[]})),suitors:r.suitors};
}
const year=s=>yearOf(s.day);
export function marrySuitor(s,id,record=()=>{}){
  const r=R(s),m=r.suitors.find(v=>v.id===id),me=person(s,'player');
  if(!m||m.married)return no('这门亲事已经不在了。');
  if(spouseId(s))return no('你已有配偶。');
  if(!adult(s,'player'))return no('家主尚未成年，不能成婚。');
  if(m.gender===me.gender||year(s)-m.born<ADULT)return no('这门亲事不合适。');
  m.married='player';s.court.spouse=m.name;if(s.nobility)s.nobility.wedding=s.day;
  s.player.silver+=m.dowry;s.player.renown+=3;
  const f=m.faction;if(DIPLOMATIC.includes(f))changeFavor(s,f,15);
  const msg='你迎娶'+HOUSES[m.house].dynasty+'的'+m.name+'，得嫁妆 '+m.dowry+' 银币、威望 +3'+(DIPLOMATIC.includes(f)?'，'+f+'好感 +15':'')+'。';
  record(s,msg,'council');return ok(msg);
}
export function matchChild(s,child,id,record=()=>{}){
  const r=R(s),m=r.suitors.find(v=>v.id===id),k=s.nobility?.children?.find(c=>c.id===child);
  if(!k||!m||m.married||r.matches[child])return no('这门亲事已经谈不成了。');
  if(!adult(s,child)||year(s)-m.born<ADULT||m.gender===k.gender)return no('这门亲事不合适。');
  m.married=child;r.matches[child]=id;s.player.renown+=2;
  const f=m.faction;if(DIPLOMATIC.includes(f))changeFavor(s,f,12);
  const msg=k.name+'与'+HOUSES[m.house].dynasty+'的'+m.name+'订下婚约，威望 +2'+(DIPLOMATIC.includes(f)?'，'+f+'好感 +12':'')+'。';
  record(s,msg,'council');return ok(msg);
}

// —— Death and succession ——
function heirFor(s){
  const line=lineOf(s,'player').filter(k=>k!=='player');
  if(line.length)return line[0];
  // With no child, brother or nephew, the house turns to its closest grown kinsman of the Valen blood.
  const kin=everyone(s).filter(k=>k!=='player'&&alive(s,k)&&adult(s,k)&&person(s,k).house==='valen'&&!/^anc/.test(k))
    .sort((a,b)=>(relationPath(s,'player',a)?.path.length??9)-(relationPath(s,'player',b)?.path.length??9)||(person(s,a).gender==='m'?0:1)-(person(s,b).gender==='m'?0:1));
  return kin[0]||null;
}
export function heirView(s){
  const id=heirFor(s);
  return id?{id,name:person(s,id).name,age:ageOf(s,id),minor:!adult(s,id),kin:kinLabel(s,id)||'宗亲'}:null;
}
export function rulerDies(s,cause,record=()=>{}){
  const r=R(s),n=s.nobility,me=person(s,'player'),gen=r.generation,aid='anc'+gen,age=ageOf(s,'player');
  const heir=heirFor(s),spouse=spouseId(s),title=titleOf(s,'player');
  const base=r.ruler||CHARACTERS.player;
  r.ancestors.push({id:aid,name:me.name,gender:me.gender,born:me.bornDay?yearOf(me.bornDay):me.born,died:yearOf(s.day),traits:[...me.traits],skills:{...base.skills},
    ...(me.edu?{edu:[...me.edu]}:{}),...(me.father?{father:me.father}:{}),...(me.mother?{mother:me.mother}:{}),...(spouse?{spouse}:{}),...(r.ruler?.from?{from:r.ruler.from}:{}),
    title,reign:[r.since,s.day],cause});
  for(const k of n.children)if((k.father||'player')==='player')k.father=aid;
  if(spouse){
    r.dowager=spouse;s.court.spouse=null;n.wedding=null;
    const wed=r.suitors.find(m=>m.id===spouse);if(wed)wed.married=aid;
  }
  let text=title+me.name+(cause==='阵亡'?'战死沙场':cause==='遇刺'?'遇刺身亡':cause==='病故'?'病重不治':'寿终正寝')+'，享年 '+age+' 岁。';
  if(!heir){
    r.ended={day:s.day,cause:me.name+cause+'，瓦伦家族后继无人'};
    text+='他身后再无瓦伦血脉可以继承家业，这一支就此断绝。';
    record(s,text,'council');
    return {ended:true,message:text};
  }
  const child=n.children.find(k=>k.id===heir);
  const c=person(s,heir);
  const ruler={from:heir,name:c.name,gender:c.gender,traits:[...c.traits],skills:{...c.skills},
    ...(c.edu?{edu:[...c.edu]}:{}),...(c.father?{father:c.father}:{}),...(c.mother?{mother:c.mother}:{})};
  if(child){ruler.bornDay=child.born;n.children=n.children.filter(k=>k!==child);delete r.education[heir];delete r.schooled[heir];}
  else {ruler.born=c.born;n.dead[heir]=s.day;n.court=n.court.filter(k=>k!==heir);}
  for(const seat of Object.keys(n.council))if(n.council[seat]===heir)delete n.council[seat];
  r.ruler=ruler;r.since=s.day;r.generation=gen+1;
  // A betrothed heir brings the match into the chair.
  const match=r.matches[heir];
  if(match){const m=r.suitors.find(v=>v.id===match);if(m){m.married='player';s.court.spouse=m.name;n.wedding=s.day;}delete r.matches[heir];}
  r.regent=adult(s,'player')?null:(r.dowager&&alive(s,r.dowager)&&adult(s,r.dowager)?r.dowager:councilHolder(s,'chancellor'));
  r.conditions={};r.stress=0;r.lifestyle={focus:null,xp:0,perks:[]};r.scheme=null;r.plots=[];r.held={};r.hooks={};
  n.friends=[];n.memory={};for(const id of Object.keys(n.bonds))n.bonds[id]=Math.trunc(n.bonds[id]/2);
  const p=s.player;p.renown=Math.floor(p.renown*.8);p.morale=Math.max(20,p.morale-10);
  r.noted.succession=s.day;
  text+=ruler.name+'继承家业，成为瓦伦家族第 '+r.generation+' 代家主'+(r.regent?'；因新君年幼，由'+person(s,r.regent).name+'摄政':'')+'。';
  record(s,text,'council');
  return {ended:false,message:text,heir:ruler.name};
}

// A lord who inherited as a child grows into the temper and learning of an adult on his sixteenth birthday.
const GROWN_UP={好奇:'勤勉',顽皮:'勇敢',端庄:'公正'};
function comeOfAge(s,record){
  const r=R(s),ruler=r.ruler,father=person(s,ruler.father)||CHARACTERS.player,mother=person(s,ruler.mother)||{};
  const focus=r.education.player||'mar',level=2+(hasPerk(s,'tutor')?1:0)+(hasLegacy(s,'erudition')?1:0);
  ruler.traits=ruler.traits.map(t=>TRAITS[t]?.child?GROWN_UP[t]||'耐心':t);
  for(const k of Object.keys(ruler.skills))ruler.skills[k]=Math.max(ruler.skills[k],Math.round(((father.skills?.[k]??6)+(mother.skills?.[k]??6))/2))+(k===focus?level*2:0);
  ruler.edu=[focus,Math.min(4,level)];delete r.education.player;
  record(s,ruler.name+'年满十六岁，完成了'+LIFESTYLES[focus].name+'教育。','council');
}

// —— The daily round ——
export function dynastyDay(s,record){
  if(s.tutorial)return;
  const r=R(s);if(r.ended)return;
  const p=s.player,traits=person(s,'player').traits;
  heal(s,record);
  if(r.lifestyle.focus)r.lifestyle.xp=Math.min(99999,r.lifestyle.xp+xpRate(s));
  // The burdens of a lord: an empty larder, an empty purse, a war, too many lands, too long without rest.
  let load=0;const why=[];
  if(p.food<=0){load+=3;why.push('断粮');}
  if(p.silver<10){load+=1;why.push('囊中羞涩');}
  if(r.wars.length){load+=2*r.wars.length;why.push('战事');}
  if(!p.at&&!s.sea?.aboard)load+=1;
  if(traits.includes('懒散')&&r.lifestyle.focus)load+=1;
  if(traits.includes('野心勃勃')&&!s.won&&s.day>YEAR)load+=1;
  r.stress=clamp(r.stress+load-2-(hasLegacy(s,'glory')?1:0)-(condition(s,'drunk')?1:0)-(p.at?1:0),0,400);
  if(r.stress>=100&&(r.noted.strain===undefined||s.day-r.noted.strain>=SEASON)){r.noted.strain=s.day;record(s,'领主近来心力交瘁（压力 '+r.stress+'）'+(why.length?'：'+why.join('、'):'')+'。设宴、狩猎、朝圣或施舍可以舒缓。','council');}
  if(r.stress>=300)breakdown(s,record);
  r.renown=Math.min(999999,r.renown+dynastyIncome(s));
  if(hasPerk(s,'discipline'))p.morale=Math.min(100,p.morale+2);
  if(hasPerk(s,'granary'))p.food+=fiefsOf(s,'player').length?2:1;
  if(hasPerk(s,'treasury'))p.silver+=3;
  if((s.day-1)%SEASON===0){
    if(hasPerk(s,'fame'))p.renown+=1;
    if(hasLegacy(s,'glory'))p.renown+=2;
    if(traits.includes('虔诚'))gainPiety(s,2);
    if(councilHolder(s,'chaplain'))gainPiety(s,4);
  }
  // Coming of age fixes a child's schooling.
  for(const k of s.nobility?.children||[])if(!r.schooled[k.id]&&ageOf(s,k.id)>=ADULT){
    r.schooled[k.id]=schoolingOf(s,k);
    record(s,k.name+'完成了'+LIFESTYLES[r.schooled[k.id][0]].name+'教育（'+['','平庸','良好','优秀','卓越'][r.schooled[k.id][1]]+'）。','council');
  }
  if(r.ruler&&adult(s,'player')&&r.ruler.traits.some(t=>TRAITS[t]?.child))comeOfAge(s,record);
  if(r.regent&&adult(s,'player')){record(s,person(s,'player').name+'已经成年，亲掌家业，摄政结束。','council');r.regent=null;}
  const health=healthOf(s).value,age=ageOf(s,'player');
  // Illness comes with the seasons; a body already failing can give out on any day.
  if((s.day-1)%SEASON===0&&r.conditions.ill===undefined&&roll('ill',s.day,r.generation)<.07+stressLevel(s)*.04-(hasPerk(s,'physician')?.03:0)+(age>55?.04:0)){
    r.conditions.ill=s.day+(hasPerk(s,'physician')?7:14);record(s,'领主染上了热病，卧床不起。','council');
  }
  if(health<15&&roll('frail',s.day,r.generation)<.04){rulerDies(s,'病故',record);return;}
  if((s.day-1)%YEAR===0&&s.day>1&&(age>=45||health<20)){
    const chance=(age>=45?.012+(age-45)*.011:.05)*(health<25?3:health<45?1.7:health>=70?.7:1);
    if(roll('age',s.day,r.generation)<chance){rulerDies(s,age>=60?'寿终':'病故',record);return;}
  }
  if(s.day%YEAR===1)refreshSuitors(s);
}
