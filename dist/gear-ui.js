// 行装的页面 —— the lord's arming table, the dealers' counters and the kit strip on a peer's card.
import {icon,knight} from './art.js';
import {STATS,STAT_NOTES,KIND_NAMES,KIND_ICONS,RARITY,CAPS} from './gear-data.js';
import {kitView,giftBar,giftGain,GRADES,TREASURE_RENOWN} from './gear.js';
import {person} from './nobility.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const grade=item=>'--grade:'+item.grade.color+';--soft:'+item.grade.soft;
const signed=n=>(n>0?'+':'−')+Math.abs(n);
const statChips=(stats,delta)=>Object.entries(stats).map(([key,value])=>
  '<span class="gear-stat" title="'+esc(STAT_NOTES[key])+'"><small>'+STATS[key][0]+'</small><b>+'+value+esc(STATS[key][2])+'</b></span>').join('')+
  (delta&&Object.keys(delta).length?'<span class="gear-delta">'+Object.entries(delta).map(([key,d])=>'<em class="'+(d>0?'up':'down')+'">'+STATS[key][0]+' '+signed(d)+'</em>').join('')+'</span>':'');
const wearBar=item=>item.max?'<u class="gear-wear" data-level="'+(item.share<=0?'dead':item.share<.3?'low':item.share<.7?'mid':'full')+'" style="--w:'+Math.round(item.share*100)+'%" title="'+
  (item.kind==='mount'?'体况 ':'耐久 ')+item.d+' / '+item.max+' · '+item.state+'"></u>':'';
const medal=(item,size=20)=>'<i class="gear-medal" style="'+grade(item)+'">'+icon(KIND_ICONS[item.kind],size)+'</i>';
const tag=item=>'<em class="gear-tag" style="'+grade(item)+'">'+item.grade.name+'</em>';
const button=(command,label,detail,reason,cls='')=>'<button class="gear-button '+cls+'" data-command="'+esc(command)+'" '+(reason?'disabled title="'+esc(reason)+'"':'')+'><strong>'+esc(label)+'</strong>'+
  (detail||reason?'<small>'+esc(reason||detail)+'</small>':'')+'</button>';

