// Ledger pages for the peers: the great houses, a character sheet, a dynasty roll and the player's own council.
import {kitSection} from './gear-ui.js';
import {icon} from './art.js';
import {audienceNeed,audienceBar} from './renown.js';
import {HOUSES,REALMS,REALM_ORDER,TRAITS,SKILLS,SEATS,PLACES,CANDIDATES} from './nobles.js';
import {person,alive,ageOf,everyone,kinLabel,opinionOf,opinionLabel,titleOf,whereIs,whereLabel,rulerOf,heirOf,officeOf,officesOf,
  fiefsOf,houseMembers,houseHead,educationOf,interactions,presence,councilView,councilCandidates,courtList,guests,playerHeir,
  crownElection,spouseOf,parentsOf,childrenOf,siblingsOf,realmOf,capitalOf,yearOf,peersAt,COURT_LIMIT} from './nobility.js';
import {factionThemes} from './faction-themes.js';
import {capitalName,tierOf,houseBoard,standingOf,seatStyle,headOf,HOUSE_REALMS,BACK_COST,branchesOf,houseLands} from './houses.js';
import {ladderSection} from './titles-ui.js';
import {REGIONS,FACTION_REGION} from './regions.js';
import {TROOP_TREE} from './troop-tree.js';
import {standing} from './diplomacy.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CROWN='瓦伦家族',BANNER='鸦旗领';
const LAWS={elective:'诸侯推举',primogeniture:'长子继承',republic:'豪商推举',theocracy:'院长会推选',banner:'长子继承',mercenary:'刀剑推举'};
const signed=v=>(v>0?'+':'')+v;
// The mercenaries fly no house colours of their own on the campaign map.
const themeOf=f=>factionThemes[f]||(f==='赤枪佣兵团'?{primary:'#8e3b2f',metal:'#efd2a4',mark:'spear'}:null);

function row(command,label,sub='',name='right'){
  return '<button class="row-button" data-command="'+esc(command)+'"><span>'+esc(label)+(sub?'<small>'+esc(sub)+'</small>':'')+'</span>'+icon(name,15)+'</button>';
}
// The colours a character bears: the house arms, or the banner of the realm for those without a name.
export function crestOf(s,id){
  const c=person(s,id)||{},house=c.house?HOUSES[c.house]:null,theme=themeOf(c.faction||(id==='player'?s.player.faction:null));
  return {field:house?.colors[0]||theme?.primary||'#6d6455',charge:house?.colors[1]||theme?.metal||'#e6d8b4',
    mark:house?.mark||(c.faction==='晨钟教团'?'abbey':c.wanderer?'route':theme?.mark||'feather')};
}
function deathYear(s,id){const c=person(s,id);return c.died??(s.nobility?.dead?.[id]?yearOf(s.nobility.dead[id]):null);}
function lifeLine(s,id){return alive(s,id)?ageOf(s,id)+' 岁':'卒于王历 '+deathYear(s,id)+' 年';}

// A clickable line for a character, carrying the house colours.
export function personRow(s,id,lead=''){
  const c=person(s,id);if(!c)return '';
  const living=alive(s,id),crest=crestOf(s,id),me=id==='player';
  const kin=me?'你本人':kinLabel(s,id),regard=living&&!me?'好感 '+opinionOf(s,id).value:'';
  const sub=[lead,lead===titleOf(s,id)?'':titleOf(s,id),lifeLine(s,id),kin,regard].filter(Boolean);
  return '<button class="resident-row peer-row'+(living?'':' departed')+'" data-command="peer:'+esc(id)+'"><i style="--coat:'+crest.field+';color:'+crest.charge+'">'+icon(crest.mark,17)+
    '</i><span><strong>'+esc(c.name)+'</strong><small>'+esc([...new Set(sub)].join(' · '))+'</small></span>'+icon('right',14)+'</button>';
}
function header(s,id,extra=''){
  const c=person(s,id),crest=crestOf(s,id),house=c.house?HOUSES[c.house]:null,me=id==='player';
  const facts=[lifeLine(s,id),me?'':kinLabel(s,id),alive(s,id)?whereLabel(s,id):''].filter(Boolean);
  return '<header class="peer-head" style="--house:'+crest.field+';--trim:'+crest.charge+'"><i>'+icon(crest.mark,24)+'</i><div><h3>'+esc(c.name)+'</h3><p>'+
    esc([titleOf(s,id),house?.dynasty].filter(Boolean).join(' · '))+'</p><small>'+esc(facts.join(' · '))+'</small></div>'+extra+'</header>';
}
function fact(label,value){return value?'<div class="fact-line"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>':'';}

