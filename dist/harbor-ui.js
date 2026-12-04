import { factionThemes, independentTheme } from './faction-themes.js';
import { PORTS, SHIP_TYPES, REEFS, fleetFaction } from './maritime.js';
import { coastDepth } from './terrain-geography.js';
import { icon } from './art.js';
import { VOYAGE_STEPS, VOYAGE_PATRON, rewardText, voyageProgress, voyageCurrent } from './voyage.js';

const escape = value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const roles = {merchant:'商船队',navy:'水师',pirate:'海盗'};
const glyphs = {merchant:'coin',navy:'shield',pirate:'swords'};
const portName = id=>PORTS.find(port=>port.id===id)?.name;
const tabNames = [['chart','沿岸海图'],['fleet','船队与船坞'],['traffic','海上船讯']];
const portNotes = {saltport:'潮汐商盟母港，盛产织布；初次到此可领取首艘商船“晨潮号”。',northhaven:'北方石灯塔引航，灰杉水师常在这一带巡防。',southbay:'南岸良港，周边农庄的谷物由此装船北运。'};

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
const chartX=x=>Math.round((x-30)*3.9),chartY=z=>Math.round((z+64)*1.32);
function coastline(){
  const points=[];
  for(let z=-68;z<=70;z+=1.5){
    let x=48;
    while(x<110&&coastDepth(x,z)>0)x+=.4;
    points.push(chartX(x)+','+chartY(z));
  }
  return 'M-4,-6 L'+points.join(' ')+' L-4,180Z';
}
const shore=coastline();
function chart(game){
  const {sea,player}=game.state;
  const ports=PORTS.map(port=>{
    const x=chartX(port.berth.x),y=chartY(port.berth.z),theme=factionThemes[game.state.sites[port.id].faction];
    return '<g transform="translate('+x+' '+y+')"><circle r="4" fill="'+theme.primary+'" stroke="'+theme.metal+'" stroke-width="1.5"/><text x="-9" y="4" text-anchor="end" class="chart-port">'+escape(port.name)+'</text></g>';
  }).join('');
  const ships=sea.fleets.filter(f=>f.ships.some(ship=>ship.hp>0)).map(f=>'<path transform="translate('+chartX(f.x)+' '+chartY(f.z)+')" d="m0 -4 3.5 7 -7 0z" fill="'+(factionThemes[fleetFaction(f)]?.primary||'#9d4c3a')+'" stroke="#425956" stroke-width="1"/>').join('');
  const hazards=REEFS.map(r=>'<g transform="translate('+chartX(r.x)+' '+chartY(r.z)+')"><title>'+escape(r.name)+'</title><ellipse rx="'+(r.rx*3.9).toFixed(1)+'" ry="'+(r.rz*1.32).toFixed(1)+'" fill="'+(r.kind==='island'?'#d3c49e':'none')+'" stroke="'+(r.kind==='island'?'#6d7c66':'#c8d4be')+'" stroke-dasharray="'+(r.kind==='reef'?'2 2':'none')+'"/></g>').join('');
  const own=sea.aboard?'<g transform="translate('+chartX(player.x)+' '+chartY(player.z)+')"><circle r="7" fill="none" stroke="#f8d778"/><circle r="2.5" fill="'+(factionThemes[player.faction]||independentTheme).primary+'"/></g>':'';
  return '<svg class="coastal-chart" viewBox="0 0 438 173" role="img" aria-label="东岸海图，显示三处港口、海岸与船队位置"><defs><pattern id="seaGrid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" stroke="#e3eee0" fill="none" opacity=".2"/></pattern><pattern id="seaWaves" width="37" height="15" patternUnits="userSpaceOnUse"><path d="M0 9q4-2 8 0t8 0" fill="none" stroke="#e4ebd8" opacity=".14"/></pattern></defs><rect width="438" height="173" fill="#668782"/><rect width="438" height="173" fill="url(#seaWaves)"/><rect width="438" height="173" fill="url(#seaGrid)"/><path d="'+shore+'" fill="#ddcea9" stroke="#abc1ab" stroke-width="8"/><path d="'+shore+'" fill="#ddcea9" stroke="#6c785e" stroke-width="1.5"/>'+hazards+ports+ships+own+'<text x="326" y="99" class="chart-sea">东 境 海</text><g transform="translate(410 24)" stroke="#eadfbc" fill="none"><path d="M0 10V-8m-3 6 3-6 3 6"/><text x="0" y="-11" text-anchor="middle" stroke="none" fill="#f0e7d1" font-size="8">N</text></g></svg>';
}

