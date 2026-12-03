import assert from 'node:assert/strict';
import {createGame,ROADS,SITES} from '../dist/simulation.js';
import {createNavigation,distance} from '../dist/march.js';
import {riverBank,riverX} from '../dist/river.js';

const nav=createNavigation(SITES,ROADS);
const shore=(z,side,clearance=0)=>({x:riverBank(z,side)+side*clearance,z});
function arrive(game,target,dt) {
  const p=game.state.player;
  let bridge=false;
  for (let i=0; p.route.length && i<2400; i++) {
    const from={x:p.x,z:p.z};
    game.tick(dt);
    const terrain=game.marchStatus();
    assert.ok(terrain.passable,'队伍每一帧都应停在可通行地形');
    if (terrain.biome==='河流') {
      assert.equal(terrain.terrain,'驿道','陆军只能从桥上涉过河面');
      bridge=true;
    }
    assert.ok(distance(p,from)>0 || !p.route.length,'行军中途应能继续前进');
  }
  assert.deepEqual([p.x,p.z],[target.x,target.z]);
  assert.equal(p.waypoint,null);
  return bridge;
}
function travel(game,target,dt) {
  assert.ok(game.travelTo(target.x,target.z).ok);
  return arrive(game,target,dt);
}

// Both endpoints of this bridge approach are dry. Its former shortcut briefly left the deck.
const approach={x:-11.959296852497587,z:-16.559800676037643};
const bend={x:-14.539269426220772,z:-15.626480647362769};
assert.ok(nav.terrainAt(approach) && nav.terrainAt(bend));
assert.ok(!nav.canWalk(approach,bend) && !nav.canWalk(bend,approach));
for (const [dt,speed] of [[1/60,1],[.12,2],[.5,3]]) {
  const game=createGame();
  game.state.speed=speed;
  travel(game,bend,dt);
  assert.ok(game.move(-1,0,.1),'抵达河弯后可以手动离开');
}

for (const side of [-1,1]) {
  const game=createGame(),p=game.state.player;
  const bank=shore(18,side);
  travel(game,bank,1/30);
  for (let i=0;i<10;i++) {
    assert.ok(game.move(-side,1,.08),'斜向水面的按键应使队伍沿岸行走');
    assert.ok(nav.terrainAt(p) && side*(p.x-riverX(p.z))>0);
  }
  assert.ok(p.z>bank.z+1,'持续按键应能绕过河岸转弯处');
  assert.ok(game.move(side,0,.1),'队伍应能随时转身走回陆地');

  const shallows=shore(18,-side,-.12);
  assert.ok(game.travelTo(shallows.x,shallows.z).snapped);
  const goal={...p.waypoint};
  assert.ok(nav.terrainAt(goal) && -side*(goal.x-riverX(goal.z))>0);
  assert.ok(distance(shallows,goal)<.5,'只调整到点击处附近的同侧河岸');
  assert.equal(game.travelTo(riverX(18),18).ok,false);
  assert.deepEqual(p.waypoint,goal,'点击河心不能取消当前行程');
  assert.ok(arrive(game,goal,1/40),'跨岸行军应通过一座桥');
}

// The centre of a bridge remains a valid exact destination for a stop and a restart.
const bridge={x:riverX(-36.5),z:-36.5},game=createGame();
assert.equal(nav.terrainAt(bridge),'驿道');
travel(game,bridge,.08);
travel(game,shore(-36.5,-1,.7),.08);
console.log('新战役经过原先卡住的河弯、两岸贴边移动、浅水选点、绕桥过河、停在桥上再出发均通过。');
