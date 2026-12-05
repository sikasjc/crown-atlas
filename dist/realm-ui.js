// The dynasty ledger: the head of the house, his family and line, his schemes, his wars and his own demesne.
import {icon} from './art.js';
import {R,LIFESTYLES,LEGACIES,CONDITIONS,perkCost} from './realm-state.js';
import {healthOf,stressLevel,STRESS_NAMES,lifestyleView,activityView,heirView,matchView,dynastyIncome,blessed} from './dynasty.js';
import {schemeView,SCHEMES} from './schemes.js';
import {warView} from './wars.js';
import {demesneView} from './demesne.js';
import {person,ageOf,adult,titleOf,focusOf,schoolingOf,yearOf} from './nobility.js';
import {HOUSES} from './nobles.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const REIGN_TABS=[['lord','家主'],['kin','家族'],['schemes','阴谋'],['war','战争'],['demesne','领地']];
const act=(command,title,detail,reason,glyph='feather',primary=false)=>'<button class="game-action'+(primary?' primary':'')+'" data-command="'+esc(command)+'" '+(reason?'disabled':'')+'><span><strong>'+esc(title)+'</strong><small>'+esc(detail)+'</small>'+
  (reason?'<small>'+esc(reason)+'</small>':'')+'</span>'+icon(glyph,15)+'</button>';
const fact=(k,v)=>'<div class="help-row"><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>';
const bar=(value,max,label)=>'<div class="fame-bar reign-bar" role="img" aria-label="'+esc(label)+'"><i style="width:'+Math.max(0,Math.min(100,Math.round(value/max*100)))+'%"></i></div>';
const EDU=['','平庸','良好','优秀','卓越'];
const personLink=(s,id,sub)=>'<button class="row-button" data-command="peer:'+esc(id)+'"><span>'+esc(person(s,id)?.name||id)+'<small>'+esc(sub)+'</small></span>'+icon('right',15)+'</button>';

function lordTab(s){
  const r=R(s),me=person(s,'player'),h=healthOf(s),lv=stressLevel(s),life=lifestyleView(s);
  let html='<div class="reign-head">'+icon('crown',28)+'<div><h3>'+esc(me.name)+'</h3><p>'+esc(titleOf(s,'player'))+' · '+ageOf(s,'player')+' 岁 · 瓦伦家族第 '+r.generation+' 代家主'+(r.regent?' · 摄政：'+esc(person(s,r.regent)?.name):'')+'</p>'+
    '<p class="reign-traits">'+me.traits.map(t=>'<b>'+esc(t)+'</b>').join('')+(me.edu?'<b>'+esc(LIFESTYLES[me.edu[0]]?.name||'')+'教育 · '+EDU[me.edu[1]]+'</b>':'')+'</p></div></div>';
  html+='<div class="roster">'+[['健康',h.value+' · '+h.label],['压力',r.stress+' · '+STRESS_NAMES[lv]],['虔诚',r.piety],['王朝声望',r.renown]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+esc(v)+'</strong></div>').join('')+'</div>';
  html+='<h4>健康</h4>'+bar(h.value,100,'健康 '+h.value)+h.lines.map(([k,v])=>fact(k,(v>0?'+':'')+v)).join('');
  const conds=Object.keys(r.conditions).filter(k=>CONDITIONS[k]);
  if(conds.length)html+='<p class="reign-note">'+conds.map(k=>'<b>'+esc(CONDITIONS[k].name)+'</b> '+esc(CONDITIONS[k].note)+(r.conditions[k]?'（第 '+r.conditions[k]+' 日痊愈）':'')).join('<br>')+'</p>';
  html+='<h4>压力</h4>'+bar(r.stress,400,'压力 '+r.stress)+'<p class="reign-note">违背本性行事（例如慈悲者密谋杀人、孤僻者大摆宴席）会积累压力。压力每日自然消退 2 点；达到 300 会精神崩溃，染上嗜酒或忧郁。设宴、狩猎、朝圣与施舍都能舒缓压力。</p>';
  html+='<h4>生活方式</h4><p class="reign-note">选一条道路专心修习，每日获得 '+life.rate+' 点经验（随该项能力提高）。经验攒够即可按顺序领悟专长；下一项专长需 '+life.next+' 点，现有 '+life.xp+' 点。</p>';
  html+='<div class="military-tabs reign-focus">'+life.trees.map(t=>'<button data-command="rl:focus:'+t.key+'" class="'+(life.focus===t.key?'selected':'')+'" aria-pressed="'+(life.focus===t.key)+'">'+esc(t.name)+' '+t.skill+'</button>').join('')+'</div>';
  const tree=life.trees.find(t=>t.key===life.focus)||life.trees[0];
  html+='<p class="reign-note">'+esc(tree.blurb)+'</p>'+tree.perks.map(p=>act('rl:perk:'+p.key,(p.owned?'✓ ':'')+p.name,p.text,p.owned?'已领悟':p.locked?'须先领悟上一项':life.xp<life.next?'经验不足（'+life.xp+' / '+life.next+'）':'',p.owned?'check':'star',p.ready&&life.xp>=life.next)).join('');
  const other=life.trees.filter(t=>t!==tree).flatMap(t=>t.perks.filter(p=>p.owned).map(p=>t.name+' · '+p.name));
  if(other.length)html+='<p class="reign-note">其他已领悟：'+esc(other.join('、'))+'</p>';
  html+='<h4>活动</h4>'+(blessed(s)?'<p class="reign-note">旗帜受过祝圣：全军战力 +4%。</p>':'')+activityView(s).map(a=>act('rl:activity:'+a.key,a.name,a.text+' · '+[a.cost.silver&&a.cost.silver+' 银币',a.cost.food&&a.cost.food+' 粮草',a.cost.piety&&a.cost.piety+' 虔诚'].filter(Boolean).join('、'),a.reason,a.key==='feast'?'wheat':a.key==='hunt'?'horse':a.key==='blessing'?'sun':'abbey')).join('');
  return html;
}

