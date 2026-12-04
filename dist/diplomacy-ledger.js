import {standing,standingLabel} from './diplomacy.js';
import {factionThemes} from './faction-themes.js';
import {icon} from './art.js';

export function diplomacyLedger(state,sites){
  const established=[...new Set(sites.map(site=>site.faction))];
  const houses=established.map(house=>{
    const score=standing(state,house),theme=factionThemes[house];
    const treaty=state.player.faction===house?'效忠势力':state.relations[house]?'盟约生效':standingLabel(score);
    const holdings=Object.values(state.sites).filter(m=>m.faction===house);
    const troops=holdings.reduce((n,m)=>n+m.garrison,0);
    return '<article class="diplomatic-house" style="--house:'+theme.primary+'"><i>'+icon(theme.mark,20)+'</i><div><strong>'+house+'</strong><small>'+treaty+' · '+holdings.length+' 处领地 · '+troops+' 驻军</small></div><span class="favor-gauge" data-tone="'+(score>=30?'warm':score<0?'cold':'even')+'" aria-label="好感度 '+score+'"><b>'+(score>0?'+':'')+score+'</b><i><u style="'+(score>=0?'left:50%;width:'+Math.min(50,score/2)+'%':'right:50%;width:'+Math.min(50,-score/2)+'%')+'"></u></i><small>'+(score>=30?'可结盟':score<=-25?'敌视':score<0?'冷淡':'距结盟 '+(30-score))+'</small></span></article>';
  }).join('');
  const claims=sites.filter(site=>state.sites[site.id].counterclaim).map(site=>{
    const claim=state.sites[site.id].counterclaim,army=state.npcs.find(n=>n.reclaim&&n.target===site.id);
    return '<button class="row-button" data-command="'+(army?'npc:'+army.id:'site:'+site.id)+'"><span>'+site.name+' · '+claim.faction+'要求收复<small>'+(army?army.name+' '+army.strength+' 人 · '+(army.atWalls?'已抵达':'行军中'):'正在调集兵员')+'</small></span>'+icon('right',14)+'</button>';
  }).join('');
  return '<section class="diplo-list"><h3>诸侯关系</h3><p>当前效忠：'+(state.player.faction||'尚未宣誓（自由骑手）')+'。送信、劳作、赠礼、安置流民与赈济均可增进好感，好感达 30、威望达 20 即可请求结盟；武力夺地将使原主好感骤降 45 点，并可能招来收复军反攻。</p>'+houses+'</section>'+(claims?'<h4>失地与收复军</h4>'+claims:'');
}
