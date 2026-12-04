import assert from 'node:assert/strict';
import { createGame, SITES, ROADS } from '../dist/simulation.js';
import { PORTS } from '../dist/maritime.js';
import { LANDMARKS } from '../dist/landmarks.js';
import { OUTPOST_SLOTS } from '../dist/outposts.js';
import { worldMap, mapLegend, GROUND, SITE_KINDS } from '../dist/world-map.js';
import { harborContent } from '../dist/harbor-ui.js';

// The world map draws the ground, every holding, outpost and landmark, the roads, and each flotilla at sea.
const g=createGame(),svg=worldMap(g);
assert.match(svg,/^<svg class="world-map"/);
assert.equal((svg.match(/class="map-site/g)||[]).length,SITES.length);
for(const site of SITES)assert.ok(svg.includes('data-command="site:'+site.id+'"'),site.name);
assert.equal((svg.match(/<line /g)||[]).length,ROADS.length+PORTS.length);
for(const mark of Object.values(LANDMARKS))assert.ok(svg.includes(mark.veil+'（未探明）'),mark.veil);
for(const slot of Object.values(OUTPOST_SLOTS))assert.ok(svg.includes(slot.name),slot.name);
for(const f of g.state.sea.fleets)assert.ok(svg.includes('<title>'+f.name+'</title>'),f.name);
for(const label of ['东 境 海','西 风 海','琥 珀 海 峡','北 海','苍 岭 王 国','琥 珀 王 国'])assert.ok(svg.includes(label),label);
for(const [k] of GROUND.filter(([k])=>!['salt','shore'].includes(k)))assert.ok(svg.includes('fill="'+GROUND.find(x=>x[0]===k)[2]+'"'),k);
// A found landmark loses its veil; a static map draws no clickable holdings.
const [first,mark]=Object.entries(LANDMARKS)[0];g.state.landmarks={[first]:{found:1,done:null}};
assert.ok(worldMap(g).includes('<title>'+mark.name+'</title>'));
assert.ok(!worldMap(g,{interactive:false}).includes('data-command'));
const legend=mapLegend();
for(const [,name] of SITE_KINDS)assert.ok(legend.includes(name));
// The harbour ledger opens on the map, followed by a button for every port.
const page=harborContent({state:g.state,sea:g.sea},'chart');
assert.ok(page.includes('class="world-map"')&&page.includes('class="map-legend"'));
assert.equal((page.match(/data-command="seaGo:/g)||[]).length,PORTS.length);
console.log('诸国舆图的地形、道路、领地、据点、地标、船队与港口按钮均通过。');
