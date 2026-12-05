import { PORTS, SHIP_TYPES, seaName, MORNING_TIDE_PRICE, crewOf } from './maritime.js';
import { worldMap, mapLegend } from './world-map.js';
import { icon } from './art.js';
import { VOYAGE_STEPS, VOYAGE_PATRON, rewardText, voyageProgress, voyageCurrent } from './voyage.js';

const escape = value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const roles = {merchant:'商船队',navy:'水师',pirate:'海盗'};
const glyphs = {merchant:'coin',navy:'shield',pirate:'swords'};
const portName = id=>PORTS.find(port=>port.id===id)?.name;
const tabNames = [['chart','诸国舆图'],['fleet','船队与船坞'],['traffic','海上船讯']];
const portNotes = {saltport:'潮汐商盟母港，盛产织布；船坞领班塞拉愿以 '+MORNING_TIDE_PRICE+' 银币让出圆帆商船“晨潮号”。',northhaven:'北方石灯塔引航，灰杉水师常在这一带巡防。',southbay:'南岸良港，周边农庄的谷物由此装船北运。',
  whitesail:'王廷在西风海上的码头，河谷新麦由此装船；鸦翼水师在港外巡航。',staghaven:'苍岭王国的深水湾，出羊毛与石料；鹿角巡湾舰队泊于外堤。',
  goldsail:'琥珀海峡南岸大港，按帆收税；海峡舰队在此补给，赤帆海寇常在附近出没。',pearlhaven:'琥珀东岸渔港，盛产腌鱼与珍珠，朝阳堡的粮船由此出海。',
  pinehaven:'北海边的木材港，雪松扎成木排，由松涛木船队拖往北灯港。'};

function button(command,label,detail='',symbol='right',disabled=false){
  return '<button class="row-button" data-command="'+escape(command)+'" '+(disabled?'disabled':'')+'><span>'+escape(label)+(detail?'<small>'+escape(detail)+'</small>':'')+'</span>'+icon(symbol,16)+'</button>';
}
function shipList(ships){
  return ships.map(ship=>'<div class="hull-entry"><span>'+escape(ship.name)+'<small>'+escape(SHIP_TYPES[ship.kind]?.name)+'</small></span><meter min="0" max="'+ship.maxHp+'" value="'+ship.hp+'" aria-label="船体耐久"></meter><strong>'+Math.ceil(ship.hp)+' / '+ship.maxHp+'</strong></div>').join('');
}
function battleLog(report){
  if(!report)return '';
  const fleets=[['我方',report.allies],['敌方',report.enemies]];
  const losses=fleets.flatMap(([side,ships])=>(ships||[]).map(h=>'<div class="help-row"><span>'+side+' · '+escape(h.name)+'</span><strong>'+h.beforeHp+' → '+(h.hp||'沉没')+'</strong></div>')).join('');
  return '<h4>最近海战</h4><p>第 '+report.day+' 日 · '+escape(report.enemyName)+' · '+({victory:'胜利',defeat:'战败',retreat:'撤退'}[report.outcome]||'交战')+'<br>'+escape(report.message)+'</p>'+losses;
}
const nearestFirst=(list,from)=>[...list].sort((a,b)=>Math.hypot(a.x-from.x,a.z-from.z)-Math.hypot(b.x-from.x,b.z-from.z));

