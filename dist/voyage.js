// The Eastern Waters chain in the campaign journal. Five steps take a land lord to sea, from buying the first hull to a victory over the Blackfin raiders. Steps may be finished in any order; each pays out once.
import {changeFavor} from './diplomacy.js';

const LEAGUE='潮汐商盟',NORTH='灰杉家族';
export const VOYAGE_PATRON='潮汐港船坞领班塞拉';
export const VOYAGE_STEPS=[
  {id:'claim',title:'置船出海',page:'fleet',reward:{renown:2},
    text:'你起初没有船。率队到任一港口，在“港务与船坞 → 船队与船坞”购置第一艘船（潮汐港的塞拉愿以 30 银币让出晨潮号），再从船队停泊的港口登船出海。',
    line:'塞拉在船坞簿上记下你的首航：“船底刚刮过，帆也补好了。头一趟别贪远，沿着岸走。”'},
  {id:'cargo',title:'第一笔海贸',page:'chart',reward:{silver:24,favor:{[LEAGUE]:3}},
    text:'在潮汐港市集买入织布，乘船运到北灯港或南湾港，在当地市集售出。',
    line:'港务所按商盟旧例，给头一回走海路的货主补了一笔脚钱。'},
  {id:'barter',title:'海上交易',page:'traffic',reward:{renown:2},
    text:'航行时靠近海上的商船队，在“海上船讯”中与他们交易一次。',
    line:'商船的船老大回港后逢人便说，鸦旗的船也懂得海上的规矩。'},
  {id:'escort',title:'组建护航船队',page:'fleet',reward:{favor:{[LEAGUE]:4}},
    text:'在家族船队停泊的船坞，购置一艘长桨战舰或楼式重帆舰。',
    line:'船主议会听说你添了战船，答应往后商船出港时与你的船队互通旗语。'},
  {id:'pirates',title:'驱逐黑鳍',page:'traffic',reward:{renown:6,favor:{[LEAGUE]:8,[NORTH]:4}},
    text:'在“海上船讯”中追截黑鳍掠夺船团，赢下一场海战。',
    line:'三座港口当晚都点起了灯。北灯港的水师也派人送来一面谢旗。'}
];
const stepById=Object.fromEntries(VOYAGE_STEPS.map(step=>[step.id,step]));
const signed=n=>(n>0?'+':'')+n;
export function rewardText(reward){
  const parts=[];
  if(reward.silver)parts.push('银币 '+signed(reward.silver));
  if(reward.renown)parts.push('威望 '+signed(reward.renown));
  for(const [house,n] of Object.entries(reward.favor||{}))parts.push(house+'好感 '+signed(n));
  return parts.join('、');
}

// A missing or damaged record starts the chain afresh; each saved step is checked on its own.
export function restoreVoyage(s){
  const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x),saved=plain(s.voyage)?s.voyage:{},v={done:{},closed:null};
  const day=n=>Number.isSafeInteger(n)&&n>=1&&n<=s.day,done=plain(saved.done)?saved.done:{};
  for(const step of VOYAGE_STEPS)if(day(done[step.id]))v.done[step.id]=done[step.id];
  if(day(saved.closed)&&VOYAGE_STEPS.every(step=>Object.hasOwn(v.done,step.id)))v.closed=saved.closed;
  s.voyage=v;
  return v;
}
export const voyageProgress=s=>VOYAGE_STEPS.filter(step=>Object.hasOwn(s.voyage?.done||{},step.id)).length;
export const voyageCurrent=s=>VOYAGE_STEPS.find(step=>!Object.hasOwn(s.voyage?.done||{},step.id))||null;

// Marks a step done and pays its reward. Returns the line to show the player, or an empty string.
// Practice lessons keep their own resources, so the chain stays still while a lesson is running.
export function completeVoyage(s,id,record){
  const step=stepById[id];
  if(s.tutorial||!step)return '';
  const v=s.voyage||restoreVoyage(s);
  if(Object.hasOwn(v.done,id))return '';
  v.done[id]=s.day;
  const r=step.reward,p=s.player;
  if(r.silver)p.silver+=r.silver;
  if(r.renown)p.renown+=r.renown;
  for(const [house,n] of Object.entries(r.favor||{}))changeFavor(s,house,n);
  let text='东境航海「'+step.title+'」完成：'+rewardText(r)+'。';
  record(s,text+step.line,'quest');
  if(!v.closed&&voyageProgress(s)===VOYAGE_STEPS.length){
    v.closed=s.day;
    const close='东境航海任务链全部完成。塞拉把你的名字刻进了潮汐港的航海簿。';
    record(s,close,'quest');text+=close;
  }
  return text;
}
