import assert from 'node:assert/strict';
import { createGame, SITES } from '../dist/simulation.js';
import { createCourt } from '../dist/court.js';
import { ARMS, PLAYER_HOUSE, recruitArm, recruitDetail } from '../dist/army.js';
import { transferSettlement } from '../dist/conquest.js';

const game=createGame(), s=game.state, court=createCourt(game);
const house='潮汐商盟', local=SITES.find(site=>site.id==='reedmoor');
const action=(id,place)=>game.actions(place).find(a=>a.id===id);
function visit(g,id){
  assert.ok(g.travel(id).ok);
  for(let i=0;i<400&&g.state.player.destination;i++)g.tick(.2);
  assert.equal(g.state.player.at,id);
}
function rejected(readState,run){
  const before=JSON.stringify(readState);
  assert.equal(run().ok,false);
  assert.equal(JSON.stringify(readState),before);
}
function blocked(g,houseName){
  const state=g.state,id=state.player.at;
  const offer=g.actions(id).find(a=>a.id==='recruit');
  assert.ok(offer.disabled);
  assert.ok(offer.reason.includes(houseName));
  rejected(state,()=>g.act('recruit',id));
  for(const kind of Object.keys(ARMS)){
    assert.ok(recruitDetail(state,kind).includes(houseName));
    rejected(state,()=>recruitArm(state,kind));
  }
}

assert.equal(game.act('recruit','ravenhold').ok,false);
assert.ok(game.act('audience','ravenhold').ok);assert.ok(game.act('swear','ravenhold').ok);
assert.ok(court.act('marry1').ok);
assert.ok(s.relations[house]);
assert.ok(game.act('sell-stock','ravenhold').ok);assert.ok(game.act('work','ravenhold').ok);
visit(game,'reedmoor');
for(const level of [1,2,3]){
  s.sites.reedmoor.level=level;
  blocked(game,house);
}
const reserve=s.sites.reedmoor.garrison;
assert.ok(court.decisions().find(d=>d.id==='levy').reason.includes(house));
rejected(s,()=>court.act('levy'));
assert.ok(game.act('buy-stock','reedmoor').ok);
assert.ok(game.act('resettle','reedmoor').ok);
assert.equal(s.sites.reedmoor.garrison,reserve);
blocked(createGame(game.save()),house);

transferSettlement(s,local,PLAYER_HOUSE,20,false);
assert.equal(action('recruit','reedmoor').disabled,false);
s.player.renown=Math.max(s.player.renown,34);
assert.equal(recruitDetail(s,'archer'),'');
const troops=s.player.troops,silver=s.player.silver;
assert.ok(game.act('recruit','reedmoor').ok);
assert.ok(recruitArm(s,'archer').ok);
assert.equal(s.player.troops,troops+6+ARMS.archer.batch);
assert.equal(s.sites.reedmoor.garrison,20-6-ARMS.archer.batch);
assert.equal(s.player.silver,silver-36-ARMS.archer.price);
const snapshot=Object.fromEntries(Object.entries(s.sites).map(([id,m])=>[id,m.garrison]));
const beforeLevy=s.player.troops;
assert.ok(court.act('levy').ok);
let levied=0;
for(const [id,m] of Object.entries(s.sites)){
  const amount=snapshot[id]-m.garrison;
  if(m.faction!==PLAYER_HOUSE)assert.equal(amount,0,id);
  else {assert.equal(amount,Math.max(0,Math.min(2,snapshot[id]-6)));levied+=amount;}
}
assert.equal(s.player.troops-beforeLevy,levied);

// A previous offer, including one shown in the army ledger, expires as soon as this settlement changes hands.
assert.equal(action('recruit','reedmoor').disabled,false);
transferSettlement(s,local,'灰杉家族',25);
assert.ok(game.act('envoy','reedmoor').ok);
blocked(game,'灰杉家族');
blocked(createGame(game.save()),'灰杉家族');

for(const site of SITES){
  const fixture=createGame(),state=fixture.state;
  state.player.faction=PLAYER_HOUSE;
  Object.assign(state.player,{x:site.x,z:site.z,at:site.id});
  const market=state.sites[site.id];
  for(const owner of ['灰杉家族','潮汐商盟','晨钟教团']){
    market.faction=owner;state.relations[owner]=true;
    blocked(fixture,owner);
  }
  market.faction=PLAYER_HOUSE;
  assert.ok(!fixture.actions(site.id).find(a=>a.id==='recruit').disabled);
  assert.equal(recruitDetail(state,'infantry'),'');
}
console.log('十处聚落、村镇城市各级、结盟与联姻、易主存档，以及本家征召的三处招兵入口均通过。');