// —— Character sheet ——
export function characterPage(s,id){
  const c=person(s,id);if(!c)return '<p>查无此人。</p>';
  const living=alive(s,id),me=id==='player',opinion=living&&!me?opinionOf(s,id):null;
  const regard=opinion?'<b class="peer-regard"><small>对你的好感</small>'+opinion.value+'<small>'+opinionLabel(opinion.value)+'</small></b>':'';
  let html=header(s,id,regard);
  html+='<div class="peer-skills">'+SKILLS.map(([k,name])=>'<div><small>'+name+'</small><strong>'+(c.skills?.[k]??0)+'</strong></div>').join('')+'</div>';
  html+='<div class="peer-traits">'+c.traits.map(t=>'<span title="'+esc(TRAITS[t]?.note||'')+'"><b>'+esc(t)+'</b><small>'+esc(TRAITS[t]?.note||'')+'</small></span>').join('')+'</div>';
  const office=living&&officeOf(s,id),realm=living&&realmOf(s,id),fiefs=living?fiefsOf(s,id):[];
  html+=fact('教育',educationOf(c)||(ageOf(s,id)<16?'尚在启蒙':'未受正式教育'))+
    fact('统治',realm?REALMS[realm].title+' · '+REALMS[realm].rulerTitle:'')+
    fact('职位',office?(office.own?'你的议会':office.faction)+' · '+office.name:'')+
    fact('封地',fiefs.map(site=>PLACES[site]).join('、'))+
    fact('效忠',me?(s.player.faction||'尚未效忠任何势力'):c.faction||'无主'+(c.wanderer?' · 游历诸领':''))+
    fact('所在',living?whereLabel(s,id):'');
  if(opinion){
    html+='<h4>对你的看法 · '+opinionLabel(opinion.value)+'</h4><div class="opinion-lines">'+
      (opinion.lines.length?opinion.lines.map(([reason,v])=>'<div><span>'+esc(reason)+'</span><b class="'+(v<0?'minus':'plus')+'">'+signed(v)+'</b></div>').join(''):'<div><span>素无往来</span><b>0</b></div>')+'</div>';
  }
  if((living||me)&&!s.tutorial)html+=ladderSection(s,id);
  if(living&&!s.tutorial)html+=kitSection(s,id,!me&&ageOf(s,id)>=16);
  html+=family(s,id);
  if(c.house)html+=row('dynasty:'+c.house,HOUSES[c.house].dynasty,'家训“'+HOUSES[c.house].motto+'” · 查看家族成员','banner');
  if(living&&!me)html+=dealings(s,id);
  return html;
}
function family(s,id){
  const c=person(s,id),seen=new Set([id]),lines=[];
  const add=k=>{if(!k||seen.has(k)||!person(s,k))return;seen.add(k);lines.push(personRow(s,k,kinLabel(s,k,id)||'亲属'));};
  parentsOf(s,id).forEach(add);add(spouseOf(s,id));
  [...siblingsOf(s,id)].sort((a,b)=>person(s,a).born-person(s,b).born).forEach(add);
  childrenOf(s,id).forEach(add);
  if(!lines.length)return c.wanderer?'<h4>家人</h4><p>孑然一身，四海为家。</p>':'';
  return '<h4>家人</h4>'+lines.join('');
}
function dealings(s,id){
  const c=person(s,id),here=presence(s,id),at=whereIs(s,id);
  let html='<h4>往来</h4>';
  const barred=c.resident?'':audienceBar(s,id);
  if(!here)html+='<button class="game-action primary" data-command="'+(c.resident?'talk:'+id:'peertalk:'+id)+'" '+(barred?'disabled':'')+'><span><strong>'+(barred?'求见':'当面交谈')+'</strong><small>'+esc(barred||c.name+'就在近旁')+'</small></span>'+icon('feather',14)+'</button>';
  else if(at?.site)html+=row('site:'+at.site,'前往'+PLACES[at.site],here,'locate');
  else if(at?.party&&at.party!=='player')html+=row('npc:'+at.party,'追寻其队伍',here,'horse');
  html+=interactions(s,id).map(o=>'<button class="game-action" data-command="peeract:'+o.key+':'+esc(id)+'" '+(o.reason?'disabled':'')+'><span><strong>'+esc(o.label)+'</strong><small>'+esc(o.note)+'</small>'+
    (o.reason?'<small>'+esc(o.reason)+'</small>':'')+'</span>'+icon(o.key==='gift'?'coin':o.key==='propose'?'star':o.key==='invite'?'banner':'feather',14)+'</button>').join('');
  return html;
}

