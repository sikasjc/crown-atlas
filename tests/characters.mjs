import assert from 'node:assert/strict';
import {createGame,SITES} from '../dist/simulation.js';
import {createSkirmish} from '../dist/battle-rules.js';
import {MAIN_SPEAKERS,RESIDENTS,residentsAt,postalClerk} from '../dist/residents.js';
import {STORIES,objective,storyItem} from '../dist/personal-quests.js';
import {standing} from '../dist/diplomacy.js';

function ok(r){assert.ok(r.ok,r.message);return r;}
function visit(g,id){
  g.dialogue.close();
  if(g.state.player.at===id)return;
  ok(g.travel(id));
  for(let i=0;i<1200&&g.state.player.at!==id;i++){if(g.state.encounter){ok(g.evade());ok(g.travel(id));}g.tick(.2);}
  assert.equal(g.state.player.at,id);
}
function talk(g,person,topic){return ok(g.dialogue.open(person,topic)).view;}
function pick(g,key){return ok(g.dialogue.choose(key));}
function offer(g,id,route){talk(g,STORIES[id].giver,'story-'+id);pick(g,'accept-'+route);}
const stats=g=>JSON.parse(JSON.stringify({silver:g.state.player.silver,renown:g.state.player.renown,food:g.state.player.food,favor:g.state.favor,stories:g.state.stories}));
const original=createGame();assert.equal(Object.keys(RESIDENTS).length,11);
for(const site of SITES){assert.ok(residentsAt(site.id).length);assert.ok(residentsAt(site.id).includes(postalClerk(site.id)));}
assert.equal(original.dialogue.open('brida').ok,false);
talk(original,'perrin','story-medicine');const unchanged=original.save();
assert.match(pick(original,'ask').view.line,/姐姐/);pick(original,'continue');pick(original,'back');original.dialogue.close();
assert.equal(original.save(),unchanged,'询问、婉拒和退出均不更改战役');
for(const [route,ending,days,pay,fame,favor] of [['steady','paid',4,32,2,4],['express','paid',2,48,3,4],['express','gift',2,0,5,9]]){
  const g=createGame();offer(g,'medicine',route);
  assert.equal(g.state.stories.medicine.due,days);assert.equal(storyItem('medicine',g.state.stories.medicine),'铜扣药匣');
  assert.equal(g.dialogue.choose('accept-'+route).ok,false);
  const copy=createGame(g.save());visit(copy,'ashford');const before=stats(copy);
  talk(copy,'brida','story-medicine');pick(copy,ending);assert.ok(!copy.dialogue.choose(ending).ok);
  assert.equal(copy.state.player.silver-before.silver,pay);assert.equal(copy.state.player.renown-before.renown,fame);
  assert.equal(standing(copy.state,'瓦伦家族'),favor);assert.equal(storyItem('medicine',copy.state.stories.medicine),'');
  const after=createGame(copy.save());visit(after,'ravenhold');assert.match(talk(after,'perrin').line,/脚费|空匣子/);
}
const late=createGame();offer(late,'medicine','express');late.tick(23);assert.equal(late.state.day,2);assert.equal(late.state.stories.medicine.phase,'active');
late.tick(23);assert.equal(late.state.stories.medicine.ending,'expired');assert.equal(late.state.player.renown,10);assert.equal(standing(late.state,'瓦伦家族'),-6);
const expired=createGame(late.save());expired.tick(46);assert.equal(expired.state.player.renown,10);assert.equal(expired.state.logs.filter(l=>l.text.includes('逾期失约')).length,1);
assert.match(talk(expired,'perrin').line,/我替她垫了/);visit(expired,'ashford');assert.match(talk(expired,'brida').line,/车夫捎来/);
const caller=createGame();offer(caller,'medicine','steady');talk(caller,'perrin','story-medicine');pick(caller,'abandoned');assert.equal(caller.state.stories.medicine.ending,'abandoned');assert.equal(caller.state.player.renown,10);
const seed=createGame();visit(seed,'goldfield');offer(seed,'seed','supply');visit(seed,'reedmoor');const store=seed.state.sites.reedmoor.stock,beforeSeed=stats(seed),poorer=createGame(seed.save());
talk(seed,'toma','story-seed');pick(seed,'grain');assert.equal(seed.state.player.food,beforeSeed.food-12);assert.equal(seed.state.player.silver,beforeSeed.silver+48);assert.equal(seed.state.sites.reedmoor.stock,store+12);
poorer.state.player.food=2;const beforePay=stats(poorer);talk(poorer,'toma','story-seed');
assert.equal(poorer.dialogue.choose('grain').ok,false);assert.deepEqual(stats(poorer),beforePay);
pick(poorer,'funded');assert.equal(poorer.state.player.silver,beforePay.silver-24);assert.equal(poorer.state.sites.reedmoor.stock,store+12);
const accounts=createGame();visit(accounts,'saltport');offer(accounts,'accounts','audit');
visit(accounts,'westgate');const bribed=createGame(accounts.save());const port=accounts.state.sites.saltport.faction;
talk(bribed,'oswin','story-accounts');const beforeBribe=stats(bribed);pick(bribed,'bribe');assert.equal(bribed.state.player.silver,beforeBribe.silver+68);assert.equal(bribed.state.player.renown,beforeBribe.renown-3);assert.equal(standing(bribed.state,port),-12);
visit(bribed,'saltport');assert.match(talk(bribed,'sela').line,/你收的那一份/);
talk(accounts,'oswin','story-accounts');pick(accounts,'copy');assert.equal(accounts.state.stories.accounts.phase,'return');assert.equal(storyItem('accounts',accounts.state.stories.accounts),'盖印的账页');
const signed=createGame(accounts.save());visit(signed,'saltport');talk(signed,'sela','story-accounts');pick(signed,'returned');assert.equal(standing(signed.state,port),8);
const postal=createGame();talk(postal,'perrin','post');pick(postal,'act-contract');const legacy=JSON.parse(postal.save());delete legacy.stories;
const savedMail=createGame(legacy),target=savedMail.state.contract.target;assert.deepEqual(savedMail.state.stories,{});
visit(savedMail,target);talk(savedMail,postalClerk(target),'post');pick(savedMail,'act-deliver');assert.equal(savedMail.state.contract,null);assert.equal(savedMail.state.contractCount,1);
const crown=createGame();
for(const [stage,action] of ['audience','provision','council','pact','muster','pact','crown'].entries()){
  const who=MAIN_SPEAKERS[stage];visit(crown,RESIDENTS[who].site);talk(crown,who,'main');
  const before=crown.state.stage;pick(crown,'ask');assert.equal(crown.state.stage,before);pick(crown,'continue');pick(crown,'act-'+action);
  assert.equal(crown.state.stage,before+1);
}
assert.ok(crown.state.won);
const bounty=createGame();ok(bounty.act('audience','ravenhold'));ok(bounty.act('swear','ravenhold'));bounty.state.player.renown=40;
for(let i=0;i<4;i++)ok(bounty.act('recruit','ravenhold'));
visit(bounty,'westgate');offer(bounty,'riders','patrol');assert.equal(objective('riders',bounty.state.stories.riders).party,'redlance');
assert.equal(bounty.dialogue.choose('bounty').ok,false);
bounty.dialogue.close();const foe='redlance';
for(let i=0;i<1500&&!bounty.fieldReadiness(foe).canFight;i++){
  if(!bounty.state.player.pursuit&&bounty.fieldReadiness(foe).canIntercept)ok(bounty.intercept(foe));
  bounty.tick(.15);
}
const config=ok(bounty.beginFieldBattle(foe)).battle,fight=createSkirmish(config);
assert.ok(!bounty.dialogue.open('oswin').ok);fight.command('all',{order:'advance'});
for(let i=0;i<6000&&!fight.outcome;i++)fight.update(.025,{});
assert.equal(fight.outcome,'victory');ok(bounty.resolveBattle(config.siteId,{token:config.token,outcome:fight.outcome,report:fight.report()}));
assert.equal(bounty.state.stories.riders.phase,'return');visit(bounty,'westgate');talk(bounty,'oswin','story-riders');const wage=bounty.state.player.silver;
pick(bounty,'bounty');assert.equal(bounty.state.player.silver,wage+70);
const road=createGame(),trader=road.state.npcs.find(n=>n.id==='mara');assert.equal(road.dialogue.open('mara').ok,false);
Object.assign(road.state.player,{x:trader.x,z:trader.z,at:null});talk(road,'mara');
assert.match(pick(road,'road').view.line,new RegExp(SITES.find(s=>s.id===trader.target).name));pick(road,'back');
const supplies=stats(road);pick(road,'service');assert.equal(road.state.player.silver,supplies.silver-9);assert.equal(road.state.player.food,supplies.food+5);
talk(road,'mara');assert.equal(road.dialogue.choose('service').ok,false);
assert.equal(Object.keys(STORIES).length,4);
console.log('已验证 11 位居民、行商对话、七个主线环节、四项人物委托、急件期限、主动解约、两种账册结局、实战领赏、旧驿件迁移及重复领奖拦截。');
