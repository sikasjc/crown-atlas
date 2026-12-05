// 志向 —— the lord's ambitions for the first year in the saddle. A ladder of goals from the first audience at
// Ravenhold to the crown, each paying out once when it is reached. Together they walk a new player through every
// system of the campaign: the road, the sea, the court, the house, war and the demesne.
import {applyEffects,effectText} from './effects.js';
import {fiefsOf} from './nobility.js';

const flag=key=>s=>!!s.ambitions?.flags?.[key];
const perks=s=>s.realm?.lifestyle?.perks?.length||0;
const kids=s=>(s.nobility?.children||[]).filter(k=>(k.father||'player')==='player').length;
const mine=s=>fiefsOf(s,'player').length;
const built=s=>Object.values(s.realm?.buildings||{}).some(list=>Object.values(list).some(b=>b.level>0));
const chainsDone=s=>Object.values(s.chains||{}).filter(c=>c.closed).length;
const A=(id,chapter,title,hint,check,reward,where='')=>({id,chapter,title,hint,check,reward,where});

export const AMBITION_CHAPTERS=['初出茅庐','立足鸦境','扬名立万','问鼎王冠'];
export const AMBITIONS=[
  A('audience',0,'领受摄政官的敕令','在鸦冠城“人物”里找摄政官伊索尔德，亲口接下征粮敕令。',s=>s.stage>=1,{silver:20,renown:1},'journal'),
  A('focus',0,'选定一条修习之道','打开“王朝与生活”，在外交、军事、管理、谋略、学识中选一条专心修习。每天都会积累经验。',s=>!!s.realm?.lifestyle?.focus,{xp:40},'reign'),
  A('company',0,'把队伍扩到十二人','在城镇“军务”雇用佣兵，或宣誓后在本家领地招募乡勇。',s=>s.player.troops>=12,{food:15,morale:5},'military'),
  A('road',0,'处置三件路途见闻','行军途中会遇到各种小事。认真作答，每一件都会留下痕迹。',s=>Object.keys(s.happenings?.seen||{}).length>=3,{renown:2,stress:-15},'journal'),
  A('banner',1,'宣誓效忠，或自立旗号','威望达到 15 后可在“领地”向当地势力宣誓；达到 18 威望、备齐 70 银币也可自立鸦旗领。',s=>!!s.player.faction,{silver:30,renown:2},'realm'),
  A('ship',1,'置办第一艘船','开局没有船。到任一港口的“港务与船坞”购船；潮汐港的塞拉愿以 30 银币让出晨潮号。',s=>!!s.sea?.claimed,{silver:20,xp:20},'harbor'),
  A('seatrade',1,'走通第一条海路','在潮汐港买织布，从停泊的港口登船，运到北灯港或南湾港卖掉。',s=>!!s.voyage?.done?.cargo,{renown:2,silver:15},'harbor'),
  A('fieldwin',1,'打赢第一场野战','在“战场军情”追踪赤枪游骑或敌军队伍，亲自上阵击败他们。',flag('fieldwin'),{renown:3,morale:6},'military'),
  A('perk',1,'领悟第一项专长','修习经验攒到 100 点，就能在“王朝与生活 → 家主”领悟专长。',s=>perks(s)>=1,{dynasty:20},'reign'),
  A('known',2,'成为“有名之士”','威望达到 20。主线、委托、野战与见闻都会涨威望。名声越响，买卖越公道，能带的兵越多。',s=>s.player.renown>=20,{silver:25},'journal'),
  A('marry',2,'成家','打开“王朝与生活 → 家族”，从各家递来的名帖中议亲，或当面向适婚贵女提亲。没有继承人，家主一旦身故，家族便会断绝。',s=>!!s.court?.spouse,{dynasty:25,stress:-20},'reign'),
  A('chain',2,'走完一条纪事任务链','在任务手记的“纪事”页接一条多步的故事，当面交谈把它推进到结局。',s=>chainsDone(s)>=1,{renown:3,xp:40},'journal'),
  A('fief',2,'亲领一块封地','宣誓后以武力为主君夺下领地，或自立后打下第一块地。它会每周给你缴税。',s=>mine(s)>=1,{silver:40,renown:2},'reign'),
  A('build',2,'在封地上兴建建筑','在“王朝与生活 → 领地”兴建农庄、市集、兵营或圣堂。',built,{dynasty:20,silver:20},'reign'),
  A('war',3,'以正当理由开战','在“王朝与生活 → 战争”凭宣称、收复或征服之名向一个势力宣战。',s=>flag('war')(s)||!!s.realm?.wars?.length,{morale:8,xp:30},'reign'),
  A('peace',3,'赢下一场战争','把战争分数打上去，强迫对方签约割地。',flag('victory'),{renown:6,dynasty:40},'reign'),
  A('heir',3,'迎来继承人','成婚之后，配偶每季都可能怀上孩子。',s=>kids(s)>=1,{dynasty:30,stress:-25},'reign'),
  A('crown',3,'夺回王冠','走完主线四章，在鸦冠城加冕为鸦境之王。',s=>!!s.won,{dynasty:100,renown:10},'journal')
];
const byId=Object.fromEntries(AMBITIONS.map(a=>[a.id,a]));

