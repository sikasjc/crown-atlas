import {createGame,SITES} from './simulation.js';
import {seaName} from './maritime.js';

export const campaignSlots=[1,2,3];
export function campaignKey(slot){
  if(!campaignSlots.includes(slot))throw Error('这项战役存档不存在。');
  // The first shelf is the original campaign, including saves written before the title screen.
  return 'crown-chronicles.campaign.v1'+(slot===1?'':'.'+slot);
}
export function screenRoute(hash){
  const params=new URLSearchParams(hash.replace(/^#/,''));
  const slot=campaignSlots.find(n=>String(n)===params.get('campaign'))||null;
  return {slot,lesson:params.get('lesson')};
}
export function screenHash(slot,lesson){
  const params=new URLSearchParams();
  if(lesson)params.set('lesson',lesson);
  if(campaignSlots.includes(slot))params.set('campaign',String(slot));
  return params.toString();
}
export function visitScreen(hash=''){
  const url=new URL(location.href);url.hash=hash;
  history.replaceState(history.state,'',url);location.reload();
}
export function readSlot(key){
  if(Object.hasOwn(history.state?.crownSlots||{},key))return history.state.crownSlots[key];
  return localStorage.getItem(key);
}
export function writeSlot(key,value){
  try{
    localStorage.setItem(key,value);
    if(Object.hasOwn(history.state?.crownSlots||{},key)){
      const slots={...history.state.crownSlots};delete slots[key];
      history.replaceState({...history.state,crownSlots:slots},'');
    }
    return true;
  }catch{
    // The current history entry also survives chapter changes when browser storage is unavailable.
    history.replaceState({...history.state,crownSlots:{...history.state?.crownSlots,[key]:value}},'');
    return false;
  }
}
export function setting(name,defaultValue){
  try{const value=readSlot('crown-chronicles.'+name);return value==null?defaultValue:value==='1';}
  catch{return defaultValue;}
}
export function setSetting(name,value){
  return writeSlot('crown-chronicles.'+name,value?'1':'0');
}
function snapshot(slot){
  try{return readSlot(campaignKey(slot));}catch{return null;}
}
export function readCampaign(raw){
  if(typeof raw!=='string'||!raw.trim())throw Error('存档文件为空。');
  const game=createGame(raw),s=game.state;
  if(s.tutorial)throw Error('这是一份教程进度，请在新手教程中继续。');
  const here=SITES.find(site=>site.id===s.player.at);
  const place=s.sea.aboard?seaName(s.player.x,s.player.z):here?.name||'行军途中';
  const mission=s.won?'诸领加冕':game.quest().title;
  return {game,place,mission};
}
export function campaignFile(slot){
  const raw=snapshot(slot);
  if(raw===null)return {slot,raw,status:'empty'};
  try{return {slot,raw,status:'ready',...readCampaign(raw)};}
  catch(error){
    // A campaign written by another release stays on its shelf. It can still be exported, but not loaded.
    return error.name==='SaveVersionMismatch'?{slot,raw,status:'outdated',version:error.found}:{slot,raw,status:'damaged'};
  }
}
export function writeCampaign(slot,expected,raw){
  if(snapshot(slot)!==expected){
    const error=new Error('这份存档已在其他页面更新。请返回主菜单重新读取。');
    error.name='CampaignConflict';throw error;
  }
  return writeSlot(campaignKey(slot),raw);
}
