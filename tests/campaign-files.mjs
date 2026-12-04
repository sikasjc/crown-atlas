import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,GAME_VERSION} from '../dist/simulation.js';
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
// The page shows the same release that new saves record.
const page=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
assert.ok(page.includes('id="release-version">'+GAME_VERSION+'<'),'页面版本号须与存档版本 '+GAME_VERSION+' 一致');
// Saves before v1.2.0 carried a format number in place of the release. They stay on the shelf, exportable but not loadable.
const original=createGame(),fresh=original.save(),old=JSON.parse(fresh);
old.version=2;
const oldRaw=JSON.stringify(old);
persisted.set('crown-chronicles.campaign.v1',oldRaw);
const [first,second,third]=campaignSlots.map(campaignFile);
assert.equal(first.status,'outdated');assert.equal(first.version,'旧版');assert.equal(first.raw,oldRaw);assert.equal(first.game,undefined);
assert.throws(()=>readCampaign(oldRaw),{name:'SaveVersionMismatch',message:'存档版本（旧版）与当前版本（'+GAME_VERSION+'）不符，无法加载。'});
assert.equal(persisted.get(campaignKey(1)),oldRaw);assert.equal(second.status,'empty');assert.equal(third.status,'empty');
assert.ok(writeCampaign(2,null,fresh));
const ready=campaignFile(2);
assert.equal(ready.status,'ready');assert.equal(ready.game.state.player.faction,null);assert.equal(ready.place,'鸦冠城');assert.equal(ready.mission,'鸦冠之誓');
assert.throws(()=>writeCampaign(2,null,oldRaw),{name:'CampaignConflict'});
assert.equal(campaignFile(2).raw,fresh);
persisted.set(campaignKey(3),'损坏的存档');
assert.equal(campaignFile(3).status,'damaged');assert.equal(campaignFile(3).raw,'损坏的存档');
assert.ok(writeCampaign(3,'损坏的存档',fresh));assert.equal(campaignFile(1).raw,oldRaw);
const later=JSON.parse(fresh);later.version='v9.0.0';
assert.ok(writeCampaign(3,fresh,JSON.stringify(later)));
assert.equal(campaignFile(3).status,'outdated');assert.equal(campaignFile(3).version,'v9.0.0');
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
console.log('页面与存档版本一致、主菜单三个存档位、版本不符的存档拒绝读取、覆盖冲突、战役导入校验、教程往返地址、共享设置及标签页存档通过。');
