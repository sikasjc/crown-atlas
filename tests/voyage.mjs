import assert from 'node:assert/strict';
import {createGame} from '../dist/simulation.js';
import {standing} from '../dist/diplomacy.js';
import {VOYAGE_STEPS} from '../dist/voyage.js';
import {voyageChain} from '../dist/harbor-ui.js';
import {newLesson} from '../dist/academy.js';

const ok=r=>{assert.ok(r.ok,r.message);return r;};
const text=html=>html.replace(/<svg[\s\S]*?<\/svg>/g,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
function landTravel(game,id){
  ok(game.travel(id));
  for(let i=0;i<400&&game.state.player.destination;i++){if(game.state.encounter){ok(game.evade());ok(game.travel(id));}game.tick(.2);}
  assert.equal(game.state.player.at,id);
}
function passage(game,id){
  ok(game.travel(id));
  for(let i=0;i<800&&game.sea.nearPort()!==id;i++){game.tick(.2);if(game.state.sea.encounter){ok(game.sea.evade());ok(game.travel(id));}}
  assert.equal(game.sea.nearPort(),id);
  ok(game.sea.dock());
}

const game=createGame(),s=game.state,p=s.player;
assert.deepEqual(s.voyage,{done:{},closed:null});
assert.equal(VOYAGE_STEPS.length,5);
const card=text(voyageChain(game));
assert.match(card,/东境航海/);assert.match(card,/0 \/ 5/);assert.match(voyageChain(game),/class="current"><i><\/i><span><strong>置船出海/);
assert.doesNotMatch(card,/undefined|NaN/);

// A warship bought at the yard and the first sailing each complete their step once.
landTravel(game,'saltport');
const league=standing(s,'潮汐商盟'),funds=p.silver;
const bought=ok(game.sea.buyShip('galley'));
assert.match(bought.message,/组建护航船队/);
assert.equal(standing(s,'潮汐商盟'),league+4);
assert.ok(p.silver<funds,'护航奖励不发银币，购船花费照常扣除');
assert.equal(s.voyage.done.escort,s.day);
const fame=p.renown;
assert.match(ok(game.sea.embark()).message,/置船出海/);
assert.equal(p.renown,fame+2);
ok(game.sea.dock());
assert.doesNotMatch(ok(game.sea.embark()).message,/东境航海/,'同一步奖励只发一次');
ok(game.sea.dock());

// Cloth carried by ship to North Haven completes the first sea trade; selling at home does not.
ok(game.act('buy-cloth','saltport'));
assert.doesNotMatch(ok(game.act('sell-cloth','saltport')).message,/东境航海/);
ok(game.act('buy-cloth','saltport'));
ok(game.sea.embark());passage(game,'northhaven');
const purse=p.silver,trade=ok(game.act('sell-cloth','northhaven'));
assert.match(trade.message,/第一笔海贸/);
assert.equal(s.voyage.done.cargo,s.day);
assert.ok(p.silver>=purse+24);

// Trading with a merchant fleet at sea.
ok(game.sea.embark());
const merchant=s.sea.fleets.find(f=>f.role==='merchant');
Object.assign(merchant,{x:p.x,z:p.z,route:[],cargo:5,ware:'stock'});
assert.match(ok(game.sea.trade(merchant.id)).message,/海上交易/);
assert.equal(text(voyageChain(game)).includes('4 / 5'),true);

// A saved and reloaded chain keeps its progress; damaged entries are dropped.
const copy=createGame(game.save());
assert.deepEqual(copy.state.voyage,s.voyage);
const damaged=JSON.parse(game.save());
damaged.voyage.done.pirates=-3;damaged.voyage.done.ghost=2;damaged.voyage.done.claim='晨潮';damaged.voyage.closed=5;
const mended=createGame(JSON.stringify(damaged)).state.voyage;
assert.deepEqual(Object.keys(mended.done).sort(),['barter','cargo','escort']);
assert.equal(mended.closed,null);

// Beating the Blackfin raiders closes the chain.
const pirate=s.sea.fleets.find(f=>f.id==='blackfin');
Object.assign(pirate,{x:p.x,z:p.z,route:[],wait:0,grace:0});
const {battle}=ok(game.sea.beginBattle('blackfin'));
const before=p.renown,north=standing(s,'灰杉家族');
const won=ok(game.sea.resolveBattle({token:battle.token,outcome:'victory',allies:battle.allies.map(u=>({id:u.id,hp:u.hp})),enemies:battle.enemies.map(u=>({id:u.id,hp:0}))}));
assert.match(won.message,/驱逐黑鳍/);assert.match(won.message,/全部完成/);
assert.equal(p.renown,before+4+6,'海战奖励与任务链奖励分别结算');
assert.equal(standing(s,'灰杉家族'),north+4);
assert.equal(s.voyage.closed,s.day);
assert.ok(s.logs.some(line=>line.text.includes('东境航海任务链全部完成')));
const closed=text(voyageChain(game));
assert.match(closed,/已全部完成/);assert.match(closed,/回顾五段航程/);

// A missing or damaged record starts the chain afresh, and nothing is paid twice.
const bare=JSON.parse(game.save());delete bare.voyage;bare.player.renown=40;
const restarted=createGame(JSON.stringify(bare)).state;
assert.deepEqual(restarted.voyage,{done:{},closed:null});
assert.equal(restarted.player.renown,40);
const undated=JSON.parse(game.save());undated.voyage.done.claim=0;
assert.equal(createGame(JSON.stringify(undated)).state.voyage.done.claim,undefined,'航程须记在战役中的某一日');

// Practice lessons keep their own resources, so the chain stays still while a lesson runs.
const lesson=newLesson('voyage'),practice=lesson.state;
ok(lesson.act('buy-cloth','saltport'));ok(lesson.sea.charter());ok(lesson.sea.embark());
assert.deepEqual(practice.voyage.done,{});
console.log('东境航海任务链：五段航程、一次性奖励、缺失记录重置、存档恢复与教程隔离均通过。');
