// The lord's reign: lifestyle and perks, activities, schemes and hooks, wars with a cause and a score,
// the demesne and its vassals, and succession when the head of the house dies.
import assert from 'node:assert/strict';
import { createGame } from '../dist/simulation.js';
import { R, perkCost } from '../dist/realm-state.js';
import { lifestyleView, healthOf, rulerDies, heirView, activityView, matchView } from '../dist/dynasty.js';
import { schemeView, successChance } from '../dist/schemes.js';
import { warView, atWar, casusBelli } from '../dist/wars.js';
import { demesneView, domainLimit } from '../dist/demesne.js';
import { person, opinionOf, holderOf, fiefsOf } from '../dist/nobility.js';
import { SITES } from '../dist/simulation.js';

const banner='鸦旗领',north='灰杉家族';
const days=(game,n)=>{for(let i=0;i<n;i++)game.tick(23.01);};
const ok=r=>{assert.ok(r.ok,r.message);return r;};

// —— Lifestyle ——
{
  const g=createGame(),s=g.state;
  assert.equal(R(s).lifestyle.focus,null);
  ok(g.realm.focus('mar'));assert.equal(g.realm.focus('mar').ok,false);
  const before=R(s).lifestyle.xp;days(g,3);assert.ok(R(s).lifestyle.xp>before,'经验逐日积累');
  R(s).lifestyle.xp=perkCost(0);
  assert.equal(g.realm.perk('tactics').ok,false,'专长须按顺序领悟');
  ok(g.realm.perk('discipline'));assert.ok(lifestyleView(s).trees.find(t=>t.key==='mar').perks[0].owned);
  // Perks reach the field: tactics raises the company's power.
  R(s).lifestyle.xp=99999;ok(g.realm.perk('tactics'));
  assert.ok(g.marchStatus().combat>0);
  assert.ok(healthOf(s).value>0);
}
// —— Activities, stress and education ——
{
  const g=createGame(),s=g.state;
  R(s).stress=120;s.player.silver=500;
  const feast=activityView(s).find(a=>a.key==='feast');
  assert.ok(feast.reason,'在别家领地不能设宴');
  ok(g.realm.activity('alms'));assert.ok(R(s).stress<120);assert.ok(R(s).piety>0);
  assert.equal(g.realm.activity('alms').ok,false,'活动有冷却');
  const view=matchView(s);assert.ok(view.self.length>0,'未婚的家主有人上门议亲');
  ok(g.realm.marry(view.self[0].id));assert.ok(s.court.spouse);
}
// —— Schemes and hooks ——
{
  const g=createGame(),s=g.state;
  ok(g.realm.scheme('sway','roderick'));
  assert.equal(g.realm.scheme('fabricate','gareth').ok,false,'一次只能施展一个阴谋');
  const was=opinionOf(s,'roderick').value;
  for(let i=0;i<40&&R(s).scheme;i++)days(g,1);
  assert.equal(R(s).scheme,null);
  assert.notEqual(opinionOf(s,'roderick').value,was);
  assert.ok(successChance(s,'murder','roderick')<successChance(s,'fabricate','roderick'));
  assert.equal(g.realm.scheme('murder','isolde').ok,false,'居民不可暗杀');
  // A hook can be spent once.
  R(s).hooks.gareth={strong:false,until:s.day+50,why:'测试'};
  const silver=s.player.silver;ok(g.realm.hook('gareth','extort'));
  assert.ok(s.player.silver>silver);assert.equal(R(s).hooks.gareth,undefined);
  assert.equal(schemeView(s).hooks.length,0);
}
// —— Wars ——
{
  const g=createGame(),s=g.state;
  s.player.faction=banner;s.player.renown=10;
  assert.equal(atWar(s,north),false);
  const causes=casusBelli(s,north,SITES);
  assert.ok(causes.some(c=>c.cb==='conquest'));
  assert.equal(g.realm.declare(north,'conquest','westgate').ok,false,'征服需要名望');
  s.player.renown=30;ok(g.realm.declare(north,'conquest','westgate'));
  assert.ok(atWar(s,north));assert.equal(s.player.renown,25);
  assert.equal(g.realm.declare(north,'conquest','westgate').ok,false,'不能重复宣战');
  const war=R(s).wars[0];
  assert.equal(warView(s,SITES).wars[0].terms.find(t=>t.key==='enforce').reason!=='',true);
  // The marshals of a realm at war turn hostile.
  const marshal=s.npcs.find(n=>n.faction===north&&n.job==='marshal');
  if(marshal)assert.ok(g.isHostile(marshal.id));
  war.score=60;ok(g.realm.peace(war.id,'enforce'));
  assert.equal(s.sites.westgate.faction,banner,'强迫签约后目标归你');
  assert.equal(atWar(s,north),false);assert.ok(R(s).truces[north]>s.day);
  assert.ok(warView(s,SITES).targets.find(t=>t.faction===north).bar.includes('停战'));
  // A lord who sues for peace as the attacker hands back what he took.
  const h=createGame(),t=h.state;t.player.faction=banner;t.player.renown=40;t.player.silver=100;
  ok(h.realm.declare(north,'conquest','westgate'));
  const w2=R(t).wars[0];ok(h.realm.peace(w2.id,'surrender'));assert.equal(t.player.silver,40);
}
// —— Demesne ——
{
  const g=createGame(),s=g.state;
  s.player.faction=banner;s.sites.westgate.faction=banner;s.sites.reedmoor.faction=banner;s.player.silver=1000;
  assert.deepEqual(fiefsOf(s,'player').sort(),['reedmoor','westgate']);
  assert.ok(domainLimit(s)>=2);
  ok(g.realm.build('westgate','market'));assert.equal(g.realm.build('westgate','farms').ok,false,'同一封地一次只建一处');
  days(g,6);assert.equal(R(s).buildings.westgate.market.level,1);
  const silver=s.player.silver;days(g,7);assert.ok(s.player.silver>silver,'领地每周缴税');
  // Grant a county to a courtier, then take it back.
  s.nobility.court.push('severin');
  const cand=demesneView(s).candidates;
  assert.ok(cand.length,'宫廷宾客可以受封');{
    ok(g.realm.grant('reedmoor',cand[0].id));assert.equal(holderOf(s,'reedmoor'),cand[0].id);
    assert.equal(demesneView(s).vassals.length,1);
    ok(g.realm.revoke('reedmoor'));assert.equal(holderOf(s,'reedmoor'),'player');
  }
  const saved=createGame(g.save()).state;assert.deepEqual(saved.realm,s.realm);
}
// —— Succession ——
{
  const g=createGame(),s=g.state;
  const view=matchView(s);ok(g.realm.marry(view.self[0].id));
  s.nobility.children.push({id:'heir9',name:'奥托·瓦伦',gender:'m',born:1,mother:R(s).suitors.find(m=>m.married==='player').id,trait:'端庄'});
  s.day=30*28;
  assert.equal(heirView(s).id,'heir9');
  const result=rulerDies(s,'病故');
  assert.equal(result.ended,false);
  assert.equal(person(s,'player').name,'奥托·瓦伦');assert.equal(R(s).generation,2);
  assert.equal(R(s).ancestors.length,1);assert.ok(R(s).dowager);
  const back=createGame(g.save()).state;assert.equal(person(back,'player').name,'奥托·瓦伦');
  // With no heir, the house ends.
  const lone=createGame();lone.state.nobility.children=[];
  const end=rulerDies(lone.state,'阵亡');
  if(end.ended)assert.equal(lone.realm.focus('dip').ok,false);
}
console.log('王朝：生活方式、活动、阴谋与把柄、宣战与和约、领地营建与分封、继承均通过。');