export function harborContent(game,page){
  const {sea,player}=game.state,port=game.sea.nearPort(),local=portName(port);
  const tabs='<div class="military-tabs" aria-label="航海事务">'+tabNames.map(([id,label])=>'<button data-command="seaPage:'+id+'" class="'+(page===id?'selected':'')+'" aria-pressed="'+(page===id)+'">'+label+'</button>').join('')+'</div>';
  const familyPort=portName(sea.moored),atYard=!!local&&!sea.aboard&&port===sea.moored;
  const mooring=sea.aboard?(local?button('seaDock','下船进港','进入'+local+'的市集与驿站','port'):''):
    local&&port===sea.moored?(sea.ships.length?button('seaEmbark','登上船队','从'+local+'出海','port'):!sea.claimed?button('seaEmbark','领取首艘商船并登船','从潮汐港领取晨潮号','port'):''):
    local?'<p>家族船队目前停泊在'+familyPort+'。</p>':'';
  if(page==='fleet'){
    const cost=game.sea.repairCost();
    const yards=atYard?'<h4>'+local+'船坞</h4>'+button('seaRepair','修理船体',cost?cost+' 银币 · 修复全队受损船体':'全队船体完好，无须整修','port',!cost||player.silver<cost)+Object.entries(SHIP_TYPES).map(([kind,t])=>button('seaBuy:'+kind,'购买'+t.name,t.price+' 银币 · 耐久 '+t.maxHp+' · 战力 '+t.power+' · '+t.role,'coin',player.silver<t.price||sea.ships.length>=6)).join(''):'<p>'+(sea.aboard?'进港下船后，即可在船坞购船或修理船体。':'抵达'+familyPort+'的船坞后即可购船或修理船体。')+'</p>';
    return tabs+'<h3>你的船队</h3>'+(sea.ships.length?shipList(sea.ships):'<p>'+(sea.claimed?'舰队目前没有可用船只，请在船坞购船。':'尚未拥有船只。率队前往潮汐港，即可领取首艘圆帆商船“晨潮号”。')+'</p>')+mooring+yards+battleLog(sea.lastBattle);
  }
  if(page==='traffic'){
    return tabs+'<p>点选船队可查看航向、编制与距离；在海上航行时可追截海盗或靠近商船交易。</p>'+sea.fleets.filter(f=>f.ships.some(h=>h.hp>0)).map(f=>button('seaContact:'+f.id,f.name,roles[f.role]+' · '+f.task+' · '+f.ships.length+' 艘',glyphs[f.role])).join('');
  }
  const status=sea.aboard?(local?'船队已泊于'+local:sea.destination&&portName(sea.destination)?'正在驶向'+portName(sea.destination):'船队正航行于东境海'):local?'部队驻扎在'+local:'率队前往潮汐港，即可领取商船启航';
  return tabs+chart(game)+'<div class="harbor-status">'+icon('port',16)+'<strong>'+escape(status)+'</strong></div>'+(mooring||'')+
    PORTS.filter(v=>v.id!==port).map(v=>button('seaGo:'+v.id,(sea.aboard?'驶向':'率队前往')+v.name,portNotes[v.id],sea.aboard?'port':'horse')).join('')+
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
  const where=sea.aboard?(sea.destination&&portName(sea.destination)?'船队正驶向'+portName(sea.destination):'船队正航行于东境海'):
    sea.claimed?'家族船队停泊在'+portName(sea.moored)+' · '+sea.ships.length+' 艘':'尚未拥有船只';
  const steps='<ul class="quest-list voyage-steps">'+VOYAGE_STEPS.map(step=>'<li class="'+(done(step.id)?'done':step===current?'current':'')+'"><i></i><span><strong>'+escape(step.title)+(done(step.id)?'（已完成）':'')+'</strong>'+
    '<small>'+escape(step.text)+'</small><small class="voyage-reward">奖励：'+escape(rewardText(step.reward))+'</small></span></li>').join('')+'</ul>';
  const links='<div class="voyage-links">'+[['chart','沿岸海图','map'],['fleet','船队与船坞','port'],['traffic','海上船讯','route']].map(([page,label,symbol])=>
    '<button class="row-button'+(current?.page===page?' suggested':'')+'" data-command="voyage:'+page+'"><span>'+label+'</span>'+icon(symbol,15)+'</button>').join('')+'</div>';
  return '<article class="story-entry voyage-chain"><header>'+icon('port',16)+'<strong>东境航海</strong><small>'+(finished?'已全部完成':'任务链 · '+count+' / '+VOYAGE_STEPS.length)+'</small></header>'+
    '<div class="story-meta">委托方：'+VOYAGE_PATRON+'（潮汐商盟）· '+escape(where)+'</div>'+
    '<p>'+(finished?'五段航程都已走完。往后仍可在三港之间贩运货物、添置战船，或出海截击卷土重来的海盗。':
      '塞拉在潮汐港船坞替你留了一条圆帆商船，托你把鸦旗的船队带出海。五段航程不分先后，每段奖励只发一次；下方高亮的是建议先走的一段。')+'</p>'+
    (finished?'<details class="story-notes"><summary>回顾五段航程</summary>'+steps+'</details>':steps)+links+'</article>';
}
