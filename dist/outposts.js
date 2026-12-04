// 据点 —— new strongholds raised on the few sites the land allows: a village by water, a fort on a rise,
// a gate where the road narrows. The lord may found them, and so may the great houses.
import {lacking,effectText,applyEffects} from './effects.js';
import {standing,changeFavor} from './diplomacy.js';
import {enlistTroops,playerRoster} from './troop-tree.js';
import {learnLore} from './lore.js';
import {musterBar} from './renown.js';

const FREE='鸦旗领',HOUSES=['瓦伦家族','灰杉家族','潮汐商盟','晨钟教团','苍岭王国','琥珀王国'];
export const OUTPOST_KINDS={
  village:{name:'村落',model:'village',cost:{silver:90,food:20},cap:16,wall:1,yields:'每日向领主缴粮 3 份，可就地征募乡勇',rule:'村要傍水'},
  fort:{name:'堡垒',model:'fort',cost:{silver:160,food:30,renown:25},cap:40,wall:1.7,yields:'驻军最多 40 人，可就地征募并休整队伍',rule:'堡要踞丘'},
  pass:{name:'关隘',model:'pass',cost:{silver:120,food:20,renown:18},cap:28,wall:1.4,yields:'每日向领主缴纳过路税 4 银币',rule:'关要扼道'}
};
const S=(name,kind,x,z,why)=>({name,kind,x,z,why});
export const OUTPOST_SLOTS={
  willow:S('柳滩','village',-26,40,'艾尔河下游的一片高滩，春汛淹不到，井一丈就见水。芦泽与白桦之间，正缺一处歇脚的村子。'),
  southmead:S('南原','village',36,52,'金穗以南的平原，土色发黑，溪水终年不断。修院的朝圣路从旁经过。'),
  ravenwatch:S('鸦望丘','fort',-16,-12,'西驿道北侧的一座孤丘，丘顶望得见鸦冠城的塔尖，也望得见西风关来的烟尘。'),
  riverbend:S('河湾台','fort',2,28,'艾尔河湾里一块三面环水的石台。守住这里，就守住了王城通往芦泽的驿道。'),
  wolfgap:S('狼牙隘','pass',-28,-18,'灰脊南麓两道石梁之间的窄口，西风关下来的车马都得从这里过。'),
  frostroad:S('霜道口','pass',30,-34,'北道在峡谷与山脊之间收成一线。在这里立一道门，霜峭堡南下的人马一览无余。'),
  skymere:S('天池畔','village',-214,-56,'云顶天池东岸的一片缓坡。高原上难得有不结冰的水，牧人年年在这里搭夏棚，就差一圈石墙。'),
  heathtor:S('石楠岩','fort',-224,30,'高沼正中的一座孤岩，四面望出去全是石楠。在这里立堡，高沼堡与石冠堡之间就不再有看不见的路。'),
  gulfwatch:S('望湾台','fort',-152,66,'西风海西岸的一块高台，海湾里的每一张帆都逃不过这里的眼睛。'),
  islet:S('湖心屿','village',-78,144,'双月湖与银苇湖之间的一道沙埂，两边都是水。渔户说这里的鱼自己会跳上岸。'),
  goldgap:S('金脊口','pass',-36,186,'金脊山西头的缺口，长明修院去琥珀城的香客都从这里过。'),
  dawnford:S('晓渡','village',70,148,'朝阳堡以北的浅滩，退潮时能赶着牲口走到橄榄渡。')
};
export const slotIds=Object.keys(OUTPOST_SLOTS);
const RANGE=3.6,BUILD_DAYS=3;
const near=(s,id)=>!s.sea?.aboard&&Math.hypot(OUTPOST_SLOTS[id].x-s.player.x,OUTPOST_SLOTS[id].z-s.player.z)<=RANGE;
export const outpostNear=s=>slotIds.find(id=>near(s,id))||null;

