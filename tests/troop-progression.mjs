import assert from 'node:assert/strict';
import { createGame } from '../dist/simulation.js';
import { createSkirmish } from '../dist/battle-rules.js';
import { playerRoster, recruitArm } from '../dist/army.js';
import { TROOP_TREE, RECRUITS, troopSummary, promotionQuote, promoteTroops, enlistTroops, deployTroops, settleTroopBattle } from '../dist/troop-tree.js';

const success=r=>assert.ok(r.ok,r.message);
const game=createGame(),s=game.state,p=s.player;
for(const [arm,id] of Object.entries(RECRUITS))assert.equal(troopSummary(s,id).count,p.roster[arm]);
assert.equal(promoteTroops(s,'levy','knight').ok,false);
const legacy=JSON.parse(game.save());delete legacy.player.troopBands;
delete legacy.player.faction;
const migrated=createGame(legacy);assert.equal(migrated.state.player.faction,'瓦伦家族');assert.deepEqual(playerRoster(migrated.state),p.roster);
assert.equal(troopSummary(migrated.state,'knight').count,p.roster.knight);
assert.equal(troopSummary(migrated.state,'swordsman').count,p.roster.infantry);
assert.deepEqual(createGame(migrated.save()).state,migrated.state);

function visit(g,id){
  success(g.travel(id));
  for(let i=0;i<400&&g.state.player.at!==id;i++)g.tick(.2);
  assert.equal(g.state.player.at,id);
}
function prepare(g){
  const id='redlance';
  for(let i=0;i<1700&&!g.state.encounter&&!g.fieldReadiness(id).canFight;i++){
    if(!g.state.player.pursuit&&g.fieldReadiness(id).canIntercept)success(g.intercept(id));
    g.tick(.15);
  }
  const result=g.beginFieldBattle(id);success(result);return result.battle;
}
function fight(g){
  const config=prepare(g),id=config.siteId;
  const scene=createSkirmish(config);
  scene.command('all',{order:'advance'});scene.command('knight',{order:'charge'});
  for(let i=0;i<5000&&!scene.outcome;i++){
    const h=scene.hero,gap=u=>Math.hypot(u.x-h.x,u.z-h.z);
    const foe=scene.soldiers.filter(u=>!u.friendly&&u.hp>0&&!u.routed).sort((a,b)=>gap(a)-gap(b))[0];
    if(!foe){scene.update(.025,{});continue;}
    const bearing=Math.atan2(foe.x-h.x,foe.z-h.z)-h.heading,r=Math.atan2(Math.sin(bearing),Math.cos(bearing));
    scene.update(.025,{turn:Math.max(-1,Math.min(1,r*3)),advance:Math.abs(r)<.7&&gap(foe)>1.6?1:0,
      attack:gap(foe)<3,charge:gap(foe)>3&&Math.abs(r)<.15});
  }
  assert.equal(scene.outcome,'victory');
  const report=scene.report(),result={token:config.token,outcome:scene.outcome,report};
  const win=g.resolveBattle(id,result);success(win);
  assert.ok(report.engaged);assert.ok(win.training.trained>0);
  assert.equal(g.resolveBattle(id,result).ok,false);
  return {report,win,config};
}

