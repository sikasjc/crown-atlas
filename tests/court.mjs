import assert from 'node:assert/strict';
import { createGame } from '../dist/simulation.js';
import { createCourt } from '../dist/court.js';

const game = createGame();
const court = createCourt(game);
assert.equal(court.act('marry1').ok, false);
game.act('audience', 'ravenhold');
assert.ok(game.act('swear','ravenhold').ok);
assert.ok(court.act('marry1').ok);
assert.equal(court.act('marry0').ok, false);
assert.ok(game.state.relations['潮汐商盟']);

const army = game.state.player.troops;
const garrisons = () => Object.values(game.state.sites).reduce((sum, s) => sum + s.garrison, 0);
const previousGarrison = garrisons();
assert.ok(court.act('levy').ok);
assert.equal(previousGarrison - garrisons(), game.state.player.troops - army);
assert.equal(court.act('relief').ok, false);
const restored = createGame(game.save());
const restoredCourt = createCourt(restored);
assert.equal(restored.state.court.spouse, '伊莎贝尔·潮汐');
assert.equal(restoredCourt.act('levy').ok, false);

while (restored.state.day < 8) restored.tick(23);
const previousFood = restored.state.player.food;
assert.ok(restoredCourt.act('relief').ok);
assert.equal(restored.state.player.food, previousFood - 12);
console.log('婚约、联盟、守军征召、季节政令和存档恢复均通过。');
