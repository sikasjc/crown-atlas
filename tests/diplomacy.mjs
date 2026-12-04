import assert from 'node:assert/strict';
import {createGame,SITES} from '../dist/simulation.js';
import {changeFavor,makeAlliance,standing} from '../dist/diplomacy.js';
import {transferSettlement} from '../dist/conquest.js';

const banner='鸦旗领',league='潮汐商盟',church='晨钟教团',site=id=>SITES.find(s=>s.id===id);
function travel(g,id){
  assert.ok(g.travel(id).ok);
  for(let i=0;i<1200&&g.state.player.at!==id;i++){
    if(g.state.encounter){g.evade();g.travel(id);}
    g.tick(.12);
  }
  assert.equal(g.state.player.at,id);
}
function until(g,predicate){
  for(let i=0;i<2400&&!predicate();i++)g.tick(.12);
  assert.ok(predicate(),'战役时钟应完成当前阶段');
}
const army=(g,id)=>g.state.npcs.find(n=>n.reclaim&&n.target===id);
const claim=(g,id)=>g.state.sites[id].counterclaim;
const capture=(g,id,garrison)=>{
  g.state.player.faction=banner;
  return transferSettlement(g.state,site(id),banner,garrison,true,true);
};
const g=createGame();
assert.equal(standing(g.state,church),0);makeAlliance(g.state,church);assert.equal(standing(g.state,church),40);
changeFavor(g.state,church,200);assert.equal(standing(g.state,church),100);changeFavor(g.state,church,-300);assert.equal(standing(g.state,church),-100);
assert.ok(!g.state.relations[church]);
makeAlliance(g.state,league);travel(g,'reedmoor');
assert.match(capture(g,'reedmoor',5),/好感/);assert.equal(standing(g.state,league),-5);assert.ok(!g.state.relations[league]);
assert.equal(claim(g,'reedmoor').faction,league);assert.ok(!army(g,'reedmoor'));
let saved=createGame(g.save());assert.deepEqual(claim(saved,'reedmoor'),claim(g,'reedmoor'));
until(saved,()=>army(saved,'reedmoor'));const launched=army(saved,'reedmoor');
assert.ok(launched.strength>=12);assert.ok(launched.route.length>0);assert.ok(saved.isHostile(launched.id));
assert.ok(saved.state.logs.some(l=>l.text.includes(launched.strength+' 人，向芦泽村出发')));
const before={x:launched.x,z:launched.z};
saved.tick(1.2);assert.ok(Math.hypot(launched.x-before.x,launched.z-before.z)>.2);
const marching=saved.save();let defended=createGame(marching);
assert.deepEqual(army(defended,'reedmoor'),launched);
until(defended,()=>defended.state.encounter?.reason==='defense');
defended=createGame(defended.save());
const atGate=defended.save(),leader=army(defended,'reedmoor');
assert.ok(defended.fieldReadiness(leader.id).canFight);
const branch=defended.beginFieldBattle(leader.id).battle;
assert.ok(branch.defense);assert.equal(branch.siege,null);
assert.ok(defended.resolveBattle(branch.siteId,{token:branch.token,outcome:'cancelled'}).cancelled);
assert.equal(defended.state.encounter.reason,'defense');
const repulse=defended.beginFieldBattle(leader.id).battle;
assert.ok(defended.resolveBattle(repulse.siteId,{token:repulse.token,outcome:'victory',report:{friendly:{fallen:0},enemy:{fallen:5}}}).ok);
assert.ok(!army(defended,'reedmoor'));assert.ok(!claim(defended,'reedmoor'));assert.equal(defended.state.sites.reedmoor.faction,banner);
assert.ok(!defended.resolveBattle(repulse.siteId,{token:repulse.token,outcome:'victory'}).ok);

const delegated=createGame(atGate);
assert.ok(delegated.evade().ok);assert.equal(delegated.state.sites.reedmoor.faction,league);
assert.ok(!army(delegated,'reedmoor'));assert.ok(!delegated.state.encounter);
assert.ok(!claim(delegated,'reedmoor'));assert.ok(delegated.state.sites.reedmoor.garrison>0);