function kinTab(s){
  const r=R(s),heir=heirView(s),m=matchView(s);
  let html='<h4>继承</h4>'+(heir?personLink(s,heir.id,'继承人 · '+heir.kin+' · '+heir.age+' 岁'+(heir.minor?' · 尚未成年，即位将由人摄政':'')):'<p class="reign-note">你没有继承人。家主一旦身故，瓦伦家族这一支就此断绝，战役随之结束。尽快成婚生子，或把宗亲留在身边。</p>');
  html+='<h4>子女与教育</h4>';
  const kids=(s.nobility?.children||[]).filter(k=>(k.father||'player')==='player');
  if(!kids.length)html+='<p class="reign-note">还没有子女。成婚后，配偶每季都可能怀上孩子。</p>';
  for(const k of kids){
    const grown=adult(s,k.id),school=schoolingOf(s,k);
    html+=personLink(s,k.id,ageOf(s,k.id)+' 岁 · '+(grown?LIFESTYLES[school[0]].name+'教育 · '+EDU[school[1]]:'正受'+LIFESTYLES[focusOf(s,k)].name+'教育 · 预计'+EDU[school[1]]));
    if(!grown)html+='<div class="military-tabs reign-focus">'+Object.entries(LIFESTYLES).map(([key,l])=>'<button data-command="rl:educate:'+k.id+'|'+key+'" class="'+(focusOf(s,k)===key?'selected':'')+'">'+esc(l.name)+'</button>').join('')+'</div>';
    const match=r.matches[k.id];
    if(match)html+='<p class="reign-note">已与'+esc(person(s,match)?.name||'')+'订婚。</p>';
    else{const opts=m.children.find(c=>c.id===k.id)?.options||[];html+=opts.slice(0,3).map(o=>act('rl:match:'+k.id+'|'+o.id,'为'+k.name+'聘'+o.name,HOUSES[o.house]?.dynasty+' · '+(yearOf(s.day)-o.born)+' 岁 · '+o.traits.join('、'),'' ,'ring')).join('');}
  }
  html+='<h4>议亲</h4>';
  if(m.self)html+=m.self.length?'<p class="reign-note">各家每年都会把适龄子女的名帖递到你案前。娶进门的配偶带来嫁妆和对方势力的好感。</p>'+m.self.slice(0,5).map(o=>act('rl:marry:'+o.id,'迎娶'+o.name,HOUSES[o.house]?.dynasty+' · '+(yearOf(s.day)-o.born)+' 岁 · '+o.traits.join('、')+' · 嫁妆 '+o.dowry+' 银币 · '+o.faction+'好感 +15','','ring')).join(''):'<p class="reign-note">今年暂时没有合适的人家。</p>';
  else html+='<p class="reign-note">你已成婚（'+esc(s.court?.spouse||'')+'）。</p>';
  html+='<h4>王朝传承</h4><p class="reign-note">历代家主积攒的王朝声望（每日 +'+dynastyIncome(s)+'，现有 '+r.renown+'）可以确立传承，一经确立，世代受益。</p>'+
    LEGACIES.map(l=>act('rl:legacy:'+l.key,(r.legacies.includes(l.key)?'✓ ':'')+l.name,l.text+' · '+l.cost+' 王朝声望',r.legacies.includes(l.key)?'已确立':r.renown<l.cost?'王朝声望不足':'','star')).join('');
  if(r.ancestors.length)html+='<h4>先代家主</h4>'+r.ancestors.map(a=>personLink(s,a.id,a.title+' · 在位第 '+a.reign[0]+'–'+a.reign[1]+' 日 · '+a.cause)).join('');
  return html;
}

