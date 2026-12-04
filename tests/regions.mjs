import assert from 'node:assert/strict';
import {createGame,SITES,ROADS} from '../dist/simulation.js';
import {REGIONS,FACTION_REGION,regionOf,regionView,homeGround,REGIONAL_BATCH,REGIONAL_PRICE,ENEMY_HOME} from '../dist/regions.js';
import {TROOP_TREE,HOME_GROUND,atHome,homeMen,groundPace,troopStrength,enlistTroops,promotionQuote} from '../dist/troop-tree.js';
import {recruitRegional,regionalDetail} from '../dist/army.js';
import {biomeAt,uplandAt,uplands,lakes,lakeDepth,roadPoint} from '../dist/terrain-geography.js';
import {createNavigation} from '../dist/march.js';
import {createSkirmish} from '../dist/battle-rules.js';
import {OUTPOST_SLOTS} from '../dist/outposts.js';
import {LANDMARKS} from '../dist/landmarks.js';
import {LORE} from '../dist/lore.js';
import {militaryContent} from '../dist/military.js';

const WEST='苍岭王国',SOUTH='琥珀王国',NORTH='灰杉家族',CROWN='瓦伦家族';
const site=id=>SITES.find(x=>x.id===id);
const at=(g,id)=>{const s=g.state,x=site(id);Object.assign(s.player,{at:id,x:x.x,z:x.z,destination:null,waypoint:null,pursuit:null,route:[]});s.encounter=null;};

// Each country has its own ground: a tableland in the west, a chain of lakes in the south, snow in the north, open grass in the vale.
{
  assert.equal(uplands.length,2);
  assert.equal(biomeAt(site('eyrie').x,site('eyrie').z),'高原');assert.equal(biomeAt(site('highmoor').x,site('highmoor').z),'高原');
  assert.ok(uplandAt(-200,-52)===1&&uplandAt(0,0)===0);
  let high=0,all=0;
  for(let x=-250;x<=-140;x+=4)for(let z=-100;z<=100;z+=4){const b=biomeAt(x,z);if(b==='海域')continue;all++;if(['高原','山地','山脉'].includes(b))high++;}
  assert.ok(high/all>.4,'苍岭近半是高地：'+(high/all).toFixed(2));
  const southern=lakes.filter(l=>l.z>120&&l.x>-150);
  assert.ok(southern.length>=6,'琥珀王国至少六个湖');
  for(const l of lakes){assert.equal(biomeAt(l.x,l.z),'湖泊',l.name);}
  // A strip of shore rings every southern lake.
  assert.equal(biomeAt(-62,151.6),'湖畔');assert.equal(biomeAt(site('twinmoon').x,site('twinmoon').z),'湖畔');assert.equal(biomeAt(site('ravenhold').x,site('ravenhold').z)==='湖畔',false);
  assert.equal(biomeAt(-40,-126),'雪原');assert.equal(biomeAt(8,8)==='草原'||biomeAt(8,8)==='森林',true);
  const nav=createNavigation(SITES,ROADS),shore=nav.status({x:-62,z:151.6,troops:10,morale:80},'晴天');
  assert.equal(shore.terrain,'湖畔');assert.ok(shore.passable&&shore.speedFactor<nav.status({x:-150,z:60,troops:10,morale:80},'晴天').speedFactor);
}

