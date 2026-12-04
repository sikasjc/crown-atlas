import assert from 'node:assert/strict';
import {createGame} from '../dist/simulation.js';
import {FREE_BANNER,recruitArm} from '../dist/army.js';
import {standing} from '../dist/diplomacy.js';

const game=createGame(),s=game.state,p=s.player;
const act=id=>game.act(id,p.at);
function visit(g,site){
  assert.ok(g.travel(site).ok);
  for(let i=0;i<500&&g.state.player.at!==site;i++)g.tick(.2);
  assert.equal(g.state.player.at,site);
}
assert.equal(p.faction,null);
assert.equal(p.troops,6);
assert.ok(Object.values(s.sites).every(site=>site.garrison>=32));
assert.ok(s.npcs.filter(n=>n.job==='marshal').every(n=>n.strength>=40));
assert.equal(recruitArm(s,'infantry').ok,false);
assert.equal(act('recruit').ok,false);
assert.equal(act('found').ok,false);
assert.equal(act('swear').ok,false);
const oldMoney=p.silver,guard=s.sites.ravenhold.garrison;
assert.ok(act('hire').ok);
assert.equal(p.troops,9);assert.equal(s.sites.ravenhold.garrison,guard);
assert.equal(p.silver,oldMoney-39);assert.equal(act('hire').ok,false);
assert.equal(createGame(game.save()).act('hire','ravenhold').ok,false);
assert.ok(act('audience').ok);
visit(game,'goldfield');assert.ok(act('provision').ok);
assert.ok(act('found').ok);assert.equal(p.faction,FREE_BANNER);
assert.ok(Object.values(s.sites).every(site=>site.faction!==FREE_BANNER));
assert.equal(act('swear').ok,false);assert.equal(recruitArm(s,'infantry').ok,false);
assert.equal(createGame(game.save()).state.player.faction,FREE_BANNER);

const join=createGame(),j=join.state;
assert.ok(join.act('audience','ravenhold').ok);
visit(join,'reedmoor');
assert.ok(join.act('swear','reedmoor').ok);
assert.equal(j.player.faction,'潮汐商盟');
assert.ok(recruitArm(j,'archer').ok);assert.ok(join.act('recruit','reedmoor').ok);
visit(join,'ravenhold');
assert.equal(join.act('recruit','ravenhold').ok,false);
assert.equal(join.act('hire','ravenhold').ok,false);
assert.ok(join.act('envoy','ravenhold').ok);
assert.equal(standing(j,'瓦伦家族'),18);
assert.equal(join.act('envoy','ravenhold').ok,false);assert.equal(join.act('alliance','ravenhold').ok,false);
visit(join,'goldfield');assert.ok(join.act('envoy','goldfield').ok);
// A treaty between equals also asks for a name: 20 renown.
assert.equal(join.act('alliance','goldfield').ok,false);j.player.renown=20;
assert.ok(join.act('alliance','goldfield').ok);assert.ok(j.relations['瓦伦家族']);
assert.equal(join.act('recruit', 'goldfield').ok,false);
assert.deepEqual(createGame(join.save()).state,j);
console.log('自由开局、独立佣兵、两条归属路线、驻军规模、外交好感与盟友征兵限制均通过。');