function schemesTab(s){
  const v=schemeView(s);
  let html='<p class="reign-note">阴谋实力 '+v.power+'（你的谋略，加上密探总管谋略的一半）。在任何人物卡的“往来”里都可以对其发起拉拢、罗织把柄或暗杀。同一时间只能施展一个阴谋，每天都有败露的风险。</p>';
  html+='<h4>进行中的阴谋</h4>'+(v.active?'<div class="story-entry"><strong>'+esc(v.active.name)+' · '+esc(v.active.targetName)+'</strong>'+bar(v.active.progress,100,'进度 '+v.active.progress)+'<small>进度 '+v.active.progress+'% · 每日 +'+v.active.daily+' · 成功率约 '+v.active.chance+'%</small></div>'+act('rl:abandon:x','收手','放弃这项阴谋','','feather'):'<p class="reign-note">眼下没有。</p>');
  html+='<h4>你握有的把柄</h4>'+(v.hooks.length?v.hooks.map(h=>'<p class="reign-note"><b>'+esc(h.name)+'</b> · '+(h.strong?'重大把柄':'把柄')+'（'+esc(h.why)+'，第 '+h.until+' 日失效）</p>'+h.uses.map(u=>act('rl:hook:'+h.id+'|'+u.key,u.label,u.note,u.reason,'scroll')).join('')).join(''):'<p class="reign-note">没有。施展“罗织把柄”，或在宴会和密探的回报中抓住别人的把柄。</p>');
  html+='<h4>针对你的密谋</h4>'+(v.plots.length?v.plots.map(p=>'<p class="reign-note"><b>'+esc(p.name)+'</b>正在图谋'+(p.kind==='murder'?'你的性命':'你的把柄')+'（进度 '+p.progress+'%）。</p>'+act('rl:expose:'+p.by,'当众揭穿'+p.name,'中止密谋，威望 +3','','shield')).join(''):'<p class="reign-note">密探没有回报异动。对你怀恨在心的人可能暗中谋害你；任命密探总管、领悟“耳目”可以更早察觉。</p>');
  if(v.held.length)html+='<h4>别人握有你的把柄</h4>'+v.held.map(h=>'<p class="reign-note"><b>'+esc(h.name)+'</b>（'+esc(h.why)+'，第 '+h.until+' 日失效）</p>').join('');
  return html;
}

