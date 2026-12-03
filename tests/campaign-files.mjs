import assert from 'node:assert/strict';
import {createGame} from '../dist/simulation.js';
import {newLesson} from '../dist/academy.js';
import {campaignKey,campaignSlots,campaignFile,readCampaign,writeCampaign,screenRoute,screenHash,setting,setSetting} from '../dist/campaign-files.js';

const persisted=new Map();
let available=true;
const store={
  getItem(key){if(!available)throw Error('浏览器存储不可用');return persisted.get(key)??null;},
  setItem(key,value){if(!available)throw Error('浏览器存储不可用');persisted.set(key,value);}
};
Object.defineProperty(globalThis,'localStorage',{value:store,configurable:true});
globalThis.history={state:null,replaceState(value){this.state=value;}};
const original=createGame(),old=JSON.parse(original.save());
delete old.player.troopBands;delete old.player.faction;
const oldRaw=JSON.stringify(old);
persisted.set('crown-chronicles.campaign.v1',oldRaw);
const [first,second,third]=campaignSlots.map(campaignFile);
assert.equal(first.status,'ready');assert.equal(first.raw,oldRaw);assert.equal(first.place,'鸦冠城');
assert.equal(first.game.state.player.faction,'瓦伦家族');assert.equal(first.mission,'鸦冠之誓');
assert.equal(persisted.get(campaignKey(1)),oldRaw);assert.equal(second.status,'empty');assert.equal(third.status,'empty');
const fresh=original.save();
assert.ok(writeCampaign(2,null,fresh));assert.equal(campaignFile(2).game.state.player.faction,null);
assert.throws(()=>writeCampaign(2,null,oldRaw),{name:'CampaignConflict'});
assert.equal(campaignFile(2).raw,fresh);
persisted.set(campaignKey(3),'损坏的存档');
assert.equal(campaignFile(3).status,'damaged');assert.equal(campaignFile(3).raw,'损坏的存档');
assert.ok(writeCampaign(3,'损坏的存档',fresh));assert.equal(campaignFile(1).raw,oldRaw);
assert.throws(()=>readCampaign(newLesson('courier').save()));assert.throws(()=>readCampaign('null'));
assert.deepEqual(screenRoute(''),{slot:null,lesson:null});
for(const slot of campaignSlots){
  assert.deepEqual(screenRoute('#'+screenHash(slot)),{slot,lesson:null});
  assert.deepEqual(screenRoute('#'+screenHash(slot,'estate')),{slot,lesson:'estate'});
}
assert.deepEqual(screenRoute('#lesson=estate'),{slot:null,lesson:'estate'});assert.equal(screenRoute('#campaign=4').slot,null);
assert.equal(setting('sound',false),false);assert.ok(setSetting('sound',true));assert.equal(setting('sound',false),true);
available=false;
assert.equal(writeCampaign(1,null,fresh),false);assert.equal(campaignFile(1).game.state.player.faction,null);
assert.equal(setSetting('labels',false),false);assert.equal(setting('labels',true),false);
available=true;
assert.ok(writeCampaign(1,fresh,oldRaw));assert.equal(persisted.get(campaignKey(1)),oldRaw);
assert.ok(!Object.hasOwn(history.state.crownSlots,campaignKey(1)));
console.log('主菜单三个存档位、旧档只读预览、覆盖冲突、战役导入校验、教程往返地址、共享设置及标签页存档通过。');
