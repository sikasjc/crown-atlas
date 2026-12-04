// Map-space distances are shared by the illustration, the travel simulation and picking.
import {riverX,riverWidth,inRiver} from './river.js';
export {riverX,riverWidth} from './river.js';
// The chart was extended northward to the Frost Sea, then west over the Marchwall and south across
// the Amber Strait: the first survey ended at x = -150 and z = 118.
export const extent = { west: -270, east: 150, north: -158, south: 232 };

export const ridges = [
  // center x/z, orientation, length, breadth, and prominence
  [-46, -32, -.46, 28, 7, 1.0], [-18, -44, -.24, 19, 7.6, 1.1],
  [37, -43, .48, 20, 7, .93], [0, -68, .14, 46, 9, 1.0],
  [-52, 24, .7, 15, 6, .79], [41, 44, .34, 13, 5.8, .77],
  [75, -63, -.42, 18, 5, .85], [-76, -3, 1.05, 11, 4.5, .55],
  // The Frostfang range and the lesser northern heights beyond the old chart.
  [-52, -103, .2, 22, 7, 1.05], [44, -104, -.28, 19, 6.5, .95], [-4, -127, .06, 11, 4, .68],
  // The Marchwall parts the old Marches from Cangling; Thornpass lies in the gap between its two halves.
  [-105, -74, 1.5, 23, 6.5, 1.0], [-107, -9, 1.62, 19, 6, .95],
  // Cangling's western crags and the high moor, then the Goldspine of the Amber lands.
  [-236, -58, 1.35, 20, 5.5, .9], [-178, 8, .2, 17, 5.5, .8], [-232, 58, 1.2, 15, 5, .75],
  [6, 196, .06, 38, 6, .92], [-118, 150, .9, 14, 5, .78], [62, 148, -.3, 13, 4.5, .7]
];

export const woods = [
  [-43, -8, 14, 9], [-20, 4, 8, 8], [-23, 28, 11, 9], [13, 15, 13, 9],
  [23, -22, 11, 9], [46, -5, 9, 9], [49, 31, 12, 8], [-4, -30, 9, 6],
  [-59, -48, 14, 8], [-49, 53, 22, 13], [12, 62, 14, 11], [64, -38, 12, 9],
  // Northern taiga, and the oak belt of the far south.
  [-22, -90, 17, 9], [18, -86, 13, 8], [62, -88, 11, 9], [-68, -74, 10, 8], [48, 72, 11, 6],
  // Cangling's pinewoods and beech hangers; the cork and olive groves of the south.
  [-160, -98, 20, 9], [-214, -42, 12, 10], [-140, -18, 13, 9], [-232, 12, 11, 10], [-176, 58, 14, 9], [-215, 92, 13, 8],
  [-176, 172, 16, 11], [-52, 142, 14, 7], [36, 196, 15, 7], [76, 190, 9, 8], [-98, 202, 12, 6]
];