function warTab(s,sites,focus){
  const v=warView(s,sites);
  let html='<p class="reign-note">开战须有正当理由：持有宣称的伯爵领、被夺走的领地，或以征服为名（需 20 威望）。战争期间敌方部队与你为敌；野战胜负、攻占与失守都计入战争分数（−100 至 100）。分数够高可以强迫对方签约；也可以议定白和平或认输。和约签下后双方停战一年。</p>';
  html+='<h4>当前战争</h4>'+(v.wars.length?v.wars.map(w=>'<div class="story-entry"><strong>'+(w.attacker?'你进攻':'你防守')+' · '+esc(w.enemy)+' · '+esc(w.cbName)+'</strong><small>目标：'+esc(w.targetName)+' · 战争分数 '+w.score+' · 已战 '+w.battles+' 场'+(w.taken.length?' · 攻占 '+w.taken.length+' 处':'')+(w.lost.length?' · 失守 '+w.lost.length+' 处':'')+'</small>'+
    '<div class="fame-bar war-score" role="img" aria-label="战争分数 '+w.score+'"><i style="width:'+Math.round((w.score+100)/2)+'%"></i></div></div>'+w.terms.map(t=>act('rl:peace:'+w.id+'|'+t.key,t.label,t.note,t.reason,t.key==='enforce'?'crown':t.key==='white'?'banner':'flag')).join('')).join(''):'<p class="reign-note">四境无战事。</p>');
  if(v.truces.length)html+='<h4>停战协议</h4>'+v.truces.map(t=>fact(t.faction,'还有 '+t.days+' 日')).join('');
  html+='<h4>宣战</h4>';
  const list=focus?[...v.targets.filter(t=>t.causes.some(c=>c.target===focus)),...v.targets.filter(t=>!t.causes.some(c=>c.target===focus))]:v.targets;
  for(const t of list){
    const causes=t.causes.filter(c=>!c.conquest||!focus||c.target===focus||!t.causes.some(x=>x.target===focus)).slice(0,4);
    html+='<h5 class="reign-sub">'+esc(t.faction)+' · 好感 '+t.standing+'</h5>'+(t.bar?'<p class="reign-note">'+esc(t.bar)+'。</p>':causes.map(c=>act('rl:declare:'+t.faction+'|'+c.cb+'|'+c.target,'以“'+c.label+'”宣战',c.note,'','swords')).join('')||'<p class="reign-note">没有可用的开战理由。</p>');
  }
  return html;
}

function demesneTab(s){
  const v=demesneView(s);
  let html='<p class="reign-note">亲领封地每周缴税 5 银币。亲领上限 '+v.limit+' 处（随管理能力、公爵头衔与“王室领地”专长提高）；超出的封地只收半税，还会让你分身乏术（压力）。可以把多余的封地分给宫廷里的成年宾客，他们成为你的封臣，每周缴 4 银币贡金。</p>';
  html+=fact('亲领封地',v.fiefs.length+' / '+v.limit);
  if(!v.fiefs.length)html+='<p class="reign-note">你还没有亲领的封地。宣誓效忠后以武力夺取的领地，或自立鸦旗领后的领地，都归你亲领。</p>';
  for(const f of v.fiefs){
    html+='<h4>'+esc(f.name)+'</h4>'+f.buildings.map(b=>act('rl:build:'+f.site+'|'+b.key,b.name+(b.level?' '+b.level+' 级':'')+(b.building?' · 施工中':''),(b.effect?'现有：'+b.effect+' ':'')+(b.next?'下一级：'+b.next+' · '+b.cost+' 银币':''),b.reason,b.icon)).join('');
    if(v.candidates.length&&v.fiefs.length>1)html+=v.candidates.slice(0,3).map(c=>act('rl:grant:'+f.site+'|'+c.id,'把'+f.name+'封给'+c.name,'对方成为你的封臣（好感 +40，威望 +2）。封地上的建筑随之归他。','','banner')).join('');
  }
  if(v.vassals.length)html+='<h4>封臣</h4>'+v.vassals.map(x=>personLink(s,x.id,'受封'+x.placeName)+act('rl:revoke:'+x.site,'收回'+x.placeName,'对方好感 −60，威望 −5','','flag')).join('');
  return html;
}

