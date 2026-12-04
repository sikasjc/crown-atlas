// 头衔谱牒 —— the ledger page that lays out the three crowns, their duchies and counties, who holds each
// by right and who in fact, and what the lord himself may claim, create or usurp.
import {icon} from './art.js';
import {HOUSES,REALMS} from './nobles.js';
import {factionThemes} from './faction-themes.js';
import {DUCHIES,DUCHY_MEN,KINGDOM_MEN,TRIBUTE,CLAIM_RELIEF,standingIn} from './titles.js';
import {person} from './nobility.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tint=f=>factionThemes[f]?.primary||'#6d6455';
const who=(h,none='空缺')=>!h?'<em class="vacant">'+none+'</em>':h.id==='player'?'<b class="you">你</b>':'<button class="title-who" data-command="peer:'+esc(h.id)+'"'+(h.house&&HOUSES[h.house]?' style="--house:'+HOUSES[h.house].colors[0]+'"':'')+'><i></i>'+esc(h.name)+'</button>';
function offerButton(command,offer,create,usurp){
  if(offer.kind==='held')return '<span class="title-held">'+icon('crown',12)+' 你的头衔</span>';
  const label=offer.kind==='usurp'?usurp:create;
  return '<button class="title-act" data-command="'+esc(command)+'" '+(offer.reason?'disabled':'')+'><strong>'+esc(label)+'</strong><small>'+esc(offer.reason||offer.cost+' 银币 · 威望 '+offer.renown+' 以上')+'</small></button>';
}
const pips=(held,want,total)=>'<span class="title-pips" title="你实际控制 '+held+' / '+total+' 处，须 '+want+' 处">'+Array.from({length:total},(_,i)=>'<i class="'+(i<held?'on':i<want?'need':'')+'"></i>').join('')+'</span>';

