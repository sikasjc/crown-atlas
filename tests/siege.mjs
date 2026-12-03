import assert from 'node:assert/strict';
import { createSiege, WALL_HEIGHT } from '../dist/siege-rules.js';
import { startingTroops, deployTroops, playerRoster } from '../dist/troop-tree.js';

const config=(attackers,defenders,engines,defending=false,extra={})=>({
  title:'城门试演',token:'test',allies:defending?defenders:attackers,enemies:defending?attackers:defenders,
  siege:{fortification:2,engines,defending,garrison:defenders,attackerStrength:attackers,...extra}
});
function run(game,order=()=>{},time=151){
  for(let i=0;i<time*10&&!game.outcome;i++){order(game);game.update(.1);}
}
const storm=g=>{if(g.state.gateBroken||g.state.wallTaken)g.command('storm');g.command('volley');};
for(const opposed of [false,true]){
  const g=createSiege(config(35,opposed?30:0,{},opposed));g.start();
  assert.equal(g.command('storm'),false);
  run(g);assert.equal(g.outcome,opposed?'victory':'defeat');
  assert.equal(g.report().siege.keepTaken,false);assert.ok(g.attackers.every(u=>u.z>0&&u.y===0));
}
for(const route of ['ram','ladder']){
  const g=createSiege(config(40,22,{[route]:2}));
  assert.equal(g.command(route),false);assert.equal(g.report().duration,0);
  g.start();assert.equal(g.command('storm'),false);assert.ok(g.command(route));
  run(g,()=>{},18);
  assert.ok(g.state.gateBroken||g.state.wallTaken);
  assert.ok(g.attackers.every(u=>!u.inside&&u.z>0));assert.equal(g.outcome,null);
  let climbed=false;
  run(g,sk=>{storm(sk);if(sk.attackers.some(u=>u.y>WALL_HEIGHT-.5))climbed=true;});
  assert.equal(g.outcome,'victory');assert.equal(g.report().siege.keepTaken,true);
  assert.equal(g.report().siege.gateBroken,route==='ram');assert.equal(climbed,route==='ladder');
  assert.ok(g.attackers.some(u=>u.inside&&u.z<-4));assert.ok(g.report().enemy.fallen>0);
}
const reserve=createSiege(config(20,40,{ram:1},false,{garrison:145,fortification:4}));
reserve.start();reserve.command('ram');run(reserve,storm);assert.equal(reserve.outcome,'defeat');
const guard=createSiege(config(19,35,{ladder:1},true));
guard.start();assert.ok(guard.command('wall'));run(guard,g=>{g.command('volley');if(g.state.wallTaken)g.command('keep');});
assert.equal(guard.outcome,'victory');assert.ok(guard.report().siege.enginesLost.ladder>0||guard.report().enemy.fallen>0);
const fallenKeep=createSiege(config(40,8,{ram:2},true));
fallenKeep.start();run(fallenKeep);assert.equal(fallenKeep.outcome,'defeat');
assert.ok(fallenKeep.report().siege.gateBroken&&fallenKeep.report().siege.keepTaken);
const partial=createSiege(config(35,30,{ram:1,ladder:1}));
partial.start();partial.command('ram');run(partial,()=>{},5);partial.retreat();
assert.equal(partial.outcome,'retreat');assert.ok(!partial.report().siege.keepTaken);
const p={troops:18,troopBands:startingTroops()},state={player:p},roster=playerRoster(state);
const ranked=createSiege({...config(18,40,{ram:1}),allyRoster:roster,allyDeployment:deployTroops(state,roster)});
ranked.start();ranked.command('ram');run(ranked,storm);
const r=ranked.report();assert.equal(r.friendly.fallenSlots.length,r.friendly.fallen);
for(const i of r.friendly.fallenSlots){assert.equal(ranked.men[i].friendly,true);assert.ok(ranked.men[i].troopId);}
for(const side of [r.enemy,r.friendly])assert.equal(Object.values(side.byType).reduce((n,v)=>n+v.fallen,0),side.fallen);
console.log('攻守双方、冲车破门、云梯登墙、缺械封锁、内堡易手、守军纵深、器械损失与实际出阵伤亡通过。');