// The new lands are no longer empty: nine holdings to each new crown, with outposts to raise and landmarks to find.
{
  assert.equal(SITES.length,39);
  for(const f of [WEST,SOUTH])assert.equal(SITES.filter(x=>x.faction===f).length,11);
  const by=Object.fromEntries(SITES.map(x=>[x.id,x]));
  for(const id of ['pinehold','manefold','stonecrown','reedmere','twinmoon','mistmere','whitesail','staghaven','goldsail','pearlhaven','pinehaven']){
    assert.ok(ROADS.some(r=>r.includes(id)),id+' 有路可通');
    assert.ok(!['海域','湖泊','山脉'].includes(biomeAt(by[id].x,by[id].z)),id);
  }
  for(const [a,b] of ROADS.filter(([a,b])=>SITES.findIndex(x=>x.id===a)>=16||SITES.findIndex(x=>x.id===b)>=16))
    for(let t=0;t<=1;t+=.01){const p=roadPoint(by[a],by[b],t);assert.ok(!['海域','湖泊'].includes(biomeAt(p.x,p.z)),a+'–'+b+' 不应涉水');}
  const west=x=>x<-110,south=z=>z>120;
  assert.ok(Object.values(OUTPOST_SLOTS).filter(o=>west(o.x)||south(o.z)).length>=6);
  assert.ok(Object.values(LANDMARKS).filter(o=>west(o.x)||south(o.z)).length>=6);
  for(const m of Object.values(LANDMARKS))assert.ok(LORE[m.lore],m.name+' 的见闻条目');
  assert.equal(Math.abs(lakeDepth(site('twinmoon').x,site('twinmoon').z))<8,true,'双月镇傍湖');
}

// Every country breeds its own soldiers, with a veteran rank above them and a kind of ground they call home.
{
  assert.deepEqual(Object.keys(REGIONS).sort(),['abbey','coast','highland','lakes','north','vale']);
  assert.equal(REGIONS.highland.style,'高原之国');assert.equal(REGIONS.lakes.style,'湖泊之国');assert.equal(REGIONS.vale.style,'平原之国');assert.equal(REGIONS.north.style,'北地之国');
  const seen=new Set();
  for(const [key,r] of Object.entries(REGIONS)){
    const unit=TROOP_TREE[r.troop],elite=TROOP_TREE[unit.next[0]];
    assert.equal(unit.tier,2);assert.equal(unit.region,key);assert.ok(unit.terrain.length);assert.ok(!seen.has(unit.name));seen.add(unit.name);
    assert.equal(elite.tier,3);assert.equal(elite.region,key);assert.deepEqual(elite.terrain,unit.terrain);
    assert.ok(troopStrength([{id:unit.next[0],count:1}])>troopStrength([{id:r.troop,count:1}]));
  }
  for(const s of SITES)assert.ok(regionOf(s.id),s.name+' 属于一方风土');
  assert.equal(regionOf('eyrie'),'highland');assert.equal(regionOf('twinmoon'),'lakes');assert.equal(regionOf('ravenhold'),'vale');assert.equal(regionOf('frostwatch'),'north');assert.equal(regionOf('icebay'),'north');
  assert.equal(FACTION_REGION[WEST],'highland');
  assert.ok(atHome('halberdier','高原')&&atHome('skyguard','山地')&&!atHome('halberdier','草原')&&!atHome('swordsman','草原'));
  assert.ok(atHome('javelin','湖畔')&&atHome('axeman','雪原')&&atHome('outrider','草原')&&atHome('marine','沼泽')&&atHome('acolyte','丘陵'));
}

// Regional soldiers are raised only in their own country, by the realm that holds the place.
{
  const g=createGame(),s=g.state,p=s.player;
  p.silver=500;p.renown=40;
  at(g,'eyrie');
  assert.match(regionalDetail(s),/尚未加入势力/);assert.equal(recruitRegional(s).ok,false);
  p.faction=WEST;
  assert.equal(regionalDetail(s),'');
  const men=p.troops,guard=s.sites.eyrie.garrison;
  const r=recruitRegional(s);
  assert.ok(r.ok,r.message);assert.match(r.message,/高原长戟手/);
  assert.equal(p.troops,men+REGIONAL_BATCH);assert.equal(p.silver,500-REGIONAL_PRICE);assert.equal(s.sites.eyrie.garrison,guard-REGIONAL_BATCH);
  assert.equal(p.troopBands.find(b=>b.id==='halberdier').count,REGIONAL_BATCH);assert.equal(p.roster.spear>=REGIONAL_BATCH,true);
  // A conquered holding keeps its customs: Twin Moon under the western crown still raises lake javelins.
  s.sites.twinmoon.faction=WEST;at(g,'twinmoon');
  assert.match(recruitRegional(s).message,/湖泽标枪手/);
  assert.match(militaryContent(g,'army'),/muster:regional/);assert.match(militaryContent(g,'army'),/琥珀湖区特色/);
  assert.match(militaryContent(g,'training-halberdier'),/苍岭高原特色兵种/);
  assert.equal(promotionQuote(s,'halberdier','skyguard').xpNeeded,TROOP_TREE.halberdier.xpNeeded);
  // The regional bands survive a save.
  const again=createGame(JSON.parse(g.save())).state;
  assert.equal(again.player.troopBands.find(b=>b.id==='javelin').count,REGIONAL_BATCH);
}

