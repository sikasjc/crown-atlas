import assert from 'node:assert/strict';
import {createGame,SITES} from '../dist/simulation.js';
import {createCourt} from '../dist/court.js';
import {RANKS,rankIndex,companyCap,audienceNeed,audienceBar,buyPrice,sellPrice} from '../dist/renown.js';
import {CHAINS,chainTopics} from '../dist/chains.js';
import {CHARACTERS,REALMS} from '../dist/nobles.js';
import {recruitDetail} from '../dist/army.js';
import {changeFavor} from '../dist/diplomacy.js';
import {peerRows,characterPage} from '../dist/nobility-ui.js';
import {whereIs} from '../dist/nobility.js';

const ok=r=>{assert.ok(r.ok,r.message);return r;};
const site=(g,id)=>{const s=g.state,at=SITES.find(x=>x.id===id);Object.assign(s.player,{at:id,x:at.x,z:at.z,destination:null});s.encounter=null;};
const action=(g,id,at)=>g.actions(at).find(a=>a.id===id);
const fame=(g,n)=>{g.state.player.renown=n;g.tick(.001);};

// The ladder is ordered, and no rank lets goods be sold for more than they cost.
RANKS.forEach((r,i)=>{
  assert.ok(r.name&&r.blurb);assert.ok(r.sell<r.buy,r.name+' 不能倒卖获利');
  if(i){const b=RANKS[i-1];assert.ok(r.min>b.min&&r.cap>b.cap&&r.buy<=b.buy&&r.sell>=b.sell&&r.volunteers>=b.volunteers,r.name);}
});
assert.equal(rankIndex(0),0);assert.equal(rankIndex(12),1);assert.equal(rankIndex(20),2);assert.equal(rankIndex(999),RANKS.length-1);

// Trade: a stranger pays more and is paid less; a great name gets the better of every bargain, but never a free round trip.
{
  const quote=n=>{const g=createGame();site(g,'ravenhold');fame(g,n);const text=id=>Number(action(g,id,'ravenhold').detail.match(/(\d+) 银币/)[1]);return {buy:text('buy-stock'),sell:text('sell-stock'),g};};
  const low=quote(4),start=quote(12),fair=quote(25),high=quote(90);
  assert.ok(low.buy>start.buy&&start.buy>fair.buy&&fair.buy>high.buy,'买价随威望降低');
  assert.ok(low.sell<start.sell&&start.sell<fair.sell&&fair.sell<high.sell,'卖价随威望升高');
  for(const q of [low,start,fair,high])assert.ok(q.sell<q.buy);
  assert.match(action(low.g,'buy-stock','ravenhold').detail,/声名未显/);assert.match(action(high.g,'buy-stock','ravenhold').detail,/声名在外/);
  assert.doesNotMatch(action(fair.g,'buy-stock','ravenhold').detail,/声名/);
  // The nameless are refused cloth altogether; grain is still sold to anyone.
  low.g.state.player.silver=500;low.g.state.player.cloth=20;
  assert.equal(low.g.act('buy-cloth','ravenhold').ok,false);assert.equal(low.g.act('sell-cloth','ravenhold').ok,false);
  assert.match(action(low.g,'buy-cloth','ravenhold').reason,/10 威望/);ok(low.g.act('buy-stock','ravenhold'));
  start.g.state.player.silver=500;ok(start.g.act('buy-cloth','ravenhold'));
  // What is charged is what was quoted, and buying then selling always loses money.
  const g=high.g,p=g.state.player;p.silver=500;const before=p.silver;
  ok(g.act('buy-stock','ravenhold'));assert.equal(p.silver,before-high.buy);ok(g.act('sell-stock','ravenhold'));assert.ok(p.silver<before);
  assert.equal(buyPrice(g.state,100),92);assert.equal(sellPrice(g.state,100),88);
}

// Following: the company a lord can keep grows with his name, and a famous one draws volunteers.
{
  const g=createGame(),s=g.state,p=s.player;site(g,'ravenhold');
  ok(g.act('audience','ravenhold'));ok(g.act('swear','ravenhold'));p.silver=5000;
  assert.equal(companyCap(s),20);
  ok(g.act('recruit','ravenhold'));ok(g.act('recruit','ravenhold'));assert.equal(p.troops,18);
  const full=g.act('recruit','ravenhold');assert.equal(full.ok,false);assert.match(action(g,'recruit','ravenhold').reason,/至多 20 人/);
  assert.match(recruitDetail(s,'infantry'),/至多 20 人/);assert.equal(recruitDetail(s,'knight'),'');
  assert.equal(g.act('hire','ravenhold').ok,false);
  fame(g,20);assert.equal(companyCap(s),32);ok(g.act('recruit','ravenhold'));assert.equal(p.troops,24);
  // Quest rewards are never turned away by the cap.
  fame(g,40);assert.equal(companyCap(s),46);s.sites.ravenhold.garrison=60;
  const garrison=s.sites.ravenhold.garrison;ok(g.act('recruit','ravenhold'));
  assert.equal(p.troops,31,'知名领主征兵多得一人');assert.equal(s.sites.ravenhold.garrison,garrison-7);
  assert.match(action(g,'recruit','ravenhold').detail,/自愿相随/);
  fame(g,90);ok(g.act('recruit','ravenhold'));assert.equal(p.troops,40);
  s.won=true;assert.equal(companyCap(s),100);
  // The council's levy answers to the same limit.
  const small=createGame();site(small,'ravenhold');ok(small.act('audience','ravenhold'));ok(small.act('swear','ravenhold'));
  small.state.player.silver=900;small.state.player.troops=20;
  const court=createCourt(small);
  assert.match(court.decisions().find(d=>d.id==='levy').reason,/至多 20 人/);
}