export function restoreOutposts(s,factions){
  const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x),saved=plain(s.outposts)?s.outposts:{},book={};
  const day=n=>Number.isSafeInteger(n)&&n>=1&&n<=s.day;
  for(const [id,o] of Object.entries(saved)){
    if(!Object.hasOwn(OUTPOST_SLOTS,id)||!plain(o)||!factions.includes(o.faction)||!day(o.founded)||!Number.isSafeInteger(o.ready)||!Number.isSafeInteger(o.garrison)||o.garrison<0)continue;
    book[id]={faction:o.faction,founded:o.founded,ready:o.ready,garrison:Math.min(o.garrison,OUTPOST_KINDS[OUTPOST_SLOTS[id].kind].cap),built:o.built===true,
      mine:o.mine===true,lastRest:day(o.lastRest)?o.lastRest:0,lastMuster:day(o.lastMuster)?o.lastMuster:0};
  }
  s.outposts=book;
  return book;
}
const book=s=>s.outposts||restoreOutposts(s,[...HOUSES,FREE]);
const friendly=(s,o)=>o.faction===s.player.faction||!!s.relations?.[o.faction];
export const outpostTitle=(id,o)=>OUTPOST_SLOTS[id].name+(o?(o.built?'':'（营建中）'):'');

// Dawn: finished works are announced, garrisons fill, the lord's own outposts pay, and now and then a house builds.
export function dawnOutposts(s,record,sites){
  if(s.tutorial)return;
  const b=book(s),p=s.player;
  let food=0,silver=0;
  for(const [id,o] of Object.entries(b)){
    const slot=OUTPOST_SLOTS[id],kind=OUTPOST_KINDS[slot.kind];
    if(!o.built){
      if(s.day<o.ready)continue;
      o.built=true;record(s,o.faction+'在'+slot.name+'筑成一座'+kind.name+'，旗帜已经升起。','world');
    }
    if(o.garrison<kind.cap)o.garrison++;
    if(o.mine&&o.faction===p.faction){if(slot.kind==='village')food+=3;if(slot.kind==='pass')silver+=4;}
  }
  if(food||silver){
    p.food+=food;p.silver+=silver;
    record(s,'据点送来本日供给：'+[food&&'粮草 +'+food,silver&&'银币 +'+silver].filter(Boolean).join('、')+'。','trade');
  }
  // The houses raise works of their own, each near land it already holds, and leave two sites for others.
  if(s.day>=12&&s.day%9===3){
    const free=slotIds.filter(id=>!b[id]);
    if(free.length<=2)return;
    const house=HOUSES[Math.floor(s.day/9)%HOUSES.length],held=Object.entries(s.sites).filter(([,m])=>m.faction===house).map(([id])=>id);
    if(!held.length||Object.values(b).filter(o=>o.faction===house).length>=2)return;
    const reach=id=>Math.min(...held.map(site=>Math.hypot(sites[site].x-OUTPOST_SLOTS[id].x,sites[site].z-OUTPOST_SLOTS[id].z)));
    const pick=free.filter(id=>reach(id)<=34&&!near(s,id)).sort((a,c)=>reach(a)-reach(c))[0];
    if(!pick)return;
    b[pick]={faction:house,founded:s.day,ready:s.day+BUILD_DAYS,garrison:6,built:false,mine:false,lastRest:0,lastMuster:0};
    record(s,house+'的工匠在'+OUTPOST_SLOTS[pick].name+'打下了第一根木桩，要在那里筑一座'+OUTPOST_KINDS[OUTPOST_SLOTS[pick].kind].name+'。','world');
  }
}

