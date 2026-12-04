import {icon,crest} from './art.js';
import {getLesson} from './academy.js';
import {courseHandbook,readCourseBook,resumeLesson} from './academy-ui.js';
import {createGame,GAME_VERSION} from './simulation.js';
import {campaignSlots,campaignFile,readCampaign,writeCampaign,screenHash,visitScreen,setting,setSetting} from './campaign-files.js';
import {drawCover} from './cover-art.js';

const $=selector=>document.querySelector(selector);
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pages={new:['NEW CAMPAIGN','新游戏'],load:['CAMPAIGN ARCHIVE','加载游戏'],import:['CAMPAIGN ARCHIVE','导入战役'],tutorial:['FIELD MANUAL','新手教程'],settings:['PREFERENCES','设置']};
const menuIcons={new:'flag',load:'scroll',tutorial:'book',settings:'settings'};
function slotDetails(file){
  if(file.status==='empty')return '<strong>空存档</strong>';
  if(file.status==='outdated')return '<strong>存档版本与当前版本不符</strong><small>存档版本 '+esc(file.version)+' · 当前版本 '+esc(GAME_VERSION)+' · 无法加载</small><small>可以导出原文件，或选择这个位置开始新战役。</small>';
  if(file.status==='damaged')return '<strong>暂时无法读取</strong><small>可以导出原文件，或选择这个位置开始新战役。</small>';
  const s=file.game.state;
  return '<strong>'+esc(file.mission)+'</strong><small>'+esc(s.season)+' · 第 '+s.day+' 日 · '+esc(file.place)+'</small><small>'+esc(s.player.faction||'自由骑手')+' · '+s.player.troops+' 名随从 · '+s.player.silver+' 银币</small>';
}
function menuAction(id,label,glyph){
  return '<button type="button" class="menu-action" data-choice="'+id+'">'+icon(glyph,16)+'<span>'+label+'</span></button>';
}
function filesPanel(page,files,imported,overwrite){
  if(overwrite){
    return '<section class="file-confirm"><h3>替换存档 '+overwrite.slot+'？</h3><p>这个位置的进度将被'+(page==='import'?'导入的战役':'新战役')+'替换。其他存档和教程进度会保留。</p><div class="file-card"><i>'+icon('scroll',24)+'</i><span>'+slotDetails(overwrite)+'</span></div><div class="file-tools">'+menuAction('cancel','保留原存档','close')+menuAction('confirm','确认替换','check')+'</div></section>';
  }
  const loading=page==='load';
  let description=loading?'选择要继续的战役。':page==='new'?'选择存档位置，从鸦冠城开启新的征程。':'请选择导入位置：'+imported.place+' · 第 '+imported.game.state.day+' 日。';
  if(loading&&files.every(f=>f.status==='empty'))description='这里还没有战役存档。可以开始新游戏，也可以导入已有的存档文件。';
  const rows=files.map(file=>{
    const disabled=loading&&file.status!=='ready',verb=loading?'读取':file.status==='empty'?'选择':'替换';
    return '<div class="file-row"><button type="button" class="file-card" data-slot="'+file.slot+'" aria-label="'+verb+'存档 '+file.slot+'" '+(disabled?'disabled':'')+'><i>'+icon(file.status==='ready'?'scroll':'feather',23)+'</i><span><em>存档 '+file.slot+'</em>'+slotDetails(file)+'</span>'+icon('right',15)+'</button>'+
      (loading&&file.status!=='empty'?'<button type="button" class="file-export" data-export="'+file.slot+'" aria-label="导出存档 '+file.slot+'">导出</button>':'')+'</div>';
  }).join('');
  return '<section class="menu-files"><p>'+esc(description)+'</p><div class="file-list">'+rows+'</div>'+
    (loading?'<div class="file-tools">'+menuAction('import','导入存档文件','scroll')+(files.every(f=>f.status!=='ready')?menuAction('new','新游戏','flag'):'')+'<input type="file" accept=".json,application/json" id="save-import" hidden></div>':'')+'</section>';
}
function settingsPanel(){
  const options=[['sound','交互音效','交易、交谈与完成行动时播放提示音。',false],['labels','地图标记','在大地图上显示聚落与队伍名称。',true]];
  return '<section class="menu-settings">'+options.map(([key,label,detail,initial])=>{
    const on=setting(key,initial);
    return '<button type="button" class="menu-switch" data-pref="'+key+'" role="switch" aria-checked="'+on+'" aria-label="'+label+'"><span><strong>'+label+'</strong><small>'+detail+'</small></span><b>'+ (on?'开启':'关闭')+'</b><i aria-hidden="true"></i></button>';
  }).join('')+'<details class="menu-help"><summary>地图操作指南</summary><p>点击聚落可查看详情并率队前往，点击空地可自由行军。拖动平移地图，用滚轮或双指缩放，右键拖动可旋转视角。按空格暂停或继续，按 E 与所在地交互，按 Esc 打开设置。</p></details></section>';
}

