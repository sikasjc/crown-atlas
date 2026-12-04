// Ledger pages for the gazetteer, quest chains, landmarks, road happenings and outposts.
import {icon} from './art.js';
import {vignette} from './scene-art.js';
import {RESIDENTS} from './residents.js';
import {LORE,LORE_GROUPS,LORE_TOTAL,loreCount} from './lore.js';
import {CHAINS,chainOrder,chainGoal,speakerName} from './chains.js';
import {LANDMARKS,landmarkIds} from './landmarks.js';
import {OUTPOST_SLOTS,OUTPOST_KINDS,slotIds} from './outposts.js';
import {presence,titleOf} from './nobility.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const row=(command,label,sub='',glyph='right',disabled=false)=>'<button class="row-button" data-command="'+esc(command)+'" '+(disabled?'disabled':'')+'><span>'+esc(label)+(sub?'<small>'+esc(sub)+'</small>':'')+'</span>'+icon(glyph,15)+'</button>';
const choice=(command,c)=>'<button class="game-action'+(c.style==='primary'?' primary':'')+(c.style==='costly'?' costly':'')+'" data-command="'+esc(command)+'" '+(c.reason?'disabled':'')+'><span><strong>'+esc(c.label)+'</strong><small>'+esc([c.note,c.reason].filter(Boolean).join(' · '))+'</small></span>'+icon('right',14)+'</button>';
const compass=(from,to)=>{
  const dx=to.x-from.x,dz=to.z-from.z,d=Math.hypot(dx,dz);
  if(d<3.6)return '队伍就在此处';
  const dirs=['东','东南','南','西南','西','西北','北','东北'];
  return '位于队伍'+dirs[Math.round(Math.atan2(dz,dx)/(Math.PI/4)+8)%8]+'方约 '+Math.round(d*4)+' 里';
};

export function codexPage(s){
  const known=s.lore||{};
  return '<div class="eyebrow">已录 '+loreCount(s)+' / '+LORE_TOTAL+' 条</div><h3>鸦境志</h3><p>这本册子记下你亲耳听来、亲眼见到的鸦境。与各地的人交谈、离开大路寻访旧迹、把接下的事情办到底，册页就会一条条添上。</p>'+
    LORE_GROUPS.map(([group,name])=>{
      const entries=Object.entries(LORE).filter(([,e])=>e.group===group);
      return '<h4>'+name+' · '+entries.filter(([id])=>known[id]).length+' / '+entries.length+'</h4>'+entries.map(([id,e])=>known[id]?
        '<details class="story-notes lore-entry"><summary>'+esc(e.title)+'<small>第 '+known[id]+' 日录</small></summary><p>'+esc(e.text)+'</p></details>':
        '<div class="lore-entry unknown"><span>未录的一页</span><small>线索：'+esc(e.source)+'</small></div>').join('');
    }).join('');
}

function chainAction(s,id,goal){
  if(goal.party)return row('npc:'+goal.party,'追踪赤枪游骑','在战场军情或地图上锁定这支队伍','swords');
  if(goal.landmark)return row('walk:landmark:'+goal.landmark,'前往'+(s.landmarks?.[goal.landmark]?LANDMARKS[goal.landmark].name:'传闻中的地点'),LANDMARKS[goal.landmark].veil+' · '+compass(s.player,LANDMARKS[goal.landmark]),'locate');
  const who=goal.person,resident=Object.hasOwn(RESIDENTS,who),name=speakerName(who);
  const here=!s.sea.aboard&&(resident?s.player.at===RESIDENTS[who].site:!presence(s,who));
  if(here)return row('talkchain:'+(resident?who:'peer-'+who)+':'+id,'与'+name+'交谈',resident?RESIDENTS[who].role:titleOf(s,who),'feather');
  return goal.site?row('site:'+goal.site,'在地图上查看'+(RESIDENTS[who]?.site?'':'')+esc(name)+'所在地',(resident?RESIDENTS[who].role:titleOf(s,who))+name,'locate'):'<p>眼下打听不到'+esc(name)+'的行踪。</p>';
}
export function chainJournal(s){
  const active=[],offers=[],closed=[],locked=[];
  for(const id of chainOrder){
    const chain=CHAINS[id],r=s.chains?.[id],goal=chainGoal(s,id);
    if(!r){
      if(goal.locked)locked.push('<div class="journal-past"><span>'+esc(chain.title)+' · '+chain.tag+'</span><small>尚未开启 · '+esc(goal.locked)+'</small></div>');
      else offers.push('<button class="row-button" data-command="'+(goal.site?'site:'+goal.site:'nobles')+'"><span>'+esc(chain.title)+' · '+chain.tag+'<small>'+esc(speakerName(goal.person))+' — '+esc(chain.summary)+'</small></span>'+icon('right',14)+'</button>');
      continue;
    }
    if(r.closed){closed.push('<div class="journal-past"><span>'+esc(chain.title)+' · '+esc(r.ending)+'</span><small>第 '+r.closed+' 日　'+esc(r.receipt||'无得失')+'</small></div>');continue;}
    const steps='<ul class="quest-list voyage-steps">'+chain.steps.map((step,i)=>'<li class="'+(i<r.step?'done':i===r.step?'current':'')+'"><i></i><span><strong>'+(i<=r.step?esc(step.goal):'后续尚不明朗')+(i<r.step?'（已完成）':'')+'</strong></span></li>').join('')+'</ul>';
    active.push('<article class="story-entry"><header>'+icon(chain.icon,16)+'<strong>'+esc(chain.title)+'</strong><small>任务链 · '+(r.step+1)+' / '+chain.steps.length+'</small></header>'+
      '<div class="story-meta">'+chain.tag+' · 第 '+r.since+' 日接下 · 不限期限</div><p>'+esc(chain.summary)+'。</p>'+steps+chainAction(s,id,goal)+'</article>');
  }
  return '<h4>纪事任务链</h4>'+(active.join('')||'<p>尚无进行中的任务链。各地有心事的人不会主动拦马，得当面问起，他们才肯开口。</p>')+
    (offers.length?'<details class="story-notes"'+(active.length?'':' open')+'><summary>可打听的任务链 · '+offers.length+' 条</summary>'+offers.join('')+'</details>':'')+
    (locked.length?'<details class="story-notes"><summary>尚未开启 · '+locked.length+' 条</summary>'+locked.join('')+'</details>':'')+
    (closed.length?'<details class="story-notes"><summary>已了结的任务链 · '+closed.length+' 条</summary>'+closed.join('')+'</details>':'');
}

