import { TROOP_TREE, RECRUITS, enlistTroops } from './troop-tree.js';
import { regionView, REGIONAL_BATCH, REGIONAL_PRICE } from './regions.js';
import { musterBar } from './renown.js';
export { playerRoster, applyRosterLosses } from './troop-tree.js';
export const PLAYER_HOUSE = '瓦伦家族';
export const FREE_BANNER = '鸦旗领';

export function claimantFaction(state) {
  return state.player.faction ??= FREE_BANNER;
}
export const ARMS = {
  infantry: {formation:'步兵', name:'剑盾步兵', icon:'shield', role:'持盾近战，适合坚守阵线', batch:3, price:18},
  spear: {formation:'枪兵', name:'长枪兵', icon:'spear', role:'枪列迎敌，阻击骑兵冲锋', batch:3, price:24},
  archer: {formation:'弓兵', name:'弓箭手', icon:'bow', role:'从后列射击，需要近战保护', batch:2, price:22},
  knight: {formation:'骑兵', name:'重装骑士', icon:'horse', role:'骑马突击，适合从侧翼切入', batch:1, price:28}
};
for(const [arm,id] of Object.entries(RECRUITS))ARMS[arm].recruitName=TROOP_TREE[id].name;

export function recruitmentReason(state, siteId = state.player.at) {
  const market = state.sites[siteId];
  if (!state.player.faction) return '你尚未加入势力。可在市镇军务中雇用独立佣兵，或在领地宣誓效忠。';
  if (!market || state.sea?.aboard) return '请先抵达本家领地征兵。';
  if (market.faction !== state.player.faction) return '此地由' + market.faction + '统治，只有所属势力的领地可以征兵。';
  return '';
}

export function recruitDetail(state, kind) {
  if (!Object.hasOwn(ARMS,kind)) return '未知的兵种。';
  const unit = ARMS[kind], reason = recruitmentReason(state);
  if (reason) return reason;
  if (state.sites[state.player.at].garrison < unit.batch) return '当地可供招募的驻军不足 '+unit.batch+' 人。';
  if (state.player.silver < unit.price) return '尚缺 '+(unit.price-state.player.silver)+' 银币（需 '+unit.price+' 银币）。';
  const full = musterBar(state,unit.batch);
  return full ? full+'。' : '';
}

export function recruitArm(state, kind) {
  const reason = recruitDetail(state, kind);
  if (reason) return {ok:false, message:reason};
  const p = state.player, unit = ARMS[kind];
  enlistTroops(state,RECRUITS[kind],unit.batch);
  p.silver -= unit.price;
  state.sites[p.at].garrison -= unit.batch;
  const message = unit.batch+' 名'+unit.recruitName+'加入了你的队伍。';
  state.logs.unshift({id:state.nextLog++, day:state.day, kind:'army', text:message});
  if (state.logs.length > 60) state.logs.pop();
  return {ok:true, message};
}

// The soldiers a country is known for can be raised only in its own holdings, by whoever holds them.
export function regionalDetail(state) {
  const reason = recruitmentReason(state), region = regionView(state.player.at);
  if (reason) return reason;
  if (!region) return '此地没有自成一格的兵种。';
  if (state.sites[state.player.at].garrison < REGIONAL_BATCH + 6) return '当地驻军太少，抽不出老兵（须多于 '+(REGIONAL_BATCH+6)+' 人）。';
  if (state.player.silver < REGIONAL_PRICE) return '尚缺 '+(REGIONAL_PRICE-state.player.silver)+' 银币（需 '+REGIONAL_PRICE+' 银币）。';
  const full = musterBar(state,REGIONAL_BATCH);
  return full ? full+'。' : '';
}
export function recruitRegional(state) {
  const reason = regionalDetail(state);
  if (reason) return {ok:false, message:reason};
  const p = state.player, region = regionView(p.at);
  enlistTroops(state,region.troop,REGIONAL_BATCH);
  p.silver -= REGIONAL_PRICE;
  state.sites[p.at].garrison -= REGIONAL_BATCH;
  const message = REGIONAL_BATCH+' 名'+region.troopName+'从'+region.name+'的驻军里应募，加入了你的队伍。';
  state.logs.unshift({id:state.nextLog++, day:state.day, kind:'army', text:message});
  if (state.logs.length > 60) state.logs.pop();
  return {ok:true, message};
}