// Recruit and win through campaign entry points. Receiving experience and choosing its branch are separate.
success(game.act('audience','ravenhold'));success(game.act('swear','ravenhold'));
success(game.act('recruit','ravenhold'));success(game.act('recruit','ravenhold'));
const before=JSON.stringify(p.troopBands),cancel=config=>({token:config.token,outcome:'cancelled'});
const drill=prepare(game);
assert.equal(game.resolveBattle(drill.siteId,cancel(drill)).cancelled,true);
assert.equal(JSON.stringify(p.troopBands),before);
const empty=prepare(game),flash=createSkirmish(empty).report();
assert.equal(game.resolveBattle(empty.siteId,{token:empty.token,outcome:'retreat',report:flash}).training.totalXp,0);
const conquest=fight(game);
const first=troopSummary(s,'levy');assert.ok(first.ready>1);assert.equal(first.maxXp,10);
const cash=p.silver,size=p.troops,initialPower=game.marchStatus().power;
const q=promotionQuote(s,'levy','bowman');assert.equal(q.price,TROOP_TREE.bowman.price);
success(promoteTroops(s,'levy','bowman',2));assert.equal(p.silver,cash-2*q.price);assert.equal(p.troops,size);
assert.equal(troopSummary(s,'bowman').count,2);assert.equal(troopSummary(s,'bowman').maxXp,0);
assert.ok(game.marchStatus().power>=initialPower);
const remainingReady=troopSummary(s,'levy').ready;
p.renown=Math.max(p.renown,40);visit(game,'ravenhold');success(recruitArm(s,'infantry'));assert.equal(troopSummary(s,'levy').ready,remainingReady);
const occupied=game.save();assert.deepEqual(createGame(occupied).state,s);
assert.equal(promoteTroops(s,'levy','crossbow').ok,false);
assert.equal(promoteTroops(s,'levy','bowman',Math.max(999,remainingReady+1)).ok,false);
assert.equal(game.save(),occupied);
assert.equal(conquest.win.training.survivors,conquest.config.allies-conquest.report.friendly.fallen);

// A 40-man sortie selects experienced troops within each arm. Death by slot preserves the precise
// class and XP of its neighbours, even when several classes share the same tactical company.
const reserves=createGame(),r=reserves.state;
enlistTroops(r,'levy',75);enlistTroops(r,'crossbow',3);enlistTroops(r,'longbow',1);
const counts=playerRoster(r,40),deployed=deployTroops(r,counts);
assert.equal(deployed.length,40);
const archer=deployed.findIndex(b=>b.id==='crossbow');assert.ok(archer>=0);
const levies=deployed.filter(b=>b.id==='levy').length,start=troopSummary(r,'levy').count;
const dead=deployed.findIndex(b=>b.id==='levy');
const field=createSkirmish({allyRoster:counts,allyDeployment:deployed,enemyRoster:{infantry:1}});
const bow=field.soldiers[archer];assert.equal(bow.troopId,'crossbow');assert.equal(bow.stats.damage,1.7*TROOP_TREE.crossbow.damage);
field.soldiers[archer].hp=0;field.soldiers[dead].hp=0;
const report=field.report();assert.deepEqual(report.friendly.fallenSlots,[dead,archer]);
const summary=settleTroopBattle(r,deployed,{infantry:1,spear:0,archer:1,knight:0},{outcome:'victory',report:{...report,engaged:true}},2);
assert.equal(troopSummary(r,'levy').ready,levies-1);assert.equal(start-troopSummary(r,'levy').count,1);
assert.equal(troopSummary(r,'crossbow').count,2);assert.equal(troopSummary(r,'longbow').count,1);
assert.equal(summary.survivors,38);
assert.equal(r.player.troopBands.find(b=>b.id==='levy'&&b.xp===0).count,start-levies);

const branch=createGame(),br=branch.state;
success(branch.act('audience','ravenhold'));success(branch.act('swear','ravenhold'));
success(branch.act('recruit','ravenhold'));success(branch.act('recruit','ravenhold'));
fight(branch);
success(promoteTroops(br,'levy','bowman',2));
fight(branch);
assert.equal(troopSummary(br,'bowman').ready,0);
fight(branch);
const earned=troopSummary(br,'bowman');assert.equal(earned.ready,2);assert.equal(earned.maxXp,22);
success(promoteTroops(br,'bowman','crossbow'));success(promoteTroops(br,'bowman','longbow'));
assert.equal(troopSummary(br,'bowman').ready,0);assert.equal(troopSummary(br,'crossbow').maxXp,0);
br.player.silver=0;assert.equal(promoteTroops(br,'bowman','longbow').ok,false);
assert.deepEqual(createGame(branch.save()).state,br);
console.log('新兵招募、个人实战经验、两级分支晋升、装备战力、40 人出战、精确战损与留守经验、旧档和重复结算已验证。');
