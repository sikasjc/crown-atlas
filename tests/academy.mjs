import assert from 'node:assert/strict';
import {LESSONS,newLesson,recordLesson,currentTask,lessonStateValid} from '../dist/academy.js';
import {createGame} from '../dist/simulation.js';
import {createCourt} from '../dist/court.js';
import {createSkirmish} from '../dist/battle-rules.js';
import {createSiege} from '../dist/siege-rules.js';
import {createSeaFight} from '../dist/naval-rules.js';
import {promoteTroops} from '../dist/troop-tree.js';
import {assault} from './helpers/siege.mjs';

const ok=r=>{assert.ok(r.ok,r.message);return r;};
function setup(id){
  const original=newLesson(id);
  const g=createGame(original.save());assert.ok(lessonStateValid(g.state,id));
  assert.ok(currentTask(g.state));assert.equal(g.state.tutorial.certified,false);
  return g;
}
const observe=(g,type,detail={})=>recordLesson(g.state,type?{type,...detail}:undefined);
function act(g,id){const site=g.state.player.at;const r=ok(g.act(id,site));observe(g,'act',{id,site});return r;}
function talk(g,actor,topic,reply){
  ok(g.dialogue.open(actor,topic));ok(g.dialogue.choose(reply));g.dialogue.close();observe(g);
}
function until(g,test){
  g.state.speed=1;
  for(let i=0;i<1500&&!test();i++){g.tick(.12);observe(g);}
  assert.ok(test(),'预期的战役状态未出现 · '+g.state.tutorial.id);
}
function travel(g,id){
  ok(g.travel(id));until(g,()=>{if(g.state.encounter){ok(g.evade());ok(g.travel(id));}return g.state.player.at===id;});observe(g);
}
function done(g){
  const restored=createGame(g.save());assert.ok(lessonStateValid(restored.state,g.state.tutorial.id));
  assert.equal(currentTask(restored.state),undefined,g.state.tutorial.id+' · 未完成 '+currentTask(restored.state)?.id);
  assert.equal(restored.state.tutorial.certified,true);
  assert.equal(observe(restored,'journal'),false,'重复报告不得再次完成任务');
}
const regular=createGame(),normal=regular.save();
assert.equal(LESSONS.length,10);assert.equal(new Set(LESSONS.map(c=>c.id)).size,LESSONS.length);
for(const l of LESSONS)assert.equal(new Set(l.steps.map(t=>t.id)).size,l.steps.length);
const intro=setup('arrival');assert.equal(observe(intro,'not-an-action'),false);
observe(intro,'locate');observe(intro,'journal');talk(intro,'isolde','main','act-audience');done(intro);
const parcel=setup('courier');
assert.equal(parcel.dialogue.open('brida').ok,false);talk(parcel,'perrin','story-medicine','accept-steady');
const progress=JSON.parse(parcel.save());assert.ok(lessonStateValid(progress,'courier'));assert.equal(currentTask(progress).id,'arrive');
assert.ok(!lessonStateValid({...progress,tutorial:{...progress.tutorial,marks:{deliver:20}}},'courier'));
travel(parcel,'ashford');talk(parcel,'brida','story-medicine','gift');done(parcel);
const manor=setup('estate');act(manor,'buy-stock');act(manor,'work');talk(manor,'bram','greeting','service');act(manor,'estate');
assert.ok(!manor.state.tutorial.marks.rent);const funds=manor.state.player.silver;
until(manor,()=>manor.state.day===8);assert.equal(manor.state.season,'夏季');assert.equal(manor.state.player.silver,funds+5);observe(manor,'survey',{site:'goldfield'});done(manor);
const army=setup('oath');assert.ok(!army.act('recruit','ravenhold').ok);
act(army,'hire');act(army,'swear');act(army,'recruit');const court=createCourt(army);
ok(court.act('relief'));observe(army);ok(court.act('marry1'));observe(army);done(army);
const field=setup('field');observe(field,'scout',{id:'redlance'});ok(field.intercept('redlance'));until(field,()=>field.fieldReadiness('redlance').canFight);
const fieldBattle=ok(field.beginFieldBattle('redlance')).battle,fight=createSkirmish(fieldBattle);
fight.command('all',{order:'advance'});for(let i=0;i<7000&&!fight.outcome;i++)fight.update(.025,{});
assert.equal(fight.outcome,'victory');const result={token:fieldBattle.token,outcome:fight.outcome,report:fight.report()};
ok(field.resolveBattle(fieldBattle.siteId,result));observe(field,'land-result',{config:fieldBattle,result});
ok(promoteTroops(field.state,'levy','swordsman'));observe(field,'promote');done(field);
for(const method of ['ram','ladder']){
  const attack=setup('siege');act(attack,'build-'+method);travel(attack,'westgate');const config=act(attack,'conquer').battle;
  const result=assault(config,method);assert.equal(result.outcome,'victory');ok(attack.resolveBattle(config.siteId,result));
  observe(attack,'land-result',{config,result});observe(attack,'diplomacy');assert.equal(attack.state.favor['灰杉家族'],-45);done(attack);
}
const defense=setup('defense');act(defense,'reinforce');until(defense,()=>defense.state.encounter?.reason==='defense');
const protect=ok(defense.beginFieldBattle(defense.state.encounter.npcId)).battle,guard=createSiege(protect);
guard.start();guard.command('gate');for(let i=0;i<2600&&!guard.outcome;i++){guard.command('volley');if(guard.state.gateBroken||guard.state.wallTaken)guard.command('keep');guard.update(.09);}
assert.equal(guard.outcome,'victory');const defended={token:protect.token,outcome:guard.outcome,report:guard.report()};
ok(defense.resolveBattle(protect.siteId,defended));observe(defense,'land-result',{config:protect,result:defended});done(defense);
const trade=setup('voyage');act(trade,'buy-cloth');assert.equal(trade.sea.embark().ok,false,'教程也要先买船');ok(trade.sea.charter());ok(trade.sea.embark());observe(trade);
ok(trade.travel('northhaven'));until(trade,()=>!trade.state.sea.destination&&trade.sea.nearPort()==='northhaven');
ok(trade.sea.dock());observe(trade);act(trade,'sell-cloth');done(trade);
const fleet=setup('naval');ok(fleet.sea.buyShip('galley'));observe(fleet);ok(fleet.sea.embark());observe(fleet);ok(fleet.sea.pursue('blackfin'));
until(fleet,()=>fleet.state.sea.encounter==='blackfin');const cfg=ok(fleet.sea.beginBattle('blackfin')).battle,naval=createSeaFight(cfg);
naval.setSignal('advance');naval.start();for(let i=0;i<14000&&!naval.outcome;i++)naval.step(.033,{});
assert.equal(naval.outcome,'victory');const seaReport=naval.report();ok(fleet.sea.resolveBattle(seaReport));observe(fleet,'sea-result',{result:seaReport});done(fleet);
const last=setup('crown');talk(last,'runa','main','act-pact');travel(last,'ravenhold');talk(last,'isolde','main','act-crown');assert.ok(last.state.won);done(last);
const repeated=newLesson('crown',true);assert.ok(repeated.state.tutorial.certified);assert.equal(currentTask(repeated.state).id,'crown');
assert.equal(regular.save(),normal);assert.ok(!regular.state.tutorial);
console.log('十节课程已通过实际游戏动作完成，涵盖行军、对话、委托、庄园、外交、募兵晋升、野战、两种破城路线、反攻守城、海贸、海战及加冕。课程隔离、复习与读档也已验证。');