// Rolling downs: slower than open grass, but a company holds a slope well.
export const hills = [
  [20, 52, 15, 8], [-14, -108, 16, 7], [58, -70, 10, 7], [-62, -52, 9, 6], [30, 74, 13, 6],
  [-150, -52, 13, 8], [-204, 62, 14, 9], [-170, 108, 15, 8], [-150, 196, 13, 7], [22, 160, 16, 7], [-70, 168, 12, 6]
];
// Tidal flats where the sea is boiled down for salt.
export const flats = [[14, 86, 7.5, 3.6]];
export const lakes = [
  { name:'镜湖', x:52.5, z:4.5, rx:6.8, rz:3.1, turn:.43 },
  { name:'寒镜湖', x:10, z:-106, rx:7.4, rz:3.5, turn:-.2 },
  { name:'鹿饮潭', x:-70, z:-92, rx:3.6, rz:2.3, turn:.5 },
  { name:'鹰影湖', x:-206, z:-6, rx:7.6, rz:3.8, turn:.3 },
  { name:'琥珀湖', x:-4, z:181, rx:6.4, rz:3, turn:-.15 },
  // The lake country of Amber: a chain of waters between the strait and the Goldspine.
  { name:'双月湖', x:-62, z:146, rx:6.2, rz:2.9, turn:.25 },
  { name:'银苇湖', x:-96, z:150, rx:4.6, rz:2.6, turn:-.4 },
  { name:'灯影湖', x:-46, z:205, rx:4.6, rz:2.3, turn:.1 },
  { name:'晓雾湖', x:46, z:182, rx:6, rz:2.8, turn:-.25 },
  { name:'橄榄泊', x:2, z:140, rx:3.8, rz:2.2, turn:.5 },
  { name:'云顶天池', x:-222, z:-58, rx:4.2, rz:2.4, turn:.2 }
].map(l => ({...l, cos:Math.cos(l.turn), sin:Math.sin(l.turn)}));
export const SNOWLINE = -112;
// Broad tablelands a company can cross: the high country of Cangling stands a full storey above the Marches.
export const uplands = [
  { name:'云顶高原', x:-200, z:-50, rx:56, rz:44 },
  { name:'石楠高沼', x:-204, z:54, rx:46, rz:52 }
];
export function uplandAt(x,z) {
  let rise = 0;
  for (const u of uplands) {
    const d = Math.sqrt(((x-u.x)/u.rx)**2+((z-u.z)/u.rz)**2)*(1+.05*Math.sin(x*.21+z*.13)+.04*Math.sin(z*.34-x*.11));
    if (d < 1) rise = Math.max(rise, Math.min(1,(1-d)/.2));
  }
  return rise;
}
// The strip of reed and shingle round a lake.
export const SHORE = 5;

// The pass points along the local x axis. Roads, off-road travel and the cartographer
// sample this same surface, including both rock ledges and the opening between them.
export const plateaus = [
  { name:'苍石高原', x:-57, z:-1, rx:15, rz:10.5, rise:6.1, turn:-.24, pass:1 },
  { name:'赤砾台地', x:33, z:3, rx:11.3, rz:7.6, rise:4.6, turn:.19, pass:-1 }
].map(p => ({...p, cos:Math.cos(p.turn), sin:Math.sin(p.turn)}));

export const REEFS = [
  { name:'白鸥屿', x:92, z:-32, rx:3.4, rz:2.4, kind:'island' },
  { name:'三齿礁', x:82.4, z:-34.5, rx:2.5, rz:1.6, kind:'reef' },
  { name:'盐牙浅滩', x:68.5, z:-14.5, rx:2.7, rz:1.7, kind:'reef' },
  { name:'钟形礁', x:87.4, z:-5.5, rx:2.3, rz:1.4, kind:'reef' },
  { name:'牧潮岛', x:84.5, z:22.5, rx:3.8, rz:2.5, kind:'island' },
  { name:'碎银礁', x:91.2, z:27.5, rx:1.9, rz:1.4, kind:'reef' },
  { name:'南岬暗礁', x:84, z:47, rx:2.6, rz:1.6, kind:'reef' }
];
const islands = REEFS.filter(r => r.kind === 'island');
const smooth = (lo,hi,x) => {
  const t=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));
  return t*t*(3-2*t);
};

export function plateauAt(x,z) {
  for (const p of plateaus) {
    const dx=x-p.x,dz=z-p.z;
    if (Math.abs(dx)>p.rx*1.3 || Math.abs(dz)>p.rz*1.45) continue;
    const u=(dx*p.cos+dz*p.sin)/p.rx, v=(dz*p.cos-dx*p.sin)/p.rz;
    const radius=Math.sqrt(u*u+v*v);
    const r=radius*(1+.055*Math.sin(u*5+v*3)+.045*Math.sin(v*8-u*2));
    if(r>=1.14) continue;
    const pass=smooth(.68,.95,p.pass*u/Math.max(.001,radius));
    const ledges=.18*smooth(1.12,.92,r)+.46*smooth(.92,.80,r)+.36*smooth(.78,.66,r);
    const level=ledges*(1-pass)+smooth(1.14,.36,r)*pass;
    const rock=(1-pass)*smooth(.955,.88,r)*smooth(.64,.705,r);
    return {level, elevation:p.rise*level, rock, cliff:r>=.68&&r<=.909&&pass<.53};
  }
  return null;
}

function coastRipple(z) {
  return 1.25*Math.sin(z*.51) + .72*Math.cos(z*.89) + .32*Math.sin(z*1.95);
}