let away=createGame(marching);travel(away,'goldfield');
until(away,()=>!army(away,'reedmoor'));assert.equal(away.state.sites.reedmoor.faction,league);
away=createGame(marching);away.state.sites.reedmoor.garrison=85;travel(away,'goldfield');
until(away,()=>!army(away,'reedmoor'));assert.equal(away.state.sites.reedmoor.faction,banner);
assert.ok(away.state.sites.reedmoor.garrison<85);assert.ok(!claim(away,'reedmoor'));

// The new expedition can be found in the normal scout list and intercepted before reaching its objective.
const intercepted=createGame(marching),column=army(intercepted,'reedmoor');
assert.ok(intercepted.intercept(column.id).ok);
until(intercepted,()=>intercepted.state.encounter!==null);
assert.equal(intercepted.state.encounter.reason,'intercept');
const clash=intercepted.beginFieldBattle(column.id).battle;
assert.equal(clash.scene,'field');assert.ok(!clash.defense);
assert.ok(intercepted.resolveBattle(clash.siteId,{token:clash.token,outcome:'victory',report:{enemy:{fallen:4},friendly:{fallen:0}}}).ok);
assert.ok(!army(intercepted,'reedmoor'));assert.equal(intercepted.state.sites.reedmoor.faction,banner);

// With the hill vineyard in other hands, Dawn Abbey is the Church's only holding. Its standing army is an actual source of soldiers.
const last=createGame();last.state.sites.vinehill.faction=last.state.sites.goldfield.faction;travel(last,'dawnabbey');
const abbeyguard=last.state.npcs.find(n=>n.id==='abbeyguard');const available=abbeyguard.strength;
capture(last,'dawnabbey',8);until(last,()=>army(last,'dawnabbey'));
const churchArmy=army(last,'dawnabbey');
assert.equal(churchArmy.faction,church);assert.equal(abbeyguard.strength+churchArmy.strength,available);
until(last,()=>last.state.encounter?.reason==='defense');
const fort=last.beginFieldBattle(churchArmy.id).battle;
assert.ok(fort.siege?.defending);assert.ok(fort.siege.engines.ram>0);
assert.ok(last.resolveBattle(fort.siteId,{token:fort.token,outcome:'cancelled'}).cancelled);
// A recorded capture of the keep settles the live defense, even when a large garrison would win the abstract engagement.
const overrun=createGame(last.save());overrun.state.sites.dawnabbey.garrison=120;
const failedDefense=overrun.beginFieldBattle(churchArmy.id).battle;
const fallenKeep=overrun.resolveBattle(failedDefense.siteId,{token:failedDefense.token,outcome:'defeat',report:{
  friendly:{fallen:1},enemy:{fallen:5},siege:{keepTaken:true,gateBroken:true,wallTaken:false}
}});
assert.ok(fallenKeep.ok,fallenKeep.message);assert.equal(overrun.state.sites.dawnabbey.faction,church);
assert.equal(overrun.state.sites.dawnabbey.garrison,churchArmy.strength-5);assert.ok(!army(overrun,'dawnabbey'));
assert.ok(last.evade().ok);assert.equal(last.state.sites.dawnabbey.faction,church);

// An oath or treaty transfers the holding without antagonizing its former ruler.
const treaty=createGame();transferSettlement(treaty.state,site('westgate'),banner,15,false);
assert.ok(!claim(treaty,'westgate'));assert.equal(standing(treaty.state,'灰杉家族'),0);
const unrecorded=JSON.parse(treaty.save());delete unrecorded.favor;unrecorded.relations[church]=true;
const allied=createGame(unrecorded);assert.equal(standing(allied.state,church),40);
assert.equal(createGame(allied.save()).state.npcs.length,15);
console.log('好感上下限与结盟、失地扣减、真实调兵和路上截击、驻军守城胜负、驻守时迎战、教团失去唯一修院后的反攻以及往返存档均已通过。');
