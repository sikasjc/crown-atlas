import { recordTrade } from './settlement-economy.js';
import { isNavigableSea } from './terrain-geography.js';
import { distance } from './march.js';
import { SHIP_TYPES } from './naval-ships.js';

export { SHIP_TYPES };
export { REEFS } from './terrain-geography.js';
export const PORTS = [
  {id:'saltport', name:'潮汐港', x:53, z:-19, berth:{x:60,z:-19}, product:'织布', faction:'潮汐商盟', description:'潮汐商盟的母港与织布集散地。河口船坞的领班塞拉手里有一艘待售的圆帆商船“晨潮号”，愿以半价让给头一回出海的领主。'},
  {id:'northhaven', name:'北灯港', x:79, z:-48, berth:{x:86,z:-48}, product:'守备', faction:'灰杉家族', style:'beacon', description:'高耸的石灯塔俯瞰东境北海航道。灰杉家族的沿岸水师常驻于此，巡防南来北往的商船。'},
  {id:'southbay', name:'南湾港', x:70, z:42, berth:{x:77,z:42}, product:'谷物', faction:'潮汐商盟', style:'grand', description:'温暖平缓的南岸良港。周边农庄的谷物汇聚于此装船，顺风北运至北方诸港。'},
  // The harbours of the wider chart: both shores of the West Wind Sea, the Amber Strait, the far east coast and the pine coast.
  {id:'whitesail', name:'白帆港', x:-49, z:37, berth:{x:-57,z:37}, product:'谷物', faction:'瓦伦家族', description:'白桦河谷的出海口，王廷在西风海上唯一的码头。河谷的新麦在这里装船，对岸鹿湾的羊毛和海峡的橄榄油也从这里上岸。'},
  {id:'staghaven', name:'鹿湾港', x:-138, z:50, berth:{x:-131,z:50}, product:'织布', faction:'苍岭王国', style:'grand', description:'高沼脚下的深水湾，苍岭王国面向西风海的门户。牧场的羊毛和山里的石料顺坡运下来，巡湾舰队的长桨战舰就泊在外堤。'},
  {id:'goldsail', name:'金帆港', x:-8, z:126, berth:{x:-8,z:118}, product:'织布', faction:'琥珀王国', style:'grand', description:'琥珀海峡南岸的大港，离王都不过半日路程。进出西风海的船都要从它的灯桩前经过，港务官按帆收税，海峡舰队在这里补给。'},
  {id:'pearlhaven', name:'朝珠港', x:88, z:160, berth:{x:95,z:160}, product:'谷物', faction:'琥珀王国', description:'琥珀王国东岸的渔港，朝阳堡的粮船由此出海。天亮时退潮的滩上全是贝壳，采珠人说那是海替王国数的钱。'},
  {id:'pinehaven', name:'松涛港', x:-192, z:-107, berth:{x:-192,z:-114}, product:'守备', faction:'苍岭王国', style:'beacon', description:'松岭北坡下的木材港，面朝北海。整根的雪松从滑道溜进水里，扎成木排，再由平底船拖往东边的船坞。'}
].map(port => ({...port,type:'port',facing:-Math.atan2(port.berth.z-port.z,port.berth.x-port.x),reach:Math.hypot(port.berth.x-port.x,port.berth.z-port.z)}));
const ports = Object.fromEntries(PORTS.map(port => [port.id,port]));
// The waters of the chart, named as the pilots name them.
export const SEA_EN = {'东境海':'THE EASTERN WATERS','西风海':'THE WEST WIND SEA','琥珀海峡':'THE AMBER STRAIT','北海':'THE NORTHERN SEA',
  '南海':'THE SOUTHERN SEA','远西洋':'THE FAR WESTERN OCEAN','外海':'THE OPEN SEA'};
export function seaName(x,z) {
  if (z<-96 && x<56) return '北海';
  if (z>205) return '南海';
  if (x<-238) return '远西洋';
  if (z>=84 && z<=132 && x>=-30 && x<=96) return '琥珀海峡';
  // West of the old continent, whose coast bends eastward toward the strait.
  if (x>-140 && x<56 && z>-10 && z<=132) return '西风海';
  if (x>=56) return '东境海';
  return '外海';
}
// Fleets keep their original allegiance when a harbour changes hands.
export const fleetFaction=fleet=>fleet.role==='pirate'?null:ports[fleet.home]?.faction;
const weatherSpeed = {'晴天':1,'阴天':.96,'细雨':.88,'暴雨':.69,'雷电':.59};
const points = p => ({x:p.x,z:p.z});
const wet = p => Number.isFinite(p?.x) && Number.isFinite(p.z) && p.x >= -268 && p.x <= 148.5 && p.z >= -156 && p.z <= 231 && isNavigableSea(p.x,p.z);
const ok = message => ({ok:true,message});
const no = message => ({ok:false,message});
const integer = v => Number.isSafeInteger(v) && v >= 0;
const portId = id => typeof id === 'string' && Object.hasOwn(ports,id);