function islandDepth(r,x,z) {
  const u=(x-r.x)/r.rx,v=(z-r.z)/r.rz;
  return (1-Math.sqrt(u*u+v*v)*(1+.09*Math.sin(u*5+v*3)))*Math.min(r.rx,r.rz);
}

export function coastDepth(x,z) {
  const west = -89 + 55/(1+Math.exp(-(z-24)*.077)) + 5*Math.sin(z*.106) + coastRipple(z) + 10*Math.exp(-((z-55)**2)/31);
  const east = 78 - 17*Math.exp(-((z+18)**2)/175) - 18*Math.exp(-((z-17)**2)/142)
    + 6*Math.sin(z*.09) - coastRipple(z+.9)
    + 6*smooth(5,0,Math.abs(z+30)) - 4*smooth(5,0,Math.abs(z+37))
    + 5*smooth(5,0,Math.abs(z-30));
  const south = 87 - 24*Math.exp(-((x+22)**2)/360) + 4*Math.sin(x*.13) + coastRipple(x)*.7;
  // Two tidal arms leave a narrow, walkable strip between the marsh and the western headland.
  const inlet = Math.max(49-z, Math.abs(x+19+3*Math.sin((z-50)*.16))-3.3-.13*Math.max(0,z-53));
  // The northern cape: two fjords bite into a shore that falls back toward both corners.
  const north = z + 141 - .0042*x*x + 3.5*Math.sin(x*.085) + coastRipple(x*1.07)*.8
    - 13*Math.exp(-((x-27)**2)/26) - 9*Math.exp(-((x+31)**2)/20);
  let shore=Math.min(x-west, east-x, south-z, inlet, north);
  // Cangling lies west of the Marchwall and runs south down the far side of the West Wind Sea;
  // the Amber lands close that sea from the south, leaving a strait open to the east.
  const far = -256 + 4*Math.sin(z*.07) + coastRipple(z*.8) + 7*Math.exp(-((z-20)**2)/300);
  const gulf = -80 - 50*smooth(6,30,z) + 5*Math.sin(z*.085) - coastRipple(z+2.3);
  const cap = z + 108 - .0016*(x+170)**2 + 3*Math.sin(x*.09) + coastRipple(x*.9)*.8;
  const foot = 214 + 3*Math.sin(x*.06) + coastRipple(x*.75)*.8 - 8*Math.exp(-((x+60)**2)/500);
  const western = Math.min(x-far, gulf-x, cap, foot-z);
  const strait = 124 + 5*Math.sin(x*.05) + coastRipple(x*.8)*.9 - 9*Math.exp(-((x-34)**2)/420);
  const dawn = 94 - .012*(z-170)**2 + coastRipple(z*.9)*.9;
  const southern = Math.min(z-strait, foot-z, dawn-x, x+150);
  shore=Math.max(shore, western, southern);
  // Keep near-shore soundings around the islands continuous out into deep water.
  for(const island of islands) {
    if(Math.abs(x-island.x)<island.rx+22 && Math.abs(z-island.z)<island.rz+22)
      shore=Math.max(shore,islandDepth(island,x,z));
  }
  return shore;
}

export function isNavigableSea(x,z) {
  if (!Number.isFinite(x) || !Number.isFinite(z) || coastDepth(x,z)>-.85) return false;
  return !REEFS.some(r => ((x-r.x)/(r.rx+.85))**2 + ((z-r.z)/(r.rz+.85))**2 <= 1);
}

export function lakeDepth(x,z) {
  let depth = 99;
  for (const l of lakes) {
    const dx = x-l.x, dz = z-l.z;
    if (Math.abs(dx)>l.rx*2.6 || Math.abs(dz)>l.rx*2.6) continue;
    const a = dx*l.cos+dz*l.sin, b = -dx*l.sin+dz*l.cos;
    depth = Math.min(depth, (Math.sqrt((a/l.rx)**2+(b/l.rz)**2) - 1)*3 + .50*Math.sin(x*.85+z*.57)+.23*Math.cos(z*1.55));
  }
  return depth;
}
const inside = (list,x,z,grow=1) => list.some(([cx,cz,rx,rz]) => ((x-cx)/(rx*grow))**2+((z-cz)/(rz*grow))**2 < 1);
export function hillAt(x,z) {
  let rise = 0;
  for (const [cx,cz,rx,rz] of hills) rise = Math.max(rise, 1-((x-cx)/rx)**2-((z-cz)/rz)**2);
  return rise;
}
export const flatAt = (x,z) => inside(flats,x,z);
// Snow lies all year on the cape north of the Frostfangs.
export const snowAt = (x,z) => Math.max(0,Math.min(1,(SNOWLINE + 4*Math.sin(x*.11) - z)/9));

