import { marchPace } from './gear-data.js';
import { biomeAt, roadPoint } from './terrain-geography.js';
import { groundPace } from './troop-tree.js';
import { riverX,riverWidth,riverBank,inRiver,alongBank,riverPassage } from './river.js';

const IMPASSABLE = new Set(['海域', '湖泊', '河流', '山脉']);
const SPECS = {
  // Mounted or mixed speed, wagon speed, battle strength, marching morale per simulation second.
  驿道: [1, 1, 1, .04], 草原: [.98, .94, .99, -.024], 森林: [.76, .66, .82, -.23],
  山地: [.67, .57, .77, -.34], 峡谷: [.72, .62, .79, -.27], 地峡: [.85, .76, .88, -.12],
  高原: [.82, .68, 1.07, -.21], 沼泽: [.48, .39, .63, -.55],
  丘陵: [.88, .78, 1.04, -.11], 湖畔: [.86, .74, .94, -.1], 雪原: [.66, .52, .86, -.38], 盐滩: [.84, .7, .9, -.14]
};
const WEATHER = { 晴天: [1, 1, 0], 阴天: [.98, .99, 0], 细雨: [.9, .95, -.05],
  暴雨: [.76, .87, -.14], 雷电: [.69, .82, -.2] };
const BASE_SPEED = { trader: 3.6, steward: 3.3, marshal: 4.1, courier: 4.8, raider: 3.8 };
const ROAD_RADIUS2=.86**2;
const cell = (x, z, width) => Math.floor(x / width) * 512 + Math.floor(z / width);
const cart = party => party?.job === 'trader' || party?.job === 'steward';
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const BOUNDS = { west: -264, east: 98, north: -146, south: 226 };
const within = p => Number.isFinite(p?.x) && Number.isFinite(p.z) && p.x >= BOUNDS.west && p.x <= BOUNDS.east && p.z >= BOUNDS.north && p.z <= BOUNDS.south;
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
  function roadDistance2({start,dx,dz,length2},x,z){
    const px=x-start.x,pz=z-start.z,t=clamp((px*dx+pz*dz)/length2,0,1);
    return (px-dx*t)**2+(pz-dz*t)**2;
  }
  function onRoad(x,z){
    return roadBuckets.get(cell(x,z,4))?.some(s=>roadDistance2(s,x,z)<=ROAD_RADIUS2)??false;
  }
  function bridgeCovers(ax,az,bx,bz){
    const segments=roadBuckets.get(cell(ax,az,4));
    if(!segments)return false;
    let startCovered=false;
    for(const s of segments){
      if(roadDistance2(s,ax,az)>ROAD_RADIUS2)continue;
      startCovered=true;
      // A road segment with rounded ends is convex. Overlapping segments can meet in mid-step.
      if(roadDistance2(s,bx,bz)<=ROAD_RADIUS2)return true;
    }
    if(!startCovered||!onRoad(bx,bz)||Math.hypot(bx-ax,bz-az)<1e-6)return false;
    const mx=(ax+bx)/2,mz=(az+bz)/2;
    return bridgeCovers(ax,az,mx,mz)&&bridgeCovers(mx,mz,bx,bz);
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
    const speedFactor = spec[cart(party) ? 1 : 0] * climate[0] * (.84 + .16 * morale / 100) * marchPace(party) * groundPace(party, terrain === '驿道' ? biome : terrain);
    const combat = spec[2] * climate[1], powerFactor = combat * (.65 + .35 * morale / 100);
    return { biome, terrain: terrain || biome, passable: !!terrain, onRoad: terrain === '驿道',
      morale, moraleRate: spec[3] + climate[2], troops, speedFactor, speed: (BASE_SPEED[party.job] || 10) * speedFactor,
      combat, powerFactor, power: Math.round(troops * powerFactor) };
  }

  function costs(a, b) {
    if(!within(a)||!within(b)||!riverPassage(a,b,bridgeCovers))return null;
    const length = distance(a, b), steps = Math.max(1, Math.ceil(length / .2));
    let foot = 0, wagon = 0;
    for (let i = 0; i <= steps; i++) {
      const x = i===steps?b.x:a.x+(b.x-a.x)*i/steps, z = i===steps?b.z:a.z+(b.z-a.z)*i/steps;
      const terrain = terrainAt({ x, z });
      if (!terrain) return null;
      const spec = SPECS[terrain], weight = (i === 0 || i === steps) ? .5 : 1;
      foot += weight / spec[0]; wagon += weight / spec[1];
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
    // The open-ground field spans the whole walkable continent, not only the old heartland.
    for (let ix = Math.ceil(BOUNDS.west / spacing); ix <= Math.floor(BOUNDS.east / spacing); ix++) for (let iz = Math.ceil(BOUNDS.north / spacing); iz <= Math.floor(BOUNDS.south / spacing); iz++) {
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
    if (distance(start, target) < .01&&costs(start,target)) return [coordinates(target)];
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
      if (a.x!==path[j].x||a.z!==path[j].z) route.push(coordinates(path[j]));
      a = path[j]; i = j + 1;
    }
    return route.length ? route : [coordinates(target)];
  }
  function groundTarget(point) {
    if (terrainAt(point)) return point;
    if (!within(point) || biomeAt(point.x,point.z) !== '河流') return null;
    const side = Math.sign(point.x - riverX(point.z)) || 1;
    const bank = riverBank(point.z,side), depth = Math.abs(bank - point.x);
    if (depth > Math.min(.32,riverWidth(point.z)*.18)) return null;
    const shore = {x:bank + side*.22,z:point.z};
    return terrainAt(shore) ? shore : null;
  }
  function manualStep(from,dx,dz) {
    const next={x:from.x+dx,z:from.z+dz};
    if (costs(from,next)) return next;
    if (riverPassage(from,next,bridgeCovers)) return null;

    let slide;
    if (inRiver(from.x,from.z)) {
      // A land party over water is on a bridge. Slide along its deck instead of its bank.
      let deck, nearest=Infinity;
      for (const segment of roadBuckets.get(cell(from.x,from.z,4)) || []) {
        const d=roadDistance2(segment,from.x,from.z);
        if (d<nearest) { nearest=d; deck=segment; }
      }
      if (deck && nearest<=ROAD_RADIUS2) {
        const along=(dx*deck.dx+dz*deck.dz)/deck.length2;
        slide={x:from.x+deck.dx*along,z:from.z+deck.dz*along};
      }
    } else {
      slide=alongBank(from,dx,dz);
    }
    if (slide && distance(from,slide)>0 && costs(from,slide)) return slide;
    const alternatives=[{x:next.x,z:from.z},{x:from.x,z:next.z}];
    if (Math.abs(dz)>Math.abs(dx)) alternatives.reverse();
    return alternatives.find(q=>(q.x!==from.x||q.z!==from.z)&&costs(from,q)) || null;
  }
  return { terrainAt, status, plan, onRoad, groundTarget, manualStep, canWalk(a, b) { return costs(a, b) !== null; } };
}

export function moveAlongRoute(navigation, party, seconds, weather) {
  while (seconds > 1e-7 && party.route.length) {
    const target = party.route[0], length = distance(party, target);
    if (!length) { party.route.shift(); continue; }
    const profile = navigation.status(party, weather);
    if (profile.speed <= 0) return false;
    const step = Math.min(length, seconds * profile.speed, .8);
    const dt = step / profile.speed, ratio = step / length;
    const dx = target.x - party.x, dz = target.z - party.z;
    const next=step===length?target:{x:party.x+dx*ratio,z:party.z+dz*ratio};
    if(!navigation.canWalk(party,next))return false;
    party.heading = Math.atan2(dx, dz);
    party.x=next.x;party.z=next.z;
    party.morale = clamp(party.morale + profile.moraleRate * dt, 20, 100);
    seconds -= dt;
    if (step === length) party.route.shift();
  }
  return true;
}
