import assert from 'node:assert/strict';
import {createGame, SITES} from '../dist/simulation.js';
import {dailyDevelopment, initialDevelopment, occupationImpact, recordTrade, settlementInfo} from '../dist/settlement-economy.js';
import {estateSummary} from '../dist/settlement-ledger.js';

const village=SITES.find(site=>site.id==='ashford');
const marketFor=site=>({...initialDevelopment(site),stock:85});
const state=createGame().state;
assert.deepEqual(settlementInfo(village,state.sites.ashford).track,['村庄','城镇','城市']);

// Every specialised settlement keeps its own architectural line in both directions.
for (const site of SITES){
  const market=marketFor(site),track=settlementInfo(site,market).track;
  assert.equal(new Set(track).size,3);
  if(site.type!=='village')assert.ok(!track.includes('城镇')&&!track.includes('城市'));
  for(let d=0;d<40;d++){recordTrade(market,30);dailyDevelopment(site,market);}
  assert.equal(market.level,3,site.name);
  assert.equal(settlementInfo(site,market).title,track[2]);
  market.stock=0;
  for(let d=0;d<55;d++)dailyDevelopment(site,market);
  assert.equal(market.level,1,site.name);
  assert.equal(settlementInfo(site,market).title,track[0]);
}

const baseline=marketFor(village),populous={...marketFor(village),population:850},busy=marketFor(village),scarce={...marketFor(village),stock:0};
recordTrade(busy,100);
for(const m of [baseline,populous,busy,scarce])dailyDevelopment(village,m);
assert.ok(populous.prosperity>baseline.prosperity);
assert.ok(busy.prosperity>baseline.prosperity&&busy.population>baseline.population);
assert.ok(scarce.prosperity<baseline.prosperity&&scarce.population<baseline.population);
for(let i=0;i<6;i++)dailyDevelopment(village,busy);
assert.equal(settlementInfo(village,busy).tradeVolume,0);

const old=JSON.parse(createGame().save());
old.estate=true;old.sites.goldfield.faction='晨钟教团';
for(const [id,m] of Object.entries(old.sites)){
  for(const key of Object.keys(initialDevelopment(village)))delete m[key];
  m.prosperity=id==='goldfield'?1.5:1;
}
const restored=createGame(old);
assert.equal(restored.state.sites.goldfield.productionFactor,1.5);
assert.equal(restored.state.sites.goldfield.faction,'晨钟教团');
assert.equal(restored.state.sites.goldfield.stock,old.sites.goldfield.stock);
assert.equal(restored.state.sites.ashford.population,315);
assert.deepEqual(createGame(restored.save()).state,restored.state);
const broken=JSON.parse(restored.save());broken.sites.ashford.tradeHistory[3]=-5;
assert.throws(()=>createGame(broken));

const g=createGame(),s=g.state,p=s.player;
const manor=SITES.find(site=>site.id==='goldfield');
const reportAction=estateSummary(manor,s.sites.goldfield).match(/data-act="([^"]+)"/)[1];
assert.ok(g.actions(manor.id).some(a=>a.id==='estate'&&a.label==='修缮庄园谷仓'));
assert.ok(!g.actions(manor.id).some(a=>a.id===reportAction),'发展报告必须与每项庄园操作使用不同的按钮标识');
const volume=id=>settlementInfo(SITES.find(site=>site.id===id),s.sites[id]).tradeVolume;
const act=(id,place)=>assert.ok(g.act(id,place).ok,id);
assert.equal(g.act('buy-stock','ashford').ok,false);
assert.equal(volume('ashford'),0);
assert.equal(g.actions('ravenhold').filter(a=>a.group==="市集").length,5);
assert.equal(volume('ravenhold'),0);
act('buy-stock','ravenhold');act('sell-stock','ravenhold');act('buy-cloth','ravenhold');
assert.equal(volume('ravenhold'),25);
assert.equal(g.act('sell-cloth','ashford').ok,false);assert.equal(volume('ravenhold'),25);

const observed=new Set();
for(let frame=0;frame<12000&&observed.size<2;frame++){
  const traders=[...s.npcs.filter(n=>n.job==='trader'),...s.sea.fleets.filter(n=>n.role==='merchant')];
  const before=traders.map(n=>({trips:n.trips,port:n.target,load:n.cargo,volume:volume(n.target)}));
  const day=s.day;g.tick(.025);
  if(s.day===day)for(const [i,n] of traders.entries()){
    const b=before[i],moved=b.load+n.cargo;
    if(n.trips>b.trips&&moved){
      assert.ok(volume(b.port)-b.volume>=moved);
      observed.add(n.role==='merchant'?'sea':'land');
    }
  }
}
assert.equal(observed.size,2);

// Use ordinary play from a new campaign, with the same gold, food and daily limits shown by the UI.
const campaign=createGame(),c=campaign.state,hamlet=c.sites.ashford;
assert.ok(campaign.travel('ashford').ok);
for(let i=0;i<360&&c.player.destination;i++)campaign.tick(.2);
assert.equal(c.player.at,'ashford');
const levels=new Set([hamlet.level]);
for(let day=0;day<14&&hamlet.level<3;day++){
  const pop=hamlet.population;
  campaign.act('work','ashford');
  if(campaign.act('resettle','ashford').ok){
    assert.ok(hamlet.population>pop);
    assert.equal(campaign.act('resettle','ashford').ok,false);
  }
  for(const id of ['buy-stock','sell-stock','sell-stock'])campaign.act(id,'ashford');
  campaign.tick(23);levels.add(hamlet.level);
}
assert.deepEqual([...levels],[1,2,3]);
assert.deepEqual(createGame(campaign.save()).state,c);
const pop=hamlet.population,wealth=hamlet.prosperity;
const displaced=occupationImpact(c,village);
assert.equal(hamlet.population,pop-displaced);
assert.equal(hamlet.prosperity,wealth-14);
const afterLoss=new Set([hamlet.level]);
for(let d=0;d<100&&hamlet.level>1;d++){campaign.tick(23);afterLoss.add(hamlet.level);}
assert.ok(afterLoss.has(2)&&afterLoss.has(1));
console.log('所有领地独立升降级、人口与粮草及七日成交量、真实陆海交易、安置流民、占领损失、旧档迁移与新局白桦村发展均通过。');
