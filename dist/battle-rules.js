import { TROOP_TREE, HOME_GROUND, atHome } from './troop-tree.js';

// Positions use the same X/Z plane as the Three.js battlefield. A heading of zero faces +Z.
export const ARENA = { x: 30, z: 24 };

export const TROOPS = {
  infantry: { label: '剑盾步兵', hp: 8, speed: 3.6, reach: 1.8, damage: 2.15, reload: 1.08, weight: .36 },
  spear:    { label: '长枪兵', hp: 6.5, speed: 3.25, reach: 3.15, damage: 1.85, reload: 1.18, weight: .23 },
  archer:   { label: '弓箭手', hp: 4.5, speed: 3.8, reach: 14, damage: 1.7, reload: 1.85, weight: .24 },
  knight:   { label: '重装骑士', hp: 11, speed: 6.8, reach: 2.45, damage: 2.7, reload: 1.14, weight: .17 }
};
const rankedStats=Object.fromEntries(Object.entries(TROOP_TREE).map(([id,rank])=>{
  const base=TROOPS[rank.arm];
  return [id,{hp:base.hp*rank.hp,damage:base.damage*rank.damage,speed:base.speed*rank.speed,
    reach:base.reach*rank.reach,reload:base.reload*rank.reload}];
}));
export const FORMATIONS = { line: '横列阵', shield: '盾墙阵', wedge: '楔形阵', loose: '散兵阵' };
export const ORDERS = { hold: '坚守', advance: '列阵推进', charge: '冲锋', follow: '跟随领主', move: '移至指定位置' };

const TYPES = Object.keys(TROOPS);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const bearing = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const wrapped = a => Math.atan2(Math.sin(a), Math.cos(a));
const alive = u => u.hp > 0 && !u.routed;
const clampPoint = p => ({ x: clamp(p.x, -ARENA.x + 1, ARENA.x - 1), z: clamp(p.z, -ARENA.z + 1, ARENA.z - 1) });

function factors(raw = {}) {
  const value = (n, fallback, min, max) => Number.isFinite(n) ? clamp(n, min, max) : fallback;
  return { speed: value(raw.speed, 1, .2, 1.6), combat: value(raw.combat, 1, .25, 1.6), morale: value(raw.morale, 82, 0, 100) };
}

function muster(roster, total) {
  const counts = Object.fromEntries(TYPES.map(t => [t, 0]));
  if (roster && typeof roster === 'object') {
    for (const type of TYPES) counts[type] = clamp(Math.floor(Number(roster[type]) || 0), 0, 80);
    return counts;
  }
  const count = clamp(Math.floor(Number(total) || 0), 0, 100);
  // Largest deficits apportion fractional shares without losing a soldier to rounding.
  for (let i = 0; i < count; i++) {
    let best = TYPES[0];
    for (const t of TYPES) if ((i + 1) * TROOPS[t].weight - counts[t] > (i + 1) * TROOPS[best].weight - counts[best]) best = t;
    counts[best]++;
  }
  return counts;
}

function rankSlot(formation, index, count) {
  if (formation === 'wedge') {
    // The very first rider is the tip; successive ranks grow by one rider.
    const row = Math.floor((Math.sqrt(8 * index + 1) - 1) / 2);
    const start = row * (row + 1) / 2;
    const inRow = Math.min(row + 1, count - start);
    return { side: (index - start - (inRow - 1) / 2) * 1.65, front: -row * 1.65 };
  }
  const shield = formation === 'shield', loose = formation === 'loose';
  const columns = shield ? Math.max(2, Math.ceil(count / 2)) : loose ? Math.max(2, Math.ceil(Math.sqrt(count * 1.5))) : Math.min(count, 7);
  const row = Math.floor(index / columns), inRow = Math.min(columns, count - row * columns);
  const spacing = shield ? 1.03 : loose ? 2.75 : 1.65;
  return { side: (index % columns - (inRow - 1) / 2) * spacing, front: -row * (shield ? 1.12 : loose ? 2.6 : 1.65) };
}

