import assert from 'node:assert/strict';
import { createGame, SITES, ROADS } from '../dist/simulation.js';
import { createNavigation, distance, moveAlongRoute } from '../dist/march.js';
import { biomeAt, riverX, riverWidth } from '../dist/terrain-geography.js';

const nav = createNavigation(SITES, ROADS);
const home = SITES[0];
const point = (x,z) => ({x,z});
const marshal = {job:'marshal',strength:24,morale:80};

function validateRoute(from, path) {
  assert.ok(path.length, '应存在完整路线');
  let previous = from;
  for (const target of path) {
    assert.ok(nav.canWalk(previous,target),'整条路径只能经过可通行地貌');
    const count = Math.max(1,Math.ceil(distance(previous,target) * 5));
    for (let i=0;i<=count;i++) {
      const t = i/count, pos = point(previous.x+(target.x-previous.x)*t,previous.z+(target.z-previous.z)*t);
      const biome=biomeAt(pos.x,pos.z);
      assert.ok(!['湖泊','海域'].includes(biome));
      if (biome==='河流'||biome==='山脉') assert.ok(nav.onRoad(pos.x,pos.z));
    }
    previous = target;
  }
}

let unbridgedZ;
for (let z=0;z<50;z+=.5) {
  if (!nav.onRoad(riverX(z),z) && !nav.onRoad(riverX(z)-.7,z) && !nav.onRoad(riverX(z)+.7,z)) {unbridgedZ=z;break;}
}
const bankX=riverX(unbridgedZ), offset=riverWidth(unbridgedZ)+1;
const west=point(bankX-offset,unbridgedZ),east=point(bankX+offset,unbridgedZ);
assert.equal(nav.canWalk(west,east),false);
validateRoute(west,nav.plan(west,east,marshal));
assert.equal(nav.plan(home,point(52.5,4.5),marshal).length,0);
assert.equal(nav.plan(home,point(-95,44),marshal).length,0);
for (const a of SITES) for (const b of SITES) validateRoute(a,nav.plan(a,b,marshal));

function fieldRun(terrain) {
  // Sample space large enough to measure movement wholly inside the same terrain.
  for (let x=-60;x<=60;x+=.5) for (let z=-35;z<=55;z+=.5) {
    if (![0,.4,.8,1.2,1.6].every(dx=>nav.terrainAt(point(x+dx,z))===terrain)) continue;
    const unit={...marshal,x,z,route:[point(x+1.6,z)]};
    const profile=nav.status(unit,'晴天'),start=point(x,z);
    moveAlongRoute(nav,unit,.3,'晴天');
    return {travelled:distance(start,unit),morale:unit.morale,profile};
  }
  assert.fail('地图缺少测试地貌 '+terrain);
}
const open = fieldRun('草原'), woods=fieldRun('森林'), bog=fieldRun('沼泽'), road=fieldRun('驿道');
assert.ok(road.travelled>open.travelled && open.travelled>woods.travelled && woods.travelled>bog.travelled);
assert.ok(road.morale>open.morale && open.morale>woods.morale && woods.morale>bog.morale);
assert.ok(open.profile.power>woods.profile.power && woods.profile.power>bog.profile.power);
assert.ok(nav.status({...marshal,x:home.x,z:home.z},'雷电').speed<road.profile.speed);

// Reproduce an encounter by moving through the world. No test-only map teleport is used.
const g=createGame(), band='redlance';
const initial=g.state.player;
assert.equal(g.beginFieldBattle(band).ok,false);
assert.equal(g.intercept('mara').ok,false);
assert.ok(g.intercept(band).ok);
while (!g.state.encounter && g.state.time<15) g.tick(.1);
assert.deepEqual(g.state.encounter,{npcId:band,reason:'intercept'});
assert.equal(initial.at,null);
const contact=createGame(g.save());
assert.deepEqual(contact.state.encounter,g.state.encounter);
assert.ok(contact.evade().ok);
assert.ok(contact.fieldReadiness(band).cooldown>0);
assert.equal(contact.beginFieldBattle(band).ok,false);
contact.tick(5);
assert.equal(contact.state.encounter,null);

const {battle}=g.beginFieldBattle(band);
assert.equal(battle.scene,'field');
assert.equal(battle.siteId,'field:'+band);
assert.equal(battle.playerFactors.combat,g.marchStatus().combat);
assert.equal(battle.enemyPower,g.marchStatus(band).power);
const rosterBefore={...initial.roster}, before={...initial}, side=g.state.npcs.find(n=>n.id===band);
const enemyBefore=side.strength;
const report={friendly:{fallen:2,byType:{spear:{fallen:1},knight:{fallen:1}}},enemy:{fallen:5}};
const result={token:battle.token,outcome:'victory',report};
const expected=g.previewBattle(result);
assert.equal(expected.troops,-2);
assert.ok(expected.silver>0&&expected.renown>0);
assert.equal(g.resolveBattle(band,result).ok,false);
const settlement=g.resolveBattle(battle.siteId,result);
assert.deepEqual(settlement.delta,expected);
for (const [key,delta] of Object.entries(expected)) assert.ok(Math.abs(initial[key]-(before[key]+delta))<1e-8);
assert.equal(initial.roster.knight,rosterBefore.knight-1);
assert.equal(initial.roster.spear,rosterBefore.spear-1);
assert.equal(side.strength,enemyBefore-5);
assert.equal(g.resolveBattle(battle.siteId,result).ok,false);
assert.equal(g.state.stage,0);
assert.deepEqual(createGame(g.save()).state,g.state);
g.tick(35);
assert.ok(g.intercept(band).ok,'野战敌军整备后可再度截击');

