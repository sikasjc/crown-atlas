import {icon} from './art.js';
import {MAIN_SPEAKERS,RESIDENTS,postalClerk,residentsAt} from './residents.js';
import {STORIES,storiesFor,objective,deadlineText,agreementTerms,storyItem} from './personal-quests.js';
import {createPortraitScene} from './portrait-scene.js';
import {CHAINS,chainTopics} from './chains.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function roleIcon(p){
  return {regent:'crown',warden:'shield',herbalist:'wheat',steward:'wheat',shipwright:'port',pilot:'port',watchman:'tower',keeper:'key',scribe:'book',miller:'village',courier:'scroll',lord:'crown',lady:'star',knight:'swords',cleric:'abbey',youth:'horse'}[p.look]||'feather';
}
export function peopleList(s,site,local){
  return '<div class="residents-list">'+residentsAt(site).map(id=>{
    const p=RESIDENTS[id],related=storiesFor(s,id);
    const activeTurnIn=related.find(k=>s.stories[k]&&s.stories[k].phase!=='closed'&&objective(k,s.stories[k]).person===id);
    const available=related.find(k=>!s.stories[k]&&STORIES[k].giver===id);
    const ongoing=related.find(k=>s.stories[k]&&s.stories[k].phase!=='closed');
    const postDue=s.contract?.target===site&&postalClerk(site)===id;
    const chains=chainTopics(s,id),chainStep=chains.find(c=>c.kind==='step'),chainOffer=chains.find(c=>c.kind==='offer');
    const topic=!s.won&&MAIN_SPEAKERS[s.stage]===id?'主线 · 等待会面':
      activeTurnIn?'委托待交 · 「'+STORIES[activeTurnIn].title+'」':
      chainStep?'任务链待办 · 「'+CHAINS[chainStep.id].title+'」':
      postDue?'驿站公文待交付':
      available?'可打听委托 · 「'+STORIES[available].title+'」':
      chainOffer?'可打听任务链 · 「'+CHAINS[chainOffer.id].title+'」':
      ongoing?'委托进行中 · 「'+STORIES[ongoing].title+'」':p.place;
    const mark=topic===p.place?'':/待交|待办|主线/.test(topic)?'due':/可打听/.test(topic)?'offer':'busy';
    return '<button class="resident-row'+(mark?' has-topic':'')+'" data-topic="'+mark+'" data-talk-person="'+id+'" '+(local?'':'disabled')+'><i style="--coat:'+p.coat+'">'+icon(roleIcon(p),20)+'</i><span><strong>'+p.name+'</strong><small>'+p.role+' · '+esc(topic)+'</small></span>'+icon('right',15)+'</button>';
  }).join('')+(local?'':'<p class="resident-distance">'+(s.sea.aboard?'请先在港口下船，再与岸上居民面谈。':'率队抵达后可与当地居民面谈。')+'</p>')+'</div>';
}
function storyProgress(s,id,r){
  if(id==='seed'){
    const ready=s.player.food>=12||s.player.silver>=24;
    return '当前筹备：粮草 '+s.player.food+' / 12 · 银币 '+s.player.silver+' / 24'+(ready?'（已可交付）':'（任选一项即可交付）');
  }
  if(id==='riders'){
    if(r.phase==='return')return '进展：关防哨兵已见证胜绩，可回西风关领赏。';
    const foe=s.npcs.find(n=>n.id==='redlance');
    return foe?'目标行踪：赤枪游骑距你 '+Math.round(Math.hypot(s.player.x-foe.x,s.player.z-foe.z)*4)+' 里 · 兵力 '+foe.strength:'';
  }
  if(id==='accounts')return r.phase==='return'?'进展：第 2 / 2 步 · 携盖印账页返回潮汐港交予塞拉':'进展：第 1 / 2 步 · 赴西风关核对关税底册';
  return '';
}
export function personalJournal(s,sites){
  const active=[],history=[],offers=[];
  for(const [id,q] of Object.entries(STORIES)){
    const r=s.stories[id],goal=objective(id,r),who=RESIDENTS[goal.person],where=who&&sites[who.site].name;
    if(r?.phase==='closed'){
      history.push('<div class="journal-past"><span>'+q.title+' · '+esc(goal.text)+'</span><small>第 '+r.ended+' 日　'+esc(r.receipt)+'</small></div>');continue;
    }
    const local=who&&s.player.at===who.site&&!s.sea.aboard;
    const command=goal.party?'npc:'+goal.party:local?'talk:'+goal.person+':'+id:'person:'+goal.person;
    if(!r){offers.push('<button class="row-button" data-command="'+command+'"><span>'+q.title+' · '+q.tag+'<small>'+where+' · '+who.role+who.name+' — '+esc(q.summary)+'</small></span>'+icon('right',14)+'</button>');continue;}
    const item=storyItem(id,r),giver=RESIDENTS[q.giver],progress=storyProgress(s,id,r),urgent=r.due&&r.due===s.day;
    active.push('<article class="story-entry"><header>'+icon(q.icon,16)+'<strong>'+q.title+'</strong><small'+(urgent?' class="urgent"':'')+'>'+esc(deadlineText(r,s.day))+'</small></header>'+
      '<div class="story-meta">委托方：'+esc(giver.role+giver.name)+'（'+esc(r.patron)+'）</div><p>'+esc(goal.text)+'</p>'+
      (progress?'<p class="story-progress">'+esc(progress)+'</p>':'')+
      (item?'<span class="held-item">'+icon('pouch',13)+' 随身携带 · '+item+'</span>':'')+
      '<details class="story-notes"><summary>约定的报酬与代价</summary><p>'+esc(agreementTerms(id,r))+'</p></details>'+
      '<button class="row-button" data-command="'+command+'"><span>'+(goal.party?'追踪赤枪游骑':local?'与'+who.name+'交谈':'在地图上查看'+where)+'</span>'+icon('right',14)+'</button></article>');
  }
  return '<h4>人物委托</h4>'+ (active.join('')||'<p>尚无进行中的人物委托，可在下方查看各地可打听的传闻。</p>')+
    (offers.length?'<details class="story-notes"'+(!active.length?' open':'')+'><summary>可打听的委托 · '+offers.length+' 项</summary>'+offers.join('')+'</details>':'')+
    (history.length?'<details class="story-notes"><summary>已结案的委托 · '+history.length+' 项</summary>'+history.join('')+'</details>':'');
}

