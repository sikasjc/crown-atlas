import assert from 'node:assert/strict';
import {createGame,SITES} from '../dist/simulation.js';
import {HOUSES,REALMS,SEATS} from '../dist/nobles.js';
import {holderOf,rulerOf,titleOf,capitalOf,landless} from '../dist/nobility.js';
import {HOUSE_REALMS,housesOf,rulingHouse,housePower,houseBoard,headOf,houseFiefs,housesDay,feudView,backFeud,seatStyle,capitalName,tierOf,
  realmLegend,restoreHouses,BACK_COST,BACK_RENOWN} from '../dist/houses.js';
import {realmAt,realmAnchors} from '../dist/atlas-realms.js';
import {realmsPage,housePage} from '../dist/nobility-ui.js';

const CROWN='瓦伦家族',NORTH='灰杉家族',LEAGUE='潮汐商盟',CHURCH='晨钟教团';
const run=(s,days,log=[])=>{for(let i=0;i<days;i++){s.day++;housesDay(s,(_,text)=>log.push([s.day,text]));}return log;};

// Every realm holds one ruling house and at least two others; the ruling house leads the table at the start.
{
  const s=createGame().state;
  for(const f of HOUSE_REALMS){
    const board=houseBoard(s,f);
    assert.ok(board.houses.length>=3,f+' 应有多个家族');
    assert.equal(board.houses.filter(h=>h.ruling).length,1);
    assert.equal(board.houses[0].key,rulingHouse(s,f));
    assert.equal(board.houses[0].power.total,board.top,f+' 开局时执政家族权势最高');
    for(const h of board.houses)assert.ok(h.head&&h.power.total>0,h.name);
  }
  assert.equal(rulingHouse(s,CROWN),'valen');assert.equal(rulingHouse(s,NORTH),'greyfir');assert.equal(rulingHouse(s,LEAGUE),'tide');
  assert.deepEqual(houseFiefs(s,'frostrock'),['westgate']);
  assert.ok(houseFiefs(s,'valen').includes('ravenhold'),'摄政官治下的王都算在王朝名下');
  assert.equal(housesOf(CHURCH).length,0);
}

// Seats of power are named after the rank of the realm, and vassal seats after the rank of their holder.
{
  const s=createGame().state;
  assert.equal(seatStyle(s,'ravenhold').style,'王都');assert.equal(seatStyle(s,'frostwatch').style,'首府');
  assert.equal(seatStyle(s,'saltport').style,'首邑');assert.equal(seatStyle(s,'dawnabbey').style,'圣座');
  assert.equal(seatStyle(s,'westgate').style,'郡治');assert.equal(seatStyle(s,'ashford').style,'采邑');
  assert.ok(seatStyle(s,'ravenhold').capital&&!seatStyle(s,'ashford').capital);
  assert.equal(capitalName(s,NORTH),'首府');
  // The seat follows the realm: a duchy that loses its fortress keeps court elsewhere.
  s.sites.frostwatch.faction=CROWN;
  assert.equal(capitalOf(s,NORTH),'westgate');assert.equal(seatStyle(s,'westgate').style,'首府');
  assert.equal(seatStyle(s,'frostwatch').style,'直辖领');
  // A realm holding most of the Marches is styled an empire.
  for(const id of ['westgate','northhaven','saltport','reedmoor'])s.sites[id].faction=CROWN;
  assert.equal(tierOf(s,CROWN),'王国','九处领地尚不足以称帝');s.sites.icebay.faction=CROWN;
  assert.equal(tierOf(s,CROWN),'帝国');assert.equal(seatStyle(s,'ravenhold').style,'帝都');
  assert.equal(realmLegend(s)[0].faction,CROWN);assert.equal(realmLegend(s)[0].title,'鸦境帝国');
}

// The struggle is deterministic, writes to the chronicle, and over a few years moves fiefs and thrones between houses.
{
  const a=createGame().state,b=createGame().state;
  const logA=run(a,400),logB=run(b,400);
  assert.deepEqual(logA,logB,'同样的开局应有同样的家族之争');
  assert.deepEqual(a.houses,b.houses);
  assert.ok(logA.length>=8,'四百天内应有多场家族之争');
  assert.ok(logA.every(([,text])=>text.startsWith('家族之争 · ')));
  assert.ok(Object.keys(a.houses.seats).length>=1,'应有封地易主');
  for(const [site,id] of Object.entries(a.houses.seats)){
    assert.equal(holderOf(a,site),id);
    const old=SEATS[site].holder;
    if(old&&old!==id&&holderOf(a,SEATS[site]&&site)!==old)assert.ok(landless(a,old)&&(rulerOf(a,SEATS[site].faction)===old||titleOf(a,old).startsWith('失地的')),old);
  }
  // Each realm still has exactly one ruling house, and its ruler belongs to it outside the crown.
  for(const f of HOUSE_REALMS){
    const board=houseBoard(a,f);
    assert.equal(board.houses.filter(h=>h.ruling).length,1);
    if(f!==CROWN)assert.equal(HOUSES[rulingHouse(a,f)].faction,f);
  }
  assert.equal(rulerOf(a,CROWN),'isolde','王位不由家族之争决定');
  // A save taken mid-struggle restores exactly.
  const copy=JSON.parse(JSON.stringify(a.houses)),s2={day:a.day,houses:JSON.parse(JSON.stringify(a.houses))};
  assert.deepEqual(restoreHouses(s2),copy);
}