const ambush=createGame();
assert.ok(ambush.travelTo(13,9).ok);
let ambushTime=0;
while (!ambush.state.encounter && ambushTime<14) { ambush.tick(.1);ambushTime+=.1; }
assert.equal(ambush.state.encounter?.reason,'ambush');

const roaming=createGame(), paths=Object.fromEntries(roaming.state.npcs.map(n=>[n.id,new Set()]));
let autonomousClash=false;
for(let step=0;step<900;step++) {
  roaming.tick(.25);
  autonomousClash ||= roaming.state.logs.some(l=>l.kind==='war'&&l.text.includes('重整队列'));
  for(const n of roaming.state.npcs) {
    const profile=roaming.marchStatus(n.id);
    assert.ok(profile.passable);
    paths[n.id].add(profile.onRoad?'road':'field');
  }
}
assert.ok(autonomousClash,'巡掠者与巡骑在野外应自行遭遇');
for(const [id,terrain] of Object.entries(paths)) {
  assert.ok(terrain.has('field'),id+' 应自主越野');
  assert.ok(terrain.has('road'),id+' 应能通行驿道');
}

// Version 1 persisted integer road-node indices, including partial journeys and player ledgers.
const legacy=JSON.parse(createGame().save());
legacy.version=1;legacy.player.destination='goldfield';legacy.player.route=[0,81,82];
legacy.player.silver=357;legacy.stage=1;legacy.court={spouse:'阿黛拉·灰杉',lastCouncil:0};
legacy.npcs.length=6;
for(const n of legacy.npcs){n.route=[1,2];for(const k of ['morale','readyAt','hostile','chasing','repathAt'])delete n[k];}
for(const k of ['morale','pursuit','waypoint','repathAt'])delete legacy.player[k];
delete legacy.encounter;delete legacy.encounterCooldown;
const loaded=createGame(legacy);
assert.equal(loaded.state.version,2);assert.equal(loaded.state.player.silver,357);
assert.deepEqual(loaded.state.court,legacy.court);assert.equal(loaded.state.stage,1);
assert.equal(loaded.state.npcs.length,9);
assert.ok(loaded.state.player.route.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.z)));
while(loaded.state.player.destination) loaded.tick(.3);
assert.equal(loaded.state.player.at,'goldfield');
// Two immediate sorties use the survivors actually present, even if the garrison has reserves.
let siegeGame=createGame();
function siegeAct(id) {
  const action=siegeGame.act(id,siegeGame.state.player.at);
  assert.ok(action.ok,action.message);return action;
}
function marchTo(id) {
  assert.ok(siegeGame.travel(id).ok);
  for(let i=0;i<120&&siegeGame.state.player.destination;i++)siegeGame.tick(.25);
  assert.equal(siegeGame.state.player.at,id);
}
siegeAct('audience');siegeAct('hire');siegeAct('build-ladder');marchTo('goldfield');siegeAct('provision');marchTo('westgate');siegeAct('council');
for(const id of ['westgate','frostwatch']) {
  if(id==='frostwatch'){marchTo(id);siegeAct('muster');}
  const beforeTroops=siegeGame.state.player.troops,guard=siegeGame.state.sites[id].garrison;
  const first=siegeAct('ride').battle;
  const result={token:first.token,outcome:'retreat',report:{
    friendly:{fallen:1,byType:{infantry:{fallen:1}}},enemy:{fallen:3,byType:{spear:{fallen:1},knight:{fallen:2}}}
  }};
  const receipt=siegeGame.resolveBattle(id,result);
  assert.equal(receipt.delta.troops,-1);
  assert.equal(siegeGame.state.player.troops,beforeTroops-1);
  assert.equal(siegeGame.state.sites[id].garrison,guard-3);
  siegeGame=createGame(siegeGame.save());
  const second=siegeAct('ride').battle;
  assert.notEqual(second.token,first.token);
  assert.equal(second.enemies,first.enemies-3);
  assert.equal(second.enemyRoster.knight,first.enemyRoster.knight-2);
  assert.equal(second.enemyRoster.spear,first.enemyRoster.spear-1);
  assert.equal(second.enemyRoster.archer,first.enemyRoster.archer);
  assert.equal(siegeGame.resolveBattle(id,result).ok,false);
  assert.equal(siegeGame.previewBattle(result).troops,0);
  const cancelled=siegeGame.resolveBattle(id,{token:second.token,outcome:'cancelled',cancelReason:'deployment'});
  assert.ok(cancelled.cancelled);
  assert.match(cancelled.message,/退出部署/);
  assert.equal(siegeGame.state.player.troops,beforeTroops-1);
  // Reinforcements have to arrive on the campaign calendar before replacing a casualty.
  siegeGame.tick(23);
  const last=siegeAct('ride').battle;
  assert.equal(last.enemies,Math.min(siegeGame.state.sites[id].garrison,second.enemies+1));
  assert.ok(siegeGame.resolveBattle(id,{token:last.token,outcome:'victory',report:{friendly:{fallen:0},enemy:{fallen:0},siege:{keepTaken:true,wallTaken:true,gateBroken:false}}}).ok);
}
console.log('越野寻路、桥梁山口与水域边界、地形速度/士气/战力、各类 NPC 自主越野、主动拦截/敌军遭遇、重复野战与精确结算、旧版行军存档迁移均通过。');
