import { factionThemes, independentTheme } from './faction-themes.js';
import { icon } from './art.js';
import { battleCamera } from './battle-camera.js';
import { HULLS, FORMATIONS, SIGNALS, createSeaFight } from './naval-rules.js';
import { createNavalScene } from './naval-scene.js';
export { createShip, animateShip } from './naval-art.js';
export { createSeaFight } from './naval-rules.js';

const $el=(tag,text)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;return el;};
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const keyMap={KeyW:'ahead',ArrowUp:'ahead',KeyS:'astern',ArrowDown:'astern',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'fire'};
const cameraMap={KeyQ:'left',KeyE:'right',KeyR:'up',KeyF:'down',Equal:'plus',Minus:'minus',Home:'home'};
const cameraList=[['left','左旋'],['right','右旋'],['up','俯视'],['down','平视'],['plus','放大'],['minus','缩小'],['follow','跟随'],['home','全景']];
const formIcons={line:'M2 11h4v4H2z M10 11h4v4h-4z M18 11h4v4h-4z',column:'M10 2h4v4h-4z M10 10h4v4h-4z M10 18h4v4h-4z',crescent:'m12 3 2 3-2 2-2-2z M5 10l2 3-2 2-2-2z M19 10l2 3-2 2-2-2z'};
const navIcon='<svg aria-hidden="true" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 24q12 4 30-2l-5 7H10zM17 23V4m1 2 10 13-10-1zM14 9l-8 11 8-1zM6 32q3-2 6 0t6 0 6 0 6 0"/><path d="M18 4q3-1 7 0l-3 2-4-.5" fill="currentColor"/></svg>';
const formationIcon=k=>'<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="'+formIcons[k]+'"/></svg>';
function meter(tag){
  return '<div class="nv-meter" data-side="'+tag+'"><span></span><b></b><i><em></em></i></div>';
}
function markup(){
  return '<header class="nv-head"><div class="nv-heading"><i>'+navIcon+'</i><div><small data-context></small><h1></h1></div></div><div class="nv-fleets">'+meter('allies')+meter('enemies')+'</div><button data-leave>取消出航</button></header>'+
    '<section class="nv-stage"><div class="nv-canvas"></div><div class="nv-border"></div><div class="nv-top-left"><span class="nv-wind"><i>➤</i>海风</span><b data-phase></b><span data-time></span></div>'+
    '<aside class="nv-view"><button data-view aria-expanded="false">'+icon('locate',15)+' 视角</button><div hidden class="nv-cameras">'+cameraList.map(([id,label])=>'<button data-camera="'+id+'">'+label+'</button>').join('')+'</div></aside>'+
    '<div class="nv-touch" hidden><div><button data-key="left" aria-label="左舵">左舵</button><span><button data-key="ahead">前进</button><button data-key="astern">后退</button></span><button data-key="right">右舵</button></div><button data-key="fire">齐射</button></div>'+
    '<output class="nv-notice" aria-live="polite"></output></section>'+
    '<footer class="nv-orders"><div class="nv-form"><label>舰队阵形</label><div>'+Object.entries(FORMATIONS).map(([id,label])=>'<button data-formation="'+id+'">'+formationIcon(id)+label+'</button>').join('')+'</div></div>'+
    '<div class="nv-signals"><label>旗舰信号</label><div>'+Object.entries(SIGNALS).map(([id,label])=>'<button data-signal="'+id+'">'+label+'</button>').join('')+'</div></div>'+
    '<div class="nv-helm"><label data-flagship></label><div><button data-manual>亲自掌舵</button><button data-volley>旗舰齐射</button></div></div>'+
    '<div class="nv-confirm"><button class="nv-gold" data-commit>升帆交战</button><button data-help>'+icon('help',13)+' 操作指南</button></div></footer>'+
    '<div class="nv-help" hidden><header><b>航海手册</b><button data-help aria-label="关闭操作指南">'+icon('close',15)+'</button></header><p>点选敌船可让全舰队集中攻击。选择“前往旗标”后点击水面，即可改变会合地点。调整交战中的阵形会召集僚舰护卫旗舰。</p><p>W、S 前进或后退，A、D 转舵，空格齐射。选择“交还船舵”即可恢复旗舰自动航行。触屏可在掌舵后使用屏幕船舵。</p><p>拖动水面平移，右键拖动旋转，滚轮缩放。触屏双指缩放、旋转或调整俯角。P 暂停，Esc 关闭当前面板或暂停交战。</p></div>'+
    '<section class="nv-report" hidden aria-label="海战战报"><article><header><div>'+navIcon+'</div><small>海军司令部军报</small><h2></h2><p></p></header><div class="nv-report-body"></div><footer><button class="nv-gold" data-return>返回大地图</button></footer></article></section>';
}
const verdict={victory:'海战胜利',defeat:'海战失利',retreat:'舰队撤离'};
function renderReport(root,result,actual,config){
  const box=root.querySelector('.nv-report'),body=box.querySelector('.nv-report-body');
  box.querySelector('h2').textContent=verdict[result.outcome]||'海战结束';
  box.querySelector('header p').textContent=(config.title||'海上遭遇')+' · 用时 '+clock(result.duration)+' · 旗语 '+result.orders+' 次';
  for(const [ships,name] of [[result.allies,'我方舰队'],[result.enemies,config.enemyName||'敌方舰队']]){
    const section=$el('section'),head=$el('header'),table=$el('table'),titles=$el('tr');
    head.append($el('h3',name),$el('small','生还 '+ships.filter(s=>!s.sunk).length+' / '+ships.length));
    for(const label of ['舰船','出航耐久','战后耐久','战果'])titles.append($el('th',label));
    const thead=$el('thead');thead.append(titles);const tbody=$el('tbody');
    for(const s of ships){
      const row=$el('tr'),ship=$el('th',s.name);ship.append($el('small',HULLS[s.kind].label));
      row.append(ship,$el('td',s.startHp),$el('td',s.sunk?'沉没':s.hp),$el('td','伤害 '+s.damage));
      if(s.sunk)row.className='sunk';tbody.append(row);
    }
    table.append(thead,tbody);section.append(head,table);body.append(section);
  }
  if(actual?.message){const note=$el('p',actual.message);note.className='nv-prize';body.append(note);}
  else if(actual?.rewards){const r=actual.rewards;const note=$el('p','战利品 · 金币 '+(r.gold||0)+' · 粮食 '+(r.food||0)+' · 声望 '+(r.renown||0));note.className='nv-prize';body.append(note);}
  box.hidden=false;box.querySelector('[data-return]').focus({preventScroll:true});
}
function loadStyle(){
  if(document.getElementById('naval-styles'))return;
  const link=document.createElement('link');link.id='naval-styles';link.rel='stylesheet';link.href=new URL('./naval.css', import.meta.url).href;document.head.append(link);
}
// Results are committed synchronously when the report opens, so reloading on the report cannot replay the fight.
export function startNavalBattle(T,config,{onResult,coaching=false}={}){
  loadStyle();
  return new Promise(resolve=>{
    const prior=document.activeElement,root=$el('div');root.className='nv-battle';root.tabIndex=-1;root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','海战指挥');root.innerHTML=markup();document.body.append(root);
    const find=s=>root.querySelector(s), listeners=new AbortController(), held=new Set(),touch=new Map(),game=createSeaFight(config);
    const theme=factionThemes[config.allyFaction]||independentTheme;
    if(theme){
      const crest=find('.nv-heading>i');crest.style.backgroundColor=theme.dark;crest.style.color=theme.metal;
      find('[data-side="allies"] em').style.backgroundColor=theme.light;
    }
    const listen=(el,type,fn,opts={})=>el.addEventListener(type,fn,{...opts,signal:listeners.signal});
    const nameOf=v=>typeof v==='string'?v:(v?.name||v?.label||'');
    find('h1').textContent=config.title||'外海遭遇战';find('[data-context]').textContent=['海上会战',nameOf(config.season),nameOf(config.weather)].filter(Boolean).join(' · ');
    const notice=find('.nv-notice'),help=find('.nv-help'),pad=find('.nv-touch');
    let art,view,renderer,frame=0,last=0,t=0,uiTime=-1,hintEnd=0,picking=false,paused=false,result=null,ended=false;
    function hint(message,seconds=2.6){notice.textContent=message;hintEnd=t+seconds;}
    function resetControls(){held.clear();touch.clear();root.querySelectorAll('.held').forEach(b=>b.classList.remove('held'));}
    function close(){
      if(ended)return;ended=true;cancelAnimationFrame(frame);listeners.abort();view?.dispose();art?.dispose();
      if(renderer){renderer.dispose();renderer.forceContextLoss();}
      root.remove();if(prior?.isConnected)prior.focus({preventScroll:true});resolve(result);
    }
    function conclude(reason){
      if(result)return;
      result=game.report();if(reason)result.cancelReason=reason;
      const actual=onResult?.(result);
      resetControls();help.hidden=true;pad.hidden=true;root.dataset.navalPhase='result';
      if(result.outcome==='cancelled'){close();return;}
      renderReport(root,result,actual,config);
    }
    function leave(){game.leave();conclude();}
    function hud(){
      const phase=game.phase,isBattle=phase==='battle',hero=game.flagship;
      root.dataset.navalPhase=phase;
      for(const [key,side,name] of [['allies',game.allies,'我方舰队'],['enemies',game.enemies,config.enemyName||'敌方舰队']]){
        const el=find('[data-side="'+key+'"]'),hp=side.reduce((n,s)=>n+s.hp,0),total=side.reduce((n,s)=>n+s.maxHp,0);
        el.querySelector('span').textContent=name;el.querySelector('b').textContent=side.filter(s=>s.hp>0).length+' / '+side.length+' 艘';el.querySelector('em').style.width=100*hp/Math.max(total,1)+'%';
      }
      find('[data-flagship]').textContent=hero?'旗舰 · '+hero.name+' · '+Math.ceil(hero.hp)+' / '+hero.maxHp:'旗舰沉没';
      find('[data-phase]').textContent=isBattle?(paused?'战术暂停':'交战中'):'战前布阵';find('[data-time]').textContent=clock(game.time);
      find('[data-leave]').textContent=isBattle?'撤离海域':'取消出航';find('[data-commit]').textContent=isBattle?(paused?'继续交战':'战术暂停'):'升帆交战';
      const helm=find('[data-manual]');helm.disabled=!isBattle;helm.textContent=game.manual?'交还船舵':'亲自掌舵';
      const fire=find('[data-volley]');fire.disabled=!isBattle||paused||!hero;fire.textContent=hero?.cooldown>0&&isBattle?'齐射 '+Math.ceil(hero.cooldown)+' 秒':'旗舰齐射';
      pad.hidden=!isBattle||!game.manual||paused;
      root.querySelectorAll('[data-formation]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.formation===game.formation)));
      root.querySelectorAll('[data-signal]').forEach(b=>b.setAttribute('aria-pressed',String((picking?'rally':game.signal)===b.dataset.signal)));
      find('.nv-stage').classList.toggle('nv-picking',picking);
      find('.nv-wind i').style.transform='rotate('+(-90+(game.wind-(view?.bearing||0))*180/Math.PI)+'deg)';
      if(t>=hintEnd){
        const instruction=coaching&&game.orders===0?'新手教程 · 在“旗舰信号”选择“自由接敌”，给僚舰发出旗语。':coaching&&phase==='deploy'?'旗语已经发出。点击“升帆交战”，接近敌船后可指挥旗舰齐射。':'';
        notice.textContent=picking?'点击水面升起会合旗':instruction||(phase==='deploy'?'选择阵形与旗语，准备就绪后升帆。':'');
      }
      notice.hidden=!notice.textContent;
    }
    function ground(point){
      if(result)return;
      if(picking){
        if(Math.abs(point.x)>24||Math.abs(point.z)>16){hint('请在交战海域中选择会合点。');return;}
        game.setSignal('rally',point);picking=false;hint('会合旗已升起');hud();return;
      }
      let target=null,gap=2.8;
      for(const s of game.enemies){const d=Math.hypot(point.x-s.x,point.z-s.z);if(s.hp>0&&d<gap){target=s;gap=d;}}
      if(target){game.selectTarget(target.id);hint('舰队集中攻击 · '+target.name);hud();}
    }
    function commit(){
      if(game.phase==='deploy'){game.start();if(game.outcome){conclude();return;}hint('交战开始 · 旗舰正在自动航行');}
      else {paused=!paused;resetControls();}
      picking=false;hud();root.focus({preventScroll:true});
    }
    function manual(){game.setManual(!game.manual);resetControls();hint(game.manual?'已接过船舵 · 使用方向键或屏幕船舵航行':'旗舰恢复自动航行');hud();}
    function fire(){
      if(paused)return;
      hint(game.volley()?'旗舰已齐射':game.flagship?.cooldown>0?'船员正在准备下一次齐射':'目标在射程以外');hud();
    }
    function action(e){
      const b=e.target.closest('button');if(!b||b.disabled)return;
      const d=b.dataset;
      if('return'in d){close();return;}
      if(result)return;
      if('leave'in d){leave();return;}
      if('commit'in d){commit();return;}
      if('help'in d){help.hidden=!help.hidden;return;}
      if('manual'in d){manual();return;}
      if('volley'in d){fire();return;}
      if('view'in d){const tools=find('.nv-cameras');tools.hidden=!tools.hidden;b.setAttribute('aria-expanded',String(!tools.hidden));return;}
      if(d.camera){view.action(d.camera,game.flagship||{x:0,z:0});hud();return;}
      if(d.formation){game.setFormation(d.formation);picking=false;hint('变更舰队阵形 · '+FORMATIONS[d.formation]);}
      if(d.signal==='rally'){picking=!picking;hint(picking?'点击水面升起会合旗':'已取消选择');}
      else if(d.signal){game.setSignal(d.signal);picking=false;hint('已传达旗语 · '+SIGNALS[d.signal]);}
      hud();
    }
    try{
      renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65));renderer.outputColorSpace=T.SRGBColorSpace;
      const holder=find('.nv-canvas');holder.append(renderer.domElement);renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('aria-label','海战地图');
      listen(renderer.domElement,'webglcontextlost',e=>{e.preventDefault();if(result){close();return;}game.leave();conclude('unavailable');});
      art=createNavalScene(T,game,config);view=battleCamera(T,renderer,holder,art.water,listen,ground);
      // Looking across the fleets exposes the planked hulls and rigging. Home retains the wider navigation view.
      for(const key of ['right','right','right','down','down'])view.action(key);
      const largest=Math.max(game.allies.length,game.enemies.length);
      const portrait=window.innerWidth/window.innerHeight<.8;
      const zoomSteps=Math.max(0,(largest<=3?3:largest<=5?2:1)-(portrait?1:0));
      for(let i=0;i<zoomSteps;i++)view.action('plus');
      listen(root,'click',action);
      listen(window,'keydown',e=>{
        if(e.ctrlKey||e.metaKey||e.altKey)return;
        if(e.code==='Tab'){
          const scope=result?find('.nv-report'):root;
          const buttons=[...scope.querySelectorAll('button:not(:disabled)')].filter(b=>b.getClientRects().length);
          const idx=buttons.indexOf(document.activeElement);buttons[(idx+(e.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus();
        }else if(e.code==='Escape'&&!e.repeat){
          if(result)close();else if(!help.hidden)help.hidden=true;else if(picking){picking=false;hud();}
          else if(game.phase==='battle')commit();else leave();
        }else if(result)return;
        else if(cameraMap[e.code])view.action(cameraMap[e.code],game.flagship||{x:0,z:0});
        else if(e.code==='KeyP'&&game.phase==='battle'&&!e.repeat)commit();
        else if(game.phase==='battle'&&!paused&&keyMap[e.code]){
          if(!game.manual){game.setManual(true);hud();}held.add(e.code);
        }else return;
        e.preventDefault();e.stopImmediatePropagation();
      },{capture:true});
      listen(window,'keyup',e=>{if(keyMap[e.code]){held.delete(e.code);e.stopImmediatePropagation();}},{capture:true});
      listen(window,'blur',resetControls);
      for(const button of root.querySelectorAll('[data-key]')){
        listen(button,'pointerdown',e=>{if(paused||!game.manual)return;e.preventDefault();button.setPointerCapture(e.pointerId);touch.set(e.pointerId,button.dataset.key);button.classList.add('held');});
        const release=e=>{touch.delete(e.pointerId);button.classList.remove('held');};
        for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(button,type,release);
      }
      function draw(now){
        if(ended||result)return;
        const dt=last?Math.min((now-last)/1000,.12):0;last=now;t+=dt;
        if(!document.hidden){
          if(!paused&&game.phase==='battle'){
            const input={};for(const k of held)input[keyMap[k]]=true;for(const v of touch.values())input[v]=true;
            const slices=Math.max(1,Math.ceil(dt/.04));for(let i=0;i<slices;i++)game.step(dt/slices,input);
            if(game.outcome){conclude();return;}
          }
          if(t-uiTime>.15){hud();uiTime=t;}
          view.update(game.flagship||{x:0,z:0});art.draw(t,paused?0:dt,view.camera);renderer.render(art.scene,view.camera);
        }
        frame=requestAnimationFrame(draw);
      }
      hud();root.focus({preventScroll:true});frame=requestAnimationFrame(draw);
    }catch(error){
      console.error('海战画面无法显示。',error);
      game.leave();conclude('unavailable');
    }
  });
}