export function createDialogueWindow(game,getThree,{changed,closed,battle,notice}){
  const dialog=document.querySelector('#conversation'),q=sel=>dialog.querySelector(sel);
  const portrait=q('.talk-portrait'),choices=q('.talk-options'),reading=q('.talk-reading');
  let stage=null,artUnavailable=false,opener=null,coronation=false;
  q('[data-talk-close]').innerHTML=icon('close',17);
  q('.talk-stamp').innerHTML=icon('feather',14);
  function display(v){
    const p=v.person;
    dialog.style.setProperty('--speaker-color',p.coat);
    q('.talk-location').textContent=v.location;q('.talk-date').textContent=v.season+' · 战役第 '+v.day+' 日';
    q('#speaker-name').textContent=p.name;q('.talk-role').textContent=p.role;q('.talk-place').textContent=p.place;
    q('.talk-topic').textContent=v.page==='greeting'&&v.stranger?'初次会面':v.title;
    const preceding=q('.talk-previous');preceding.hidden=!v.lastReply;preceding.textContent=v.lastReply?'你：“'+v.lastReply.replace(/。$/,'')+'”':'';
    q('.talk-line').textContent=v.line;
    const receipt=q('.talk-receipt');receipt.hidden=!v.notice;receipt.textContent=v.notice||'';
    choices.replaceChildren();
    // Business first, then courtesies side by side, then small talk: the eye finds what matters without reading every line.
    const kind=o=>o.key==='back'?'back':o.key.startsWith('peer-')?'social':o.once||['rumour','lore','house','mind','road'].includes(o.key)?'talk':'matter';
    const titles={social:'往来',talk:'闲话'},groups=v.page==='greeting'&&v.options.length>5;
    let last='';
    for(const option of v.options){
      const group=kind(option);
      if(groups&&group!==last&&titles[group]){const head=document.createElement('h6');head.textContent=titles[group];head.className='talk-group';choices.append(head);}
      last=group;
      const btn=document.createElement('button');btn.type='button';btn.dataset.reply=option.key;
      if(groups&&group==='social')btn.dataset.group='social';
      btn.disabled=!!option.reason;
      if(option.key==='abandoned'||option.key==='bribe')btn.className='costly';
      if(option.key==='back')btn.className='conversation-back';
      if(option.once)btn.classList.add('once');
      if(option.key==='rumour')btn.classList.add('rumour');
      if(option.chain)btn.classList.add('chain');
      const words=document.createElement('span'),label=document.createElement('strong');
      label.textContent=option.label;words.append(label);
      if(option.note||option.reason){const note=document.createElement('small');note.textContent=[option.once?option.note.replace(/^仅此一次(?: · )?/,''):option.note,option.reason].filter(Boolean).join(' · ');if(!note.textContent)note.hidden=true;words.append(note);}
      const arrow=document.createElement('i');arrow.setAttribute('aria-hidden','true');arrow.innerHTML=icon(option.key==='back'?'feather':'right',15);
      btn.append(words,arrow);choices.append(btn);
    }
    if(!artUnavailable&&getThree()){
      try{stage??=createPortraitScene(getThree(),portrait);stage.show(v.id,p);}
      catch(error){console.warn('人物肖像暂时无法绘制',error);artUnavailable=true;portrait.innerHTML=icon(roleIcon(p),54);}
    }
    reading.scrollTop=0;q('.talk-line').focus({preventScroll:true});
  }
  function open(id,topic,trigger){
    const result=game.dialogue.open(id,topic);
    if(!result.ok){notice(result.message);return;}
    coronation=false;
    if(!dialog.open){opener=trigger||document.activeElement?.closest('button');dialog.showModal();}
    display(result.view);
  }
  function close(){if(dialog.open)dialog.close();}
  dialog.addEventListener('click',async e=>{
    if(e.target.closest('[data-talk-close],[data-talk-leave]'))return close();
    const button=e.target.closest('[data-reply]');if(!button||button.disabled)return;
    const wasWon=game.state.won,result=game.dialogue.choose(button.dataset.reply);
    if(!result.ok){notice(result.message);if(result.view)display(result.view);else close();return;}
    if(result.battle){opener=null;close();await battle(result.battle);return;}
    if(result.changed){coronation||=!wasWon&&game.state.won;changed();}
    display(result.view);
  });
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    game.dialogue.close();stage?.hide();
    if(!coronation&&opener){
      const ledger=document.querySelector('#ledger'),scope=ledger.open?ledger:document;
      const attr=['data-talk-person','data-command','data-act'].find(key=>opener.hasAttribute(key));
      const replacement=opener.isConnected&&scope.contains(opener)?opener:attr&&scope.querySelector('['+attr+'="'+CSS.escape(opener.getAttribute(attr))+'"]');
      (replacement||scope.querySelector(ledger.open?'#close-ledger':'.resident-call:not([hidden])'))?.focus({preventScroll:true});
    }
    closed(coronation);opener=null;coronation=false;
  });
  return {open,close,get visible(){return dialog.open;}};
}