export function harborContent(game,page){
  const {sea,player}=game.state,port=game.sea.nearPort(),local=portName(port);
  const tabs='<div class="military-tabs" aria-label="航海事务">'+tabNames.map(([id,label])=>'<button data-command="seaPage:'+id+'" class="'+(page===id?'selected':'')+'" aria-pressed="'+(page===id)+'">'+label+'</button>').join('')+'</div>';
  const familyPort=portName(sea.moored),yard=game.sea.yardAt(),crew=crewOf(sea.ships),fleetless=!sea.ships.length;
  const summonFee=!sea.aboard&&local&&!fleetless&&port!==sea.moored?game.sea.summonCost(port):0;
  const crowded=player.troops>crew;
  const mooring=sea.aboard?(local?button('seaDock','下船进港','进入'+local+'的市集与驿站','port'):''):
    !local?'':fleetless?'<p class="harbor-note">你还没有船。在本港船坞购置第一艘船后，队伍才能从这里登船，化作船队出海。</p>':
    port===sea.moored?button('seaEmbark','登上船队',crowded?'船位不足：队伍 '+player.troops+' 人，船队可载 '+crew+' 人':'从'+local+'出海 · '+sea.ships.length+' 艘 · 可载 '+crew+' 人','port',crowded):
    '<p class="harbor-note">家族船队停泊在'+familyPort+'。</p>'+(summonFee?button('seaSummon','雇引水人调船来此',summonFee+' 银币 · 把船队从'+familyPort+'开到'+local,'route',player.silver<summonFee):'');
  if(page==='fleet'){
    const cost=game.sea.repairCost();
    const offer=yard==='saltport'&&!sea.morningTide?button('seaCharter','向塞拉买下“晨潮号”',MORNING_TIDE_PRICE+' 银币 · 圆帆商船 · 半价，仅此一次','coin',player.silver<MORNING_TIDE_PRICE||sea.ships.length>=6):'';
    const yards=yard?'<h4>'+local+'船坞</h4>'+offer+(fleetless?'':button('seaRepair','修理船体',cost?cost+' 银币 · 修复全队受损船体':'全队船体完好，无须整修','port',!cost||player.silver<cost))+Object.entries(SHIP_TYPES).map(([kind,t])=>button('seaBuy:'+kind,'购买'+t.name,t.price+' 银币 · 耐久 '+t.maxHp+' · 战力 '+t.power+' · 载员 '+t.crew+' · '+t.role,'coin',player.silver<t.price||sea.ships.length>=6)).join(''):
      '<p>'+(sea.aboard?'进港下船后，即可在船坞购船或修理船体。':fleetless?'率队抵达任一港口，即可在船坞购置第一艘船。':'抵达'+familyPort+'的船坞后即可添船或修理船体。')+'</p>';
    const hold=fleetless?'':'<div class="help-row"><span>船位</span><strong>队伍 '+player.troops+' / 可载 '+crew+' 人</strong></div>';
    return tabs+'<h3>你的船队</h3>'+(fleetless?'<p>'+(sea.claimed?'家族船只已尽数沉没。可在任一港口的船坞重新购船。':'你还没有船。率队抵达任一港口，在船坞购置第一艘船，再从停泊的港口登船，队伍才会化作船队在海上航行。')+'</p>':shipList(sea.ships))+hold+mooring+yards+battleLog(sea.lastBattle);
  }
  if(page==='traffic'){
    return tabs+'<p>点选船队可查看航向、编制与距离；在海上航行时可追截海盗或靠近商船交易。</p>'+sea.fleets.filter(f=>f.ships.some(h=>h.hp>0)).map(f=>button('seaContact:'+f.id,f.name,roles[f.role]+' · '+f.task+' · '+f.ships.length+' 艘',glyphs[f.role])).join('');
  }
  const status=sea.aboard?(local?'船队已泊于'+local:sea.destination&&portName(sea.destination)?'正在驶向'+portName(sea.destination):'船队正航行于'+seaName(player.x,player.z)):local?'部队驻扎在'+local+(sea.ships.length?'':' · 尚无船只'):sea.ships.length?'家族船队停泊在'+familyPort:'尚无船只 · 率队前往任一港口购船';
  return tabs+worldMap(game)+mapLegend()+'<div class="harbor-status">'+icon('port',16)+'<strong>'+escape(status)+'</strong></div>'+(mooring||'')+
    nearestFirst(PORTS.filter(v=>v.id!==port),player).map(v=>button('seaGo:'+v.id,(sea.aboard?'驶向':'率队前往')+v.name,portNotes[v.id],sea.aboard?'port':'horse')).join('')+
    (local?button('seaMarket:'+port,'查看'+local+'市集','购买或出售粮草、织布','coin'):'');
}

