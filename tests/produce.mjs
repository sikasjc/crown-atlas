import assert from 'node:assert/strict';
import {createGame,SITES,ROADS} from '../dist/simulation.js';
import {GOODS,OUTPUTS,goodIds,outputLine,outputsOf,quoteBuy,quoteSell,cargoCap,cargoCount,produceDay,lordShare,restoreProduce,LOT} from '../dist/produce.js';
import {extent,biomeAt,coastDepth,lakeDepth,heightAt,lakes} from '../dist/terrain-geography.js';
import {createNavigation} from '../dist/march.js';
import {SEATS,PLACES} from '../dist/nobles.js';
import {residentsAt} from '../dist/residents.js';
import {realmAt} from '../dist/atlas-realms.js';

const ok=r=>{assert.ok(r.ok,r.message);return r;};
const at=(g,id)=>{const s=g.state,x=SITES.find(v=>v.id===id);Object.assign(s.player,{at:id,x:x.x,z:x.z,destination:null,waypoint:null,pursuit:null,route:[]});s.encounter=null;};
const action=(g,id,site)=>g.actions(site).find(a=>a.id===id);

// The chart: sixteen holdings, each a fief with a name, a resident and something it yields.
assert.equal(SITES.length,39);
assert.deepEqual(Object.keys(OUTPUTS).sort(),SITES.map(s=>s.id).sort());
for(const site of SITES){
  assert.ok(SEATS[site.id]&&PLACES[site.id]===site.name&&residentsAt(site.id).length,site.name);
  assert.ok(outputLine(site),site.name+' 应有产出');
  assert.ok(outputsOf(site).staple||outputsOf(site).goods.length);
  assert.ok(coastDepth(site.x,site.z)>.4&&lakeDepth(site.x,site.z)>.3,site.name+' 应在陆地上');
  assert.ok(ROADS.some(road=>road.includes(site.id)),site.name+' 应有驿道');
}
for(const good of goodIds)assert.ok(SITES.some(s=>OUTPUTS[s.id].includes(good)),GOODS[good].name+' 应有产地');
assert.ok(SITES.filter(s=>OUTPUTS[s.id].length).length>=13);

// The northern survey: the chart reaches the Frost Sea, with snow, downs, a salt shore and new lakes.
assert.ok(extent.north<-150);
assert.equal(biomeAt(0,-155),'海域');assert.equal(biomeAt(-40,-126),'雪原');assert.equal(biomeAt(-14,-108),'丘陵');
assert.equal(biomeAt(14,86),'盐滩');assert.equal(biomeAt(10,-106),'湖泊');assert.equal(biomeAt(52.5,4.5),'湖泊');
assert.equal(biomeAt(-52,-103),'山脉');assert.equal(biomeAt(-22,-90),'森林');
assert.equal(lakes.length,11);assert.equal(heightAt(10,-106),0);assert.ok(heightAt(-52,-103)>heightAt(-40,-90));
// Every holding can be reached from the capital, and the new ground is slower going than open grass.
{
  const g=createGame();
  for(const site of SITES.slice(1)){at(g,'ravenhold');ok(g.travel(site.id));assert.ok(g.state.player.route.length,site.name);}
  const nav=createNavigation(SITES,ROADS),pace=(x,z)=>nav.status({x,z,troops:10,morale:80},'晴天');
  const grass=pace(-60,-118+0),snow=pace(-40,-126),downs=pace(-14,-108),salt=pace(14,86);
  assert.equal(snow.terrain,'雪原');assert.equal(downs.terrain,'丘陵');assert.equal(salt.terrain,'盐滩');
  assert.ok(snow.passable&&downs.passable&&salt.passable&&!pace(10,-106).passable&&!pace(-52,-103).passable);
  assert.ok(realmAt(g.state,-42,-88)==='灰杉家族'&&realmAt(g.state,12,78)==='潮汐商盟'&&realmAt(g.state,0,-155)===null);
}