function clearPassage(a,b) {
  const n = Math.max(1, Math.ceil(distance(a,b) / .34));
  if (!wet(a) || !wet(b)) return false;
  for (let i=1;i<n;i++) if (!wet({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n})) return false;
  return true;
}

// Coastal visibility changes sharply around reefs. Both the grid edges and the final smoothed
// track are sampled against the same geography that the atlas uses to paint the shallows.
let channels;
function chart() {
  if (channels) return channels;
  const nodes = [], lookup = new Map();
  for (let x=-266;x<=148;x+=3) for (let z=-154;z<=230;z+=3) {
    const n = {x,z,links:[]};
    if (!wet(n)) continue;
    const id=nodes.length;
    for (const [dx,dz] of [[-3,-3],[-3,0],[-3,3],[0,-3]]) {
      const neighbor=lookup.get((x+dx)+','+(z+dz));
      if (neighbor !== undefined && clearPassage(n,nodes[neighbor])) {
        n.links.push(neighbor); nodes[neighbor].links.push(id);
      }
    }
    lookup.set(x+','+z,id); nodes.push(n);
  }
  channels=nodes;
  return nodes;
}

export function seaRoute(start,end) {
  if (!wet(start) || !wet(end)) return [];
  if (clearPassage(start,end)) return [points(end)];
  const nodes=chart();
  const near = p => nodes.map((n,id)=>({id,d:distance(n,p)})).filter(q=>q.d<10)
    .sort((a,b)=>a.d-b.d).filter(q=>clearPassage(nodes[q.id],p)).slice(0,5).map(q=>q.id);
  const queue=near(start), ends=new Set(near(end)), parents=new Int32Array(nodes.length).fill(-2);
  for (const id of queue) parents[id]=-1;
  for (let i=0;i<queue.length;i++) {
    const id=queue[i];
    if (ends.has(id)) {
      const path=[end];
      for (let k=id;k!==-1;k=parents[k]) path.push(nodes[k]);
      path.reverse();
      const route=[];
      for (let from=start,next=0; next<path.length;) {
        let j=next;
        while (j+1<path.length && clearPassage(from,path[j+1])) j++;
        from=path[j]; route.push(points(from)); next=j+1;
      }
      return route;
    }
    for (const neighbor of nodes[id].links) if (parents[neighbor]===-2) {
      parents[neighbor]=id; queue.push(neighbor);
    }
  }
  return [];
}

function ship(id,kind,name) {
  const maxHp=SHIP_TYPES[kind].maxHp;
  return {id,kind,name:name || SHIP_TYPES[kind].name,hp:maxHp,maxHp};
}