function slotTile(row,pick){
  const item=row.entry;
  if(!item)return '<button class="gear-slot empty" style="grid-area:'+row.slot+'" data-command="gear:slot:'+row.slot+'" title="'+row.label+'空着"><i class="gear-medal">'+icon(row.glyph,20)+'</i><span><small>'+row.label+'</small><strong>空</strong></span></button>';
  return '<button class="gear-slot'+(pick===item.u?' picked':'')+(item.fit<1?' worn-out':'')+'" style="grid-area:'+row.slot+';'+grade(item)+'" data-command="gear:pick:'+item.u+'" title="'+esc(item.name+' · '+item.grade.name)+'">'+
    medal(item)+'<span><small>'+row.label+'</small><strong>'+esc(item.name)+'</strong>'+wearBar(item)+'</span></button>';
}
function bagTile(item,pick){
  return '<button class="gear-tile'+(pick===item.u?' picked':'')+(item.fit<1?' worn-out':'')+'" style="'+grade(item)+'" data-command="gear:pick:'+item.u+'" title="'+esc(item.name+' · '+item.grade.name+' · '+KIND_NAMES[item.kind])+'">'+
    medal(item,18)+'<strong>'+esc(item.name)+'</strong>'+wearBar(item)+'</button>';
}
function sums(view){
  const t=view.total,keys=Object.keys(STATS);
  return '<div class="gear-sums">'+keys.map(key=>'<div class="'+(t[key]?'':'nil')+'" title="'+esc(STAT_NOTES[key]+(CAPS[key]?'（上限 '+CAPS[key]+'）':''))+'"><small>'+STATS[key][0]+'</small><strong>'+(t[key]?'+'+t[key]:'—')+'<i>'+(t[key]?esc(STATS[key][2].trim()):'')+'</i></strong></div>').join('')+'</div>';
}
function detail(view,item,gift){
  if(!item)return '<p class="gear-hint">'+icon('pouch',13)+' 点选一件行装查看详情。空位可以直接从行囊里挑东西补上。</p>';
  const mount=item.kind==='mount',lines=[];
  if(item.max)lines.push((mount?'体况 ':'耐久 ')+item.d+' / '+item.max+' · '+item.state+(item.fit===.5?'（效用减半）':item.fit===0?'（不起作用）':''));
  if(item.feed)lines.push('每日吃 '+item.feed+' 粮草');
  if(item.heir)lines.push(item.heir+'的传家之物');
  lines.push('估价 '+item.price+' 银币');
  let actions='';
  if(gift){
    const who=person(gift.state,gift.id),bar=giftBar(gift.state,gift.id)||(item.slot?'请先卸下':item.fit<1?'请先修整':'');
    actions=button('gear:give:'+item.u,'赠给'+who.name,'好感 +'+giftGain(gift.state,gift.id,item),bar,'primary');
  }else{
    actions=item.slot?button('gear:off:'+item.slot,mount?'下马牵行':'卸下','收进行囊'):button('gear:on:'+item.u,mount?'骑乘':'装备',item.kind==='trinket'?'戴在空着的饰品位':'替换当前的'+KIND_NAMES[item.kind],'','primary');
    if(item.max&&item.d<item.max)actions+=button('gear:mend:'+item.u,mount?'调养':'修整',item.mend+' 银币',!view.site?'须在聚落里找'+(mount?'马夫':'铁匠'):view.silver<item.mend?'银币不足（需 '+item.mend+'）':'');
    if(!item.slot){
      actions+=button('gear:sell:'+item.u,'出售','得 '+item.resale+' 银币',view.shop?'':'须在聚落的铺子里出手');
      actions+=button('gear:drop:'+item.u,mount?'放归':'丢弃','不可找回','', 'quiet');
    }
  }
  return '<article class="gear-card" style="'+grade(item)+'"><header>'+medal(item,24)+'<div><strong>'+esc(item.name)+'</strong><small>'+tag(item)+KIND_NAMES[item.kind]+(item.slot?' · 已装备':' · 行囊中')+'</small></div></header>'+
    '<div class="gear-stats">'+statChips(item.stats)+'</div>'+(item.max?'<div class="gear-meter">'+wearBar(item)+'</div>':'')+
    '<p class="gear-lore">'+esc(item.text)+'</p><p class="gear-facts">'+lines.map(esc).join(' · ')+'</p><div class="gear-actions">'+actions+'</div></article>';
}
// The arming table: a figure in the middle, what he wears around him, the pack below.
export function gearPage(game,pick,note,giftTo){
  const s=game.state,view=game.gear.view();
  if(s.tutorial)return '<p class="gear-hint">'+icon('book',13)+' 练习课程里，教习已经替你备好了行头，这里暂不开放。回到正式战役后，可以在这里更换武器、衣甲、饰品和坐骑。</p>';
  const all=[...view.slots.map(r=>r.entry).filter(Boolean),...view.bag],chosen=all.find(item=>item.u===pick)||null;
  const gift=giftTo&&person(s,giftTo)?{state:s,id:giftTo}:null;
  const worn=view.slots.filter(r=>r.entry),weak=worn.filter(r=>r.entry.fit<1);
  let html='<div class="gear-page">';
  if(gift)html+='<p class="gear-banner">'+icon('feather',13)+'<span>正在为<b>'+esc(person(s,giftTo).name)+'</b>挑选赠礼：从行囊里点选一件，再点“赠给”。越稀有的东西越讨人喜欢，对方收下后会穿戴在身上。</span><button class="gear-button quiet" data-command="gear:giftend"><strong>不送了</strong></button></p>';
  if(note)html+='<p class="gear-note">'+esc(note)+'</p>';
  html+='<div class="gear-doll">'+view.slots.map(r=>slotTile(r,pick)).join('')+'<div class="gear-figure">'+knight()+'<small>'+esc(s.player.name)+'</small></div></div>'+sums(view);
  html+='<p class="gear-upkeep">'+icon('wheat',13)+'<span>'+(view.feed?'坐骑每日吃 <b>'+view.feed+'</b> 粮草（现有 '+view.food+'）。喂不饱的坐骑体况每天下降 15，在聚落过夜每天恢复 8。':'眼下没有坐骑，不耗草料。')+
    (weak.length?' <b class="warn">'+weak.map(r=>esc(r.entry.name)+r.entry.state).join('、')+'</b>，效用已打折扣。':'')+'</span></p>';
  html+=detail(view,chosen,gift);
  html+='<h4>行囊 · '+view.bag.length+' / '+view.bagLimit+' 件</h4>'+(view.bag.length?'<div class="gear-bag">'+view.bag.map(item=>bagTile(item,pick)).join('')+'</div>':'<p class="gear-hint">行囊空着。武器、衣甲、饰品和坐骑可以在各地的铺子里买到，野战得胜后也常能拾到敌人丢下的东西。</p>');
  if(!gift){
    html+='<div class="gear-foot">'+(view.site&&view.shop?button('gearshop:'+view.site,'逛'+view.shop,'买卖行装、修整与调养','','primary'):'<span class="gear-hint">'+icon('pin',12)+' 进入任一聚落，可在“市集”里逛铺子、修整行装。</span>')+
      (view.mendAll&&view.site?button('gear:mend:all','全部修整',view.mendAll+' 银币',view.silver<view.mendAll?'银币不足（需 '+view.mendAll+'）':''):'')+'</div>';
    html+='<details class="story-notes"><summary>行装怎么起作用</summary><p>'+Object.keys(STATS).map(key=>'<b>'+STATS[key][0]+'</b>：'+STAT_NOTES[key]+(CAPS[key]?'（上限 '+CAPS[key]+'）':'')).join('；')+'。</p>'+
      '<p>武器、副手、头冠和衣甲每打一仗都会磨损，败仗磨得更狠；坐骑每战掉体况，行军在外也会慢慢消瘦。耐久或体况低于三成时效用减半，归零后不起作用，须在聚落修整。饰品不会磨损。</p>'+
      '<p>稀有度分五档：'+RARITY.map(r=>'<em class="gear-tag" style="--grade:'+r.color+';--soft:'+r.soft+'">'+r.name+'</em>'+r.note).join('；')+'。传世之物多是各家的传家宝，只有三件在铺子里出售，且只卖给威望达到 '+TREASURE_RENOWN+' 的人。</p></details>';
  }
  return html+'</div>';
}
// A dealer's counter.
export function shopPage(game,siteId,note){
  const shop=game.gear.shop(siteId);
  if(!shop)return '<p>这里没有铺子。</p>';
  const view=shop.view,worn=view.slots.map(r=>r.entry).filter(Boolean),hurt=[...worn,...view.bag].filter(item=>item.mend>0);
  let html='<div class="gear-page"><div class="shop-head"><i>'+icon('anvil',22)+'</i><div><p>'+esc(shop.blurb)+'</p><small>'+icon('coin',11)+' 你有 '+shop.silver+' 银币 · '+icon('clock',11)+' '+shop.restock+' 天后换一批货'+(shop.local?'':' · 须率队抵达此地才能交易')+'</small></div></div>';
  if(note)html+='<p class="gear-note">'+esc(note)+'</p>';
  html+='<h4>货架</h4>'+(shop.offers.length?shop.offers.map(o=>
    '<article class="gear-offer" style="'+grade(o)+'">'+medal(o,22)+'<div><strong>'+esc(o.name)+tag(o)+'<small>'+KIND_NAMES[o.kind]+(o.feed?' · 每日 '+o.feed+' 粮草':'')+(o.max&&o.kind!=='mount'?' · 耐久 '+o.max:'')+(o.cut?' · 本地价':'')+'</small></strong>'+
    '<div class="gear-stats">'+statChips(o.stats,o.delta)+'</div><p class="gear-lore">'+esc(o.text)+(o.rival?'<span>对比身上的'+esc(o.rival)+'</span>':'')+'</p></div>'+
    button('gear:buy:'+o.id,o.price+' 银币',o.kind==='mount'?'牵走':'买下',o.reason,'price')+'</article>').join(''):'<p class="gear-hint">这一批货已经卖空，过几天再来。</p>');
  html+='<h4>修整与调养</h4>'+(hurt.length?'<div class="gear-ledger">'+hurt.map(item=>'<div class="gear-line" style="'+grade(item)+'">'+medal(item,16)+'<span><strong>'+esc(item.name)+'</strong><small>'+(item.kind==='mount'?'体况 ':'耐久 ')+item.d+' / '+item.max+' · '+item.state+'</small>'+wearBar(item)+'</span>'+
    button('gear:mend:'+item.u,item.mend+' 银币',item.kind==='mount'?'调养':'修整',!shop.local?'须在此地':shop.silver<item.mend?'银币不足':'')+'</div>').join('')+'</div>'+
    (hurt.length>1?'<div class="gear-foot">'+button('gear:mend:all','全部修整',view.mendAll+' 银币',!shop.local?'须在此地':shop.silver<view.mendAll?'银币不足（需 '+view.mendAll+'）':'','primary')+'</div>':''):
    '<p class="gear-hint">'+icon('check',12)+' 身上和行囊里的东西都完好，坐骑也精神。</p>');
  html+='<h4>出售行囊里的东西</h4>'+(view.bag.length?'<div class="gear-ledger">'+view.bag.map(item=>'<div class="gear-line" style="'+grade(item)+'">'+medal(item,16)+'<span><strong>'+esc(item.name)+tag(item)+'</strong><small>'+esc(Object.entries(item.stats).map(([k,v])=>STATS[k][0]+' +'+v).join(' · '))+'</small></span>'+
    button('gear:sell:'+item.u,item.resale+' 银币','出售',shop.local?'':'须在此地')+'</div>').join('')+'</div>':'<p class="gear-hint">行囊里没有可卖的东西。穿在身上的要先卸下。</p>');
  return html+button('gear:open','回到行装','查看身上的装备与行囊','','wide')+'</div>';
}
// What a peer is seen wearing, on that peer's card.
export function kitStrip(rows){
  return '<div class="kit-strip">'+rows.map(r=>r.item?
    '<span class="kit-piece" style="'+grade(r.item)+'" title="'+esc(r.item.name+' · '+r.item.grade.name+KIND_NAMES[r.item.kind]+'\n'+Object.entries(r.item.stats).map(([k,v])=>STATS[k][0]+' +'+v).join(' · ')+'\n'+r.item.text)+'">'+medal(r.item,15)+'<b>'+esc(r.item.name)+'</b><small>'+r.item.grade.name+'</small></span>':
    '<span class="kit-piece none" title="'+r.label+'：无">'+'<i class="gear-medal">'+icon(r.glyph,15)+'</i><b>—</b><small>'+r.label+'</small></span>').join('')+'</div>';
}
export function kitSection(s,id,canGift){
  const kit=kitView(s,id);
  if(!kit)return '';
  const best=kit.rows.map(r=>r.item).filter(Boolean).sort((a,b)=>b.rarity-a.rarity)[0];
  return '<h4>行装 · '+kit.gradeName+'</h4>'+kitStrip(kit.rows)+'<p class="story-meta">'+(best?'一身行头约值 '+kit.worth+' 银币'+(best.heir?'，'+best.name+'是'+best.heir+'的传家之物':'')+'。':'身无长物。')+
    (kit.given.length?'其中有你所赠。':'')+'</p>'+
    (canGift?'<button class="game-action" data-command="gear:giftto:'+esc(id)+'"><span><strong>赠送行装</strong><small>从行囊里挑一件相赠 · 越稀有越讨人喜欢</small></span>'+icon('pouch',14)+'</button>':'');
}
export const gradeNames=GRADES;