export function restoreAmbitions(s){
  const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x),saved=plain(s.ambitions)?s.ambitions:{};
  const day=n=>Number.isSafeInteger(n)&&n>=1&&n<=s.day,a={done:{},claimed:{},flags:{}};
  for(const [id,d] of Object.entries(plain(saved.done)?saved.done:{}))if(byId[id]&&day(d))a.done[id]=d;
  for(const [id,d] of Object.entries(plain(saved.claimed)?saved.claimed:{}))if(a.done[id]&&day(d))a.claimed[id]=d;
  for(const [k,on] of Object.entries(plain(saved.flags)?saved.flags:{}))if(['fieldwin','war','victory'].includes(k)&&on===true)a.flags[k]=true;
  s.ambitions=a;
  return a;
}
const book=s=>s.ambitions||restoreAmbitions(s);
export function noteAmbition(s,key){if(!s.tutorial)book(s).flags[key]=true;}

// Reaching a goal only marks it; the reward is collected from the journal so every gain is seen.
export function claimAmbition(s,id,record=()=>{}){
  const a=book(s),goal=byId[id];
  if(!goal||!a.done[id])return {ok:false,message:'这个志向尚未达成。'};
  if(a.claimed[id])return {ok:false,message:'奖励已经领过了。'};
  a.claimed[id]=s.day;
  const receipt=applyEffects(s,goal.reward),message='你领取了志向「'+goal.title+'」的奖励'+(receipt?'：'+receipt:'')+'。';
  record(s,message,'quest');
  return {ok:true,message};
}
// Checked each dawn and after every action. Returns the notices for goals just reached.
export function checkAmbitions(s,record=()=>{}){
  if(s.tutorial)return [];
  const a=book(s),reached=[];
  for(const goal of AMBITIONS){
    if(a.done[goal.id]||!goal.check(s))continue;
    a.done[goal.id]=s.day;
    const text='志向达成「'+goal.title+'」，可在任务手记“志向”页领取奖励。';
    record(s,text,'quest');reached.push(text);
  }
  return reached;
}
export function ambitionView(s){
  const a=book(s),count=Object.keys(a.done).length;
  const goal=AMBITIONS.find(g=>!a.done[g.id]),next=goal?{...goal,reward:effectText(goal.reward)}:null;
  const unclaimed=AMBITIONS.filter(g=>a.done[g.id]&&!a.claimed[g.id]).length;
  return {count,total:AMBITIONS.length,next,unclaimed,
    chapters:AMBITION_CHAPTERS.map((name,i)=>({name,goals:AMBITIONS.filter(g=>g.chapter===i).map(g=>({...g,done:a.done[g.id]||null,claimed:a.claimed[g.id]||null,reward:effectText(g.reward)}))}))};
}
