import assert from 'node:assert/strict';
import { applyFactionColors, defaultHouseColors, factionThemes, factionColors, themePalettes } from '../dist/faction-themes.js';

const owners=Object.keys(defaultHouseColors);
const marks=owners.map(house=>factionThemes[house].mark);
assert.equal(new Set(marks).size,owners.length);
assert.equal(new Set(Object.values(factionColors)).size,owners.length);
const custom=applyFactionColors({'灰杉家族':'plum','瓦伦家族':'charcoal'});
assert.equal(custom['灰杉家族'],'plum');
assert.equal(factionColors['瓦伦家族'],themePalettes.charcoal.primary);
assert.deepEqual(owners.map(house=>factionThemes[house].mark),marks);
assert.deepEqual(applyFactionColors(JSON.parse(JSON.stringify(custom))),custom);
assert.deepEqual(applyFactionColors({'灰杉家族':'crimson'}),defaultHouseColors);
assert.deepEqual(applyFactionColors({'瓦伦家族':'missing'}),defaultHouseColors);
assert.deepEqual(applyFactionColors(null),defaultHouseColors);
console.log('四家独立配色与纹章、换色与存档恢复、冲突和无效配色恢复通过。');
