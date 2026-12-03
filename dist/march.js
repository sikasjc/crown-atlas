import { biomeAt, roadPoint, riverX } from './terrain-geography.js';

const IMPASSABLE = new Set(['海域', '湖泊', '河流', '山脉']);
const SPECS = {
  // Mounted or mixed speed, wagon speed, battle strength, marching morale per simulation second.
  驿道: [1, 1, 1, .04], 草原: [.98, .94, .99, -.024], 森林: [.76, .66, .82, -.23],
  山地: [.67, .57, .77, -.34], 峡谷: [.72, .62, .79, -.27], 地峡: [.85, .76, .88, -.12],
  高原: [.82, .68, 1.07, -.21], 沼泽: [.48, .39, .63, -.55]
};
const WEATHER = { 晴天: [1, 1, 0], 阴天: [.98, .99, 0], 细雨: [.9, .95, -.05],
  暴雨: [.76, .87, -.14], 雷电: [.69, .82, -.2] };
const BASE_SPEED = { trader: 3.6, steward: 3.3, marshal: 4.1, courier: 4.8, raider: 3.8 };
const cell = (x, z, width) => Math.floor(x / width) * 512 + Math.floor(z / width);
const cart = party => party?.job === 'trader' || party?.job === 'steward';
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const within = p => Number.isFinite(p?.x) && Number.isFinite(p.z) && Math.abs(p.x) <= 98 && Math.abs(p.z) <= 68;
const coordinates = ({ x, z }) => ({ x, z });

function addToBucket(buckets, key, value) {
  if (!buckets.has(key)) buckets.set(key, []);
  buckets.get(key).push(value);
}

class OpenSet {
  entries = [];
  add(id, score) {
    const a = this.entries, item = { id, score };
    let at = a.length;
    a.push(item);
    while (at > 0) {
      const parent = (at - 1) >> 1;
      if (a[parent].score <= score) break;
      a[at] = a[parent]; at = parent;
    }
    a[at] = item;
  }
  take() {
    const a = this.entries, first = a[0], last = a.pop();
    if (a.length) {
      let at = 0;
      while (at * 2 + 1 < a.length) {
        let child = at * 2 + 1;
        if (child + 1 < a.length && a[child + 1].score < a[child].score) child++;
        if (a[child].score >= last.score) break;
        a[at] = a[child]; at = child;
      }
      a[at] = last;
    }
    return first.id;
  }
}

