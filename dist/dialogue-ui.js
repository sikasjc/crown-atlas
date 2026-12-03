import {icon} from './art.js';
import {MAIN_SPEAKERS,RESIDENTS,residentsAt} from './residents.js';
import {STORIES,storiesFor,objective,deadlineText,agreementTerms,storyItem} from './personal-quests.js';
import {createPortraitScene} from './portrait-scene.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function roleIcon(p){
  return {regent:'crown',warden:'shield',herbalist:'wheat',steward:'wheat',shipwright:'port',pilot:'port',watchman:'tower',keeper:'key',scribe:'book',miller:'village',courier:'scroll'}[p.look]||'feather';
}
export function peopleList(s,site,local){
  return '<div class="residents-list">'+residentsAt(site).map(id=>{
    const p=RESIDENTS[id],story=storiesFor(s,id).find(k=>s.stories[k]?.phase!=='closed');
    const topic=!s.won&&MAIN_SPEAKERS[s.stage]===id?'主线 · 等待会面':story?STORIES[story].title:p.place;
    return '<button class="resident-row" data-talk-person="'+id+'" '+(local?'':'disabled')+'><i style="--coat:'+p.coat+'">'+icon(roleIcon(p),20)+'</i><span><strong>'+p.name+'</strong><small>'+p.role+' · '+esc(topic)+'</small></span>'+icon('right',15)+'</button>';
  }).join('')+(local?'':'<p class="resident-distance">率队抵达后可与当地人面谈。</p>')+'</div>';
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
    if(!r){offers.push('<button class="row-button" data-command="'+command+'"><span>'+q.title+'<small>'+where+' · '+who.name+'</small></span>'+icon('right',14)+'</button>');continue;}
    const item=storyItem(id,r);
    active.push('<article class="story-entry"><header>'+icon(q.icon,16)+'<strong>'+q.title+'</strong><small>'+esc(deadlineText(r,s.day))+'</small></header><p>'+esc(goal.text)+'</p>'+
      (item?'<span class="held-item">'+icon('pouch',13)+' 随身携带 · '+item+'</span>':'')+
      '<details class="story-notes"><summary>当时议定的条件</summary><p>'+esc(agreementTerms(id,r))+'</p></details>'+
      '<button class="row-button" data-command="'+command+'"><span>'+(goal.party?'查看赤枪游骑':local?'与'+who.name+'交谈':'在地图上查看'+where)+'</span>'+icon('right',14)+'</button></article>');
  }
  return '<h4>人物委托</h4>'+ (active.join('')||'<p>尚无待办的人物委托。可以向各地居民打听。</p>')+
    (offers.length?'<details class="story-notes"'+(!active.length?' open':'')+'><summary>可打听的委托 · '+offers.length+'</summary>'+offers.join('')+'</details>':'')+
    (history.length?'<details class="story-notes"><summary>已经写下的结局 · '+history.length+'</summary>'+history.join('')+'</details>':'');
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
    q('.talk-topic').textContent=v.title;
    const preceding=q('.talk-previous');preceding.hidden=!v.lastReply;preceding.textContent=v.lastReply?'你　“'+v.lastReply+'”':'';
    q('.talk-line').textContent=v.line;
    const receipt=q('.talk-receipt');receipt.hidden=!v.notice;receipt.textContent=v.notice||'';
    choices.replaceChildren();
    for(const option of v.options){
      const btn=document.createElement('button');btn.type='button';btn.dataset.reply=option.key;
      btn.disabled=!!option.reason;
      if(option.key==='abandoned'||option.key==='bribe')btn.className='costly';
      if(option.key==='back')btn.className='conversation-back';
      const words=document.createElement('span'),label=document.createElement('strong');
      label.textContent=option.label;words.append(label);
      if(option.note||option.reason){const note=document.createElement('small');note.textContent=[option.note,option.reason].filter(Boolean).join(' · ');words.append(note);}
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