export function openMainMenu(firstPage,notice=''){
  const dialog=$('#ledger'),body=$('#ledger-body'),title=$('#ledger-title');
  const nav=[...document.querySelectorAll('.cover-nav button')];
  let page,files=[],book,selected,imported=null,overwrite=null,opener=null;
  $('.cover-seal').innerHTML=crest();
  for(const b of nav){
    b.querySelector('i').innerHTML=icon(menuIcons[b.dataset.menu],21);
    b.querySelector('b').innerHTML=icon('right',15);
    b.onclick=()=>{opener=b;open(b.dataset.menu);};
  }
  $('.cover-land figcaption i').innerHTML=icon('castle',23);
  $('#close-ledger').innerHTML=icon('close',16);
  $('#close-ledger').ariaLabel='返回主菜单';
  title.tabIndex=-1;
  function render(message=''){
    const [kicker,label]=pages[page];$('#ledger-kicker').textContent=kicker;title.textContent=label;
    body.innerHTML=page==='tutorial'?courseHandbook({},book,selected,false):page==='settings'?settingsPanel():filesPanel(page,files,imported,overwrite);
    if(message){const status=document.createElement('p');status.className='modal-status';status.setAttribute('role','status');status.textContent=message;body.prepend(status);}
    dialog.scrollTop=0;
  }
  function open(id,message=''){
    page=id;overwrite=null;
    if(page==='tutorial'){book=readCourseBook();selected=resumeLesson(book);}
    else if(page!=='settings')files=campaignSlots.map(campaignFile);
    render(message);if(!dialog.open)dialog.showModal();title.focus({preventScroll:true});
  }
  function start(slot,expected){
    try{
      const game=page==='import'?imported.game:createGame();
      writeCampaign(slot,expected,game.save());
      visitScreen(screenHash(slot));
    }catch(error){
      overwrite=null;files=campaignSlots.map(campaignFile);
      render(error.name==='CampaignConflict'?'这个存档刚在其他页面更新，请重新选择。':'未能写入存档。请检查浏览器的可用空间后重试。');
    }
  }
  function choose(slot){
    const file=campaignFile(slot);
    if(page==='load'){
      if(file.status==='ready')visitScreen(screenHash(slot));
      else{files=campaignSlots.map(campaignFile);render(file.status==='outdated'?'存档 '+slot+' 的版本与当前版本不符，无法加载。':'这份战役已经无法读取，请选择其他存档。');}
    }else if(file.status==='empty')start(slot,null);
    else{overwrite=file;render();$('[data-choice="cancel"]').focus();}
  }
  function exportFile(slot){
    const file=campaignFile(slot);if(file.raw===null)return;
    const url=URL.createObjectURL(new Blob([file.raw],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download='王冠纪年-存档'+slot+(file.game?'-第'+file.game.state.day+'天':'')+'.json';
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  body.onclick=e=>{
    const button=e.target.closest('button');if(!button)return;
    const {slot,choice,pref,command}=button.dataset;
    if(slot)return choose(Number(slot));
    if(button.dataset.export)return exportFile(Number(button.dataset.export));
    if(choice==='confirm'&&overwrite)return start(overwrite.slot,overwrite.raw);
    if(choice==='cancel'){overwrite=null;files=campaignSlots.map(campaignFile);render();return;}
    if(choice==='new')return open('new');
    if(choice==='import')return $('#save-import').click();
    if(pref){
      try{setSetting(pref,button.getAttribute('aria-checked')!=='true');render();}
      catch{render('浏览器暂时无法保存设置。');}
      body.querySelector('[data-pref="'+pref+'"]').focus();return;
    }
    if(command){
      const [action,id]=command.split(':');if(!getLesson(id))return;
      if(action==='academySelect'){selected=id;render();body.querySelector('.course-intro h3').focus({preventScroll:true});}
      if(action==='academyEnter')visitScreen(screenHash(null,id));
    }
  };
  body.onchange=async e=>{
    if(e.target.id!=='save-import')return;
    const input=e.target,file=input.files[0];if(!file)return;
    try{
      const data=await file.text();if(!input.isConnected||!dialog.open)return;
      imported=readCampaign(data);open('import');
    }catch(error){if(input.isConnected&&dialog.open)render(error.name==='SaveVersionMismatch'?error.message:'无法导入这个文件。请选择《王冠纪年》导出的正式战役 JSON 存档。');}
  };
  $('#close-ledger').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  });
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    if(location.hash){const url=new URL(location.href);url.hash='';history.replaceState(history.state,'',url);}
    (opener||nav.find(b=>b.dataset.menu===page)||nav[0]).focus({preventScroll:true});imported=null;overwrite=null;
  });
  $('.cover-nav').onkeydown=e=>{
    if(!['ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();nav[(nav.indexOf(document.activeElement)+(e.key==='ArrowUp'?-1:1)+nav.length)%nav.length].focus();
  };
  window.addEventListener('hashchange',()=>location.reload());
  if(firstPage)open(firstPage,notice);
  drawCover($('#cover-art'));
}