export function titlesPage(game,note=''){
  const v=game.titles.view(),me=v.me;
  let html='<p>每一处领地都是一个<b>伯爵领</b>，几处伯爵领合成一个<b>公爵领</b>，公爵领再合成<b>王国</b>。头衔按谱牒归属叫<b>法理</b>，土地实际在谁手里是另一回事——两者对不上的地方，就是战争的由头。</p>';
  if(note)html+='<div class="modal-status" role="status">'+esc(note)+'</div>';
  html+='<section class="title-me"><header>'+icon('crown',17)+'<div><strong>'+(me.rankName?'你的爵位 · '+me.rankName:'你尚无头衔')+'</strong><small>'+
    (me.titles.length?esc(me.titles.map(t=>t.style).join('、')):'拿下一处领地，或向一位君主宣誓效忠并受封，才算有了第一个伯爵头衔。')+'</small></div></header>'+
    '<div class="title-facts"><span><small>封君</small>'+(me.liege?who(me.liege):'<em>无 · 自主</em>')+'</span><span><small>封臣</small><b>'+me.vassals.length+' 位</b></span><span><small>每周贡金</small><b>+'+me.tribute+' 银币</b></span><span><small>头衔增兵</small><b>+'+me.men+' 人</b></span></div>'+
    (me.vassals.length?'<p class="title-vassals">封臣：'+me.vassals.map(x=>who(x)+'<small>（'+x.fiefs+' 处 · 贡 '+x.fiefs*TRIBUTE+'）</small>').join(' ')+'</p>':'')+
    '<details class="story-notes"><summary>头衔怎么用</summary><p>实际控制一个公爵领过半的伯爵领（你自己的，加上你封臣的），就能花钱<b>创建</b>空缺的公爵头衔，或从现任公爵手里<b>篡夺</b>它。每个公爵头衔使队伍上限 +'+DUCHY_MEN+'，王冠 +'+KINGDOM_MEN+'。</p>'+
    '<p>持有公爵头衔后，公爵领内同属你阵营的伯爵改奉你为封君，每处领地每周向你缴 '+TRIBUTE+' 银币；公爵领内别人手里的伯爵领成为你的<b>法理宣称</b>。</p>'+
    '<p>凭宣称夺地是“师出有名”：对方的好感少降 '+CLAIM_RELIEF+' 点。没有法理的地方，可以请人<b>伪造宣称</b>，每周一份。</p></details></section>';
  if(v.wars.length)html+=v.wars.map(w=>'<div class="title-war">'+icon('swords',14)+'<span><strong>法理之战 · '+esc(w.place)+'</strong><small>'+esc(w.a+(w.why==='dejure'?'以法理为名':'以收复失地为名')+'进攻'+w.b+' · 约 '+w.left+' 天后见分晓')+'</small></span></div>').join('');
  for(const k of v.kingdoms){
    const all=k.duchies.flatMap(d=>d.counties),realms=[...new Set(all.map(c=>c.faction))];
    html+='<article class="title-kingdom" style="--house:'+DUCHIES[k.duchies[0].key].color+'"><header><i>'+icon('crown',18)+'</i><div><strong>'+esc(k.name)+'</strong><small>'+esc(k.style)+' · '+who(k.holder,'王位空悬')+' · '+k.duchies.length+' 个公爵领 · '+all.length+' 个伯爵领</small></div>'+
      offerButton('title:kingdom:'+k.key,k.offer,'加冕为王','篡夺王冠')+'</header><p class="realm-note">'+esc(k.note)+'</p>'+
      '<div class="title-split">'+realms.map(f=>'<span style="--c:'+tint(f)+';flex:'+all.filter(c=>c.faction===f).length+'" title="'+esc(f)+' 实际占有 '+all.filter(c=>c.faction===f).length+' 处">'+esc((REALMS[f]?.title||f)+' '+all.filter(c=>c.faction===f).length)+'</span>').join('')+'</div>';
    for(const d of k.duchies){
      html+='<section class="title-duchy" style="--house:'+DUCHIES[d.key].color+'"><header><i></i><div><strong>'+esc(d.name)+'</strong><small>'+esc(d.style)+' · '+who(d.holder)+'</small></div>'+pips(d.offer.held,d.offer.want,d.counties.length)+
        offerButton('title:duchy:'+d.key,d.offer,'创建头衔','篡夺头衔')+'</header><div class="title-counties">'+d.counties.map(c=>{
          const tags=(c.mine?'<em class="mine">你的</em>':'')+(c.disputed?'<em class="disputed" title="法理上的公爵效忠于另一顶王冠">法理争议</em>':'')+(c.war?'<em class="war">交战中</em>':'')+(c.claim?'<em class="claim" title="'+esc(c.claim)+'">你有宣称</em>':'');
          const forge=c.mine||c.claim||c.forge.reason.includes('阵营')?'':'<button class="title-forge" data-command="title:forge:'+esc(c.site)+'" '+(c.forge.reason?'disabled':'')+' title="'+esc(c.forge.reason||'伪造一份权利文书 · '+c.forge.cost+' 银币')+'">'+icon('book',11)+' 伪造宣称 '+c.forge.cost+'</button>';
          return '<div class="title-county" style="--c:'+tint(c.faction)+'"><button class="title-place" data-command="titlesite:'+esc(c.site)+'" title="在地图上查看'+esc(c.place)+'"><b>'+esc(c.place)+'</b><small>伯爵领</small></button><span>'+who(c.holder,'无主')+'<small>'+esc(REALMS[c.faction]?.title||c.faction)+'</small></span><span class="title-tags">'+tags+forge+'</span></div>';
        }).join('')+'</div></section>';
    }
    html+='</article>';
  }
  return html;
}
// The feudal ladder of one person, shown on the character sheet.
export function ladderSection(s,id){
  const st=standingIn(s,id),nameOf=k=>person(s,k)?.name||'';
  if(!st||(!st.titles.length&&!st.liege&&!st.vassals.length))return '';
  const link=k=>k==='player'?'<b class="you">你</b>':'<button class="title-who" data-command="peer:'+esc(k)+'"><i></i>'+esc(nameOf(k))+'</button>';
  const chips=st.titles.map(t=>'<span class="title-chip '+t.kind+'">'+icon(t.kind==='county'?'castle':'crown',11)+esc(t.kind==='county'?t.name:t.name+' · '+t.style)+'</span>').join('');
  return '<h4>头衔与封臣'+(st.rankName?' · '+st.rankName:'')+'</h4><div class="title-ladder">'+(chips?'<div class="title-chips">'+chips+'</div>':'')+
    '<div class="fact-line"><span>封君</span><strong>'+(st.liege?link(st.liege):'无 · 自主的君主')+'</strong></div>'+
    (st.vassals.length?'<div class="fact-line"><span>封臣</span><strong class="title-list">'+st.vassals.map(link).join('')+'</strong></div>':'')+'</div>';
}