// Each flotilla keeps to its own beat. Merchants trade among the ports on it, navies tour it, and
// pirates cruise the open-water haunts that lie off those ports.
const flotillas = [
  {id:'gull',name:'白鸥商队',role:'merchant',home:'saltport',target:'northhaven',kinds:['cog','cog'],beat:['saltport','northhaven','southbay']},
  {id:'barley',name:'麦穗船团',role:'merchant',home:'southbay',target:'saltport',kinds:['cog'],beat:['southbay','saltport','pearlhaven']},
  {id:'lantern',name:'灯塔水师',role:'navy',home:'northhaven',target:'southbay',kinds:['galley','carrack'],beat:['northhaven','saltport','southbay','saltport']},
  {id:'blackfin',name:'黑鳍掠夺船团',role:'pirate',home:'saltport',target:'southbay',kinds:['galley'],beat:['southbay','northhaven','saltport'],
    haunts:{saltport:{x:94,z:-10},northhaven:{x:93,z:-43},southbay:{x:92,z:32}}},
  {id:'heron',name:'白帆商队',role:'merchant',home:'whitesail',target:'staghaven',kinds:['cog','cog'],beat:['whitesail','staghaven','goldsail']},
  {id:'fleece',name:'鹿湾羊毛船队',role:'merchant',home:'staghaven',target:'goldsail',kinds:['cog'],beat:['staghaven','goldsail','whitesail']},
  {id:'amberjar',name:'金帆油船队',role:'merchant',home:'goldsail',target:'pearlhaven',kinds:['cog','cog'],beat:['goldsail','pearlhaven','southbay','whitesail']},
  {id:'pearl',name:'朝珠粮船团',role:'merchant',home:'pearlhaven',target:'southbay',kinds:['cog'],beat:['pearlhaven','southbay','goldsail']},
  {id:'pinelog',name:'松涛木船队',role:'merchant',home:'pinehaven',target:'northhaven',kinds:['cog','cog'],beat:['pinehaven','northhaven']},
  {id:'ravenwing',name:'鸦翼水师',role:'navy',home:'whitesail',target:'goldsail',kinds:['galley','galley'],beat:['whitesail','goldsail']},
  {id:'antler',name:'鹿角巡湾舰队',role:'navy',home:'staghaven',target:'whitesail',kinds:['galley','carrack'],beat:['staghaven','whitesail','staghaven','goldsail']},
  {id:'straitguard',name:'琥珀海峡舰队',role:'navy',home:'goldsail',target:'pearlhaven',kinds:['carrack','galley'],beat:['goldsail','pearlhaven','goldsail','staghaven']},
  {id:'redsail',name:'赤帆海寇',role:'pirate',home:'goldsail',target:'whitesail',kinds:['galley','galley'],beat:['whitesail','staghaven','goldsail'],
    haunts:{whitesail:{x:-78,z:44},staghaven:{x:-112,z:72},goldsail:{x:-44,z:104}}}
];
const templates = Object.fromEntries(flotillas.map(f=>[f.id,f]));
export const FLEET_ROLES = Object.fromEntries(flotillas.map(f=>[f.id,f.role]));
function muster({id,name,role,home,target,kinds,haunts}) {
  const pos=role==='pirate' ? haunts[home] : ports[home].berth;
  return {id,name,role,home,target:role==='merchant'?home:target,...pos,heading:0,route:[],trips:0,wait:0,grace:0,repath:0,chasing:false,
    ships:kinds.map((kind,i)=>ship(id+'-'+i,kind)),ware:'stock',cargo:0,silver:165,
    task:{merchant:'装载货物',navy:'巡查航线',pirate:'巡掠近海'}[role],tradedDay:0};
}
// A new lord owns no hull. The household becomes a fleet only after it buys a ship at some harbour's yard and boards it there.
export const MORNING_TIDE_PRICE=30;
export const crewOf=ships=>ships.reduce((n,u)=>n+(SHIP_TYPES[u.kind]?.crew||0),0);
function initialSea() {
  return {aboard:false,moored:null,ships:[],fleets:flotillas.map(muster),serial:0,claimed:false,morningTide:false,route:[],destination:null,
    waypoint:null,pursuit:null,encounter:null,grace:0,repath:0,clashes:0,lastBattle:null};
}

function validShips(ships) {
  return Array.isArray(ships) && ships.length<=6 && new Set(ships.map(v=>v?.id)).size===ships.length &&
    ships.every(v=>typeof v?.id==='string' && Object.hasOwn(SHIP_TYPES,v.kind) && typeof v.name==='string' &&
      v.maxHp===SHIP_TYPES[v.kind].maxHp && integer(v.hp) && v.hp>0 && v.hp<=v.maxHp);
}
function validRoute(list,from) {
  if (!Array.isArray(list) || list.length>200) return false;
  for (const p of list) {
    if (!wet(p) || !clearPassage(from,p)) return false;
    from=p;
  }
  return true;
}
function validate(s,player) {
  const ids=Array.isArray(s?.fleets)?s.fleets.map(f=>f?.id):[], elapsed=v=>Number.isFinite(v)&&v>=0;
  if (s && s.morningTide===undefined) s.morningTide=s.ships?.some?.(u=>u?.name==='晨潮号')||false;
  if (!(typeof s?.aboard==='boolean' && typeof s.claimed==='boolean' && typeof s.morningTide==='boolean' && (portId(s.moored) || (s.moored===null && !s.ships?.length && !s.aboard)) && integer(s.serial) && integer(s.clashes) &&
      validShips(s.ships) && (!s.aboard || (s.ships.length && wet(player))) && validRoute(s.route,player) &&
      (s.destination===null || portId(s.destination)) && (s.pursuit===null || ids.includes(s.pursuit)) && (s.waypoint===null || wet(s.waypoint)) &&
      (s.encounter===null || (ids.includes(s.encounter) && FLEET_ROLES[s.encounter]==='pirate')) && elapsed(s.grace) && elapsed(s.repath) &&
      Array.isArray(s.fleets) && new Set(ids).size===ids.length && s.fleets.every(f=>Object.hasOwn(templates,f.id) && f.name===templates[f.id].name &&
      f.role===templates[f.id].role && f.home===templates[f.id].home && portId(f.target) && (f.role!=='pirate' || Object.hasOwn(templates[f.id].haunts,f.target)) && wet(f) && validRoute(f.route,f) && validShips(f.ships) &&
      integer(f.trips) && elapsed(f.wait) && elapsed(f.grace) && elapsed(f.repath) && typeof f.chasing==='boolean' &&
      Number.isFinite(f.heading) && ['stock','cloth'].includes(f.ware) && integer(f.cargo) && integer(f.silver) &&
      typeof f.task==='string' && integer(f.tradedDay)))) throw new Error('航海存档数据无效。');
}

