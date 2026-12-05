import {assault} from './helpers/siege.mjs';
import {enlistTroops} from '../dist/troop-tree.js';
import assert from 'node:assert/strict';
import { createGame } from '../dist/simulation.js';
import { createSkirmish } from '../dist/battle-rules.js';

const banner='鸦旗领',crown='瓦伦家族',north='灰杉家族';
function visit(game,id) {
  assert.ok(game.travel(id).ok);
  for(let i=0;i<600 && game.state.player.at!==id;i++){
    if(game.state.encounter){game.evade();game.travel(id);}
    game.tick(.25);
  }
  assert.equal(game.state.player.at,id);
}
function winSortie(battle){
  const fight=createSkirmish({...battle,hero:null});
  fight.deploy('infantry',{formation:'shield'});
  fight.command('all',{order:'advance'});
  for(let step=0;step<60*120&&!fight.outcome;step++){
    const hero=fight.hero;
    const gap=e=>Math.hypot(e.x-hero.x,e.z-hero.z);
    const target=fight.soldiers.filter(e=>!e.friendly&&!e.routed&&e.hp>0).sort((a,b)=>gap(a)-gap(b))[0];
    if(!target){fight.update(1/60,{});continue;}
    const bearing=Math.atan2(target.x-hero.x,target.z-hero.z)-hero.heading,angle=Math.atan2(Math.sin(bearing),Math.cos(bearing));
    fight.update(1/60,{turn:Math.max(-1,Math.min(1,angle*3)),advance:Math.abs(angle)<.7&&gap(target)>1.6?1:0,attack:gap(target)<3,charge:gap(target)>3&&Math.abs(angle)<.15});
  }
  assert.equal(fight.outcome,'victory');
  return {token:battle.token,outcome:fight.outcome,report:fight.report()};
}

const game=createGame(),s=game.state;
const unarmed=game.act('conquer','ravenhold').battle;assert.equal(unarmed.siege.garrison,96);
const blocked=assault(unarmed,null);assert.equal(blocked.outcome,'defeat');assert.ok(!blocked.report.siege.gateBroken&&!blocked.report.siege.wallTaken);
assert.ok(game.resolveBattle('ravenhold',blocked).ok);assert.equal(s.player.faction,null);
assert.ok(game.act('build-ram','ravenhold').ok);
enlistTroops(s,'houseguard',55);enlistTroops(s,'longbow',36);
assert.equal(game.act('conquer','reedmoor').ok,false);
visit(game,'reedmoor');
const village=s.sites.reedmoor,owner=village.faction,civilians=village.population;
function engage(id){const r=game.act('conquer',id);assert.ok(r.ok,r.message);return r.battle;}
for(const outcome of ['cancelled','retreat','defeat']){
  const campaign=engage('reedmoor');
  const r=game.resolveBattle('reedmoor',{token:campaign.token,outcome,report:{friendly:{fallen:0},enemy:{fallen:0}}});
  assert.equal(r.ok,outcome!=='cancelled');
  assert.equal(village.population,civilians);assert.equal(village.faction,owner);
}
const battle=engage('reedmoor');
assert.equal(battle.scene,'settlement');assert.equal(battle.siege,null);assert.equal(battle.enemyFaction,owner);assert.equal(battle.settlement.type,'village');
const report=winSortie(battle),before=village.prosperity;
assert.ok(game.resolveBattle('reedmoor',report).ok);
assert.equal(village.faction,banner);assert.equal(s.player.faction,banner);assert.equal(s.favor[owner],-45);assert.ok(village.population<civilians);assert.ok(village.prosperity<before);
assert.equal(game.resolveBattle('reedmoor',report).ok,false);
assert.equal(s.stage,0);assert.equal(game.act('conquer','reedmoor').ok,false);
assert.deepEqual(createGame(game.save()).state,s);

// Independently capturing the quest castle must leave its dynasty reward available later.
visit(game,'frostwatch');
assert.equal(game.act('conquer','frostwatch').ok,false,'已有势力的领主须先宣战');
s.player.renown=Math.max(s.player.renown,25);assert.ok(game.realm.declare(north,'conquest','frostwatch').ok);
const castle=engage('frostwatch');
assert.equal(castle.settlement.type,'fort');
const breached=assault(castle);assert.equal(breached.outcome,'victory');assert.ok(game.resolveBattle('frostwatch',breached).ok);
assert.equal(s.sites.frostwatch.faction,banner);
visit(game,'ravenhold');assert.ok(game.act('audience','ravenhold').ok);
visit(game,'goldfield');assert.ok(game.act('provision','goldfield').ok);
visit(game,'westgate');assert.ok(game.act('council','westgate').ok);
const beforeTreaty=s.sites.westgate.population;
assert.ok(game.act('pact','westgate').ok);assert.equal(s.sites.westgate.population,beforeTreaty);
visit(game,'frostwatch');assert.ok(game.act('muster','frostwatch').ok);
if(s.sites.frostwatch.faction!==banner){
  const recapture=engage('frostwatch');
  const recovered=assault(recapture);assert.equal(recovered.outcome,'victory');assert.ok(game.resolveBattle('frostwatch',recovered).ok);
}
assert.ok(game.act('ratify','frostwatch').ok);
visit(game,'ravenhold');assert.ok(game.act('crown','ravenhold').ok);assert.ok(s.won);

const diplomacy=createGame();visit(diplomacy,'reedmoor');
assert.ok(diplomacy.act('envoy','reedmoor').ok);assert.equal(diplomacy.act('alliance','reedmoor').ok,false);
diplomacy.tick(24);assert.ok(diplomacy.act('envoy','reedmoor').ok);diplomacy.state.player.renown=20;assert.ok(diplomacy.act('alliance','reedmoor').ok);assert.equal(diplomacy.act('conquer','reedmoor').ok,false);

const frontier=createGame();let occupied=false,recovered=false;
for(let i=0;i<65&&!recovered;i++){
  frontier.tick(23);
  const house=frontier.state.sites.ashford.faction;
  if(house===north)occupied=true;
  if(occupied&&house===crown)recovered=true;
}
assert.ok(occupied&&recovered,'两支巡防军应争夺并收复白桦村。');
console.log('领地实战、攻占迁徙、盟约保护、城堡收复和后续加冕均通过。');
