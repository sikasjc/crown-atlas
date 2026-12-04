import {outputLine} from './produce.js';
import { icon } from './art.js';
import { factionThemes, themePalettes } from './faction-themes.js';
import { settlementInfo, prosperityFactors } from './settlement-economy.js';

const number = new Intl.NumberFormat('zh-CN');
const n = value=>number.format(value);
const change = value=>value>0?'+'+n(value):n(value);
const numerals = ['','I','II','III'];
const escape = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function houseShield(faction,size=17){
  const t=factionThemes[faction];
  return '<span class="house-shield" style="--house:'+t.primary+';--house-metal:'+t.metal+'" aria-hidden="true">'+icon(t.mark,size)+'</span>';
}

export function siteMasthead(site,market,latin,seat){
  const info=settlementInfo(site,market),t=factionThemes[market.faction];
  return '<div class="estate-masthead" style="--house:'+t.primary+';--house-metal:'+t.metal+'">'+
    '<div class="estate-house">'+houseShield(market.faction,23)+'</div><div class="estate-name"><small>'+escape(latin)+'</small><h2>'+escape(site.name)+'</h2><span>'+escape(market.faction)+(seat?' · <b class="seat-style'+(seat.capital?' capital':'')+'">'+escape(seat.style)+'</b>':'')+'</span></div>'+
    '<div class="estate-rank"><strong>'+numerals[info.level]+'</strong><span>'+info.title+'</span></div></div>';
}

export function estateSummary(site,market){
  const info=settlementInfo(site,market);
  return '<button type="button" class="estate-summary" data-act="estate-report" aria-label="查看'+site.name+'的领地发展与升降级条件">'+
    '<span><small>繁荣度</small><strong>'+n(info.prosperity)+'</strong></span><span><small>人口</small><strong>'+n(info.population)+'</strong></span><span><small>七日成交量</small><strong>'+n(info.tradeVolume)+'</strong></span>'+icon('right',14)+'</button>';
}

function gradeTrack(info){
  return '<ol class="estate-track" aria-label="三级发展路线">'+info.track.map((title,i)=>
    '<li class="'+(i+1===info.level?'current':i+1<info.level?'previous':'')+'"'+(i+1===info.level?' aria-current="step"':'')+'><small>'+numerals[i+1]+'</small><strong>'+title+'</strong></li>').join('')+'</ol>';
}

function tradeChart(market,day){
  const series=market.tradeHistory,highest=Math.max(1,...series);
  return '<div class="trade-chart" aria-label="最近七日每日成交件数">'+series.map((units,i)=>{
    const when=day-6+i,available=when>0,label=when===day?'今日':available?'第 '+when+' 日':'';
    return '<div class="trade-day'+(when===day?' today':'')+'" '+(available?'aria-label="'+label+'成交 '+n(units)+' 件"':'aria-hidden="true"')+'><div class="trade-column"><i style="height:'+Math.round(52*units/highest)+'px"></i><strong>'+ (available?n(units):'')+'</strong></div><small>'+label+'</small></div>';
  }).join('')+'</div>';
}