// A rival house can take the rule in the duchy; the old duke becomes a former duke.
{
  const s=createGame().state;
  s.houses.influence.frostrock=40;s.houses.influence.greyfir=-25;
  s.houses.feuds[NORTH]={kind:'rule',a:'frostrock',b:'greyfir',site:'frostwatch',since:0,ends:1,back:'a'};
  const view=feudView(s,NORTH);
  assert.equal(view.kind,'rule');assert.ok(view.odds>=80,'权势悬殊时胜算应很高');
  const log=run(s,8);
  assert.ok(log.some(([,t])=>t.includes('成为新任北境公爵')),JSON.stringify(log));
  assert.equal(rulerOf(s,NORTH),'torstein');assert.equal(rulingHouse(s,NORTH),'frostrock');
  assert.equal(titleOf(s,'sigurd'),'前北境公爵');assert.equal(titleOf(s,'torstein'),'北境公爵');
  assert.ok(houseFiefs(s,'frostrock').includes('frostwatch')&&!houseFiefs(s,'greyfir').length);
  assert.equal(houseBoard(s,NORTH).houses[0].key,'frostrock');
}

// The lord can back one side once, for silver, if his name carries weight.
{
  const g=createGame(),s=g.state;
  s.houses.feuds[LEAGUE]={kind:'fief',a:'saltshore',b:'silveranchor',site:'southbay',since:0,ends:9,back:null};
  s.player.renown=BACK_RENOWN-1;s.player.silver=200;
  assert.ok(!g.houses.back(LEAGUE,'a').ok,'威望不足不能插手');
  s.player.renown=BACK_RENOWN;s.player.silver=BACK_COST-1;
  assert.ok(!g.houses.back(LEAGUE,'a').ok,'银币不足不能插手');
  s.player.silver=200;
  const before=feudView(s,LEAGUE).odds,r=g.houses.back(LEAGUE,'a');
  assert.ok(r.ok,r.message);
  assert.equal(s.player.silver,200-BACK_COST);assert.equal(feudView(s,LEAGUE).odds,Math.min(90,before+20));
  assert.equal(s.nobility.bonds.arno,12);assert.equal(s.nobility.bonds.ludovica,-10);
  assert.ok(!g.houses.back(LEAGUE,'b').ok,'只能表态一次');
  assert.ok(!g.houses.back(NORTH,'a').ok);
  // The ledger shows the board, the struggle and the choice already made.
  const page=realmsPage(s);
  assert.ok(page.includes('家族格局')&&page.includes('执政家族')&&page.includes('封臣家族')&&page.includes('家族之争 · 南湾港')&&page.includes('你已公开支持这一方'));
  assert.ok(page.includes('王都 鸦冠城')&&page.includes('首府 霜峭堡')&&page.includes('首邑 潮汐港')&&page.includes('圣座 晨钟修院'));
  assert.ok(housePage(s,'silveranchor').includes('封臣家族')&&housePage(s,'tide').includes('执政家族'));
  // Saving and loading keeps the struggle.
  assert.deepEqual(createGame(g.save()).state.houses,s.houses);
}

// The tutorial keeps the houses quiet.
{
  const s=createGame().state;s.tutorial={marks:{}};
  assert.equal(run(s,120).length,0);assert.deepEqual(s.houses.seats,{});
}

// The political map: land near a settlement belongs to its holder, the sea and the far wilds to no one.
{
  const s=createGame().state,anchors=realmAnchors(s);
  for(const site of SITES)assert.equal(realmAt(s,site.x,site.z,anchors),s.sites[site.id].faction,site.name);
  assert.equal(realmAt(s,-140,0,anchors),null,'海上无主');
  const owners=new Set();
  for(let x=-140;x<=140;x+=4)for(let z=-110;z<=110;z+=4)owners.add(realmAt(s,x,z,anchors));
  assert.ok(owners.has(null)&&owners.has(CROWN)&&owners.has(NORTH)&&owners.has(LEAGUE)&&owners.has(CHURCH));
  s.sites.ashford.faction=NORTH;
  const ash=SITES.find(x=>x.id==='ashford');
  assert.equal(realmAt(s,ash.x+2,ash.z+2),NORTH,'易主后疆域随之改变');
  const legend=realmLegend(s);
  assert.equal(legend.reduce((n,r)=>n+r.seats,0),SITES.length);
  assert.ok(legend.find(r=>r.faction===NORTH).house==='灰杉家族'&&legend.find(r=>r.faction===NORTH).style==='首府');
}
console.log('houses: ok');