// —— The great houses ——
function chip(command,label,value){
  return '<button class="council-chip" '+(command?'data-command="'+esc(command)+'"':'disabled')+'><small>'+esc(label)+'</small><span>'+esc(value)+'</span></button>';
}
// The houses of one realm ranked by power, with the struggle now under way between two of them.
function boardHtml(s,f){
  const board=houseBoard(s,f);
  if(board.houses.length<2)return '';
  const lost=key=>Object.values(SEATS).some(seat=>seat.faction===f&&seat.holder&&person(s,seat.holder)?.house===key);
  let html='<div class="house-board"><small class="board-title">'+icon('banner',12)+' 家族格局 · 按权势排列</small>'+board.houses.map(h=>{
    const house=HOUSES[h.key],kind=h.ruling?'执政家族':h.guest?'外来旁支':h.fiefs.length?'封臣家族':lost(h.key)?'失地家族':'廷臣家族';
    const lands=h.fiefs.map(site=>PLACES[site]+'（'+(seatStyle(s,site)?.style||'封地')+'）').join('、')||'无封地';
    return '<button class="house-rank'+(h.ruling?' ruling':'')+'" data-command="dynasty:'+esc(h.key)+'" style="--house:'+house.colors[0]+';--trim:'+house.colors[1]+';--power:'+Math.round(h.power.total/board.top*100)+'%" title="'+esc(house.dynasty+' · 权势 '+h.power.total)+'">'+
      '<i>'+icon(house.mark,15)+'</i><span><strong>'+esc(house.dynasty)+'<em>'+kind+'</em></strong><small>'+esc((h.head?'家主 '+person(s,h.head).name:'无人主事')+' · '+lands)+'</small><u></u></span><b>'+h.power.total+'<small>权势</small></b></button>';
  }).join('');
  const q=board.feud;
  if(q){
    const side=(key,x,odds)=>'<button class="game-action" data-command="feud:'+esc(f)+':'+key+'" '+(q.reason?'disabled':'')+'><span><strong>支持'+esc(x.name)+'</strong><small>'+esc(person(s,x.head).name+' · 眼下胜算 '+odds+'%')+'</small>'+
      (q.back===key?'<small>你已公开支持这一方</small>':q.reason&&!q.back?'<small>'+esc(q.reason)+'</small>':'')+'</span>'+icon(key==='a'?'swords':'shield',14)+'</button>';
    html+='<div class="house-feud"><strong>'+icon('swords',13)+' 家族之争 · '+esc(q.title)+'</strong><p>'+esc(q.text)+(q.left?'约 '+q.left+' 天后见分晓。':'即将见分晓。')+(q.back?'':'出 '+BACK_COST+' 银币公开支持一方，可使其胜算 +20%。')+'</p>'+
      '<div class="feud-sides">'+side('a',q.a,q.odds)+side('b',q.b,100-q.odds)+'</div></div>';
  }
  return html+'</div>';
}
function realmCard(s,f){
  const r=REALMS[f],theme=themeOf(f)||{},ruler=rulerOf(s,f),heir=heirOf(s,f),seats=officesOf(s,f),home=capitalOf(s,f);
  const title=f===CROWN&&s.won?r.title+' · 国王 埃德里克':r.title,regard=f!==BANNER&&f!==s.player.faction&&f!=='赤枪佣兵团'?'<b>'+standing(s,f)+'<small>好感</small></b>':'';
  let html='<article class="realm-card" style="--house:'+(theme.primary||'#6d6455')+';--trim:'+(theme.metal||'#e6d8b4')+'"><header><i>'+icon(theme.mark||'banner',19)+'</i><div><strong>'+esc(title)+'</strong><small>'+
    esc([f,tierOf(s,f),r.government,LAWS[r.law],home?capitalName(s,f)+' '+PLACES[home]:r.capital?'失去'+capitalName(s,f):'无固定居所'].join(' · '))+'</small></div>'+regard+'</header>';
  const land=REGIONS[FACTION_REGION[f]];
  if(land)html+='<p class="realm-land" title="'+esc(land.note)+'">'+icon(land.icon,12)+'<b>'+esc(land.style)+'</b> '+esc(land.name)+' · 特色兵种 '+esc(TROOP_TREE[land.troop].name)+' · 主场地形 '+esc(land.terrain.join('、'))+'</p>';
  html+=ruler?personRow(s,ruler,f===CROWN&&s.won?'鸦境之王':r.rulerTitle):'<p class="realm-note">宝座空悬，各方正在争夺继承。</p>';
  if(f===CROWN&&!s.won){
    const {candidates}=crownElection(s);
    html+='<div class="election"><small>王位推举 · 选侯属意</small>'+candidates.map(k=>'<span'+(k.id==='player'?' class="you"':'')+'>'+esc(person(s,k.id).name)+' <b>'+k.electors.length+'</b></span>').join('')+'</div>';
    html+='<p class="realm-note">加冕之前，王廷大臣与王室封臣各自属意一位瓦伦王族。完成主线加冕后，你将以国王身份接掌王廷议会。</p>';
  }else if(heir)html+=personRow(s,heir,'继承人');
  else if(ruler&&ruler!=='player')html+='<p class="realm-note">尚无合适的继承人。</p>';
  const council=r.law==='mercenary'?[]:Object.entries(seats);
  if(council.length)html+='<div class="council-chips">'+council.map(([seat,k])=>chip(k?'peer:'+k:'',({chancellor:'宰相',marshal:'元帅',steward:'总管',spymaster:'密探总管',chaplain:'司铎'})[seat],k?person(s,k).name:'空缺')).join('')+'</div>';
  if(HOUSE_REALMS.includes(f))html+=boardHtml(s,f);
  html+='<details class="story-notes"><summary>继承法与近况</summary><p>'+esc(r.succession)+'</p><p>'+esc(r.note)+'</p></details></article>';
  return html;
}
export function realmsPage(s){
  const realms=[...REALM_ORDER,...(s.player.faction===BANNER?[BANNER]:[])];
  let html='<p>鸦境诸领各有统治者、继承法与议会。诸侯的好感取决于性格、亲缘、交情与你所属的阵营；可以当面叙谈、赠礼、结为挚友，也可以把游历之士请进你的宫廷。</p>'+
    row('court','你的家族议会','议会职位、宫廷成员与继承人','shield')+
    (s.tutorial?'':row('titles','头衔谱牒','三顶王冠、九个公爵领、三十四个伯爵领 · 法理、宣称与封臣','crown'));
  html+=realms.map(f=>realmCard(s,f)).join('');
  html+='<h4>诸领家族</h4>'+Object.entries(HOUSES).map(([key,h])=>{
    const head=houseHead(s,key),living=houseMembers(s,key).filter(k=>alive(s,k)).length;
    return row('dynasty:'+key,h.dynasty,(head?'家主 '+person(s,head).name+' · ':'')+'在世 '+living+' 人 · “'+h.motto+'”','banner');
  }).join('');
  const roamers=everyone(s).filter(k=>person(s,k).wanderer&&alive(s,k));
  html+='<h4>游历之士</h4><p>他们不属于任何宫廷。好感达到 10 后，可以花 20 银币请其加入你的宫廷并出任议会职位。</p>'+roamers.map(k=>personRow(s,k,courtList(s).includes(k)?'你的宫廷宾客':whereLabel(s,k))).join('');
  return html;
}