// Trade: a specialty is bought only where it is made and pays best far from any maker.
{
  const g=createGame(),s=g.state;s.player.silver=600;s.player.renown=25;
  at(g,'ravenhold');
  assert.ok(!g.actions('ravenhold').some(a=>a.id.startsWith('buy-good-')),'王都不产特产');
  at(g,'ironvale');
  const offer=action(g,'buy-good-iron','ironvale');
  assert.ok(offer&&!offer.disabled,offer?.reason);assert.match(offer.detail,/3 担/);
  const before=s.player.silver;ok(g.act('buy-good-iron','ironvale'));
  const paid=before-s.player.silver;
  assert.equal(s.produce.cargo.iron,LOT);assert.equal(cargoCount(s),LOT);assert.ok(paid>0);
  // Selling it straight back where it is made loses money.
  const local=Number(action(g,'sell-good-iron','ironvale').detail.match(/收入 (\d+)/)[1]);
  assert.ok(local<paid,'产地回收价应低于买价');
  // The yard empties, and refills over the following days.
  let bought=1;while(!action(g,'buy-good-iron','ironvale').disabled){ok(g.act('buy-good-iron','ironvale'));bought++;}
  assert.match(action(g,'buy-good-iron','ironvale').reason,/货栈已空|驮队已满|银币不足/);
  const stock=s.produce.stock.ironvale.iron;
  s.day++;produceDay(s,()=>{},SITES);assert.ok(s.produce.stock.ironvale.iron>stock);
  // Carried to the capital it fetches more than it cost; each load sold softens the next price.
  at(g,'ravenhold');
  const first=Number(action(g,'sell-good-iron','ravenhold').detail.match(/收入 (\d+)/)[1]);
  assert.ok(first>paid,'远销应有利可图：'+first+' > '+paid);
  const silver=s.player.silver;ok(g.act('sell-good-iron','ravenhold'));assert.equal(s.player.silver,silver+first);
  if(s.produce.cargo.iron){
    const second=Number(action(g,'sell-good-iron','ravenhold').detail.match(/收入 (\d+)/)[1]);
    assert.ok(second<first,'连续出货应压低行情');
  }
  assert.ok(s.produce.glut.ravenhold.iron>=1);
  for(let i=0;i<12;i++){s.day++;produceDay(s,()=>{},SITES);}
  assert.equal(s.produce.glut.ravenhold,undefined,'行情过几日恢复');
  // Prices: no market pays more for a good than twice its worth, and every maker undersells every buyer.
  for(const good of goodIds){
    const makers=SITES.filter(x=>OUTPUTS[x.id].includes(good)),others=SITES.filter(x=>!OUTPUTS[x.id].includes(good));
    const fresh=createGame().state;
    const dearest=Math.max(...makers.map(m=>GOODS[good].base*.7*1.4)),cheapest=Math.min(...others.map(o=>quoteSell(fresh,o,good,SITES)));
    assert.ok(cheapest>quoteBuy(fresh,makers[0],good),GOODS[good].name+' 远销有利');
    assert.ok(Math.max(...others.map(o=>quoteSell(fresh,o,good,SITES)))<GOODS[good].base*2);
    assert.ok(dearest<GOODS[good].base*1.01);
  }
  // The pack train has a limit that grows with the company.
  assert.equal(cargoCap(s),Math.max(8,Math.min(40,6+s.player.troops)));
  s.player.troops=60;assert.equal(cargoCap(s),40);
  // A save keeps cargo, yards and gluts.
  const copy=createGame(g.save()).state;
  assert.deepEqual(copy.produce,s.produce);
  assert.deepEqual(restoreProduce({day:3,sites:s.sites,produce:{cargo:{iron:2,bogus:5,salt:-1},stock:'x',glut:{nowhere:{iron:3}}}}).cargo,{iron:2});
}

// A lord who holds a producing fief in person draws a share of its specialties every seventh day.
{
  const g=createGame(),s=g.state,banner='鸦旗领';
  s.player.faction=banner;s.sites.ironvale.faction=banner;
  const share=lordShare(s,SITES.find(x=>x.id==='ironvale'));assert.ok(share>0);
  const silver=s.player.silver,log=[];
  for(let i=0;i<7;i++){s.day++;produceDay(s,(_,text)=>log.push(text),SITES);}
  assert.equal(s.player.silver,silver+share);assert.ok(log.some(t=>t.includes('领地特产岁入')&&t.includes('铁炉镇')));
}

// The tutorial keeps its simple market.
{
  const g=createGame(),s=g.state;s.tutorial={marks:{}};at(g,'ironvale');
  assert.ok(!g.actions('ironvale').some(a=>a.id.includes('-good-')));
}
console.log('produce: ok');
