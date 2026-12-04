import { ARMS, playerRoster, recruitDetail, recruitmentReason, regionalDetail } from './army.js';
import { regionView, REGIONAL_BATCH, REGIONAL_PRICE, ENEMY_HOME } from './regions.js';
import { HOME_GROUND } from './troop-tree.js';
import { icon } from './art.js';
import { fortificationLevel } from './siege-campaign.js';
import { SITES } from './simulation.js';
import { trainingContent } from './troop-ledger.js';

const escape = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct = factor=>Math.round(factor*100)+'%';
export const signed = n=>(n>0?'+':'')+n;
function orderButton(command,title,detail='',primary=false,disabled=false) {
  return '<button class="row-button'+(primary?' enemy-order':'')+'" data-command="'+escape(command)+'" '+(disabled?'disabled':'')+'><span>'+escape(title)+(detail?'<small>'+escape(detail)+'</small>':'')+'</span>'+icon('right',14)+'</button>';
}
function metrics(items) {
  return '<div class="status-line">'+items.map(([title,value])=>'<div><small>'+escape(title)+'</small><strong>'+escape(value)+'</strong></div>').join('')+'</div>';
}
export function marchDetails(status) {
  const moraleRate=Math.round(status.moraleRate*60*10)/10;
  const moraleTrend=moraleRate>0?'缓慢回升（'+signed(moraleRate)+'/分）':moraleRate<0?'持续消耗（'+signed(moraleRate)+'/分）':'保持平稳';
  return metrics([['行军速度',status.speed.toFixed(1)],['士气',Math.round(status.morale)+' / 100'],['有效战力',Math.round(status.power)]])+
    '<p>当前地形：'+escape(status.terrain)+' · 移速为基准 '+pct(status.speedFactor)+'，战力为基准 '+pct(status.powerFactor)+'；行军士气'+moraleTrend+'。</p>'+
    (status.homeMen?'<p class="home-ground">'+icon('flag',13)+' 主场地形：队中 '+status.homeMen+' 名士兵熟悉'+escape(status.biome)+'，生命 +'+Math.round((HOME_GROUND.hp-1)*100)+'%、伤害 +'+Math.round((HOME_GROUND.damage-1)*100)+'%，全队行军随之加快。</p>':'');
}

