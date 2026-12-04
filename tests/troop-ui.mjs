import assert from 'node:assert/strict';
import { createGame } from '../dist/simulation.js';
import { militaryContent, rememberBattle } from '../dist/military.js';
import { TROOP_TREE } from '../dist/troop-tree.js';
import { ARMS } from '../dist/army.js';

const game=createGame(),s=game.state;
const training=()=>militaryContent(game,'training-levy');
assert.equal((training().match(/class="troop-node/g)||[]).length,Object.keys(TROOP_TREE).length);
for(const id of TROOP_TREE.levy.next)assert.match(training(),new RegExp('data-command="promote:levy:'+id+'"[^>]* disabled'));
const home=s.sites[s.player.at];
home.faction='潮汐商盟';s.relations[home.faction]=true;
assert.equal((militaryContent(game,'army').match(/data-command="muster:[^"]+" disabled/g)||[]).length,5);
const recruits=s.player.troopBands.find(b=>b.id==='levy');recruits.xp=TROOP_TREE.levy.xpNeeded;
s.player.silver=TROOP_TREE.bowman.price*2;
assert.match(training(),/data-command="promote:levy:bowman" data-count="2"/);
assert.match(militaryContent(game,'training-bowman'),/data-command="promote:bowman:crossbow"/);
assert.doesNotMatch(militaryContent(game,'training-crossbow'),/data-command="promote:/);

const byType=Object.fromEntries(Object.keys(ARMS).map(id=>[id,{deployed:1,fallen:0,routed:0}]));
const report={friendly:{byType},enemy:{byType},duration:20,orders:3,heroKills:1};
rememberBattle(s,{title:'领地争夺战'},{outcome:'victory',report},
  {message:'领地易主。',delta:{},training:{trained:4,xpPerSoldier:12,totalXp:35}});
assert.deepEqual(s.fieldReport.training,{trained:4,totalXp:35});
assert.match(militaryContent(game,'report'),/4 名参战生还者合计获得 35 点经验/);
assert.deepEqual(s.fieldReport.units.map(row=>row[0]),Object.values(ARMS).map(a=>a.formation));
delete s.fieldReport.training;
assert.doesNotMatch(militaryContent(game,'report'),/合计获得|undefined/);
console.log('晋升树与分支、异势力编制限制、批量价格上限、实际经验战报与旧战报显示均通过。');
