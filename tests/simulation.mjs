import assert from 'node:assert/strict';
import { createGame, SITES, GAME_VERSION } from '../dist/simulation.js';

function arrive(game, id) {
  assert.equal(game.travel(id).ok, true);
  for (let i = 0; i < 300 && game.state.player.destination; i++) game.tick(.5);
  assert.equal(game.state.player.at, id);
}

function take(game, id) {
  const result = game.act(id, game.state.player.at);
  assert.equal(result.ok, true, result.message);
}

function negotiate(game){
  const id=game.state.player.at,owner=game.state.sites[id].faction;
  assert.ok(!game.actions(id).some(a=>['entrench','charge'].includes(a.id)));
  take(game,'pact');
  assert.equal(game.state.sites[id].faction,owner);
}

for (const sworn of [true,false]) {
  const game = createGame();
  assert.equal(game.quest().target, 'ravenhold');
  assert.equal(game.act('work', 'goldfield').ok, false);
  take(game, 'audience');
  assert.equal(game.state.player.faction,null);
  if(sworn){take(game,'swear');take(game,'recruit');take(game,'work');}
  else assert.equal(game.act('recruit','ravenhold').ok,false);
  arrive(game, 'goldfield');
  take(game, 'provision');
  arrive(game, 'westgate');
  take(game, 'council');
  negotiate(game);
  arrive(game, 'frostwatch');
  take(game, 'muster');
  negotiate(game);
  arrive(game, 'ravenhold');
  take(game, 'crown');
  assert.equal(game.state.won, true);
  assert.equal(game.quest().progress, 1);
  assert.equal(game.act('crown', 'ravenhold').ok, false);
  assert.deepEqual(createGame(game.save()).state, game.state);
}

const game = createGame();
const initialMoney = game.state.player.silver;
take(game, 'buy-stock');
take(game, 'sell-stock');
assert.ok(game.state.player.silver <= initialMoney);
take(game, 'contract');
const target = game.state.contract.target;
arrive(game, target);
take(game, 'deliver');
assert.equal(game.state.contract, null);

arrive(game, 'goldfield');
take(game, 'estate');
const treasury = game.state.player.silver;
game.tick(23);
assert.ok(game.state.player.silver > treasury);
take(game, 'work');
assert.equal(game.act('work', 'goldfield').ok, false);

game.travel('frostwatch');
game.tick(1);
const restored = createGame(game.save());
for (let i = 0; i < 8; i++) { game.tick(.25); restored.tick(.25); }
assert.deepEqual(restored.state, game.state);
game.state.speed = 0;
const paused = game.save();
game.tick(60);
game.move(1, 0, 1);
assert.equal(game.save(), paused);
for (const invalid of ['', '{}', 'null', { version: 0 }]) assert.throws(() => createGame(invalid));
// A save written by any other release is refused with both versions named. Nothing is migrated.
const stale = JSON.parse(paused);
for (const [version, label] of [['v1.1.1', 'v1.1.1'], ['v9.0', 'v9.0'], [2, '旧版'], ['<b>1.2</b>', '未知版本']]) {
  stale.version = version;
  assert.throws(() => createGame(stale), { name: 'SaveVersionMismatch', message: '存档版本（' + label + '）与当前版本（' + GAME_VERSION + '）不符，无法加载。' });
}
assert.equal(JSON.parse(createGame(paused).save()).version, GAME_VERSION);

const meeting = createGame();
const merchant = meeting.state.npcs.find(npc => npc.job === 'trader');
assert.equal(meeting.interactNpc(merchant.id).ok, false);
let timeLeft = 20;
while (Math.hypot(merchant.x - meeting.state.player.x, merchant.z - meeting.state.player.z) > 9 && timeLeft > 0) {
  if (!meeting.state.player.waypoint || Math.round(timeLeft * 10) % 10 === 0) {
    assert.ok(meeting.travelTo(merchant.x, merchant.z).ok);
  }
  meeting.tick(.1);
  timeLeft -= .1;
}
assert.equal(meeting.interactNpc(merchant.id).ok, true);
assert.equal(meeting.state.player.food, 65);
assert.equal(meeting.interactNpc(merchant.id).ok, false);

const world = createGame();
const seasons = new Set(), weathers = new Set(), owners = new Set();
for (let i = 0; i < 40; i++) {
  world.tick(23);
  seasons.add(world.state.season);
  weathers.add(world.state.weather);
  owners.add(world.state.sites.ashford.faction);
  assert.deepEqual(createGame(world.save()).state, world.state);
}
assert.equal(seasons.size, 4);
assert.equal(weathers.size, 5);
assert.equal(owners.size, 2);
assert.ok(world.state.npcs.every(npc => npc.trips > 3));
for (const site of SITES) arrive(world, site.id);
console.log('自由身和宣誓后的和平加冕、经济交易、驿站委托、庄园生产、存读档、NPC 活动、四季及天气均通过。');