const fieldDistance=d=>Math.round(d*4)+' 里';
export function contactContent(game,npc,encounter=false) {
  const state=game.state, info=game.fieldReadiness(npc.id), own=game.marchStatus(), enemy=game.marchStatus(npc);
  const defend=encounter&&state.encounter?.reason==='defense';
  const site=npc.reclaim?SITES.find(s=>s.id===npc.target):null;
  const walled=site&&fortificationLevel(site,state.sites[site.id])>0;
  const title=defend?'领地遭到反攻':encounter?(state.encounter.reason==='ambush'?'敌军逼近':'截获敌军'):'斥候回报';
  const summary=defend?npc.faction+'的收复军已抵近'+site.name+'。你可以'+(walled?'登墙守城':'带队出阵迎敌')+'，也可将防务交由当地 '+state.sites[site.id].garrison+' 名驻军自行迎战。':
    encounter?'两军已进入交战距离。可以当即列阵迎战，也可以避开此次交锋。':
    (info.canFight?'敌军就在近处，可就地展开阵势迎战。':info.canIntercept?'可以率队追截，斥候将持续回报敌军行踪。':info.reason);
  return '<div class="report-enemy"><i>'+icon('swords',20)+'</i><div><small>'+title+' · '+escape(npc.faction)+'</small><h3>'+escape(npc.name)+'</h3></div></div>'+
    '<p class="contact-brief">'+escape(summary)+'</p>'+
    metrics([['敌我距离',fieldDistance(info.distance)],['敌军兵力',enemy.troops],['敌军战力',Math.round(enemy.power)]])+
    '<p>'+escape(npc.name)+'位于'+escape(enemy.terrain)+'，士气 '+Math.round(enemy.morale)+'。你的部队位于'+escape(own.terrain)+'，士气 '+Math.round(own.morale)+'，当前战力 '+Math.round(own.power)+'。</p>'+
    (enemy.homeGround?'<p class="home-ground foe">'+icon('flag',13)+' '+escape(npc.faction)+'的部队熟悉'+escape(enemy.biome)+'，在这里战力 +'+Math.round((ENEMY_HOME-1)*100)+'%。把他们引到别的地形再打更有利。</p>':'')+
    (own.homeMen?'<p class="home-ground">'+icon('flag',13)+' 你有 '+own.homeMen+' 名士兵在'+escape(own.biome)+'上是主场。</p>':'')+
    (info.canFight?orderButton('fight:'+npc.id,defend?(walled?'布防城墙':'出击迎敌'):'布阵迎战',defend?'亲自率队抵御收复军':'在交锋地点展开野战',true):
      orderButton('pursue:'+npc.id,info.cooldown>0?'敌军正在整编':'追踪并截击',info.canIntercept?'自动前往敌军所在位置':info.reason,true,!info.canIntercept))+
    (encounter?orderButton('evade',defend?'交由驻军守城':'避开交锋',defend?'驻军和收复军将按实际兵力决定胜负':'士气 −2，脱离接触并返回大地图'):orderButton('npcmap:'+npc.id,'定位敌军','',''));
}
function scoutPage(game) {
  const enemies=game.state.npcs.filter(n=>game.isHostile(n.id)).sort((a,b)=>game.fieldReadiness(a.id).distance-game.fieldReadiness(b.id).distance);
  return enemies.length?enemies.map(n=>{
    const m=game.marchStatus(n), info=game.fieldReadiness(n.id);
    return '<div class="scout-entry"><div class="report-enemy"><i>'+icon('swords',20)+'</i><div><small>'+escape(n.faction)+' · '+escape(m.terrain)+'</small><h3>'+escape(n.name)+'</h3></div><span class="range-tag">'+fieldDistance(info.distance)+'</span></div>'+
      '<div class="scout-stats"><span>兵力 <b>'+m.troops+'</b></span><span>士气 <b>'+Math.round(m.morale)+'</b></span><span>战力 <b>'+Math.round(m.power)+'</b></span></div>'+
      orderButton('npc:'+n.id,info.canFight?'查看接战位置':'查看敌军行踪',info.cooldown>0?'哨探回报敌军正在整编':n.task,false)+'</div>';
  }).join(''):'<p>斥候尚未发现敌对部队。</p>';
}
function rosterPage(game) {
  const s=game.state, army=playerRoster(s), status=game.marchStatus();
  const barred=recruitmentReason(s);
  return '<div class="training-overview"><strong>军中编制</strong><span>'+s.player.troops+(s.tutorial?'':' / '+game.fame().cap)+' 人'+(s.tutorial?'':' · '+game.fame().rank.name)+'</span></div>'+
    '<div class="train-count">'+icon('castle',16)+' 攻城辎重 · 冲车 '+(s.player.siegeEngines?.ram||0)+' 架 · 云梯 '+(s.player.siegeEngines?.ladder||0)+' 架</div><div class="army-grid">'+Object.entries(ARMS).map(([id,a])=>'<div class="arm-count" title="'+a.role+'">'+icon(a.icon,22)+'<small>'+a.formation+'</small><strong>'+army[id]+'</strong></div>').join('')+'</div>'+
    orderButton('milpage:training','查看兵种晋升','选择晋升方向，查看个人经验和训练费用')+
    '<div class="training-overview recruit-heading"><strong>当地募兵</strong><span>'+(s.player.at?escape(s.sites[s.player.at].faction)+' · 驻军 '+s.sites[s.player.at].garrison+' 人':'部队在外')+'</span></div>'+
    (barred?'<p class="recruit-reason">'+icon('shield',15)+escape(barred)+'</p>':'')+
    '<div class="roster-recruit">'+Object.entries(ARMS).map(([id,a])=>{
      const reason=recruitDetail(s,id),cost=a.batch+' 人 · '+a.price+' 银币';
      return '<button class="game-action" data-command="muster:'+id+'" '+(reason?'disabled':'')+' title="'+escape(reason||cost)+'"><span><strong>'+escape(a.recruitName||a.name)+'</strong><small>'+(!barred&&reason?escape(reason):cost)+'</small></span>'+icon(a.icon,15)+'</button>';
    }).join('')+regionalButton(s,barred)+'</div><details class="army-march"><summary>行军与战力</summary>'+marchDetails(status)+'</details>';
}
function regionalButton(s,barred){
  const region=s.tutorial||!s.player.at?null:regionView(s.player.at);
  if(!region)return '';
  const reason=regionalDetail(s),cost=REGIONAL_BATCH+' 人 · '+REGIONAL_PRICE+' 银币 · 二阶';
  return '<button class="game-action regional" data-command="muster:regional" '+(reason?'disabled':'')+' title="'+escape(reason||cost)+'"><span><strong>'+escape(region.troopName)+'<em>'+escape(region.name)+'特色</em></strong><small>'+(!barred&&reason?escape(reason):cost+' · 擅长'+region.terrain.join('、'))+'</small></span>'+icon(region.icon,15)+'</button>';
}
function reportPage(state) {
  const last=state.fieldReport;
  if(!Array.isArray(last?.units) || !last.units.every(r=>Array.isArray(r) && r.length>=5))return '<p>参加一场战斗后，这里会保留最近一战的战报。</p>';
  const result={victory:'获胜',defeat:'战败',retreat:'撤退'}[last.outcome]||'返营';
  function side(label,foe){
    const header=['兵种','出阵','阵亡','溃退','生还'].map(v=>'<th>'+v+'</th>').join('');
    const rows=last.units.map(r=>{
      const count=r[foe?3:1],fallen=r[foe?4:2],routed=r[foe?6:5]??'—';
      return '<tr>'+[r[0],count,fallen,routed,count-fallen].map(v=>'<td>'+escape(v)+'</td>').join('')+'</tr>';
    }).join('');
    return '<h4>'+escape(label)+'</h4><table class="casualty-table"><thead><tr>'+header+'</tr></thead><tbody>'+rows+'</tbody></table>';
  }
  const names={troops:'兵力',silver:'银币',renown:'威望',food:'粮草',morale:'士气'};
  const effects=Object.keys(names).filter(k=>Number.isFinite(last.delta?.[k]) && last.delta[k]!==0)
    .map(k=>names[k]+' '+signed(Math.round(last.delta[k]*10)/10)).join('　');
  return '<div class="eyebrow">第 '+escape(last.day)+' 日 · '+result+'</div><h3>'+escape(last.title)+'</h3>'+
    metrics([['战斗时长',last.duration+' 秒'],['下达军令',last.orders],['领主击倒',last.heroKills]])+
    side(last.allyName||'瓦伦军',false)+side(last.enemyName||'敌军',true)+(last.siege?'<p>城门'+(last.siege.gateBroken?'已破':'完整')+' · 城墙'+(last.siege.wallTaken?'失守':'守住')+' · 内堡'+(last.siege.keepTaken?'已被攻方占领':'由守军控制')+'</p>':'')+'<p>'+escape(last.message)+'</p>'+
    (last.training?.trained>0&&Number.isSafeInteger(last.training.totalXp)?'<div class="experience-note">'+icon('star',17)+'<span>'+last.training.trained+' 名参战生还者合计获得 '+last.training.totalXp+' 点经验。</span></div>'+orderButton('milpage:training','查看兵种晋升'):'')+
    (effects?'<div class="fact-line"><strong>'+escape(effects)+'</strong></div>':'');
}