export function fleetContent(game,id){
  const {sea,player}=game.state,fleet=sea.fleets.find(f=>f.id===id);
  if(!fleet)return button('seaPage:traffic','返回海上船讯');
  const close=sea.encounter===id, distance=Math.round(Math.hypot(player.x-fleet.x,player.z-fleet.z)*4);
  const merchantNear=distance<=24,units=Math.min(5,fleet.cargo),canTrade=merchantNear&&units&&fleet.tradedDay!==game.state.day;
  const quote=units?units+' 份'+(fleet.ware==='stock'?'粮草':'织布')+' · '+units*(fleet.ware==='stock'?2:4)+' 银币':'商船货舱已空';
  const actions=(close&&fleet.role==='pirate'?button('seaFight:'+id,'迎战海盗','进入战场并指挥己方船只','swords'):'')+
    (sea.aboard&&fleet.role==='merchant'?button('seaTrade:'+id,'与商船交易',merchantNear?(fleet.tradedDay===game.state.day?'今日已交易':quote):'先接近船队，再登船交易','coin',!canTrade):'')+
    (sea.aboard&&!close?button('seaPursue:'+id,fleet.role==='pirate'?'追截海盗':'接近船队','沿航道追踪这支船队','port'):'')+
    (close?button('seaEvade','驶离船队','','route'):'')+(close?'':button('seaLocate:'+id,'在地图上定位船队','','locate'));
  return '<div class="fleet-heading">'+icon(glyphs[fleet.role],29)+'<div><small>'+roles[fleet.role]+'</small><h3>'+escape(fleet.name)+'</h3></div></div><p>'+escape(fleet.task)+' · 相距 '+distance+' 里'+(portName(fleet.target)?' · 目的港为'+portName(fleet.target):'')+'。已完成 '+fleet.trips+' 趟航程。</p>'+shipList(fleet.ships)+actions;
}

// The Eastern Waters chain as it appears in the campaign journal. Its links open the sailing pages.
export function voyageChain(game){
  const s=game.state,{sea}=s,done=id=>Object.hasOwn(s.voyage.done,id),count=voyageProgress(s),current=voyageCurrent(s),finished=!current;
  const where=sea.aboard?(sea.destination&&portName(sea.destination)?'船队正驶向'+portName(sea.destination):'船队正航行于'+seaName(s.player.x,s.player.z)):
    sea.ships.length?'家族船队停泊在'+portName(sea.moored)+' · '+sea.ships.length+' 艘':'尚未拥有船只';
  const steps='<ul class="quest-list voyage-steps">'+VOYAGE_STEPS.map(step=>'<li class="'+(done(step.id)?'done':step===current?'current':'')+'"><i></i><span><strong>'+escape(step.title)+(done(step.id)?'（已完成）':'')+'</strong>'+
    '<small>'+escape(step.text)+'</small><small class="voyage-reward">奖励：'+escape(rewardText(step.reward))+'</small></span></li>').join('')+'</ul>';
  const links='<div class="voyage-links">'+[['chart','诸国舆图','map'],['fleet','船队与船坞','port'],['traffic','海上船讯','route']].map(([page,label,symbol])=>
    '<button class="row-button'+(current?.page===page?' suggested':'')+'" data-command="voyage:'+page+'"><span>'+label+'</span>'+icon(symbol,15)+'</button>').join('')+'</div>';
  return '<article class="story-entry voyage-chain"><header>'+icon('port',16)+'<strong>东境航海</strong><small>'+(finished?'已全部完成':'任务链 · '+count+' / '+VOYAGE_STEPS.length)+'</small></header>'+
    '<div class="story-meta">委托方：'+VOYAGE_PATRON+'（潮汐商盟）· '+escape(where)+'</div>'+
    '<p>'+(finished?'五段航程都已走完。往后仍可在诸港之间贩运货物、添置战船，或出海截击卷土重来的海盗。':
      '你还没有船。塞拉在潮汐港船坞有一条圆帆商船，愿以半价让给你；任何港口的船坞也都能买船。有了船，再从停泊的港口登船，队伍才会化作船队出海。五段航程不分先后，每段奖励只发一次。')+'</p>'+
    (finished?'<details class="story-notes"><summary>回顾五段航程</summary>'+steps+'</details>':steps)+links+'</article>';
}
