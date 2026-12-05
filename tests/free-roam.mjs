// The lord may ride anywhere on the continent; a hostile realm's army hunts him down on its own ground.
import assert from 'node:assert/strict';
import { createGame, SITES, territoryOf } from '../dist/simulation.js';

const g = createGame(), s = g.state;
s.tutorial = false;
// Far corners of the map, well outside the old click box, accept a march order.
for (const [x, z] of [[-200, -100], [-220, 150], [60, 190], [-150, 30]]) {
  const r = g.travelTo(x, z);
  assert.ok(r.ok, x + ',' + z + ' ' + r.message);
}
// Territory follows the nearest settlement's holder.
const frost = SITES.find(x => x.id === 'frostwatch');
assert.equal(territoryOf(s, frost), s.sites.frostwatch.faction);

// At war with the North, its army chases the lord across its country.
s.player.faction = '鸦旗领'; s.player.renown = 40; s.player.troops = 20;
const army = s.npcs.find(n => n.job === 'marshal' && n.faction === s.sites.frostwatch.faction);
s.realm.wars.push({ id: 'war1', enemy: army.faction, cb: 'conquest', attacker: true, target: 'frostwatch', score: 0, start: s.day, taken: [], lost: [], battles: 0, offer: 0 });
const home = SITES.find(x => x.id === army.home);
Object.assign(army, { x: home.x + 7, z: home.z + 1, wait: 0, readyAt: 0, route: [] });
Object.assign(s.player, { x: home.x + 15, z: home.z + 1, at: null, route: [] });
s.encounterCooldown = 0; s.speed = 1;
assert.equal(territoryOf(s, s.player), army.faction);
for (let i = 0; i < 40 && !s.encounter; i++) g.tick(.5);
assert.equal(army.chasing || s.encounter?.npcId === army.id, true, '敌军追击闯入领地的领主');
console.log('自由行军：四角皆可抵达，敌军在本土追击领主。');