export function createNavigation(sites, roads) {
  const byId = Object.fromEntries(sites.map(s => [s.id, s]));
  const roadBuckets = new Map(), lanes = [];
  for (const [from, to] of roads) {
    const a = byId[from], b = byId[to], count = Math.ceil(distance(a, b) / 1.5);
    const lane = Array.from({ length: count + 1 }, (_, i) => roadPoint(a, b, i / count));
    lanes.push(lane);
    for (let i = 1; i < lane.length; i++) {
      const start = lane[i - 1], end = lane[i];
      const dx = end.x - start.x, dz = end.z - start.z;
      const segment = { start, dx, dz, length2: dx * dx + dz * dz };
      const minX = Math.floor((Math.min(start.x, end.x) - 1) / 4), maxX = Math.floor((Math.max(start.x, end.x) + 1) / 4);
      const minZ = Math.floor((Math.min(start.z, end.z) - 1) / 4), maxZ = Math.floor((Math.max(start.z, end.z) + 1) / 4);
      for (let ix = minX; ix <= maxX; ix++) for (let iz = minZ; iz <= maxZ; iz++)
        addToBucket(roadBuckets, ix * 512 + iz, segment);
    }
  }
  function onRoad(x, z) {
    const segments = roadBuckets.get(cell(x, z, 4));
    if (!segments) return false;
    return segments.some(({ start, dx, dz, length2 }) => {
      const px = x - start.x, pz = z - start.z;
      const t = clamp((px * dx + pz * dz) / length2, 0, 1);
      return (px - dx * t) ** 2 + (pz - dz * t) ** 2 <= .86 ** 2;
    });
  }
  function terrainAt(point) {
    if (!within(point)) return null;
    const biome = biomeAt(point.x, point.z);
    if (biome === '海域' || biome === '湖泊') return null;
    if (onRoad(point.x, point.z)) return '驿道';
    return IMPASSABLE.has(biome) ? null : biome;
  }

  function status(party, weather) {
    const biome = biomeAt(party.x, party.z), terrain = terrainAt(party);
    const spec = SPECS[terrain] || [0, 0, 0, 0];
    const climate = WEATHER[weather] || WEATHER.晴天;
    const morale = clamp(party.morale ?? 82, 0, 100);
    const troops = party.troops ?? party.strength;
    const speedFactor = spec[cart(party) ? 1 : 0] * climate[0] * (.84 + .16 * morale / 100);
    const combat = spec[2] * climate[1], powerFactor = combat * (.65 + .35 * morale / 100);
    return { biome, terrain: terrain || biome, passable: !!terrain, onRoad: terrain === '驿道',
      morale, moraleRate: spec[3] + climate[2], troops, speedFactor, speed: (BASE_SPEED[party.job] || 10) * speedFactor,
      combat, powerFactor, power: Math.round(troops * powerFactor) };
  }

  // Price both wagon and mounted movement on the same segments. Fine samples prevent a long
  // diagonal from skipping a narrow river. A sign change also catches the thin headwater.
  function costs(a, b) {
    const length = distance(a, b), steps = Math.max(1, Math.ceil(length / .35));
    let foot = 0, wagon = 0, prevX = a.x, prevZ = a.z;
    for (let i = 0; i <= steps; i++) {
      const x = a.x + (b.x - a.x) * i / steps, z = a.z + (b.z - a.z) * i / steps;
      const terrain = terrainAt({ x, z });
      if (!terrain) return null;
      if (i && ((x < -3 && x > -38) || (prevX < -3 && prevX > -38)) && z > -59) {
        if (crossesUnbridgedRiver(prevX, prevZ, x, z, onRoad)) return null;
      }
      const spec = SPECS[terrain], weight = (i === 0 || i === steps) ? .5 : 1;
      foot += weight / spec[0]; wagon += weight / spec[1];
      prevX = x; prevZ = z;
    }
    return [foot * length / steps, wagon * length / steps];
  }

  const nodes = [], edges = [], buckets = new Map();
  let built = false;
  const spacing = 3.5;
  function add(point) {
    const id = nodes.length;
    nodes.push(coordinates(point)); edges.push([]);
    addToBucket(buckets, cell(point.x, point.z, 6), id);
    return id;
  }
  function connect(i, j) {
    const weight = costs(nodes[i], nodes[j]);
    if (!weight) return;
    edges[i].push([j, ...weight]); edges[j].push([i, ...weight]);
  }
  function initialize() {
    if (built) return;
    built = true;
    const grid = new Map();
    for (let ix = -28; ix <= 28; ix++) for (let iz = -19; iz <= 19; iz++) {
      const point = { x: ix * spacing, z: iz * spacing };
      if (!terrainAt(point)) continue;
      const id = add(point);
      grid.set(ix * 512 + iz, id);
      for (const offset of [-512, -513, -511, -1]) {
        const neighbor = grid.get(ix * 512 + iz + offset);
        if (neighbor !== undefined) connect(id, neighbor);
      }
    }
    // Explicit road nodes keep narrow bridges and mountain passes traversable on a coarse field grid.
    const endpoints = new Map();
    for (const lane of lanes) {
      let previous;
      for (let i = 0; i < lane.length; i++) {
        const point = lane[i], key = point.x.toFixed(4) + ',' + point.z.toFixed(4);
        const endpoint = i === 0 || i === lane.length - 1;
        let id = endpoint ? endpoints.get(key) : undefined;
        if (id === undefined) {
          id = add(point);
          if (endpoint) endpoints.set(key, id);
          const ix = Math.floor(point.x / spacing), iz = Math.floor(point.z / spacing);
          for (const dx of [0, 1]) for (const dz of [0, 1]) {
            const neighbor = grid.get((ix + dx) * 512 + iz + dz);
            if (neighbor !== undefined) connect(id, neighbor);
          }
        }
        if (previous !== undefined) connect(previous, id);
        previous = id;
      }
    }
  }
  function near(point, radius) {
    const result = [], r = Math.ceil(radius / 6);
    for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
      const lot = buckets.get(cell(point.x, point.z, 6) + dx * 512 + dz);
      if (lot) for (const id of lot) if (distance(point, nodes[id]) <= radius) result.push(id);
    }
    return result.sort((a, b) => distance(point, nodes[a]) - distance(point, nodes[b]));
  }
  function connectors(point, channel) {
    const result = new Map();
    for (const radius of [5.5, 12, 24]) {
      for (const id of near(point, radius)) {
        const cost = costs(point, nodes[id]);
        if (cost) result.set(id, cost[channel]);
        if (result.size >= 8) break;
      }
      if (result.size) break;
    }
    return result;
  }

  function plan(start, target, party = start) {
    if (!terrainAt(start) || !terrainAt(target)) return [];
    if (distance(start, target) < .01) return [coordinates(target)];
    initialize();
    const channel = cart(party) ? 1 : 0;
    const direct = costs(start, target);
    let best = direct?.[channel] ?? Infinity, final = -1;
    // A* searches both open ground and the exact road centreline. The direct path is an
    // initial upper bound, so open plains usually need only a handful of expanded nodes.
    const starts = connectors(start, channel), ends = connectors(target, channel);
    const scores = new Float64Array(nodes.length).fill(Infinity), parent = new Int32Array(nodes.length).fill(-1);
    const queue = new OpenSet(), closed = new Uint8Array(nodes.length);
    for (const [id, cost] of starts) {
      scores[id] = cost; queue.add(id, cost + distance(nodes[id], target));
    }
    while (queue.entries.length) {
      const id = queue.take();
      if (closed[id]) continue;
      closed[id] = 1;
      if (scores[id] + distance(nodes[id], target) >= best - .0001) break;
      const exit = ends.get(id);
      if (exit !== undefined && scores[id] + exit < best) { best = scores[id] + exit; final = id; }
      for (const edge of edges[id]) {
        const to = edge[0], alternative = scores[id] + edge[channel + 1];
        if (closed[to] || alternative >= scores[to]) continue;
        scores[to] = alternative; parent[to] = id;
        queue.add(to, alternative + distance(nodes[to], target));
      }
    }
    if (!Number.isFinite(best)) return [];
    if (final === -1) return [coordinates(target)];
    const path = [target];
    for (let id = final; id !== -1; id = parent[id]) path.push(nodes[id]);
    path.reverse();
    const route = [];
    let a = start;
    for (let i = 0; i < path.length; ) {
      let j = i, via = 0;
      for (let k = i; k < Math.min(path.length, i + 8); k++) {
        const leg = costs(k === i ? a : path[k - 1], path[k]);
        if (!leg) break;
        via += leg[channel];
        const shortcut = costs(a, path[k]);
        if (shortcut && shortcut[channel] <= via * 1.025 + .001) j = k;
      }
      if (distance(a, path[j]) > .01) route.push(coordinates(path[j]));
      a = path[j]; i = j + 1;
    }
    return route.length ? route : [coordinates(target)];
  }
  function recoveryPoint(point) {
    if (terrainAt(point)) return coordinates(point);
    initialize();
    const nearest = near(point, 12).find(id => terrainAt(nodes[id]));
    return nearest === undefined ? null : coordinates(nodes[nearest]);
  }
  return { terrainAt, status, plan, onRoad, recoveryPoint, canWalk(a, b) { return costs(a, b) !== null; } };
}

function crossesUnbridgedRiver(ax, az, bx, bz, onRoad) {
  if (az < -58 || bz < -58) return false;
  const a = ax - riverX(az), b = bx - riverX(bz);
  if (a * b >= 0) return false;
  const t = a / (a - b);
  return !onRoad(ax + (bx - ax) * t, az + (bz - az) * t);
}

export function moveAlongRoute(navigation, party, seconds, weather) {
  while (seconds > 1e-7 && party.route.length) {
    const target = party.route[0], length = distance(party, target);
    if (length < .001) { party.route.shift(); continue; }
    const profile = navigation.status(party, weather);
    if (profile.speed <= 0) break;
    const step = Math.min(length, seconds * profile.speed, .8);
    const dt = step / profile.speed, ratio = step / length;
    const dx = target.x - party.x, dz = target.z - party.z;
    party.heading = Math.atan2(dx, dz);
    party.x += dx * ratio; party.z += dz * ratio;
    party.morale = clamp(party.morale + profile.moraleRate * dt, 20, 100);
    seconds -= dt;
    if (step === length) party.route.shift();
  }
}
