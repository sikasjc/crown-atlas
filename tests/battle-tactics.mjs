import assert from 'node:assert/strict';
import { createSkirmish, TROOPS } from '../dist/battle-rules.js';

const config = { allies: 18, enemies: 18, scene: 'field' };
function advanceTime(game, seconds, controls = {}) {
  for (let i = 0; i < Math.ceil(seconds * 60) && !game.outcome; i++) game.update(1 / 60, controls);
}
const friendly = (game, type) => game.soldiers.filter(u => u.friendly && u.type === type);
const field = createSkirmish(config);
assert.deepEqual(new Set(field.groups.filter(g => g.friendly).map(g => g.type)), new Set(Object.keys(TROOPS)));
assert.equal(field.report().friendly.deployed, 18);
assert.equal(field.deploy('all', { formation: 'bad' }), false);
assert.equal(field.deploy('archer', { point: { x: Infinity, z: 8 } }), false);

const infantry = friendly(field, 'infantry');
const span = units => Math.max(...units.map(u => u.x)) - Math.min(...units.map(u => u.x));
const rows = units => new Set(units.map(u => u.z.toFixed(2))).size;
field.deploy('infantry', { formation: 'line', point: { x: 0, z: 7 } });
const line = span(infantry);
assert.equal(rows(infantry), 1);
field.deploy('infantry', { formation: 'shield' });
assert.ok(span(infantry) < line && rows(infantry) === 2);
field.deploy('infantry', { formation: 'wedge' });
assert.ok(rows(infantry) > 2);
assert.equal(infantry.filter(u => u.z === Math.min(...infantry.map(v => v.z))).length, 1);
field.deploy('infantry', { formation: 'loose' });
assert.ok(Math.abs(infantry[0].x - infantry[1].x) > 2.5);

const positioned = createSkirmish({ allyRoster: { knight: 4, archer: 3 }, enemyRoster: { infantry: 1 } });
const initialKnight = friendly(positioned, 'knight')[0].x;
const archersBefore = friendly(positioned, 'archer').map(u => [u.x, u.z]);
assert.ok(positioned.command('knight', { order: 'move', point: { x: 17, z: 16 } }));
assert.equal(positioned.command('knight', { order: 'move', point: { x: NaN, z: 0 } }), false);
advanceTime(positioned, 1.7);
assert.ok(friendly(positioned, 'knight')[0].x > initialKnight + 2);
assert.deepEqual(friendly(positioned, 'archer').map(u => [u.x, u.z]), archersBefore);
assert.ok(positioned.groups.some(g => g.type === 'knight' && g.order === 'hold'));
assert.equal(positioned.deploy('all', { point: { x: 18, z: 2 } }), false);
assert.ok(positioned.command('knight', { order: 'follow' }));
const gap = () => Math.hypot(friendly(positioned, 'knight')[0].x - positioned.hero.x, friendly(positioned, 'knight')[0].z - positioned.hero.z);
const beforeFollow = gap();
advanceTime(positioned, 1.8);
assert.ok(gap() < beforeFollow);

function archerTrial(combat) {
  const g = createSkirmish({ allyRoster: { archer: 1 }, enemyRoster: { infantry: 1 }, playerFactors: { combat } });
  g.deploy('archer', { point: { x: 4.5, z: 2.2 } });
  const target = g.soldiers.find(u => !u.friendly);
  advanceTime(g, .5);
  assert.ok(g.projectiles.length === 1 && g.projectiles[0].height > 1.5);
  assert.equal(target.hp, target.maxHp);
  advanceTime(g, .7);
  return target.maxHp - target.hp;
}
assert.ok(archerTrial(1) > archerTrial(.5) * 1.9);

function marchTrial(speed) {
  const g = createSkirmish({ allyRoster: { spear: 4 }, enemyRoster: { infantry: 4 }, playerFactors: { speed } });
  g.command('spear', { order: 'advance' });
  const u = friendly(g, 'spear')[0], x = u.x, z = u.z;
  advanceTime(g, 1, { advance: 1 });
  return { spear: Math.hypot(u.x - x, u.z - z), rider: 15.8 - g.hero.z };
}
const clear = marchTrial(1), marsh = marchTrial(.5);
assert.ok(clear.spear > 1.5 * marsh.spear && clear.rider > 1.9 * marsh.rider);

function commandBattle(order, morale) {
  const g = createSkirmish({ ...config, playerFactors: { morale } });
  g.command('all', { order });
  advanceTime(g, 120);
  const report = g.report();
  assert.ok(g.outcome);
  for (const side of [report.friendly, report.enemy]) {
    assert.equal(side.deployed, side.fallen + side.survived);
    assert.ok(side.routed <= side.survived);
    assert.equal(Object.values(side.byType).reduce((s, u) => s + u.fallen, 0), side.fallen);
  }
  return report;
}
const levy = commandBattle('hold', 82);
const mobile = commandBattle('charge', 82);
assert.ok(mobile.enemy.fallen > levy.enemy.fallen);
const shaken = commandBattle('charge', 15);
assert.ok(shaken.friendly.routed > mobile.friendly.routed);
assert.equal(mobile.orders, 1);

console.log('四兵种编队、四种实际队形、指定点移动、跟随、箭矢命中、地形战力与速度、士气溃退和分兵种统计均已验证。');
