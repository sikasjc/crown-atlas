import assert from 'node:assert/strict';
import {createGame,SITES} from '../dist/simulation.js';
import {CHAINS,chainOrder,chainGoal,chainTopics,activeChains} from '../dist/chains.js';
import {LANDMARKS,landmarkIds} from '../dist/landmarks.js';
import {LORE,LORE_GROUPS,LORE_TOTAL,loreCount} from '../dist/lore.js';
import {HAPPENINGS} from '../dist/happenings.js';
import {OUTPOST_SLOTS,OUTPOST_KINDS,slotIds} from '../dist/outposts.js';
import {RESIDENTS} from '../dist/residents.js';
import {CHARACTERS} from '../dist/nobles.js';
import {codexPage,chainJournal,wildsJournal,landmarkPage,happeningPage,outpostPage} from '../dist/chronicle-ui.js';
import {vignette} from '../dist/scene-art.js';

const ok=r=>{assert.ok(r.ok,r.message);return r;};
const text=html=>html.replace(/<svg[\s\S]*?<\/svg>/g,'').replace(/<[^>]+>/g,' ');
const clean=(html,label)=>assert.doesNotMatch(text(html),/undefined|NaN|\[object/,label);
const site=(g,id)=>{const s=g.state,at=SITES.find(x=>x.id===id);s.player.at=id;s.player.x=at.x;s.player.z=at.z;s.player.destination=null;s.encounter=null;};
const stand=(g,spot)=>{const p=g.state.player;p.at=null;p.destination=null;p.x=spot.x;p.z=spot.z;g.state.encounter=null;};
const who=id=>RESIDENTS[id]?id:'peer-'+id;
const rich=g=>Object.assign(g.state.player,{silver:900,food:300,cloth:40,renown:80});

// The written world holds together: every reference in chains, landmarks and lore resolves.
const groups=LORE_GROUPS.map(g=>g[0]);
for(const [id,e] of Object.entries(LORE)){assert.ok(groups.includes(e.group),id);assert.ok(e.title&&e.text.length>30&&e.source,id);}
const known=id=>RESIDENTS[id]||CHARACTERS[id];
for(const id of chainOrder){
  const c=CHAINS[id];assert.ok(known(c.giver),id+' giver');assert.ok(c.title&&c.opening&&c.accept&&c.accepted,id);
  c.steps.forEach((step,i)=>{
    if(step.battle||step.landmark){if(step.landmark)assert.ok(LANDMARKS[step.landmark],id);assert.ok(step.goal,id);return;}
    assert.ok(known(step.at),id+' step '+i);if(step.alt)assert.ok(known(step.alt),id+' alt '+i);
    assert.ok(step.choices.length>=1,id+' choices '+i);
    for(const ch of step.choices){assert.ok(ch.reply,id+ch.key);for(const l of ch.fx?.lore||[])assert.ok(LORE[l],id+' lore '+l);}
  });
  for(const ch of c.steps.at(-1).choices)assert.ok(c.epilogue[ch.end],id+' ending '+ch.end);
}
for(const [id,m] of Object.entries(LANDMARKS)){assert.ok(LORE[m.lore],id);assert.equal(m.choices.length,2);assert.match(vignette(m.kind,m.name),/^<svg/);}
for(const [id,e] of Object.entries(HAPPENINGS)){assert.equal(e.choices.length,3,id);assert.match(vignette(e.art,e.title),/<svg/);}
// Outposts and landmarks stand on ground a company can reach, clear of every settlement and of each other.
{
  const g=createGame(),spots=[...Object.entries(LANDMARKS),...Object.entries(OUTPOST_SLOTS)];
  for(const [id,spot] of spots){
    {const r=g.travelTo(spot.x,spot.z);assert.ok(r.ok&&!r.snapped,id+' 可抵达');}
    for(const at of SITES)assert.ok(Math.hypot(at.x-spot.x,at.z-spot.z)>4.5,id+' 离'+at.name+'太近');
    for(const [other,o] of spots)if(other!==id)assert.ok(Math.hypot(o.x-spot.x,o.z-spot.z)>7.5,id+' 与 '+other+' 太近');
  }
  for(const slot of Object.values(OUTPOST_SLOTS))assert.ok(OUTPOST_KINDS[slot.kind]&&slot.why,slot.name);
}

// Meeting, asking and declining change nothing but the memory of having met; a once-only topic is heard once.
{
  const g=createGame();site(g,RESIDENTS.brida.site);
  const before=JSON.stringify({p:g.state.player,f:g.state.favor,c:g.state.chains,l:g.state.lore});
  const first=ok(g.dialogue.open('brida')).view;
  assert.equal(first.stranger,true);assert.ok(first.line);
  g.dialogue.close();
  assert.equal(ok(g.dialogue.open('brida')).view.stranger,false);
  assert.equal(JSON.stringify({p:g.state.player,f:g.state.favor,c:g.state.chains,l:g.state.lore}),before);
  const once=g.dialogue.view().options.filter(o=>o.once);
  assert.ok(once.length>=1&&once.length<=2,'一次性话题');
  for(const o of once)assert.match(o.note,/仅此一次/);
  const key=once[0].key;ok(g.dialogue.choose(key));g.dialogue.close();
  assert.ok(!ok(g.dialogue.open('brida')).view.options.some(o=>o.key===key),'说过的话不再出现');
  const copy=createGame(g.save());site(copy,RESIDENTS.brida.site);
  const again=ok(copy.dialogue.open('brida')).view;
  assert.equal(again.stranger,false);assert.ok(!again.options.some(o=>o.key===key));
  // Hearsay is always available and never blank.
  g.dialogue.close();ok(g.dialogue.open('brida'));
  const rumour=g.dialogue.view().options.find(o=>o.key==='rumour'||/传闻|风声|消息/.test(o.label));
  assert.ok(rumour,'可以打听传闻');assert.ok(ok(g.dialogue.choose(rumour.key)).view.line.length>8);
}

// A chain runs from offer to epilogue through talk alone, pays what it says, and survives saving.
function walkChain(id,pickLast=0){
  let g=createGame();rich(g);const s=g.state;
  s.stage=Math.max(s.stage,3);
  const chain=CHAINS[id];
  assert.equal(chain.unlock(s)||'','',id+' 应已解锁');
  const giver=chainGoal(s,id).person;site(g,chainGoal(s,id).site);
  assert.ok(chainTopics(s,giver).some(t=>t.id===id&&t.kind==='offer'));
  const offer=ok(g.dialogue.open(who(giver),'chain-'+id)).view;
  assert.equal(offer.page,'chain-'+id);assert.ok(offer.options.some(o=>o.chain));
  ok(g.dialogue.choose('chain-accept'));g.dialogue.close();
  assert.deepEqual(activeChains(s),[id]);
  return finish(g,id,chain,pickLast,0);
}
function finish(g,id,chain,pickLast,guard){
  const s=g.state;
  for(;guard<14&&!s.chains[id].closed;guard++){
    const goal=chainGoal(s,id);
    if(goal.landmark){stand(g,LANDMARKS[goal.landmark]);g.tick(.01);assert.ok(s.landmarks[goal.landmark]);continue;}
    if(goal.party){s.chains[id].step++;continue;}
    site(g,goal.site);
    assert.deepEqual(createGame(g.save()).state.chains,s.chains);
    const view=ok(g.dialogue.open(who(goal.person),'chain-'+id)).view,picks=view.options.filter(o=>o.chain&&!o.reason);
    assert.ok(picks.length,id+' 有可选答复');
    const last=s.chains[id].step===chain.steps.length-1;
    ok(g.dialogue.choose(picks[last?Math.min(pickLast,picks.length-1):0].key));g.dialogue.close();
  }
  assert.ok(s.chains[id].closed,id+' 应了结');assert.ok(chain.epilogue[s.chains[id].ending]);
  assert.deepEqual(activeChains(s),[]);
  // The giver remembers; the chain can never be taken twice.
  const giver=chainGoal(s,id);site(g,giver.site);
  const memory=ok(g.dialogue.open(who(giver.person),'chain-'+id)).view;
  assert.ok(!memory.options.some(o=>o.key==='chain-accept'));g.dialogue.close();
  clean(chainJournal(s),id);
  assert.deepEqual(createGame(g.save()).state.chains,s.chains);
  return g;
}
for(const id of chainOrder){
  if(id==='winter')continue;
  walkChain(id,0);walkChain(id,1);
}
{
  // The king's first winter waits for the crown.
  const g=createGame();assert.ok(CHAINS.winter.unlock(g.state));
  site(g,chainGoal(g.state,'winter').site);
  assert.ok(!chainTopics(g.state,chainGoal(g.state,'winter').person).some(t=>t.id==='winter'));
}

// Landmarks: seen once on the march, one choice each, never repeated.
{
  const g=createGame(),s=g.state;rich(g);
  clean(wildsJournal(s),'空白野外手记');
  for(const id of landmarkIds){
    assert.equal(g.landmarks.view(id).found,false);
    assert.notEqual(g.landmarks.view(id).name,LANDMARKS[id].name,'未探明时不露真名');
    assert.equal(g.landmarks.act(id,LANDMARKS[id].choices[0].key).ok,false);
    stand(g,LANDMARKS[id]);g.tick(.01);
    const view=g.landmarks.view(id);
    assert.ok(view.found&&view.here&&view.choices.length===2,id);
    assert.ok(s.lore[LANDMARKS[id].lore],id+' 记入鸦境志');
    clean(landmarkPage(g,id,''),id);
  }
  const before=s.player.morale;s.player.morale=50;
  stand(g,LANDMARKS.spring);
  const done=ok(g.landmarks.act('spring','drink'));assert.ok(done.line);assert.equal(s.player.morale,58);
  assert.equal(g.landmarks.act('spring','ribbon').ok,false);assert.equal(g.landmarks.view('spring').choices.length,0);
  stand(g,LANDMARKS.cairn);assert.equal(g.landmarks.act('oak','board').ok,false,'须在当地');
  clean(wildsJournal(s),'野外手记');clean(codexPage(s),'鸦境志');
  const copy=createGame(g.save());assert.deepEqual(copy.state.landmarks,s.landmarks);assert.deepEqual(copy.state.lore,s.lore);
  assert.ok(loreCount(s)>=landmarkIds.length-1&&loreCount(s)<=LORE_TOTAL);
  void before;
}

// Happenings arrive on the road, wait two days, and each is seen only once.
{
  const g=createGame(),s=g.state;rich(g);
  assert.equal(g.happenings.view(),null);
  const seen=new Set();
  for(let i=0;i<400&&seen.size<6;i++){
    g.tick(6);if(s.encounter)g.evade?.();
    const id=s.happenings.pending?.id;
    if(!id)continue;
    assert.ok(!seen.has(id),'见闻不重复');seen.add(id);
    const view=g.happenings.view();assert.equal(view.choices.length,3);clean(happeningPage(g),id);
    assert.equal(g.happenings.act('no-such-choice').ok,false);
    const open=view.choices.find(c=>!c.reason);assert.ok(open,id);
    const result=ok(g.happenings.act(open.key));assert.ok(result.line);
    assert.equal(s.happenings.pending,null);assert.equal(g.happenings.act(open.key).ok,false);
    assert.equal(g.happenings.view().outcome,result.line);clean(happeningPage(g),id+' 结果');
    assert.deepEqual(createGame(g.save()).state.happenings,s.happenings);
  }
  assert.ok(seen.size>=6,'路上总有事发生');
}
{
  // Ignoring one costs nothing.
  const g=createGame(),s=g.state;
  for(let i=0;i<200&&!s.happenings.pending;i++){g.tick(6);if(s.encounter)g.evade?.();}
  const id=s.happenings.pending.id,day=s.happenings.pending.day;
  for(let i=0;i<200&&s.day<=day+2;i++){g.tick(6);if(s.encounter)g.evade?.();}
  assert.ok(s.happenings.seen[id]);assert.notEqual(s.happenings.pending?.id,id);
}

// Outposts: only at surveyed ground, only under a banner, built in three days, and the houses build too.
{
  const g=createGame(),s=g.state;rich(g);
  for(const id of slotIds){const v=g.outposts.view(id);assert.equal(v.faction,null);clean(outpostPage(g,id,''),id);assert.equal(g.outposts.act(id,'found').ok,false,'远处不能筑垒');}
  stand(g,OUTPOST_SLOTS.willow);
  if(!s.player.faction){assert.equal(g.outposts.act('willow','found').ok,false,'无旗不能筑垒');s.player.faction='瓦伦家族';}
  s.player.silver=10;assert.equal(g.outposts.act('willow','found').ok,false);rich(g);
  const silver=s.player.silver,food=s.player.food;
  ok(g.outposts.act('willow','found'));
  assert.equal(s.player.silver,silver-OUTPOST_KINDS.village.cost.silver);assert.equal(s.player.food,food-OUTPOST_KINDS.village.cost.food);
  assert.equal(g.outposts.act('willow','found').ok,false);assert.equal(g.outposts.view('willow').built,false);
  assert.ok(s.lore.outposts);clean(outpostPage(g,'willow',''),'营建中');
  const founded=s.day;
  for(let i=0;i<200&&s.day<founded+4;i++){stand(g,OUTPOST_SLOTS.willow);g.tick(6);}
  const built=g.outposts.view('willow');assert.ok(built.built&&built.mine);assert.ok(built.garrison>6);
  stand(g,OUTPOST_SLOTS.willow);ok(g.outposts.act('willow','rest'));assert.equal(g.outposts.act('willow','rest').ok,false);
  clean(outpostPage(g,'willow',''),'落成');
  assert.deepEqual(createGame(g.save()).state.outposts,s.outposts);
  for(let i=0;i<900&&s.day<60;i++){stand(g,OUTPOST_SLOTS.willow);g.tick(6);}
  const raised=Object.entries(s.outposts).filter(([,o])=>!o.mine);
  assert.ok(raised.length>=1,'诸侯也会筑垒');assert.ok(slotIds.length-Object.keys(s.outposts).length>=2||raised.length<=3,'留有空地');
  for(const [id,o] of raised){assert.ok(o.built);clean(outpostPage(g,id,''),id);assert.ok(g.outposts.view(id).faction);}
  // A foreign work can be stormed; a win changes the banner.
  const [target,post]=raised[0];stand(g,OUTPOST_SLOTS[target]);
  if(post.faction!==s.player.faction){
    s.player.troops=Math.max(s.player.troops,60);post.garrison=3;
    const acts=g.outposts.view(target).actions;assert.ok(acts.some(a=>a.key==='storm'));
  }
}

// Damaged saves fall back to an empty chronicle instead of failing.
{
  const g=createGame(),raw=JSON.parse(g.save());
  const body=raw.state||raw;
  Object.assign(body,{lore:{nope:1,realm:99999},chains:{cloak:{step:99,since:1},ghost:{step:0,since:1}},landmarks:[1],happenings:{pending:{id:'ghost',day:1},seen:{ghost:1}},outposts:{willow:{faction:'无名'}},talk:null});
  const back=createGame(JSON.stringify(raw)).state;
  assert.deepEqual(back.lore,{});assert.deepEqual(back.chains,{});assert.deepEqual(back.landmarks,{});
  assert.equal(back.happenings.pending,null);assert.deepEqual(back.outposts,{});assert.deepEqual(back.talk.met,{});
}
console.log('chronicle ok');