export function estateReport(site,market,day,latin,outputs=''){
  const info=settlementInfo(site,market),t=factionThemes[market.faction];
  const factors=prosperityFactors(site,market);
  const reasons=[['基础分',8,8],['人口 · '+n(info.population)+' 人',factors.population,43],['七日成交 · '+n(info.tradeVolume)+' 件',factors.trade,34],['粮食库存 · '+n(market.stock)+' 份',factors.grain,15]];
  const up=info.nextThreshold!=null?'繁荣度达 <b>'+info.nextThreshold+'</b> 晋升为'+info.track[info.level]+'。':'';
  const down=info.lowerThreshold!=null?'繁荣度低于 <b>'+info.lowerThreshold+'</b> 将降为'+info.track[info.level-2]+'。':'';
  return '<section class="estate-report" style="--house:'+t.primary+'">'+siteMasthead(site,market,latin)+
    gradeTrack(info)+'<div class="estate-totals"><span><small>繁荣度</small><strong>'+n(info.prosperity)+'<em> / 100</em></strong></span><span><small>居民人口</small><strong>'+n(info.population)+'</strong></span><span><small>今日人口变化</small><strong>'+change(info.populationChange)+'</strong></span></div>'+
    '<div class="estate-thresholds"><div class="prosper-bar" role="meter" aria-label="繁荣度" aria-valuenow="'+info.prosperity+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+info.prosperity+'%"></i></div><p>'+up+down+'</p></div>'+
    '<details class="estate-gazette prosperity-factors"><summary>繁荣度构成 · 当前估值 '+factors.target+'</summary>'+reasons.map(([label,value,maximum])=>'<div><span>'+label+'</span><b>'+n(Math.round(value*10)/10)+' / '+maximum+'</b></div>').join('')+'<p>每日结算时重新评估，繁荣度将逐步向当日估值靠拢。</p></details>'+
    outputs+
    '<div class="trade-heading"><h4>集市成交量</h4><span>近七日 <b>'+n(info.tradeVolume)+'</b> 件</span></div>'+tradeChart(market,day)+
    '<p class="estate-note">市集每笔买卖（含往来商队与商船的交易）均按件计入近七日成交量。每日结算时，人口、贸易与粮食存量共同影响繁荣度。</p>'+
    '<details class="estate-gazette"><summary>地方志</summary><p>'+escape(site.description)+'</p></details><button class="row-button" data-command="site:'+site.id+'"><span>返回'+site.name+'</span>'+icon('right',14)+'</button></section>';
}

export function realmRegister(sites,state,filter){
  const entries=filter==='all'?sites:sites.filter(site=>state.sites[site.id].faction===filter);
  const filters=['all',...Object.keys(factionThemes)];
  const buttons=filters.map(id=>'<button class="'+(filter===id?'selected':'')+'" data-command="house:'+id+'" aria-pressed="'+(filter===id)+'">'+
    (id==='all'?'全部':'<i style="--house:'+factionThemes[id].primary+'"></i>'+id)+'</button>').join('');
  const rows=entries.map(site=>{
    const market=state.sites[site.id],info=settlementInfo(site,market),t=factionThemes[market.faction];
    return '<button class="estate-row" data-command="site:'+site.id+'" style="--house:'+t.primary+'">'+houseShield(market.faction,15)+
      '<span class="estate-row-name"><b>'+site.name+'</b><small>'+market.faction+' · '+info.title+' '+numerals[info.level]+' · '+outputLine(site)+'</small></span><span>'+n(info.population)+'</span><span>'+n(info.prosperity)+'</span>'+icon('right',12)+'</button>';
  }).join('');
  return '<div class="house-filters" aria-label="按势力筛选领地">'+buttons+'</div><div class="estate-table"><div class="estate-columns"><span>领地与归属</span><span>人口</span><span>繁荣度</span></div>'+
    (rows||'<p>该势力目前没有领地。</p>')+'</div>';
}

export function heraldryPage(selection){
  return '<p>可自定义各势力的地图旗色，建筑屋顶、城头旗帜与地名标记将随之变更；各家纹章图案在任意配色下均清晰可辨。</p>'+
    Object.entries(selection).map(([house,active])=>{
      const choices=Object.entries(themePalettes).map(([id,t])=>{
        const owner=Object.keys(selection).find(h=>selection[h]===id&&h!==house);
        return '<button class="swatch" data-command="paint:'+house+':'+id+'" aria-label="'+house+' · '+t.name+(owner?'，'+owner+'已使用':'')+'" title="'+t.name+(owner?' · '+owner+'已使用':'')+'" aria-pressed="'+(id===active)+'"'+(owner?' disabled':'')+' style="--swatch:'+t.primary+'">'+(id===active?icon('check',14):'')+'</button>';
      }).join('');
      return '<div class="heraldry-row">'+houseShield(house,19)+'<div><b>'+house+'</b><small>'+themePalettes[active].name+'</small></div><div class="swatches">'+choices+'</div></div>';
    }).join('')+'<button class="row-button" data-command="realm"><span>返回领地名册</span>'+icon('right',14)+'</button>';
}