export function ridgeAt(x,z) {
  let strongest = 0;
  for (const [cx,cz,angle,rx,rz,strength] of ridges) {
    const dx=x-cx, dz=z-cz, c=Math.cos(angle), s=Math.sin(angle);
    const u=(dx*c+dz*s)/rx, v=(-dx*s+dz*c)/rz;
    strongest = Math.max(strongest, Math.max(0,1-u*u-v*v)*strength);
  }
  return strongest;
}

export function forestAt(x,z) {
  let cover = 0;
  for (const [cx,cz,rx,rz] of woods) {
    cover = Math.max(cover, 1-((x-cx)/rx)**2-((z-cz)/rz)**2);
  }
  return Math.max(0,cover + .12*Math.sin(x*.84)*Math.sin(z*.53));
}

export function biomeAt(x,z) {
  if (coastDepth(x,z) < 0) return '海域';
  if (lakeDepth(x,z) < 0) return '湖泊';
  if (inRiver(x,z)) return '河流';
  const p=plateauAt(x,z),ridge=ridgeAt(x,z);
  if (p?.cliff || ridge>.57) return '山脉';
  if (p && p.level>.84) return '高原';
  if (ridge>.14 || p && p.level>.14) return '山地';
  if (forestAt(x,z) > .25) return '森林';
  if (uplandAt(x,z) > .5) return '高原';
  if (((x+212)/8)**2+((z+84)/5)**2<1 || ((x-52)/8)**2+((z-136)/4)**2<1) return '沼泽';
  if (((x+26)/9)**2 + ((z-49)/8)**2 < 1 || ((x-54)/6)**2+((z-12)/5)**2<1 || ((x-22)/7)**2+((z+113)/4)**2<1) return '沼泽';
  if (flatAt(x,z)) return '盐滩';
  if (snowAt(x,z) > .5) return '雪原';
  if (lakeDepth(x,z) < SHORE) return '湖畔';
  if (hillAt(x,z) > .12) return '丘陵';
  if (z > 50 && z < 62 && x > -36 && x < -16) return '地峡';
  if (z > -49 && z < -27 && Math.abs(x-riverX(z)) < 3.9) return '峡谷';
  return '草原';
}

export function heightAt(x,z) {
  const land = Math.max(0, Math.min(1, coastDepth(x,z)/3, lakeDepth(x,z)/1.7));
  const bank = z > -58 ? Math.max(0,Math.min(1,(Math.abs(x-riverX(z))-.35*riverWidth(z))/2.1)) : 1;
  const rim = canyonRim(x,z);
  return land * (.13 + bank*(.28 + .10*Math.sin(x*.15+z*.12) + .12*Math.cos(z*.22) + 1.55*ridgeAt(x,z) + .62*hillAt(x,z)) + rim*2.15 + (plateauAt(x,z)?.elevation || 0) + 1.5*uplandAt(x,z));
}

export function canyonRim(x,z) {
  if(z < -52 || z > -25) return 0;
  const edge=Math.abs(x-riverX(z))-1.05, ends=Math.min(1,(z+52)/5,(-25-z)/6);
  return ends * Math.max(0,Math.min(1,edge/.78)) * Math.exp(-Math.max(0,edge-.78)/2.65);
}

export function roadPoint(a,b,t) {
  if (a.x>b.x || (a.x===b.x && a.z>b.z)) return roadPoint(b,a,1-t);
  const dx=b.x-a.x, dz=b.z-a.z, length=Math.hypot(dx,dz);
  if (!length) return {x:a.x,z:a.z};
  const phase=(a.x+b.x+a.z+b.z)*.137;
  const bend = Math.sin(Math.PI*t) * (Math.sin(phase+4*t)*3.82 + Math.sin(phase+10*t)*1.95) * Math.min(1,length/24);
  return {x:a.x+dx*t-dz/length*bend,z:a.z+dz*t+dx/length*bend};
}