export function reignPage(game,sites,tab,focus){
  const s=game.state,r=R(s);
  if(s.tutorial)return '<p>新手教程中不涉及王朝事务。回到正式战役后，可以在这里经营家主的一生、家族、阴谋、战争与领地。</p>';
  let html='';
  if(r.ended)html+='<div class="story-entry reign-ended"><strong>'+icon('crown',16)+' 瓦伦家族断绝</strong><small>'+esc(r.ended.cause)+'（第 '+r.ended.day+' 日）。这一局战役到此为止，可以从主菜单开始新的旅程。</small></div>';
  html+='<div class="military-tabs" role="tablist">'+REIGN_TABS.map(([id,label])=>{
    const n=id==='war'?r.wars.length:id==='schemes'?r.plots.filter(p=>p.found).length+(r.scheme?1:0):0;
    return '<button role="tab" class="'+(id===tab?'selected':'')+'" aria-selected="'+(id===tab)+'" data-command="reign:'+id+'">'+label+(n?'<b>'+n+'</b>':'')+'</button>';}).join('')+'</div>';
  if(tab==='kin')html+=kinTab(s);
  else if(tab==='schemes')html+=schemesTab(s);
  else if(tab==='war')html+=warTab(s,sites,focus);
  else if(tab==='demesne')html+=demesneTab(s);
  else html+=lordTab(s);
  return html;
}
// Scheme buttons shown on a character's sheet.
export function schemeButtons(s,id,bar){
  if(s.tutorial||id==='player')return '';
  return '<h4>阴谋</h4>'+Object.entries(SCHEMES).map(([kind,info])=>act('scheme:'+id+':'+kind,info.name,info.text+' '+info.risk,bar(s,kind,id),info.icon)).join('');
}

// —— Ambitions (任务手记 → 志向) ——
const GO={reign:['reign','打开王朝与生活','star'],harbor:['voyage:fleet','打开船队与船坞','port'],military:['goto:military','打开战场军情','swords'],realm:['goto:realm','打开领地名册','castle'],journal:['journal:main','查看主线','book']};
export function ambitionGoal(g){
  const go=GO[g.where];
  return '<div class="story-entry ambition-next"><strong>'+icon('flag',15)+' 下一个志向 · '+esc(g.title)+'</strong><small>'+esc(g.hint)+'</small><small class="voyage-reward">奖励：'+esc(g.reward||'')+'</small></div>'+
    (go?'<button class="row-button" data-command="'+go[0]+'"><span>'+esc(go[1])+'</span>'+icon(go[2],15)+'</button>':'');
}
export function ambitionsPage(v){
  let html='<div class="eyebrow">志向 · '+v.count+' / '+v.total+'</div><h3>'+(v.next?'从无旗骑手到鸦境之王':'志向已全部达成')+'</h3>'+
    '<div class="fame-bar chapter-bar" role="img" aria-label="志向 '+v.count+' / '+v.total+'"><i style="width:'+Math.round(v.count/v.total*100)+'%"></i></div>'+
    (v.unclaimed?'<div class="modal-status" role="status">有 '+v.unclaimed+' 份志向奖励等你领取。</div>':'')+'<p class="reign-note">这是你第一年的路标。每一项都对应游戏里的一套玩法：行军与见闻、海路、宫廷与家族、战争与领地。按顺序做最顺手；任何一项提前达成，也随时可以回来领取奖励。</p>';
  if(v.next)html+=ambitionGoal(v.next);
  for(const c of v.chapters){
    const done=c.goals.filter(g=>g.done).length;
    html+='<h4>'+esc(c.name)+' · '+done+' / '+c.goals.length+'</h4><ul class="quest-list voyage-steps">'+c.goals.map(g=>'<li class="'+(g.done?'done':v.next?.id===g.id?'current':'')+'"><i></i><span><strong>'+esc(g.title)+(g.done?'（第 '+g.done+' 日达成）':'')+'</strong>'+
      (g.done?'':'<small>'+esc(g.hint)+'</small>')+'<small class="voyage-reward">奖励：'+esc(g.reward)+(g.claimed?' · 已领取':'')+'</small>'+
      (g.done&&!g.claimed?'<button class="game-action primary ambition-claim" data-command="claim:'+g.id+'"><span><strong>领取奖励</strong><small>'+esc(g.reward)+'</small></span>'+icon('coin',15)+'</button>':'')+'</span></li>').join('')+'</ul>';
  }
  return html;
}