function sail(p,route,speed,dt) {
  let left=speed*dt;
  while (left>1e-7 && route.length) {
    const t=route[0],d=distance(t,p);
    if (d<.001) {route.shift();continue;}
    const dx=t.x-p.x,dz=t.z-p.z,step=Math.min(d,left);
    p.heading=Math.atan2(dx,dz);
    p.x+=step/d*dx; p.z+=step/d*dz;
    left-=step;
    if (step===d) route.shift();
  }
}

const fleetPower = ships => Math.round(ships.reduce((sum,u)=>sum+SHIP_TYPES[u.kind].power*u.hp/u.maxHp,0));
function fleetSpeed(ships,weather) {
  return ships.length ? Math.min(...ships.map(u=>SHIP_TYPES[u.kind].speed*(.66+.34*u.hp/u.maxHp))) * (weatherSpeed[weather] || 1) : 0;
}

export function createMaritime(state,record,unitPrice,landBattle) {
  if (state.sea===undefined) state.sea=initialSea();
  const sea=state.sea,p=state.player;
  validate(sea,p);
  // Flotillas commissioned after a save was written join it at their home waters.
  for (const t of flotillas) if (!sea.fleets.some(f=>f.id===t.id)) sea.fleets.push(muster(t));
  if (sea.aboard) p.at=null;
  const fleet = id => sea.fleets.find(f=>f.id===id);
  const log=(message,kind='travel')=>record(state,message,kind);
  const portNear = pos => PORTS.find(port=>distance(port.berth,pos)<4.5 && clearPassage(pos,port.berth))?.id || null;
  const nearPort = ()=>sea.aboard ? portNear(p) : portId(p.at) ? p.at : null;
  let battle=null;
  // The family yard is wherever the fleet lies at anchor. A lord with no hull may buy one at any harbour.
  const yardAt=()=>!battle && !landBattle() && !sea.aboard && portId(p.at) ? (!sea.ships.length || p.at===sea.moored ? p.at : null) : null;
  const portReady=()=>!!yardAt();
  function stop() {sea.route=[];sea.destination=null;sea.pursuit=null;sea.waypoint=null;}
  function land(id) {
    const target=ports[id]; Object.assign(p,points(target),{at:id,route:[],destination:null,pursuit:null,waypoint:null});
    sea.aboard=false;sea.moored=id;sea.encounter=null;stop();
  }
  const capacity=()=>crewOf(sea.ships);
  function embark() {
    if (battle || landBattle() || sea.aboard || !portId(p.at)) return no('请先率领队伍到港口登船。');
    if (!sea.ships.length) return no('你还没有船。先在'+ports[p.at].name+'的船坞购置一艘船，才能从港口出海。');
    if (p.at!==sea.moored) return no('家族船队停泊在'+ports[sea.moored].name+'。可以率队前往，或在本港雇引水人把船队调来。');
    if (p.troops>capacity()) return no('船位不足：队伍 '+p.troops+' 人，船队只能载 '+capacity()+' 人。请再添置船只。');
    stop(); Object.assign(p,ports[p.at].berth,{at:null,route:[],destination:null,pursuit:null,waypoint:null});
    sea.aboard=true;sea.grace=6;state.encounter=null;
    const msg='队伍在'+ports[sea.moored].name+'登船，家族船队共 '+sea.ships.length+' 艘、可载 '+capacity()+' 人，驶出港口。';log(msg);return ok(msg);
  }
  function dock() {
    if (!sea.aboard || battle || sea.encounter) return no('当前无法靠岸。');
    const id=nearPort();if (!id) return no('请先驶入港口泊位。');
    land(id);const msg='船队停泊在'+ports[id].name+'，随从已经登岸，可以继续陆上行军。';log(msg);return ok(msg);
  }
  function commission(hull,cost,here) {
    if (!sea.ships.length) sea.moored=here;
    sea.ships.push(hull);sea.claimed=true;p.silver-=cost;
  }
  function buyShip(kind) {
    const spec=SHIP_TYPES[kind],here=yardAt();
    if (!Object.hasOwn(SHIP_TYPES,kind) || !here) return no(sea.ships.length&&portId(p.at)&&!sea.aboard?'家族船队停泊在'+ports[sea.moored].name+'，新船只能在那里的船坞编入。':'请在港口的船坞购买船舶。');
    if (sea.ships.length>=6) return no('家族船队最多可编入 6 艘船。');
    if (p.silver<spec.price) return no('购船所需银币不足。');
    const hull=ship('hull-'+(++sea.serial),kind,spec.name+' · '+sea.serial+' 号'),first=!sea.ships.length;
    commission(hull,spec.price,here);
    const msg=hull.name+'在'+ports[here].name+'船坞编入家族船队，花费 '+spec.price+' 银币。'+(first?'从此你有了自己的船队，可在这里登船出海。':'');log(msg,'trade');return ok(msg);
  }
  // Sera at Saltport lets the Morning Tide go at half price, once, to a lord taking to the sea.
  function charter() {
    const here=yardAt();
    if (here!=='saltport') return no('晨潮号停在潮汐港的滑道上，须亲自到那里的船坞与塞拉议价。');
    if (sea.morningTide) return no('晨潮号已经归你了。');
    if (sea.ships.length>=6) return no('家族船队最多可编入 6 艘船。');
    if (p.silver<MORNING_TIDE_PRICE) return no('塞拉要 '+MORNING_TIDE_PRICE+' 银币的定钱。');
    const first=!sea.ships.length;
    commission(ship('hull-'+(++sea.serial),'cog','晨潮号'),MORNING_TIDE_PRICE,here);sea.morningTide=true;
    const msg='塞拉收下 '+MORNING_TIDE_PRICE+' 银币，把晨潮号的船契递给你。'+(first?'这是你的第一艘船，可以就在潮汐港登船出海。':'晨潮号编入家族船队。');log(msg,'trade');return ok(msg);
  }
  // A pilot crew brings the moored fleet round to the harbour where the lord is standing.
  function summonCost(to) {
    if (!sea.ships.length || !portId(sea.moored) || !portId(to) || to===sea.moored) return 0;
    const legs=seaRoute(ports[sea.moored].berth,ports[to].berth);
    let length=0,from=ports[sea.moored].berth;for (const q of legs) {length+=distance(from,q);from=q;}
    return legs.length ? Math.ceil(sea.ships.length*(6+length*.09)) : 0;
  }
  function summon() {
    if (battle || landBattle() || sea.aboard || !portId(p.at)) return no('请先率领队伍抵达港口。');
    if (!sea.ships.length) return no('你还没有船可调。');
    if (p.at===sea.moored) return no('船队就泊在这里。');
    const cost=summonCost(p.at);if (!cost) return no('两港之间没有可通行的海路。');
    if (p.silver<cost) return no('雇引水人调船需要 '+cost+' 银币。');
    const from=ports[sea.moored].name;p.silver-=cost;sea.moored=p.at;
    const msg='引水人把家族船队从'+from+'开到'+ports[p.at].name+'，花费 '+cost+' 银币。';log(msg,'travel');return ok(msg);
  }
  const repairCost=()=>Math.ceil(sea.ships.reduce((n,u)=>n+u.maxHp-u.hp,0)/5);
  function repair() {
    if (!portReady() || !sea.ships.length) return no('请在船队停泊的船坞整修。');
    const cost=repairCost();if (!cost) return no('全队船体完好。');
    if (p.silver<cost) return no('修船所需银币不足。');
    for (const u of sea.ships) u.hp=u.maxHp;
    p.silver-=cost;const msg='船匠修复了全部船体，花费 '+cost+' 银币。';log(msg,'trade');return ok(msg);
  }
  function plot(target,id) {
    if (!sea.aboard || battle || sea.encounter) return no('当前无法起航。');
    const route=seaRoute(p,target);if (!route.length) return no('该处没有可通行的海路，请避开陆地与礁石。');
    stop();sea.route=route;sea.destination=id;sea.waypoint=id ? null : points(target);
    return ok(id ? '航路已定，前往'+ports[id].name+'。' : '已标记海上航点。');
  }
  const sailTo=id=>portId(id) ? plot(ports[id].berth,id) : no('船队只能停靠沿海港口。');
  function pursue(id) {
    const f=fleet(id);
    if (!f || !f.ships.length || !sea.aboard || battle || sea.encounter) return no('当前无法追踪这支船队。');
    const result=plot(f,null);if (!result.ok) return result;
    sea.pursuit=id;sea.waypoint=null;sea.repath=0;
    return ok('船队正在追踪'+f.name+'。');
  }
  function move(dx,dz,seconds) {
    const l=Math.hypot(dx,dz);
    if (!sea.aboard || !state.speed || battle || sea.encounter || !Number.isFinite(l) || !l || !(seconds>0) || !Number.isFinite(seconds)) return false;
    const length=fleetSpeed(sea.ships,state.weather)*Math.min(seconds,.5)*state.speed;stop();
    let moved=false;
    for (let n=0;n<length;n+=.33) {
      const step=Math.min(.33,length-n),next={x:p.x+dx/l*step,z:p.z+dz/l*step};
      if (!clearPassage(p,next)) break;
      Object.assign(p,next);p.heading=Math.atan2(dx,dz);moved=true;
    }
    return moved;
  }
  function trade(id) {
    const f=fleet(id);
    if (!sea.aboard || battle || sea.encounter || f?.role!=='merchant' || !f.ships.length || distance(p,f)>6 || !clearPassage(p,f)) return no('需要靠近友方商船才能交换物资。');
    if (f.tradedDay===state.day) return no('这支商队今日已经和你交易过。');
    if (!f.cargo) return no('对方货舱已空。');
    const amount=Math.min(5,f.cargo),cost=amount*(f.ware==='stock'?2:4);
    if (p.silver<cost) return no('交易所需银币不足。');
    f.cargo-=amount;f.silver+=cost;p.silver-=cost;p[f.ware==='stock'?'food':'cloth']+=amount;f.tradedDay=state.day;
    const dock=nearPort();
    if(dock && portNear(f)===dock)recordTrade(state.sites[dock],amount);
    const msg='向'+f.name+'支付 '+cost+' 银币，买入 '+amount+' 份'+(f.ware==='stock'?'粮草':'织布')+'。';log(msg,'trade');return ok(msg);
  }

  function freight(f,here) {
    const market=state.sites[here];
    if (f.cargo) {
      const proceeds=unitPrice(here,market,f.ware)*f.cargo;
      market[f.ware]+=f.cargo;f.silver+=proceeds;
      recordTrade(market,f.cargo);
      log(f.name+'在'+ports[here].name+'卸下 '+f.cargo+' 份'+(f.ware==='stock'?'谷物':'织布')+'。','trade');
      f.cargo=0;
    }
    let best=null;
    const beat=templates[f.id].beat.filter(id=>id!==here);
    for (const port of beat.map(id=>ports[id])) for (const ware of ['stock','cloth']) {
      const price=unitPrice(here,market,ware),count=Math.min(13,Math.floor(market[ware]/2),Math.floor(f.silver/price));
      if (!count) continue;
      const score=(unitPrice(port.id,state.sites[port.id],ware)-price)*count - distance(ports[here],port)*.04;
      if (!best || score>best.score) best={id:port.id,price,count,ware,score};
    }
    if (!best || best.score<=0) {
      f.task='驶往邻港询价';
      return beat[f.trips%beat.length];
    }
    f.ware=best.ware;f.cargo=best.count;f.silver-=best.price*best.count;market[best.ware]-=best.count;
    recordTrade(market,best.count);
    f.task='运送'+(best.ware==='stock'?'谷物':'织布');return best.id;
  }

  function resumeRoute(f) {
    const dest=f.role==='pirate' ? templates[f.id].haunts[f.target] : ports[f.target].berth;
    f.route=seaRoute(f,dest);
    return dest;
  }
  function visit(f) {
    const here=f.target;f.trips++;
    if (f.role==='merchant') f.target=freight(f,here);
    else {
      const tour=templates[f.id].beat;
      f.target=tour[f.trips%tour.length];
      if (f.target===here) f.target=tour[(f.trips+1)%tour.length];
      f.task=f.role==='pirate'?'巡掠近海':'巡查航线';
    }
    // Shipwrights at a friendly landing repair surviving hulls between patrols.
    for (const u of f.ships) u.hp=Math.min(u.maxHp,u.hp+Math.ceil(u.maxHp*.17));
    f.wait=f.role==='pirate'?1.5:3.2;resumeRoute(f);
  }
  function engage(f) {
    if (sea.encounter || battle || sea.grace || f.grace || !sea.aboard || !f.ships.length || distance(p,f)>6 || !clearPassage(p,f)) return false;
    stop();sea.encounter=f.id;f.chasing=false;f.route=[];log(f.name+'逼近，瞭望手发现了敌帆。','war');return true;
  }
  function tickFleet(f,dt) {
    if (sea.encounter===f.id) return;
    f.grace=Math.max(0,f.grace-dt);f.repath=Math.max(0,f.repath-dt);
    if (f.wait>0) {f.wait=Math.max(0,f.wait-dt);return;}
    if (!f.ships.length) {
      const template=templates[f.id];
      f.ships=template.kinds.map((kind,i)=>ship(f.id+'-'+i,kind));Object.assign(f,f.role==='pirate'?template.haunts[f.home]:ports[f.home].berth);
      f.route=[];f.grace=18;
    }
    if (f.role==='pirate') {
      const chase=sea.aboard && !sea.grace && !f.grace && distance(f,p)<16 && !portNear(p);
      if (chase) {
        if (engage(f)) return;
        if (!f.chasing || !f.repath) {f.route=seaRoute(f,p);f.repath=1.8;}
        f.task='追逐家族船队';f.chasing=true;
      } else if (f.chasing) {f.chasing=false;f.route=[];f.task='巡掠近海';}
    }
    if (!f.route.length && !f.chasing) {
      const dest=resumeRoute(f);
      if (distance(f,dest)<.4) {visit(f);return;}
    }
    sail(f,f.route,fleetSpeed(f.ships,state.weather)*(f.role==='merchant'?.64:.73),dt);
  }
  function tick(dt) {
    if (battle) return;
    sea.grace=Math.max(0,sea.grace-dt);sea.repath=Math.max(0,sea.repath-dt);
    if (sea.aboard && !sea.encounter) {
      const t=sea.pursuit && fleet(sea.pursuit);
      if (t && !t.ships.length) stop();
      else if (t && distance(t,p)<=4.5 && clearPassage(p,t)) {
        sea.route=[];
        if (t.role==='pirate') engage(t);
        else {stop();t.wait=Math.max(t.wait,4);log('船队已与'+t.name+'会合。');}
      } else if (t && !sea.repath) {sea.route=seaRoute(p,t);sea.repath=1.3;}
      const moving=sea.route.length;
      sail(p,sea.route,fleetSpeed(sea.ships,state.weather),dt);
      if (moving && !sea.route.length && !sea.pursuit) {
        if (sea.destination) log('船队到达'+ports[sea.destination].name+'泊位，可以下船。');
        stop();
      }
    }
    for (const f of sea.fleets) tickFleet(f,dt);
    if (sea.encounter) return;
    const afloat=role=>sea.fleets.filter(f=>f.role===role && f.ships.length && !f.grace);
    for (const pirate of afloat('pirate')) {
      const navy=afloat('navy').find(n=>distance(pirate,n)<6 && clearPassage(pirate,n));
      if (navy) {
        const loss=fleetPower(navy.ships)>=fleetPower(pirate.ships)?pirate:navy,win=loss===pirate?navy:pirate;
        for (const u of loss.ships) u.hp=Math.max(0,u.hp-28);
        loss.ships=loss.ships.filter(u=>u.hp>0);
        win.ships[0].hp=Math.max(1,win.ships[0].hp-10);
        loss.grace=30;win.grace=15;loss.wait=loss.ships.length?4:45;sea.clashes++;
        log(win.name+'在沿海击退'+loss.name+'，败方船体受损。','war');
        continue;
      }
      const trader=sea.fleets.find(f=>f.role==='merchant' && f.ships.length && !f.grace && f.silver>15 &&
        distance(f,pirate)<5 && !portNear(f) && clearPassage(f,pirate));
      if (trader) {
        const ransom=Math.min(18,Math.floor(trader.silver/3));
        trader.silver-=ransom;pirate.silver+=ransom;pirate.grace=14;trader.grace=27;
        trader.ships[0].hp=Math.max(1,trader.ships[0].hp-7);
        log(pirate.name+'拦截'+trader.name+'，夺走 '+ransom+' 银币。','war');
      }
    }
  }
  function beginBattle(id=sea.encounter) {
    const f=fleet(id);
    if (!sea.aboard || landBattle() || !f || f.role!=='pirate' || !f.ships.length || !sea.ships.length ||
        (sea.encounter!==id && (f.grace>0 || distance(f,p)>6 || !clearPassage(p,f)))) return no('需要在海上接近一支敌对船队才能交战。');
    if (!battle) {
      stop();sea.encounter=id;
      battle={token:'sea-'+(++sea.serial),scene:'naval',title:'沿海遭遇战',allyFaction:p.faction,enemyName:f.name,weather:state.weather,season:state.season,
        allies:sea.ships.map(u=>({...u})),enemies:f.ships.map(u=>({...u}))};
    }
    return {...ok('双方船队已经就位。'),battle:structuredClone(battle)};
  }
  function settle(ships,report) {
    if (!Array.isArray(report) || report.length!==ships.length) return null;
    const seen=new Set(),hulls=[];
    for (const u of ships) {
      const v=report.find(r=>r?.id===u.id);
      if (!v || seen.has(v.id) || !Number.isFinite(v.hp) || v.hp<0) return null;
      seen.add(v.id);
      const hp=Math.min(u.hp,Math.ceil(v.hp));if (hp) hulls.push({...u,hp});
    }
    return hulls;
  }
  function resolveBattle(result) {
    const f=fleet(sea.encounter);
    if (!battle || !f || result?.token!==battle.token) return no('没有这场尚待结算的海战。');
    if (result.outcome==='cancelled') {battle=null;return ok('舰队取消列阵，敌船仍在附近。');}
    if (!['victory','defeat','retreat'].includes(result.outcome)) return no('无法辨认海战结果。');
    const allies=settle(sea.ships,result.allies),enemies=settle(f.ships,result.enemies);
    if (!allies || !enemies || (result.outcome==='victory' && !allies.length)) return no('舰船损伤记录不完整。');
    const lost=sea.ships.length-allies.length,enemyLost=f.ships.length-enemies.length;
    const hullReport=(deployed,surviving)=>deployed.map(u=>({...u,beforeHp:u.hp,hp:surviving.find(v=>v.id===u.id)?.hp ?? 0}));
    const shipReport={allies:hullReport(battle.allies,allies),enemies:hullReport(battle.enemies,enemies)};
    sea.ships=allies;f.ships=enemies;sea.encounter=null;battle=null;sea.grace=18;f.grace=24;f.chasing=false;f.route=[];
    f.wait=enemies.length?4:70;
    const rewards={gold:0,food:0,renown:0};
    let msg=lost?'家族舰船沉没 '+lost+' 艘，存留 '+allies.length+' 艘。':'我方 '+allies.length+' 艘舰船悉数生还。';
    if (result.outcome==='victory') {
      rewards.gold=Math.min(f.silver,31);rewards.renown=4;
      f.silver-=rewards.gold;p.silver+=rewards.gold;p.renown+=rewards.renown;
      msg+=' 海战得胜，获得 '+rewards.gold+' 银币和 4 威望。';
    } else {p.morale=Math.max(20,p.morale-4);msg+=' 随从士气下降 4 点。';}
    if (!allies.length) {
      const port=PORTS.reduce((a,b)=>distance(a.berth,p)<distance(b.berth,p)?a:b);
      land(port.id);msg+=' 港民将幸存者送回'+port.name+'。';
    }
    sea.lastBattle={day:state.day,weather:state.weather,enemyName:f.name,outcome:result.outcome,
      alliesLost:lost,enemiesLost:enemyLost,...shipReport,rewards,message:msg};
    log(msg,'war');return {...ok(msg),rewards};
  }
  function evade() {
    const f=fleet(sea.encounter);
    if (battle || !f) return no('当前没有可摆脱的海上遭遇。');
    sea.encounter=null;sea.grace=18;f.grace=18;f.route=[];p.morale=Math.max(20,p.morale-2);
    const msg='船队脱离追击，士气下降 2 点。';log(msg,'war');return ok(msg);
  }
  function status() {
    const speed=fleetSpeed(sea.ships,state.weather),terrain=nearPort()?'港口泊位':'沿岸海域';
    return {biome:'海域',terrain,speed,power:fleetPower(sea.ships),morale:p.morale,moraleRate:0,troops:sea.ships.length,
      passable:true,onRoad:false,speedFactor:weatherSpeed[state.weather]||1,powerFactor:1,combat:1};
  }
  return {nearPort,yardAt,capacity,embark,dock,buyShip,charter,summon,summonCost,repairCost,repair,sailTo,sailPoint:(x,z)=>plot({x,z},null),move,pursue,trade,beginBattle,resolveBattle,
    evade,status,tick,get fighting(){return !!battle;}};
}