// —— A dynasty ——
export function housePage(s,key){
  const h=HOUSES[key];if(!h)return '<p>没有这个家族。</p>';
  const members=houseMembers(s,key).sort((a,b)=>person(s,a).born-person(s,b).born),head=houseHead(s,key);
  const living=members.filter(k=>alive(s,k)),dead=members.filter(k=>!alive(s,k));
  let html='<header class="peer-head" style="--house:'+h.colors[0]+';--trim:'+h.colors[1]+'"><i>'+icon(h.mark,24)+'</i><div><h3>'+esc(h.dynasty)+'</h3><p>家训“'+esc(h.motto)+'”</p><small>'+
    esc(['立于王历 '+h.founded+' 年',h.faction||'无主',living.length+' 位在世成员'].join(' · '))+'</small></div></header><p>'+esc(h.note)+'</p>';
  const rank=standingOf(s,key);
  if(rank){
    const p=rank.power,parts=[['封地',p.fiefs*10],['议席',p.offices*4],['人才',p.talent],['执政',p.ruling],['声势',p.influence]].filter(([,v])=>v);
    html+='<div class="house-standing" style="--house:'+h.colors[0]+';--power:'+Math.round(p.total/rank.top*100)+'%"><header><strong>'+(rank.ruling?'执政家族':rank.fiefs.length?'封臣家族':'无地家族')+
      '</strong><span>'+esc(REALMS[rank.faction].title)+'诸家权势第 '+rank.place+' / '+rank.count+'</span><b>'+p.total+'</b></header><u></u><small>'+
      esc(parts.map(([k,v])=>k+' '+signed(v)).join(' · ')||'尚无根基')+'</small><small>'+esc(rank.fiefs.length?'封地：'+rank.fiefs.map(site=>PLACES[site]+'（'+(seatStyle(s,site)?.style||'封地')+'）').join('、'):'名下没有封地')+'</small></div>';
  }
  const branches=branchesOf(key),lands=houseLands(s,key);
  if(branches.length>1||lands.some(site=>s.sites[site].faction!==h.faction)){
    const realms=[...new Set([...branches,...lands.map(site=>s.sites[site].faction)])];
    html+='<h4>各国分支</h4><div class="house-branches">'+realms.map(f=>{
      const there=lands.filter(site=>s.sites[site].faction===f),lead=branches.includes(f)?headOf(s,key,f):null,t=themeOf(f)||{};
      return '<div style="--house:'+(t.primary||'#6d6455')+'"><strong>'+esc(REALMS[f]?.title||f)+(f===h.faction?'<em>本支</em>':'<em>旁支</em>')+'</strong><small>'+esc((lead&&lead!=='player'?'主事 '+person(s,lead).name+' · ':'')+(there.length?there.map(site=>PLACES[site]).join('、'):'无封地'))+'</small></div>';
    }).join('')+'</div><p class="realm-note">同一面纹章挂在不同国王的厅里：各支向各自的封君纳贡，战时未必站在同一边。</p>';
  }
  if(head)html+='<h4>家主</h4>'+personRow(s,head,'家主');
  html+='<h4>在世成员</h4>'+living.filter(k=>k!==head).map(k=>personRow(s,k,titleOf(s,k))).join('');
  if(dead.length)html+='<h4>先人</h4>'+dead.map(k=>personRow(s,k,titleOf(s,k))).join('');
  return html;
}

