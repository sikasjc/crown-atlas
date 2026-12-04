import { icon } from './art.js';
import { ARMS } from './army.js';
import { TROOPS } from './battle-rules.js';
import { TROOP_TREE, promotionQuote, troopSummary, HOME_GROUND } from './troop-tree.js';
import { REGIONS } from './regions.js';

const troops=Object.entries(TROOP_TREE);
const tiers=[...new Set(troops.map(([,unit])=>unit.tier))].sort((a,b)=>a-b);
const ranks=['','一阶','二阶','三阶','四阶'];
const rank=tier=>ranks[tier]||tier+'阶';
const round=value=>Number(value.toFixed(2));

function layout(){
  const positions={};
  let rows=0;
  for(const arm of Object.keys(ARMS)){
    const byTier=tiers.map(tier=>troops.filter(([,unit])=>unit.tier===tier&&unit.arm===arm));
    const lanes=Math.max(0,...byTier.map(units=>units.length));
    byTier.forEach((units,column)=>units.forEach(([id],i)=>{
      positions[id]={x:100*column+50,y:40*(rows+(i+.5)*lanes/units.length)};
    }));
    rows+=lanes;
  }
  return {positions,height:rows*40,width:tiers.length*100};
}
const chart=layout();
function line(from,to,active){
  const a=chart.positions[from],b=chart.positions[to],left=a.x+43,right=b.x-43,mid=(left+right)/2;
  const d='M'+left+' '+a.y+' H'+mid+' V'+b.y+' H'+right;
  return '<path class="'+(active?'selected':'')+'" d="'+d+'"/>';
}
function tree(selected,stats){
  const branches=troops.flatMap(([source,unit])=>unit.next.map(target=>({source,target,active:source===selected||target===selected})));
  const lines=branches.sort((a,b)=>Number(a.active)-Number(b.active)).map(({source,target,active})=>line(source,target,active)).join('');
  const nodes=troops.map(([id,unit])=>{
    const {x,y}=chart.positions[id],{count,ready}=stats[id],active=id===selected;
    const title=unit.name+'，'+rank(unit.tier)+'，在编 '+count+' 人'+(ready?'，'+ready+' 人经验达标':'');
    return '<button class="troop-node'+(ready?' trained':'')+(unit.region?' regional':'')+'" data-command="milpage:training-'+id+'" aria-pressed="'+active+'" aria-label="'+title+'" title="'+title+'" style="--x:'+100*x/chart.width+'%;--y:'+y+'px">'+
      '<span>'+unit.name+'</span><small>'+count+' 人'+(ready?' · 达标':'')+'</small></button>';
  }).join('');
  return '<div class="troop-tiers" style="--tiers:'+tiers.length+'">'+tiers.map(tier=>'<span>'+rank(tier)+'</span>').join('')+'</div>'+
    '<div class="troop-tree" aria-label="选择兵种查看晋升路线" style="--tiers:'+tiers.length+';height:'+chart.height+'px"><svg aria-hidden="true" viewBox="0 0 '+chart.width+' '+chart.height+'" preserveAspectRatio="none">'+lines+'</svg>'+nodes+'</div>';
}