export function wildsJournal(s){
  const found=landmarkIds.filter(id=>s.landmarks?.[id]);
  const marks=found.map(id=>row('landmark:'+id,LANDMARKS[id].name,(s.landmarks[id].done?'已留下抉择':'尚有一事可做')+' · '+compass(s.player,LANDMARKS[id]),'pin')).join('');
  const posts=slotIds.map(id=>{
    const slot=OUTPOST_SLOTS[id],o=s.outposts?.[id],kind=OUTPOST_KINDS[slot.kind];
    return row('outpost:'+id,slot.name+' · '+(o?o.faction+'的'+kind.name+(o.built?'':'（营建中）'):'宜筑'+kind.name),(o?'驻军 '+o.garrison+' 人':'尚无人筑垒')+' · '+compass(s.player,slot),slot.kind==='village'?'village':'castle');
  }).join('');
  return '<h4>野外地标 · 已探明 '+found.length+' / '+landmarkIds.length+'</h4>'+(marks||'<p>驿道之外还有旧迹可寻。向各地的人打听“近来的消息”，常能听到去处。</p>')+
    '<details class="story-notes"><summary>可筑据点的六处选址</summary><p>鸦境的旧例：村要傍水，堡要踞丘，关要扼道。率队抵达空置的选址，即可出资筑垒；诸家也会在自家领地附近动工。</p>'+posts+'</details>';
}

export function landmarkPage(game,id,line=''){
  const v=game.landmarks.view(id),mark=LANDMARKS[id];
  if(!v)return '';
  return vignette(v.found?v.kind:'road',v.name)+'<div class="eyebrow">'+(v.found?'第 '+v.day+' 日探明':'尚未探明')+' · '+compass(game.state.player,mark)+'</div><h3>'+esc(v.name)+'</h3><p class="scene-text">'+esc(v.text)+'</p>'+
    (line||v.outcome?'<p class="scene-outcome">'+esc(line||v.outcome)+'</p>':'')+
    (v.chosen?'<div class="story-meta">当日的抉择：'+esc(v.chosen)+'</div>':'')+
    v.choices.map(c=>choice('landact:'+id+':'+c.key,c)).join('')+
    (v.found&&LORE[mark.lore]?'<details class="story-notes"><summary>鸦境志 · '+esc(LORE[mark.lore].title)+'</summary><p>'+esc(LORE[mark.lore].text)+'</p></details>':'')+
    (v.here?'':row('walk:landmark:'+id,'率队前往','离开驿道，朝那里行军','locate'))+row('codex','翻阅鸦境志','','book');
}
export function happeningPage(game){
  const v=game.happenings.view();
  if(!v)return '<p>眼下路上没有新鲜事。</p>';
  return vignette(v.art,v.title)+'<div class="eyebrow">路途见闻'+(v.choices.length?' · '+(v.left?'还可斟酌 '+v.left+' 日':'今日须作决断'):' · 已有决断')+'</div><h3>'+esc(v.title)+'</h3><p class="scene-text">'+esc(v.text)+'</p>'+
    (v.outcome?'<div class="story-meta">你的决定：'+esc(v.chosen)+'</div><p class="scene-outcome">'+esc(v.outcome)+'</p>'+(v.note?'<div class="modal-status" role="status">'+esc(v.note)+'</div>':'')+row('return','继续行军','','horse'):
      v.choices.map(c=>choice('hapact:'+c.key,c)).join('')+'<p class="scene-hint">关闭此页可稍后再议。置之不理的事，两日后会自行过去。</p>');
}
export function outpostPage(game,id,message=''){
  const v=game.outposts.view(id),slot=OUTPOST_SLOTS[id];
  if(!v)return '';
  const state=!v.faction?'空置的选址':v.built?v.faction+' · '+v.kindName:v.faction+' · 营建中，尚余 '+v.daysLeft+' 日';
  return vignette(!v.faction?'stakes':v.built?v.kind:'works',v.name)+'<div class="eyebrow">'+esc(v.rule)+' · '+compass(game.state.player,slot)+'</div><h3>'+esc(v.name)+'</h3>'+
    '<div class="site-facts"><span>'+esc(state)+'</span>'+(v.faction?'<span>驻军 '+v.garrison+' / '+v.cap+'</span>':'')+(v.mine?'<span>你的据点</span>':'')+'</div>'+
    '<p class="scene-text">'+esc(slot.why)+'</p><p>'+esc(v.kindName+'：'+v.yields)+'。</p>'+
    (message?'<div class="modal-status" role="status">'+esc(message)+'</div>':'')+
    v.actions.map(c=>choice('postact:'+id+':'+c.key,c)).join('')+
    (v.faction&&!v.built?'<p class="scene-hint">工匠还在垒墙。落成之后才能入内。</p>':'')+
    (v.here?'':row('walk:outpost:'+id,'率队前往','','locate'));
}