// —— The player's council, court and heir, shown on the dynastic council page ——
export function councilSection(s){
  const view=councilView(s),seats=Object.fromEntries(view.map(v=>[v.id,v.name]));
  let html='<h4>议会职位</h4><p>五个职位各凭一项能力生效，每季结算。配偶、成年子女与宫廷宾客可以入选'+(s.won?'；加冕之后，王廷诸臣也听你调遣':'')+'。</p>';
  for(const seat of view){
    const options=councilCandidates(s,seat.id);
    html+='<details class="council-seat"><summary><span><strong>'+esc(seat.name)+' · '+esc(seat.skillName)+'</strong><small>'+esc(seat.holder?person(s,seat.holder).name+'（'+seat.skillName+' '+seat.value+'）· '+seat.effect:seat.effect)+'</small></span>'+icon('down',14)+'</summary>'+
      (options.length?options.map(o=>'<button class="game-action" data-command="appoint:'+seat.id+':'+esc(o.id)+'" '+(o.id===seat.holder?'disabled':'')+'><span><strong>'+(o.id===seat.holder?'现任 ':'任命 ')+esc(person(s,o.id).name)+'</strong><small>'+
        esc(seat.skillName+' '+o.value+(o.seat&&o.seat!==seat.id?' · 现任'+seats[o.seat]+'，改任后原职空缺':''))+'</small></span>'+icon('shield',14)+'</button>').join(''):
        '<p>宫廷中尚无可任命之人。迎娶配偶，或请游历之士加入宫廷。</p>')+
      (seat.holder?'<button class="game-action" data-command="appoint:'+seat.id+':"><span><strong>令其卸任</strong><small>职位空缺，不再结算加成</small></span>'+icon('close',14)+'</button>':'')+'</details>';
  }
  const members=courtList(s);
  html+='<h4>宫廷成员 · 宾客 '+guests(s).length+' / '+COURT_LIMIT+'</h4>'+(members.length?members.map(k=>personRow(s,k,spouseOf(s,'player')===k?'配偶':person(s,k).father==='player'?'子女':'宫廷宾客')).join(''):
    '<p>你的宫廷还没有成员。联姻后配偶会随你同行；在各地遇到游历之士时，也可以邀请他们加入。</p>');
  const heir=playerHeir(s);
  html+='<h4>继承</h4>'+(heir?personRow(s,heir,'继承人'):'<p>你尚无子嗣。按长子继承法，与配偶所生的儿子优先，其次为长女。</p>')+
    row('peer:player','你的人物卡','能力、性格与家人','feather')+row('nobles','诸侯宫廷','各势力统治者、继承人与议会','crown');
  return html;
}

