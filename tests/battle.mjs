import {assault} from './helpers/siege.mjs';
import {enlistTroops} from '../dist/troop-tree.js';
import assert from 'node:assert/strict';
import { createSkirmish } from '../dist/battle-rules.js';
import { createGame } from '../dist/simulation.js';

function drive(config, active, issueOrders = false) {
  const game = createSkirmish(config);
  if (issueOrders) {
    game.deploy('infantry', { formation: 'shield' });
    game.command('all', { order: 'advance' });
    game.command('knight', { order: 'charge' });
  }
  for (let frame = 0; frame < 120 * 60 && !game.outcome; frame++) {
    const p = game.hero;
    const distance = unit => Math.hypot(unit.x - p.x, unit.z - p.z);
    const target = game.soldiers.filter(unit => !unit.friendly && unit.hp > 0 && !unit.routed)
      .sort((a, b) => distance(a) - distance(b))[0];
    const angle = Math.atan2(target.x - p.x, target.z - p.z) - p.heading;
    const error = Math.atan2(Math.sin(angle), Math.cos(angle));
    const controls = active ? { turn: Math.max(-1, Math.min(1, error * 3)),
      advance: Math.abs(error) < .7 && distance(target) > 1.6 ? 1 : 0,
      attack: distance(target) < 3, charge: distance(target) > 3 && Math.abs(error) < .15 } : {};
    game.update(1 / 60, controls);
  }
  return game;
}
for (const enemies of [6, 8]) {
  assert.equal(drive({ allies: 2, enemies }, true).outcome, 'victory');
  assert.equal(drive({ allies: 2, enemies }, false).outcome, 'defeat');
}

const game = createGame();
const take = id => { const r = game.act(id, game.state.player.at); assert.ok(r.ok, r.message); return r; };
function arrive(id) {
  assert.ok(game.travel(id).ok);
  for (let i = 0; i < 200 && game.state.player.destination; i++) game.tick(.25);
  assert.equal(game.state.player.at, id);
}
assert.equal(game.act('ride', 'ravenhold').ok, false);
take('audience');take('swear');take('build-ram');
// This campaign exercises two consecutive late-game sieges with a veteran army.
enlistTroops(game.state,'houseguard',68);enlistTroops(game.state,'longbow',32);
arrive('goldfield'); take('provision'); arrive('westgate'); take('council');
assert.equal(game.act('ride', 'frostwatch').ok, false);
const first = take('ride').battle;
const baseline = game.save();
assert.equal(game.act('ride', 'westgate').ok, false);
assert.equal(game.travel('ravenhold').ok, false);
game.tick(10);
game.move(1, 0, .1);
assert.equal(game.save(), baseline);
assert.equal(game.resolveBattle('frostwatch', { ...first, outcome: 'victory' }).ok, false);
assert.equal(game.resolveBattle('westgate', { token: first.token + 'bad', outcome: 'victory' }).ok, false);
assert.equal(game.resolveBattle('westgate', { ...first, outcome: 'cancelled' }).ok, false);
assert.equal(game.save(), baseline);
for (const [outcome, expectedLoss] of [['retreat', 1], ['defeat', 6]]) {
  const battle = take('ride').battle;
  const result = { token: battle.token, outcome, fallen: outcome === 'defeat' ? 2 : outcome === 'victory' ? 1 : 0 };
  const before = game.state.player.troops;
  assert.ok(game.resolveBattle('westgate', result).ok);
  assert.equal(before - game.state.player.troops, expectedLoss);
  assert.equal(game.resolveBattle('westgate', result).ok, false);
}
const assaultPass=take('ride').battle;
assert.equal(game.resolveBattle('westgate',{token:assaultPass.token,outcome:'victory'}).ok,false);
const breach=assault(assaultPass);assert.equal(breach.outcome,'victory');
assert.ok(game.resolveBattle('westgate',breach).ok);
assert.equal(game.state.stage, 4);
assert.equal(game.act('ride', 'westgate').ok, false);
arrive('frostwatch'); take('muster');
const siege = take('ride').battle;
assert.equal(Object.values(siege.enemyRoster).reduce((n, count) => n + count, 0), siege.enemies);
assert.ok(Object.values(siege.enemyRoster).every(count => count > 0));
assert.equal(Object.values(siege.allyRoster).reduce((n, count) => n + count, 0), siege.allies);
const castle=assault(siege);assert.equal(castle.outcome,'victory');assert.ok(game.resolveBattle('frostwatch',castle).ok);
arrive('ravenhold'); take('crown'); assert.ok(game.state.won);
const campaign = createGame();
assert.ok(campaign.act('hire','ravenhold').ok);
assert.ok(campaign.intercept('redlance').ok);
for (let i = 0; i < 400 && !campaign.fieldReadiness('redlance').canFight; i++) campaign.tick(.25);
const field = campaign.beginFieldBattle('redlance').battle;
assert.equal(field.scene, 'field');
const force = { ...campaign.state.player.roster };
const played = drive(field, true, true);
assert.equal(played.outcome, 'victory');
const result = { token: field.token, outcome: played.outcome, report: played.report() };
const expected = campaign.previewBattle(result);
const settlement = campaign.resolveBattle(field.siteId, result);
assert.ok(settlement.ok, settlement.message);
assert.deepEqual(settlement.delta, expected);
for (const [type, before] of Object.entries(force))
  assert.equal(campaign.state.player.roster[type], before - result.report.friendly.byType[type].fallen);
assert.equal(campaign.state.stage, 0);
assert.equal(campaign.resolveBattle(field.siteId, result).ok, false);
console.log('两处主线战斗、野外追击、实际交战、撤退、重试、分兵种扣损及加冕流程均通过。');