// Audiences: rulers and great officers keep strangers waiting; kin and one's own liege's court do not.
{
  const g=createGame(),s=g.state;
  const rulers=['sigurd','bernard','mathilda'];for(const id of rulers)assert.ok(Object.values(REALMS).some(r=>r.ruler===id));
  for(const id of rulers)assert.equal(audienceNeed(s,id),30,id);
  const kin=Object.keys(CHARACTERS).filter(id=>id!=='player'&&CHARACTERS[id].house==='valen');
  assert.ok(kin.length);for(const id of kin)assert.equal(audienceNeed(s,id),0,id+' 是血亲');
  // Townsfolk who also sit on a council still talk to anyone.
  for(const id of Object.keys(CHARACTERS).filter(id=>CHARACTERS[id].resident))assert.equal(audienceNeed(s,id),0,id);
  site(g,'ravenhold');assert.ok(g.nobility.interactions('perrin').every(a=>!/侍从|门官/.test(a.reason||'')));
  const count=Object.keys(CHARACTERS).find(id=>CHARACTERS[id].rank==='伯爵'&&whereIs(s,id)?.site);
  assert.equal(audienceNeed(s,count),20);
  const home=whereIs(s,count).site;site(g,home);
  const turned=g.dialogue.open('peer-'+count);assert.equal(turned.ok,false);assert.match(turned.message,/需 20 威望/);
  assert.match(peerRows(s,home,true),/须 20 威望方肯接见/);assert.match(characterPage(s,count),/求见/);
  const dealings=g.nobility.interactions(count);assert.ok(dealings.every(a=>a.reason),'未获接见时无法往来');assert.match(dealings[0].reason,/需 20 威望/);
  fame(g,20);ok(g.dialogue.open('peer-'+count));g.dialogue.close();
  assert.doesNotMatch(peerRows(s,home,true),/方肯接见/);assert.equal(audienceBar(s,count),'');
  // Sworn to the same liege, the bar drops by ten; a crowned king waits on no one.
  fame(g,12);s.player.faction=CHARACTERS[count].faction;assert.equal(audienceNeed(s,count),10);ok(g.dialogue.open('peer-'+count));g.dialogue.close();
  s.player.faction=null;s.won=true;for(const id of rulers)assert.equal(audienceNeed(s,id),0);
}

// Quests: some matters are only brought to a name people know, and the journal says how far there is to go.
{
  const g=createGame(),s=g.state;
  assert.match(CHAINS.falselight.unlock(s),/需 16 威望/);
  assert.ok(!chainTopics(s,'ivar').some(t=>t.id==='falselight'));
  fame(g,16);assert.equal(CHAINS.falselight.unlock(s),'');assert.ok(chainTopics(s,'ivar').some(t=>t.kind==='offer'));
  s.stage=3;fame(g,16);
  for(const [id,need] of [['harvest',22],['banner',25],['sisters',28]]){
    assert.match(CHAINS[id].unlock(s),new RegExp('需 '+need+' 威望'),id);
    s.player.renown=need;assert.equal(CHAINS[id].unlock(s),'',id);s.player.renown=16;
  }
  assert.equal(CHAINS.father.unlock(s),'');assert.equal(CHAINS.register.unlock(s),'');
  // Alliances are made between names of equal weight.
  site(g,'reedmoor');const house=s.sites.reedmoor.faction;changeFavor(s,house,60);
  assert.match(action(g,'alliance','reedmoor').reason,/需 20 威望/);fame(g,20);ok(g.act('alliance','reedmoor'));
}

// Standing is noticed once each way, survives a save, and a lost field costs renown.
{
  const g=createGame(),s=g.state,log=()=>s.logs.filter(l=>/名声/.test(l.text)).length;
  assert.equal(g.fame().rank.id,'rider');assert.equal(log(),0);
  fame(g,20);assert.equal(log(),1);assert.equal(g.fame().rank.id,'known');g.tick(.01);assert.equal(log(),1);
  assert.match(s.logs.find(l=>/名声传开/.test(l.text)).text,/有名之士/);
  const view=g.fame();assert.equal(view.next.id,'lord');assert.ok(view.progress>=0&&view.progress<1);assert.equal(view.cap,32);
  assert.deepEqual(createGame(g.save()).state.fame,s.fame);
  fame(g,5);assert.equal(log(),2);assert.match(s.logs.find(l=>/名声黯淡/.test(l.text)).text,/无名浪人/);
  const raw=JSON.parse(g.save());raw.fame={rank:99};assert.equal(createGame(JSON.stringify(raw)).state.fame.rank,0);
}
console.log('renown ok');