const attributes=[['hp','生命'],['damage','伤害'],['speed','移速'],['reach','攻击距离'],['reload','攻击间隔']];
function stat(unit,key){return round(TROOPS[unit.arm][key]*unit[key]);}
function trainingCard(state,id,stats){
  const unit=TROOP_TREE[id],{count,ready,maxXp,xpNeeded}=stats[id],next=unit.next;
  const xp=next.length&&count?'<span class="troop-xp">最高个人经验 <b>'+maxXp+' / '+xpNeeded+'</b>'+(ready?' · '+ready+' 人经验达标':' · 还需 '+Math.max(0,xpNeeded-maxXp)+' 点')+'</span>':next.length?'<span class="troop-xp">个人经验需要 '+xpNeeded+' 点 · 队中暂无此兵种</span>':'';
  const predecessors=troops.filter(([,t])=>t.next.includes(id)).map(([,t])=>t.name);
  const region=unit.region&&REGIONS[unit.region];
  const training=predecessors.length?'可由'+predecessors.join('、')+'晋升。':region?'只能在'+region.name+'的领地（由本家持有时）招募。':'可从本家领地招募。';
  const ground=region?'<p class="home-ground">'+icon('flag',13)+' '+region.name+'特色兵种 · 在'+unit.terrain.join('、')+'上作战：生命 +'+Math.round((HOME_GROUND.hp-1)*100)+'%、伤害 +'+Math.round((HOME_GROUND.damage-1)*100)+'%、移速 +'+Math.round((HOME_GROUND.speed-1)*100)+'%，并带动全队行军加快。</p>':'';
  const routes=next.map(targetId=>{
    const target=TROOP_TREE[targetId],q=promotionQuote(state,id,targetId);
    const delta=attributes.map(([k,label])=>[k,label,round(stat(target,k)-stat(unit,k))]).filter(([,label,d])=>d!==0)
      .map(([key,label,d])=>label+' '+(d>0?'+':'−')+Math.abs(d)+(key==='reload'?' 秒':'')).join(' · ');
    const missing=Math.max(0,q.price-state.player.silver);
    const batch=q.maxCount>1?'<button data-command="promote:'+id+':'+targetId+'" data-count="'+q.maxCount+'" aria-label="将 '+q.maxCount+' 名'+unit.name+'晋升为'+target.name+'，共 '+(q.price*q.maxCount)+' 银币" title="共 '+(q.price*q.maxCount)+' 银币">晋升 '+q.maxCount+' 人</button>':'';
    return '<div class="promotion-route"><div><strong>'+icon(ARMS[target.arm].icon,14)+target.name+'</strong><span>'+target.role+'</span><small>'+delta+'</small></div>'+
      '<div class="promotion-cost"><button data-command="promote:'+id+':'+targetId+'" aria-label="将一名'+unit.name+'晋升为'+target.name+'"'+(q.ok?'':' disabled')+' title="'+(q.ok?'晋升一人':q.reason)+'">晋升一人</button>'+
      batch+'<small>每人 '+q.price+' 银币'+(missing?' · 缺 '+missing:q.maxCount>1?' · 批量共 '+q.price*q.maxCount:'')+'</small></div></div>';
  }).join('');
  const currentStats=attributes.map(([key,label])=>'<div><small>'+label+'</small><strong>'+stat(unit,key)+(key==='reload'?' 秒':'')+'</strong></div>').join('');
  return '<section class="troop-focus"><header><i>'+icon(ARMS[unit.arm].icon,24)+'</i><div><small>'+rank(unit.tier)+' · '+ARMS[unit.arm].formation+'编队</small><h3 tabindex="-1">'+unit.name+'</h3></div><button class="troop-tree-link" data-command="troopmap">返回路线图</button><div class="troop-headcount"><strong>'+count+'</strong><small>在编人数</small></div></header>'+
    '<p>'+unit.role+training+'</p>'+ground+'<div class="troop-stats">'+currentStats+'</div>'+xp+
    (routes?'<h4>晋升方向</h4>'+routes:'<p class="troop-terminal">已达到此路线的最高兵阶。</p>')+'</section>';
}

export function trainingContent(state,requested){
  const stats=Object.fromEntries(troops.map(([id])=>[id,troopSummary(state,id)]));
  const readyCount=Object.values(stats).reduce((total,r)=>total+r.ready,0);
  const selected=Object.hasOwn(TROOP_TREE,requested)?requested:troops.find(([id])=>stats[id].ready)?.[0]||troops.find(([id,unit])=>stats[id].count&&unit.next.length)?.[0]||troops[0][0];
  return '<div class="training-overview"><strong>兵种路线</strong><span>'+readyCount+' 人经验达标 · '+state.player.silver+' 银币</span></div>'+
    tree(selected,stats)+trainingCard(state,selected,stats)+
    '<p class="troop-footnote">出战后生还的士兵可以积累个人经验。在野外和外邦领地也可以晋升已有士兵。</p>';
}