export function rememberBattle(state,config,result,settlement) {
  const r=result.report;
  if (!r?.friendly?.byType || !r.enemy?.byType || result.outcome==='cancelled') return;
  state.fieldReport={
    title:config.title,allyName:config.allyName,enemyName:config.enemyName,day:state.day,outcome:result.outcome,duration:r.duration,orders:r.orders,
    heroKills:r.heroKills,message:settlement.message,delta:settlement.delta,
    ...(r.siege?{siege:r.siege}:{}),
    ...(settlement.training?{training:{trained:settlement.training.trained,totalXp:settlement.training.totalXp}}:{}),
    units:Object.entries(ARMS).map(([id,a])=>{
      const own=r.friendly.byType[id], enemy=r.enemy.byType[id];
      return [a.formation,own.deployed,own.fallen,enemy.deployed,enemy.fallen,own.routed,enemy.routed];
    })
  };
}
export function militaryContent(game,page) {
  const training=page==='training'||page.startsWith('training-');
  const tabs=[['scouts','敌军动向'],['army','部队编制'],['training','兵种晋升'],['report','最近战报']];
  return '<div class="military-tabs army-tabs">'+tabs.map(([id,t])=>{
    const active=(training?'training':page)===id;
    return '<button class="'+(active?'selected':'')+'" aria-pressed="'+active+'" data-command="milpage:'+id+'">'+t+'</button>';
  }).join('')+'</div>'+
    (training?trainingContent(game.state,page.slice(9)):page==='army'?rosterPage(game):page==='report'?reportPage(game.state):scoutPage(game));
}