function localPoint(anchor, side, front) {
  const sin = Math.sin(anchor.heading), cos = Math.cos(anchor.heading);
  return clampPoint({ x: anchor.x + cos * side + sin * front, z: anchor.z - sin * side + cos * front });
}

function stepTo(unit, destination, stride) {
  const gap = distance(unit, destination);
  if (gap < .025 || stride <= 0) return 0;
  const length = Math.min(gap, stride);
  unit.x += (destination.x - unit.x) * length / gap;
  unit.z += (destination.z - unit.z) * length / gap;
  return length;
}

const armyLayout = { infantry: [-4.5, 8.7], spear: [3.4, 9], archer: [-3, 14.9], knight: [11.5, 12.8] };

export function createSkirmish(config = {}) {
  const friendlyFactors = factors(config.playerFactors), enemyFactors = factors(config.enemyFactors);
  const hero = { id: -1, type: 'hero', friendly: true, x: 0, z: 15.8, heading: Math.PI, hp: config.hero?.hp || 25, maxHp: config.hero?.hp || 25,
    flash: 0, swing: 0, invulnerable: 0, swordWait: 0, burst: 0, burstWait: 0, moving: 0, morale: friendlyFactors.morale };
  const soldiers = [], groups = [], projectiles = [];
  let engaged=false, elapsed = 0, outcome = null, heroKills = 0, orderCount = 0, arrowId = 0;
  const chargeHits = new Set();
  const ownFactors = unit => unit.friendly ? friendlyFactors : enemyFactors;
  function enlist(friendly, roster) {
    for (const type of TYPES) {
      const count = roster[type], facing = friendly ? Math.PI : 0, sign = friendly ? 1 : -1;
      if (!count) continue;
      const [lateral, depth] = armyLayout[type];
      let formation = 'line';
      if (type === 'archer') formation = 'loose';
      if (type === 'knight') formation = 'wedge';
      if (!friendly && config.scene === 'siege' && type === 'infantry') formation = 'shield';
      const group = { friendly, type, formation,
        order: friendly ? 'hold' : 'advance', x: lateral * sign, z: depth * sign, heading: facing, point: null,
        units: [] };
      groups.push(group);
      for (let i = 0; i < count; i++) {
        const rank = rankSlot(group.formation, i, count), slot = localPoint(group, rank.side, rank.front);
        const id=soldiers.length,entry=friendly?config.allyDeployment?.[id]:null;
        const troopId=entry&&TROOP_TREE[entry.id]?.arm===type?entry.id:null;
        const home=!!troopId&&atHome(troopId,config.terrain),base=rankedStats[troopId]||TROOPS[type];
        const stats=home?{...base,hp:base.hp*HOME_GROUND.hp,damage:base.damage*HOME_GROUND.damage,speed:base.speed*HOME_GROUND.speed}:base,hp=stats.hp;
        const unit = { id, type, friendly, group, troopId, home, tier:troopId?TROOP_TREE[troopId].tier:2, stats, x: slot.x, z: slot.z, slot, heading: facing, hp, maxHp: hp,
          morale: ownFactors(group).morale, routed: false, withdrawn: false, chargeRun: 0,
          flash: 0, swing: 0, walk: i, moving: 0, cooldown: .25 + (id % 7) * .1 };
        group.units.push(unit);
        soldiers.push(unit);
      }
      group.marchSpeed=Math.min(...group.units.map(u=>u.stats.speed));
      group.reach=Math.min(...group.units.map(u=>u.stats.reach));
    }
  }
  enlist(true, muster(config.allyRoster, config.allies));
  enlist(false, muster(config.enemyRoster, config.enemies));

  function command(type, change) {
    if (outcome || !change || (type !== 'all' && !TYPES.includes(type))) return false;
    if (change.formation != null && !Object.hasOwn(FORMATIONS, change.formation)) return false;
    if (change.order != null && !Object.hasOwn(ORDERS, change.order)) return false;
    if (change.order === 'move' && (!Number.isFinite(change.point?.x) || !Number.isFinite(change.point?.z))) return false;
    if (!change.formation && !change.order) return false;
    const selected = groups.filter(g => g.friendly && (type === 'all' || g.type === type) && g.units.some(alive));
    if (!selected.length) return false;
    const center = { x: 0, z: 0 };
    for (const g of selected) { center.x += g.x / selected.length; center.z += g.z / selected.length; }
    for (const g of selected) {
      if (change.formation) g.formation = change.formation;
      if (!change.order) continue;
      g.order = change.order;
      g.point = null;
      if (change.order === 'move') {
        g.point = clampPoint({ x: change.point.x + g.x - center.x, z: change.point.z + g.z - center.z });
      } else if (change.order === 'hold') {
        // A regiment that had broken ranks during a charge rallies at its present position.
        const members = g.units.filter(alive);
        g.x = members.reduce((sum, u) => sum + u.x, 0) / members.length;
        g.z = members.reduce((sum, u) => sum + u.z, 0) / members.length;
      }
    }
    orderCount++;
    return true;
  }

  function deploy(type, arrangement) {
    if (elapsed > 0 || !arrangement || (type !== 'all' && !TYPES.includes(type))) return false;
    const { formation, point } = arrangement;
    if (!formation && !point) return false;
    if (formation && !Object.hasOwn(FORMATIONS, formation)) return false;
    if (point && (!Number.isFinite(point.x) || !Number.isFinite(point.z))) return false;
    const selected = groups.filter(g => g.friendly && (type === 'all' || g.type === type));
    if (!selected.length) return false;
    const cx = selected.reduce((sum, g) => sum + g.x, 0) / selected.length;
    const cz = selected.reduce((sum, g) => sum + g.z, 0) / selected.length;
    for (const group of selected) {
      if (formation) group.formation = formation;
      if (point) {
        group.x = clamp(point.x + group.x - cx, -ARENA.x + 4, ARENA.x - 4);
        group.z = clamp(point.z + group.z - cz, 2.2, ARENA.z - 3.8);
      }
      group.units.forEach((unit, index) => {
        const rank = rankSlot(group.formation, index, group.units.length);
        unit.slot = localPoint(group, rank.side, rank.front);
        unit.x = unit.slot.x; unit.z = unit.slot.z;
      });
    }
    return true;
  }

  function closestEnemy(unit) {
    let best = unit.friendly || hero.hp <= 0 ? null : hero;
    let bestSq = best ? (unit.x - best.x) ** 2 + (unit.z - best.z) ** 2 : Infinity;
    for (const other of soldiers) {
      if (unit.friendly === other.friendly || !alive(other)) continue;
      const sq = (unit.x - other.x) ** 2 + (unit.z - other.z) ** 2;
      if (sq < bestSq) { best = other; bestSq = sq; }
    }
    return best;
  }

  function updateGroup(g, dt) {
    const members = g.units.filter(alive);
    if (!members.length) return;
    let destination = null;
    let stop = 0;
    if (g.order === 'advance' || g.order === 'charge') {
      const foe = closestEnemy(g);
      if (foe) {
        if (!g.friendly && config.scene === 'field' && g.type === 'knight' && elapsed > 4 &&
          ownFactors(g).speed >= .72 && distance(g, foe) < 13) g.order = 'charge';
        destination = foe;
        stop = g.order === 'charge' ? 1.4 : g.reach * .72;
      }
    } else if (g.order === 'move') {
      destination = g.point;
    } else if (g.order === 'follow') {
      const [side, depth] = armyLayout[g.type];
      destination = localPoint(hero, -side * .62, 7.6 - depth);
    }
    if (destination && distance(g, destination) > stop + .12 && (g.friendly || elapsed > 2)) {
      const heading = bearing(g, destination);
      g.heading += clamp(wrapped(heading - g.heading), -dt * 1.35, dt * 1.35);
      const speed = g.marchSpeed * ownFactors(g).speed * (g.order === 'charge' ? 1.06 : .72) * (g.formation === 'shield' ? .78 : 1);
      stepTo(g, destination, Math.min(speed * dt, Math.max(0, distance(g, destination) - stop)));
    }
    if (g.order === 'move' && destination && distance(g, destination) < .16) { g.order = 'hold'; g.point = null; }
    if (g.order === 'follow' && destination && distance(g, destination) < 1) g.heading = hero.heading;
    for (let i = 0; i < members.length; i++) {
      const seat = rankSlot(g.formation, i, members.length);
      members[i].slot = localPoint(g, seat.side, seat.front);
    }
  }

  function kill(unit, source) {
    unit.hp = 0;
    if (source === hero) heroKills++;
    if (unit === hero) return;
    const comrades = soldiers.filter(u => u.friendly === unit.friendly);
    const sideShock = 32 / Math.max(1, comrades.length);
    for (const mate of comrades) {
      if (!alive(mate)) continue;
      const gap = distance(unit, mate);
      mate.morale = Math.max(0, mate.morale - sideShock - (mate.group === unit.group ? 5 : 0) - (gap < 6 ? 2 : 0));
    }
  }

  function hit(target, source, raw, mode) {
    if (!alive(target) || (target === hero && hero.invulnerable > 0)) return;
    engaged=true;
    let amount = raw * ownFactors(source).combat * (.68 + source.morale * .004);
    const front = Math.abs(wrapped(bearing(target, source) - target.heading)) < 1.4;
    if (target.type === 'infantry' && front) amount *= mode === 'arrow' ? .5 : .82;
    if (target.group?.formation === 'shield' && front && target.group.order !== 'charge')
      amount *= mode === 'arrow' ? .55 : .78;
    if (target.type === 'knight' && mode === 'arrow') amount *= .76;
    if (target.type === 'spear' && mode === 'charge' && target.group.order !== 'charge') amount *= .45;
    target.hp = Math.max(0, target.hp - amount);
    target.flash = .22;
    if (target === hero) hero.invulnerable = .83;
    else target.morale = Math.max(0, target.morale - amount * .9);
    if (!target.hp) kill(target, source);
  }

  function shoot(unit, target, damage) {
    const gap = distance(unit, target), duration = Math.max(.10, gap / 22);
    projectiles.push({ id: ++arrowId, x: unit.x, z: unit.z, height: 1.25, heading: bearing(unit, target),
      fromX: unit.x, fromZ: unit.z, toX: target.x, toZ: target.z, source: unit, target, time: 0, duration, damage });
  }
  function flyArrows(dt) {
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const arrow = projectiles[i];
      arrow.time += dt;
      const t = Math.min(1, arrow.time / arrow.duration);
      arrow.x = arrow.fromX + (arrow.toX - arrow.fromX) * t;
      arrow.z = arrow.fromZ + (arrow.toZ - arrow.fromZ) * t;
      arrow.height = 1.25 + 3.4 * Math.sin(t * Math.PI) - t * .23;
      if (t < 1) continue;
      if (distance(arrow, arrow.target) < 1.25) hit(arrow.target, arrow.source, arrow.damage, 'arrow');
      projectiles.splice(i, 1);
    }
  }

  function updateHero(dt, input) {
    for (const key of ['swing', 'flash', 'swordWait', 'burst', 'burstWait', 'invulnerable']) hero[key] = Math.max(0, hero[key] - dt);
    hero.heading += clamp(input.turn || 0, -1, 1) * (hero.burst > 0 ? 1.7 : 3.6) * dt;
    if (input.charge && hero.burstWait <= 0) {
      hero.burst = .78; hero.burstWait = 3.4; chargeHits.clear();
    }
    const advance = clamp(input.advance || 0, -1, 1);
    const stride = (hero.burst > 0 ? 17.2 : advance * (advance < 0 ? 4.4 : 8)) * friendlyFactors.speed * (config.hero?.pace || 1);
    hero.moving = stride;
    hero.x = clamp(hero.x + Math.sin(hero.heading) * stride * dt, -ARENA.x, ARENA.x);
    hero.z = clamp(hero.z + Math.cos(hero.heading) * stride * dt, -ARENA.z, ARENA.z);
    const strike = input.attack && hero.swordWait === 0;
    if (strike) {
      hero.swordWait = .54; hero.swing = .31;
      const inArc = soldiers.filter(u => !u.friendly && alive(u) && distance(hero, u) < 3.35 &&
        (distance(hero, u) < 1.6 || Math.abs(wrapped(bearing(hero, u) - hero.heading)) < 2.3));
      inArc.sort((a, b) => distance(hero, a) - distance(hero, b));
      const edge = config.hero?.strike || 1;
      if (inArc[0]) hit(inArc[0], hero, 4.3 * edge, 'melee');
      if (inArc[1]) hit(inArc[1], hero, 2.3 * edge, 'melee');
    }
    if (hero.burst <= 0) return;
    for (const unit of soldiers) {
      if (unit.friendly || !alive(unit)) continue;
      if (distance(hero, unit) < 2.15 && !chargeHits.has(unit.id)) {
        chargeHits.add(unit.id);
        hit(unit, hero, 5.6, 'charge');
      }
    }
  }

  function attack(unit, target) {
    const stats = unit.stats;
    unit.swing = .29; unit.cooldown = stats.reload + (unit.id % 3) * .06;
    unit.heading = bearing(unit, target);
    if (unit.type === 'archer' && distance(unit, target) > 2.3) {
      shoot(unit, target, stats.damage);
      return;
    }
    let damage = stats.damage;
    let mode = 'melee';
    if (unit.type === 'knight' && unit.chargeRun > 3.6) {
      mode = 'charge'; damage += 3.4; unit.chargeRun = 0;
    }
    if (unit.type === 'spear' && (target.type === 'knight' || target === hero) && unit.group.order !== 'charge')
      damage *= 1.7;
    if (unit.type === 'archer') damage *= .58;
    hit(target, unit, damage, mode);
  }

  function updateSoldier(unit, dt) {
    if (unit.hp <= 0 || unit.withdrawn) return;
    const group = unit.group, stats = unit.stats, mobility = ownFactors(unit).speed;
    for (const key of ['swing', 'flash', 'cooldown']) unit[key] = Math.max(0, unit[key] - dt);
    if (!unit.routed && unit.morale < 8 + unit.id % 5 && unit.morale < ownFactors(unit).morale) unit.routed = true;
    if (unit.routed) {
      const exit = { x: unit.x, z: unit.friendly ? ARENA.z + 1 : -ARENA.z - 1 };
      unit.heading = bearing(unit, exit);
      unit.moving = stepTo(unit, exit, stats.speed * 1.25 * dt);
      unit.walk += unit.moving * 2.5;
      unit.withdrawn = distance(unit, exit) < .1;
      return;
    }
    const target = closestEnemy(unit);
    if (!target) return;
    const gap = distance(unit, target);
    let aim = unit.slot;
    // Soldiers in ordered ranks can fight a nearby opponent, but cannot chase far from their assigned slot.
    const leash = group.formation === 'shield' ? 1.18 : group.formation === 'loose' ? 2.7 : 2.15;
    const charge = group.order === 'charge';
    const passing = ['move', 'follow'].includes(group.order) && distance(unit, unit.slot) > 2.5;
    if (!passing && (charge || distance(unit.slot, target) <= stats.reach + leash)) {
      if (gap <= stats.reach) {
        if (unit.cooldown === 0) attack(unit, target);
        if (distance(unit, unit.slot) < leash || charge) aim = unit;
      } else if (charge) aim = target;
      else {
        const centerGap = distance(unit.slot, target), ratio = Math.min(1, leash / Math.max(.001, centerGap));
        aim = { x: unit.slot.x + (target.x - unit.slot.x) * ratio, z: unit.slot.z + (target.z - unit.slot.z) * ratio };
      }
    }
    const heading = aim === unit ? unit.heading : bearing(unit, aim);
    const stride = stats.speed * mobility * (charge ? 1.13 : 1) * (group.formation === 'shield' ? .82 : 1);
    unit.moving = stepTo(unit, aim, stride * dt);
    if (unit.moving > .0001) {
      unit.heading = heading; unit.walk += unit.moving * 2.5;
      if (unit.type === 'knight') unit.chargeRun = Math.min(7, unit.chargeRun + unit.moving);
    } else if (!unit.swing) {
      unit.heading = gap <= stats.reach + 1 ? bearing(unit, target) : group.heading;
      unit.chargeRun = Math.max(0, unit.chargeRun - dt * 1.4);
    }
  }

  function separate() {
    for (let i = 0; i < soldiers.length; i++) {
      const a = soldiers[i]; if (!alive(a)) continue;
      for (let j = i + 1; j < soldiers.length; j++) {
        const b = soldiers[j]; if (!alive(b)) continue;
        const dx = a.x - b.x, dz = a.z - b.z, sq = dx * dx + dz * dz;
        const radius = a.type === 'knight' || b.type === 'knight' ? 1.22 : .82;
        if (sq >= radius * radius) continue;
        const length = Math.max(.001, Math.sqrt(sq));
        const k = (radius - length) * .43 / length;
        const shiftX = sq > .000001 ? dx * k : (i % 2 ? .23 : -.23);
        a.x = clamp(a.x + shiftX, -ARENA.x, ARENA.x);
        a.z = clamp(a.z + dz * k, -ARENA.z, ARENA.z);
        b.x = clamp(b.x - shiftX, -ARENA.x, ARENA.x);
        b.z = clamp(b.z - dz * k, -ARENA.z, ARENA.z);
      }
    }
  }

  function update(seconds, input = {}) {
    if (outcome || !Number.isFinite(seconds) || seconds <= 0) return;
    let remaining = Math.min(seconds, 1);
    while (remaining > .000001 && !outcome) {
      const dt = Math.min(remaining, 1 / 30);
      remaining -= dt; elapsed += dt;
      updateHero(dt, input);
      for (const group of groups) updateGroup(group, dt);
      for (const unit of soldiers) updateSoldier(unit, dt);
      separate(); flyArrows(dt);
      if (hero.hp <= 0) outcome = 'defeat';
      else if (!soldiers.some(u => !u.friendly && alive(u))) outcome = 'victory';
    }
  }

  function summarize(friendly) {
    const side = soldiers.filter(u => u.friendly === friendly);
    function tally(units) {
      const fallen = units.filter(u => u.hp <= 0).length, routed = units.filter(u => u.routed).length;
      return { deployed: units.length, fallen, routed, survived: units.length - fallen };
    }
    const survivors = side.filter(u => u.hp > 0);
    const morale = survivors.length ? Math.round(survivors.reduce((sum, u) => sum + u.morale, 0) / survivors.length) : 0;
    const fallenSlots=friendly?side.filter(u=>u.hp<=0).map(u=>u.id):undefined;
    return { ...tally(side), morale, fallenSlots, byType: Object.fromEntries(TYPES.map(type => [type, tally(side.filter(u => u.type === type))])) };
  }
  function report() {
    return { duration: Math.round(elapsed), outcome, engaged, friendly: summarize(true), enemy: summarize(false), heroKills, orders: orderCount };
  }
  return { hero, soldiers, groups, projectiles, deploy, command, update, report, get outcome() { return outcome; },
    get fallen() { return soldiers.filter(u => u.friendly && u.hp <= 0).length; } };
}