function actions(s,id,power){
  const slot=OUTPOST_SLOTS[id],kind=OUTPOST_KINDS[slot.kind],o=book(s)[id],p=s.player,here=near(s,id),list=[];
  const add=(key,label,note,reason,style='')=>list.push({key,label,note,reason:here?reason||'':'须率队抵达'+slot.name,style});
  if(!o){
    const cost=kind.cost;
    add('found','在此筑一座'+kind.name,effectText({},cost)+(cost.renown?' · 需 '+cost.renown+' 威望':'')+' · '+BUILD_DAYS+' 日后落成 · '+kind.yields,
      !p.faction?'须先宣誓效忠或自立鸦旗领，才有旗帜可立':lacking(s,cost),'primary');
    return list;
  }
  if(!o.built)return list;
  if(friendly(s,o)){
    add('rest','入内休整','士气 +8（每处每日一次）',o.lastRest===s.day?'今日已在此休整':'');
    if(o.faction===p.faction&&slot.kind!=='pass'){
      const n=slot.kind==='fort'?4:3,price=slot.kind==='fort'?22:18;
      add('muster','征募 '+n+' 名乡勇','银币 −'+price+' · 从据点驻军调拨（每处每日一次）',
        o.lastMuster===s.day?'今日已在此征募':o.garrison<n+4?'驻军不足，须留 4 人守备':p.silver<price?'尚缺 '+(price-p.silver)+' 银币（需 '+price+' 银币）':musterBar(s,n));
    }
    if(o.faction===p.faction)add('garrison','留下 3 名随从增防','随从 −3 · 驻军 +3',p.troops<9?'队伍至少保留 6 人':o.garrison+3>kind.cap?'驻军已满':'');
  }else{
    if(standing(s,o.faction)>=0)add('rest','借宿一晚','银币 −4 · 士气 +5（每处每日一次）',o.lastRest===s.day?'今日已在此借宿':p.silver<4?'需 4 银币':'');
    const defense=Math.round(o.garrison*kind.wall);
    add('storm','强攻这座'+kind.name,'守军 '+o.garrison+' 人（守备约 '+defense+'）· 我方战力 '+Math.round(power)+' · 得胜后据点归你，'+o.faction+'好感 −25',
      p.troops<6?'至少需要 6 名随从（当前 '+p.troops+' 人）':'','costly');
  }
  return list;
}
export function outpostView(s,id,power=0){
  const slot=OUTPOST_SLOTS[id];if(!slot)return null;
  const kind=OUTPOST_KINDS[slot.kind],o=book(s)[id];
  return {id,name:slot.name,kind:slot.kind,kindName:kind.name,rule:kind.rule,why:slot.why,yields:kind.yields,here:near(s,id),
    faction:o?.faction||null,built:!!o?.built,mine:!!o?.mine&&o.faction===s.player.faction,garrison:o?.garrison??0,cap:kind.cap,
    daysLeft:o&&!o.built?Math.max(0,o.ready-s.day):0,founded:o?.founded||0,actions:actions(s,id,power)};
}
export function outpostAct(s,id,key,record,power=0){
  const slot=OUTPOST_SLOTS[id],b=book(s),p=s.player;
  const action=slot&&actions(s,id,power).find(a=>a.key===key);
  if(!action)return {ok:false,message:'这里无法这样做。'};
  if(action.reason)return {ok:false,message:action.reason};
  const kind=OUTPOST_KINDS[slot.kind],o=b[id];
  let message;
  if(key==='found'){
    applyEffects(s,{},{silver:kind.cost.silver,food:kind.cost.food});
    b[id]={faction:p.faction,founded:s.day,ready:s.day+BUILD_DAYS,garrison:6,built:false,mine:true,lastRest:0,lastMuster:0};
    learnLore(s,'outposts');
    message='你在'+slot.name+'打下第一根木桩。'+BUILD_DAYS+' 日后，一座'+kind.name+'将在'+p.faction+'的旗下落成。';
  }else if(key==='rest'){
    const own=friendly(s,o);
    if(!own)p.silver-=4;
    o.lastRest=s.day;p.morale=Math.min(100,p.morale+(own?8:5));
    message='队伍在'+slot.name+(own?'卸鞍休整':'借宿一晚')+'，士气回升。';
  }else if(key==='muster'){
    const n=slot.kind==='fort'?4:3;
    p.silver-=slot.kind==='fort'?22:18;o.garrison-=n;o.lastMuster=s.day;enlistTroops(s,'levy',n);
    message=n+' 名乡勇从'+slot.name+'的驻军编入你的队伍。';
  }else if(key==='garrison'){
    p.troops-=3;playerRoster(s);o.garrison+=3;
    message='三名随从留在'+slot.name+'协防，驻军增至 '+o.garrison+' 人。';
  }else{
    const defense=o.garrison*kind.wall,win=power>=defense,old=o.faction;
    const loss=Math.min(p.troops-1,Math.max(1,Math.round(win?defense*.28:p.troops*.3)));
    p.troops-=loss;playerRoster(s);changeFavor(s,old,-25);
    if(win){
      p.faction??=FREE;
      Object.assign(o,{faction:p.faction,garrison:Math.max(4,Math.floor(o.garrison/3)),mine:true,lastRest:0,lastMuster:0});
      p.renown+=3;p.morale=Math.min(100,p.morale+5);
      message='你的队伍攻下了'+slot.name+'，'+old+'的旗帜被换下。折损 '+loss+' 人，威望 +3，'+old+'好感 −25。';
    }else{
      o.garrison=Math.max(3,o.garrison-Math.round(power*.25));p.morale=Math.max(20,p.morale-8);
      message='强攻'+slot.name+'失利，队伍退回野外。折损 '+loss+' 人，'+old+'好感 −25。';
    }
  }
  record(s,message,key==='storm'?'war':'council');
  return {ok:true,message};
}
export const outpostCount=s=>Object.keys(book(s)).length;