// On home ground they are worth more in the reckoning, tougher on the field and quicker on the march.
{
  const g=createGame(),s=g.state,p=s.player;
  enlistTroops(s,'halberdier',10);
  assert.equal(homeMen(p.troopBands,'高原'),10);assert.equal(homeMen(p.troopBands,'草原'),0);
  assert.ok(troopStrength(p.troopBands,'高原')>troopStrength(p.troopBands,'草原'));
  assert.equal(troopStrength(p.troopBands,'草原'),troopStrength(p.troopBands));
  assert.ok(groundPace(p,'高原')>1&&groundPace(p,'高原')<=1+HOME_GROUND.march);assert.equal(groundPace(p,'草原'),1);assert.equal(groundPace({troops:20,strength:20},'高原'),1);
  at(g,'eyrie');p.x-=6;p.at=null;
  const up=g.marchStatus();
  assert.equal(up.biome,'高原');assert.equal(up.homeMen,10);
  const upPower=up.power/up.powerFactor;
  at(g,'ravenhold');p.x+=5;p.z+=5;p.at=null;
  const down=g.marchStatus();
  assert.equal(down.homeMen,0);assert.ok(upPower>down.power/down.powerFactor,'同一支队伍在高原上的底子更厚');
  // In the battle itself the home soldiers carry the bonus; the same men on grass do not.
  const config=terrain=>({allies:4,enemies:4,allyRoster:{infantry:0,spear:4,archer:0,knight:0},enemyRoster:{infantry:4,spear:0,archer:0,knight:0},terrain,
    allyDeployment:Array.from({length:4},()=>({id:'halberdier',xp:0,arm:'spear'})),hero:null});
  const high=createSkirmish(config('高原')),low=createSkirmish(config('草原'));
  const mine=b=>b.soldiers.filter(u=>u.friendly&&u.troopId==='halberdier');
  assert.equal(mine(high).length,4);
  assert.ok(mine(high).every(u=>u.home)&&mine(low).every(u=>!u.home));
  assert.ok(Math.abs(mine(high)[0].maxHp/mine(low)[0].maxHp-HOME_GROUND.hp)<1e-9);
  assert.ok(Math.abs(mine(high)[0].stats.damage/mine(low)[0].stats.damage-HOME_GROUND.damage)<1e-9);
}

// A realm's own companies fight harder on the ground their country is made of.
{
  assert.ok(homeGround(WEST,'高原')&&!homeGround(WEST,'草原')&&homeGround(SOUTH,'湖畔')&&homeGround(NORTH,'雪原')&&homeGround(CROWN,'草原')&&!homeGround('赤枪佣兵团','草原'));
  const g=createGame(),s=g.state,guard=s.npcs.find(n=>n.id==='eyrieguard');
  Object.assign(guard,{x:-200,z:-52});
  const home=g.marchStatus(guard);
  Object.assign(guard,{x:-150,z:60});
  const away=g.marchStatus(guard);
  assert.equal(home.biome,'高原');assert.ok(home.homeGround&&!away.homeGround);
  assert.ok(Math.abs(home.combat/1.07-away.combat/.99*ENEMY_HOME)<.02,'高原 1.07 × 主场');
  const view=regionView('eyrie');
  assert.equal(view.troopName,'高原长戟手');assert.equal(view.eliteName,'云顶戟卫');assert.deepEqual(view.terrain,['高原','山地']);
}
console.log('高原、湖区与新领地的地貌，六方风土的特色兵种、就地招募、主场地形加成（战力、战场属性、行军）与敌军主场均已通过。');
