// The ambitions ladder and the court events that keep the first hour of a campaign full.
import assert from 'node:assert/strict';
import { createGame } from '../dist/simulation.js';
import { AMBITIONS } from '../dist/ambitions.js';
import { HAPPENINGS } from '../dist/happenings.js';
import { COURT_HAPPENINGS } from '../dist/happenings-court.js';

// Every court event is in the shared pool and every choice can be described.
for (const id of Object.keys(COURT_HAPPENINGS)) assert.equal(HAPPENINGS[id], COURT_HAPPENINGS[id], id);
assert.ok(Object.keys(HAPPENINGS).length >= 40);

const g = createGame(), s = g.state;
let v = g.ambitions.view();
assert.equal(v.count, 0); assert.equal(v.next.id, AMBITIONS[0].id);
// Reaching a goal marks it; the reward waits to be claimed and is paid once.
assert.ok(g.realm.focus('mar').ok);
v = g.ambitions.view();
assert.ok(v.chapters[0].goals.find(x => x.id === 'focus').done);
assert.equal(v.unclaimed, 1);
const xp = s.realm.lifestyle.xp;
assert.ok(g.ambitions.claim('focus').ok); assert.equal(s.realm.lifestyle.xp, xp + 40);
assert.equal(g.ambitions.claim('focus').ok, false);
assert.equal(g.ambitions.claim('crown').ok, false, '未达成的志向不能领奖');
assert.deepEqual(createGame(g.save()).state.ambitions, s.ambitions);

// A long campaign: answer every happening and see how many distinct ones come up.
const run = createGame(), r = run.state;
r.player.silver = 400; r.player.food = 400; r.player.renown = 32;
assert.ok(run.realm.focus('dip').ok);
const seen = new Set();
const route = ['goldfield', 'ravenhold', 'ashford', 'westgate', 'saltport', 'reedmoor'];
for (let day = 0; day < 150; day++) {
  // The lord moves on, takes a wife, swears fealty, keeps a ship and goes to war as a real campaign would.
  if (day % 6 === 0) run.travel(route[(day / 6) % route.length]);
  if (day === 20) { const m = run.state.realm.suitors.find(x => !x.married && x.gender === 'f'); if (m) run.realm.marry(m.id); }
  if (day === 30) { r.player.faction = '鸦旗领'; r.sites.reedmoor.faction = '鸦旗领'; }
  if (day === 40) r.sea.claimed = true;
  if (day === 60) run.realm.declare('灰杉家族', 'conquest', 'westgate');
  if (r.encounter) run.evade();
  for (let i = 0; i < 4; i++) run.tick(23.01 / 4);
  const pending = r.happenings.pending;
  if (pending) {
    const view = run.happenings.view(), pick = view.choices.find(c => !c.reason);
    if (pick) { assert.ok(run.happenings.act(pick.key).ok, pending.id); seen.add(pending.id); }
  }
  r.player.food = Math.max(r.player.food, 100);
}
assert.ok(seen.size >= 20, '一百五十日里见到 ' + seen.size + ' 件见闻');
assert.ok([...seen].some(id => COURT_HAPPENINGS[id]), '宫廷事件会出现');
assert.ok(run.ambitions.view().count >= 2);
console.log('志向与宫廷事件：' + Object.keys(HAPPENINGS).length + ' 件见闻，一百五十日内遇到 ' + seen.size + ' 件，志向达成 ' + run.ambitions.view().count + ' 项。');
