import assert from 'node:assert/strict';
import { createGame, SITES } from '../dist/simulation.js';
import { PORTS, REEFS, SHIP_TYPES, seaRoute, fleetFaction, seaName, SEA_EN } from '../dist/maritime.js';
import { isNavigableSea } from '../dist/terrain-geography.js';

const succeeds=r=>assert.equal(r.ok,true,r.message);
function landTravel(game,id) {
  succeeds(game.travel(id));
  for (let i=0;i<300 && game.state.player.destination;i++) game.tick(.2);
  assert.equal(game.state.player.at,id);
}
function passage(game,id) {
  succeeds(game.travel(id));
  for (let i=0;i<600 && game.sea.nearPort()!==id;i++) {
    game.tick(.2);
    assert.ok(isNavigableSea(game.state.player.x,game.state.player.z));
    if (game.state.sea.encounter) {succeeds(game.sea.evade());succeeds(game.travel(id));}
  }
  assert.equal(game.sea.nearPort(),id);
  succeeds(game.sea.dock());
}

for (const a of PORTS) for (const b of PORTS) {
  const route=seaRoute(a.berth,b.berth);
  assert.ok(route.length);
  let from=a.berth;
  for (const to of route) {
    const n=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.z-from.z)/.1));
    for (let i=0;i<=n;i++) assert.ok(isNavigableSea(from.x+(to.x-from.x)*i/n,from.z+(to.z-from.z)*i/n));
    from=to;
  }
}
for (const reef of REEFS) assert.deepEqual(seaRoute(PORTS[0].berth,reef),[]);
const old=JSON.parse(createGame().save());delete old.sea;delete old.sites.northhaven;delete old.sites.southbay;
old.player.silver=409;old.contract={title:'公文',from:'ravenhold',target:'goldfield',reward:23};
const restored=createGame(old);
assert.equal(restored.state.player.silver,409);assert.deepEqual(restored.state.contract,old.contract);
assert.ok(SITES.every(site=>restored.state.sites[site.id]));
landTravel(restored,'saltport');succeeds(restored.sea.charter());succeeds(restored.sea.buyShip('carrack'));
assert.deepEqual(restored.state.sea.ships.map(u=>u.kind),['cog','carrack']);
assert.equal(restored.sea.charter().ok,false,'晨潮号只卖一次');
// A save written before the western harbours keeps its four eastern flotillas and gains the new ones at their home waters.
{
  const before=JSON.parse(createGame().save());
  before.sea.fleets=before.sea.fleets.filter(f=>['gull','barley','lantern','blackfin'].includes(f.id));
  for (const id of ['whitesail','staghaven','goldsail','pearlhaven','pinehaven']) delete before.sites[id];
  const later=createGame(before),ids=later.state.sea.fleets.map(f=>f.id);
  assert.deepEqual(ids.slice(0,4),['gull','barley','lantern','blackfin']);assert.equal(ids.length,13);
  assert.ok(SITES.every(site=>later.state.sites[site.id]));
  const heron=later.state.sea.fleets.find(f=>f.id==='heron'),port=PORTS.find(v=>v.id==='whitesail');
  assert.deepEqual([heron.x,heron.z],[port.berth.x,port.berth.z]);
  assert.deepEqual(createGame(later.save()).state.sea,later.state.sea);
  const forged=JSON.parse(later.save());forged.sea.fleets.push(structuredClone(forged.sea.fleets[0]));
  assert.throws(()=>createGame(forged),/航海存档数据无效/);
}
// Every harbour sits on dry ground a short row from its berth, and each kingdom with a coast keeps merchants and a navy afloat.
{
  for (const port of PORTS) {
    assert.ok(port.reach>=6.5&&port.reach<=8.5,port.name);
    assert.ok(SITES.some(site=>site.id===port.id&&site.type==='port'));
  }
  const fleets=createGame().state.sea.fleets;
  for (const realm of ['潮汐商盟','瓦伦家族','苍岭王国','琥珀王国'])
    assert.ok(fleets.some(f=>f.role==='merchant'&&fleetFaction(f)===realm),realm+'应有商船');
  for (const realm of ['灰杉家族','瓦伦家族','苍岭王国','琥珀王国'])
    assert.ok(fleets.some(f=>f.role==='navy'&&fleetFaction(f)===realm),realm+'应有水师');
  assert.equal(fleets.filter(f=>f.role==='pirate').length,2);
  assert.deepEqual(PORTS.map(port=>seaName(port.berth.x,port.berth.z)),['东境海','东境海','东境海','西风海','西风海','琥珀海峡','东境海','北海']);
  for (let x=-268;x<=148;x+=6) for (let z=-156;z<=230;z+=6) if (isNavigableSea(x,z)) assert.ok(SEA_EN[seaName(x,z)]);
}
succeeds(restored.sea.embark());assert.equal(restored.state.sea.ships.length,2);
const g=createGame(),s=g.state,p=s.player,sea=s.sea;
assert.deepEqual(Object.fromEntries(sea.fleets.map(f=>[f.id,fleetFaction(f)])),{
  gull:'潮汐商盟',barley:'潮汐商盟',lantern:'灰杉家族',blackfin:null,
  heron:'瓦伦家族',fleece:'苍岭王国',amberjar:'琥珀王国',pearl:'琥珀王国',pinelog:'苍岭王国',
  ravenwing:'瓦伦家族',antler:'苍岭王国',straitguard:'琥珀王国',redsail:null
});
assert.equal(g.sea.embark().ok,false);assert.equal(sea.moored,null,'新局没有船队');
landTravel(g,'saltport');assert.equal(g.sea.embark().ok,false,'没有船不能出海');
p.silver+=120;succeeds(g.sea.charter());assert.equal(sea.moored,'saltport');assert.equal(sea.ships[0].name,'晨潮号');
{ // A household larger than the hold cannot board.
  const crowd=p.troops;p.troops=sea.ships.reduce((n,u)=>n+SHIP_TYPES[u.kind].crew,0)+1;
  assert.match(g.sea.embark().message,/船位不足/);p.troops=crowd;
}
succeeds(g.sea.embark());
assert.equal(sea.ships.length,1);assert.equal(g.fieldReadiness('redlance').canFight,false);
assert.equal(g.travel('ravenhold').ok,false);assert.equal(g.travelTo(55,-19).ok,false);
for (let i=0;i<14;i++) g.move(-1,0,.2);
assert.ok(isNavigableSea(p.x,p.z));
assert.ok(Math.abs(p.x-PORTS[0].berth.x)<6);
succeeds(g.sea.dock());const treasury=p.silver;
succeeds(g.sea.buyShip('galley'));assert.equal(p.silver,treasury-SHIP_TYPES.galley.price);assert.equal(sea.ships.length,2);
const cloth=p.cloth;succeeds(g.act('buy-cloth','saltport'));
succeeds(g.sea.embark());succeeds(g.travel('northhaven'));g.tick(.8);
const copy=createGame(g.save());assert.deepEqual(copy.state,s);
for (let i=0;i<6;i++) {g.tick(.2);copy.tick(.2);}
assert.deepEqual(copy.state,s);assert.equal(p.at,null);
const fair=g.sea.status().speed;s.weather='雷电';assert.ok(g.sea.status().speed<fair);s.weather='晴天';
passage(g,'northhaven');const balance=p.silver;succeeds(g.act('sell-cloth','northhaven'));
assert.equal(p.cloth,cloth);assert.ok(p.silver>balance);
landTravel(g,'frostwatch');assert.equal(sea.moored,'northhaven');assert.equal(g.sea.embark().ok,false);
landTravel(g,'saltport');assert.equal(g.sea.embark().ok,false);assert.equal(g.sea.buyShip('cog').ok,false,'新船只能在船队停泊的船坞编入');
{ // A pilot brings the fleet round for a fee.
  const fee=g.sea.summonCost('saltport'),purse=p.silver;assert.ok(fee>0);
  succeeds(g.sea.summon());assert.equal(sea.moored,'saltport');assert.equal(p.silver,purse-fee);
  succeeds(g.sea.embark());passage(g,'northhaven');
}
landTravel(g,'frostwatch');landTravel(g,'northhaven');succeeds(g.sea.embark());passage(g,'southbay');succeeds(g.sea.embark());
const oldSpeed=s.speed;s.speed=0;const paused=g.save();g.move(1,0,1);g.tick(2);assert.equal(g.save(),paused);s.speed=oldSpeed;
const merchant=sea.fleets.find(f=>f.role==='merchant');
Object.assign(merchant,{x:p.x,z:p.z,route:[],cargo:5,ware:'stock'});const prevFood=p.food;
succeeds(g.sea.trade(merchant.id));assert.equal(merchant.cargo,0);assert.equal(p.food,prevFood+5);
assert.equal(g.sea.trade(merchant.id).ok,false);
const pirate=sea.fleets.find(f=>f.role==='pirate');
Object.assign(pirate,{x:p.x,z:p.z,route:[],grace:.7,wait:1.8});
sea.grace=.7;succeeds(g.sea.pursue(pirate.id));g.tick(.2);
assert.equal(sea.pursuit,pirate.id);assert.equal(sea.encounter,null);g.tick(1.1);
assert.equal(sea.encounter,pirate.id);succeeds(g.sea.evade());
function encounter() {
  Object.assign(pirate,{x:p.x,z:p.z,route:[],wait:0,grace:0});
  const {ok,battle}=g.sea.beginBattle(pirate.id);assert.ok(ok);return battle;
}
const first=encounter();
assert.equal(g.sea.resolveBattle({token:first.token,outcome:'victory'}).ok,false);
const frozen=g.save();g.tick(30);assert.equal(g.save(),frozen);
const retry=createGame(frozen);assert.equal(retry.state.sea.encounter,pirate.id);succeeds(retry.sea.beginBattle(pirate.id));
succeeds(g.sea.resolveBattle({token:first.token,outcome:'cancelled'}));succeeds(g.sea.evade());
assert.equal(sea.encounter,null);
const round=encounter();
const report={token:round.token,outcome:'victory',allies:round.allies.map((u,i)=>({id:u.id,hp:i===0?0:u.hp-35})),enemies:round.enemies.map(u=>({id:u.id,hp:0}))};
const gold=p.silver;
const result=g.sea.resolveBattle(report);succeeds(result);assert.equal(sea.ships.length,1);assert.equal(sea.ships[0].hp,75);
assert.equal(pirate.ships.length,0);assert.equal(p.silver-gold,result.rewards.gold);assert.equal(sea.lastBattle.outcome,'victory');
assert.deepEqual(sea.lastBattle.allies.map(u=>[u.beforeHp,u.hp]),[[90,0],[110,75]]);
assert.ok(sea.lastBattle.enemies.every(u=>u.beforeHp>0 && u.hp===0));
assert.equal(g.sea.resolveBattle(report).ok,false);assert.deepEqual(createGame(g.save()).state,s);
succeeds(g.sea.dock());const repair=g.sea.repairCost(),beforeRepair=p.silver;
succeeds(g.sea.repair());assert.equal(p.silver,beforeRepair-repair);assert.equal(sea.ships[0].hp,110);
for (let i=0;i<24;i++) g.tick(10);
assert.ok(pirate.ships.length);
succeeds(g.sea.embark());const defeated=encounter();
succeeds(g.sea.resolveBattle({token:defeated.token,outcome:'defeat',allies:defeated.allies.map(u=>({id:u.id,hp:0})),enemies:defeated.enemies}));
assert.equal(sea.aboard,false);assert.equal(p.at,sea.moored);assert.equal(sea.ships.length,0);
assert.equal(g.sea.embark().ok,false);succeeds(g.sea.buyShip('cog'));assert.equal(sea.ships.length,1);
{ // A lord whose ships have all gone down may buy again at any harbour.
  const z=createGame(),zs=z.state.sea;landTravel(z,'saltport');succeeds(z.sea.buyShip('cog'));zs.ships=[];
  landTravel(z,'ravenhold');assert.ok(z.sea.yardAt()===null);
}
const world=createGame(),w=world.state;
let bought=false,delivered=false;
for (let i=0;i<2400 && !(bought && delivered && w.sea.clashes && w.sea.fleets.every(f=>f.trips>0));i++) {
  const f=w.sea.fleets[0],trips=f.trips,amount=f.cargo,id=f.target,ware=f.ware,local=w.sites[id][ware];
  world.tick(.5);
  if (f.trips>trips) {
    if (amount && (f.ware!==ware || local<w.sites[id][ware]+f.cargo)) delivered=true;
    if (f.cargo>0) bought=true;
  }
  for (const n of w.sea.fleets) assert.ok(isNavigableSea(n.x,n.z));
}
assert.ok(w.sea.fleets.every(f=>f.trips>0));assert.ok(w.sea.clashes>0);assert.ok(bought&&delivered);
console.log('八港海路、岛礁避让、旧档迁移、登岸行军、海运交易、舰船结算与修复、水师巡逻及海盗交锋均通过。');