// The marriage candidates, each linking to a full character sheet.
export function suitorChips(s){
  return '<div class="council-chips suitors">'+CANDIDATES.filter(({id})=>alive(s,id)).map(({id})=>chip('peer:'+id,titleOf(s,id),person(s,id).name+' · 好感 '+opinionOf(s,id).value)).join('')+'</div>';
}

// —— Peers staying at a settlement, listed under the residents ——
export function peerRows(s,site,local){
  const here=peersAt(s,site);
  if(!here.length)return '';
  return '<div class="residents-list peers-list"><h5>在此的贵族</h5>'+here.map(id=>{
    const c=person(s,id),crest=crestOf(s,id),office=officeOf(s,id);
    const need=audienceNeed(s,id);
    const sub=[titleOf(s,id),office&&!office.own?office.faction+office.name:'',kinLabel(s,id),'好感 '+opinionOf(s,id).value,s.player.renown<need?'须 '+need+' 威望方肯接见':''].filter(Boolean).join(' · ');
    return '<button class="resident-row" data-talk-person="peer-'+esc(id)+'"><i style="--coat:'+crest.field+';color:'+crest.charge+'">'+icon(crest.mark,18)+'</i><span><strong>'+esc(c.name)+'</strong><small>'+
      esc(sub)+(local?'':' · 查看人物')+'</small></span>'+icon('right',15)+'</button>';
  }).join('')+'</div>';
}
