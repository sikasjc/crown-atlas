import assert from 'node:assert/strict';
import { biomeAt, coastDepth, heightAt, isNavigableSea, plateaus, REEFS } from '../dist/terrain-geography.js';
import { createNavigation } from '../dist/march.js';
import { PORTS } from '../dist/maritime.js';
import { ROADS, SITES } from '../dist/simulation.js';

const land=createNavigation(SITES,ROADS);
for(const p of plateaus) {
  const point=(u,v)=>({x:p.x+u*p.rx*p.cos-v*p.rz*p.sin,z:p.z+u*p.rx*p.sin+v*p.rz*p.cos});
  const top=point(0,0),looseSlope=point(1.2*p.pass,0),cliffBase=point(0,1.22);
  assert.equal(biomeAt(top.x,top.z),'高原');
  assert.ok(heightAt(top.x,top.z)-heightAt(cliffBase.x,cliffBase.z)>3.5);
  for(const [u,v] of [[.2,.12],[-.22,.13],[-.17,-.19],[.18,-.16]]) {
    const ledge=point(u,v);
    assert.ok(Math.abs(heightAt(ledge.x,ledge.z)-heightAt(top.x,top.z))<.42,p.name+'的台顶应保持平坦');
  }
  assert.ok(land.canWalk(looseSlope,top),p.name+'应能由山口直接登顶');
  assert.ok(!land.canWalk(cliffBase,top),p.name+'的陡崖必须阻止直行');
  const detour=land.plan(cliffBase,top);
  assert.ok(detour.length>1,p.name+'应存在绕到山口的路线');
  detour.reduce((last,next)=>{assert.ok(land.canWalk(last,next));return next;},cliffBase);
  const rider=land.status({...top,morale:100,troops:100},'晴天');
  const wagon=land.status({...top,job:'trader',morale:100,strength:100},'晴天');
  assert.ok(rider.speedFactor<1 && wagon.speedFactor<rider.speedFactor);
  assert.ok(rider.power>rider.troops,'高地应提供战力优势');
}

for(const bank of REEFS) {
  assert.ok(!isNavigableSea(bank.x,bank.z),bank.name+'应阻止舰队驶入');
  if(bank.kind==='island') assert.ok(coastDepth(bank.x,bank.z)>0 && heightAt(bank.x,bank.z)>0);
  else assert.equal(biomeAt(bank.x,bank.z),'海域');
}
for(const {x,z,berth} of PORTS) {
  assert.ok(land.terrainAt({x,z}) && !isNavigableSea(x,z));
  assert.ok(isNavigableSea(berth.x,berth.z) && !land.terrainAt(berth));
  assert.ok(!land.canWalk({x,z},berth),'陆军不得从码头步行进入近海');
  // Every harbour opens onto water that leads away from its own shore, whichever way that shore faces.
  const ux=(berth.x-x)/Math.hypot(berth.x-x,berth.z-z),uz=(berth.z-z)/Math.hypot(berth.x-x,berth.z-z);
  for(let t=0;t<16;t+=.2) assert.ok(isNavigableSea(berth.x+ux*t,berth.z+uz*t),'各港应保持通向深水的出口');
}
for(let z=-60;z<=60;z+=.2) assert.ok(isNavigableSea(99,z),'东侧外海航线必须南北贯通');
console.log('两处高原的平顶、山口、崖壁绕行与行军战力，以及八港出海、东海礁群和外海航线均通过。');
