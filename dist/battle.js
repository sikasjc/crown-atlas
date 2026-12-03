import { factionThemes, independentTheme } from './faction-themes.js';
import { icon } from './art.js';
import { ARMS } from './army.js';
import { ARENA, TROOPS, FORMATIONS, ORDERS, createSkirmish } from './battle-rules.js';
import { makeBattleScene } from './battle-art.js';
import { battleCamera } from './battle-camera.js';
export { createSkirmish } from './battle-rules.js';

const keys=Object.keys(TROOPS);
const labels={all:'全军',...Object.fromEntries(keys.map(k=>[k,ARMS[k].formation]))};
const symbols={all:'banner',infantry:'shield',knight:'knight',archer:'archer',spear:'spear'};
const orderNames={...ORDERS,move:'指定位置'};
const paths={
  spear:'<path d="m5 21 12-16m-3.6 1.8 4-4.5 1.3 1.2-1.6 5.6-2.4-.9M4 17l3 2"/>',
  archer:'<path d="M4 3q13 3 16 17L4 3Zm0 0 2.5 10.5L20 20M4 20 19 5m-4 0h4v4"/>',
  knight:'<path d="m4 21 1.5-7.2L8 8l4-2 1-4 3.2 3.3L19 5l-.5 3 3 5-2.9 2.7-4.5-2.4-3.6 7.7Zm12.6-11h.2M9 10l-1 4"/>',
  orbitLeft:'<path d="M7 7a8 8 0 1 1-2.2 7.8M7 3v5H2"/>',
  orbitRight:'<path d="M17 7a8 8 0 1 0 2.2 7.8M17 3v5h5"/>',
  tiltUp:'<path d="m3 17 9-4 9 4-9 4zM12 13V3m-4 4 4-4 4 4"/>',
  tiltDown:'<path d="m3 17 9-4 9 4-9 4zM12 2v9M8 7l4 4 4-4"/>',
  line:'<path d="M3 10h3v4H3zm5 0h3v4H8zm5 0h3v4h-3zm5 0h3v4h-3z"/>',
  shieldWall:'<path d="M3 6h5v6l-2.5 2L3 12zm6.5 0h5v6L12 14l-2.5-2zM16 6h5v6l-2.5 2-2.5-2zM4 17h16"/>',
  wedge:'<path d="m12 3 2 3-2 2-2-2zm-4 6 2 3-2 2-2-2zm8 0 2 3-2 2-2-2zM4 15l2 3-2 2-2-2zm8 0 2 3-2 2-2-2zm8 0 2 3-2 2-2-2z"/>',
  loose:'<path d="M3 3h3v3H3zm13 2h3v3h-3zm-7 6h3v3H9zm-5 7h3v3H4zm14 0h3v3h-3z"/>'
};
function glyph(name,size=18){
  if(!paths[name])return icon(name,size);
  return '<svg aria-hidden="true" class="bt-icon" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>';
}
function element(tag,props={},text){
  const node=document.createElement(tag);Object.assign(node,props);if(text!=null)node.textContent=text;return node;
}
const clock=seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
const signed=value=>{const n=Math.round(value*10)/10;return n>0?'+'+n:String(n);};
const helpText='拖动平移，右键拖动旋转与俯仰，滚轮缩放。触屏双指可旋转、缩放或上下滑动调整俯角。W、S 控马，A、D 转向，空格挥击，Shift 冲锋；数字 1 至 5 选择编队。';
function cameraButton(key,symbol,title){
  return '<button type="button" data-camera="'+key+'" title="'+title+'" aria-label="'+title+'">'+glyph(symbol,17)+'</button>';
}
function armyPanel(ally){
  return '<div class="bt-army '+(ally?'home':'away')+'" data-army="'+(ally?'home':'away')+'"><span class="bt-swatch"></span><span class="bt-army-name"></span><strong></strong><i><em></em></i><small></small></div>';
}
function setupMarkup(){
  return '<header class="bt-head"><div class="bt-title"><div class="bt-emblem">'+glyph('swords',27)+'</div><div><small data-context></small><h1 data-title></h1></div></div>'+
    '<div class="bt-strength">'+armyPanel(true)+armyPanel(false)+'</div><button class="bt-exit" data-leave></button></header>'+
    '<div class="bt-theater"><div class="ride-scene"></div><div class="bt-map-frame"></div>'+
    '<div class="bt-observation"><span data-phase></span><b data-time></b></div>'+
    '<div class="bt-view"><button class="bt-view-trigger" data-view aria-expanded="false">'+glyph('locate',17)+'<span>视角</span></button>'+
    '<div class="bt-camera-tools" hidden>'+cameraButton('left','orbitLeft','向左旋转')+cameraButton('right','orbitRight','向右旋转')+cameraButton('up','tiltUp','提高俯角')+cameraButton('down','tiltDown','降低俯角')+cameraButton('plus','plus','放大战场')+cameraButton('minus','minus','缩小战场')+cameraButton('follow','knight','跟随领主')+cameraButton('home','map','恢复全景')+'</div></div>'+
    '<div class="bt-tactical-hint" aria-live="polite"></div><div class="bt-rider" hidden><div class="bt-reins"><button data-key="left">左转</button><span><button data-key="up">前进</button><button data-key="down">后退</button></span><button data-key="right">右转</button></div><div class="bt-weapons"><button data-key="charge">冲锋</button><button data-key="attack">挥击</button></div></div></div>'+
    '<footer class="bt-orders"><div class="bt-companies"><div class="bt-heading"><span>'+glyph('banner',14)+' 选择编队</span><button data-help title="操作指南" aria-label="操作指南">'+glyph('help',15)+'</button></div><div class="bt-company-list">'+
    Object.entries(labels).map(([key,label],i)=>'<button data-group="'+key+'" title="'+label+'（'+(i+1)+'）">'+glyph(symbols[key],21)+'<span>'+label+'</span><b></b></button>').join('')+'</div></div>'+
    '<div class="bt-commands"><div class="bt-strip"><label>阵型</label><div class="bt-row">'+Object.entries(FORMATIONS).map(([key,name])=>'<button data-formation="'+key+'">'+glyph(key==='shield'?'shieldWall':key,15)+name+'</button>').join('')+'</div></div>'+
    '<div class="bt-strip"><label>军令</label><div class="bt-row">'+Object.entries(orderNames).map(([key,label])=>'<button data-order="'+key+'">'+label+'</button>').join('')+'</div></div></div>'+
    '<div class="bt-commit"><div class="bt-hero-meter"><span>领主体力</span><strong></strong><i><em></em></i></div><button class="bt-primary" data-accept></button><button class="bt-toggle-reins" data-reins hidden>骑手操作</button></div></footer>'+
    '<div class="bt-help-box" hidden><div><b>战场操作</b><button data-help aria-label="关闭操作指南">'+glyph('close',15)+'</button></div><p></p></div>'+
    '<div class="bt-report-wrap" hidden><article class="bt-report" aria-label="战斗结算"><div class="bt-report-banner"><div class="bt-seal">'+glyph('swords',33)+'</div><small>战场军报</small><h2></h2><p></p></div><div class="bt-report-body"></div><div class="bt-report-foot"><button data-training hidden>查看兵种晋升</button><button class="bt-primary" data-return>返回大地图</button></div></article></div>';
}
function renderReport(overlay,config,outcome,report,deltas,training){
  const wrap=overlay.querySelector('.bt-report-wrap'),body=wrap.querySelector('.bt-report-body');
  const verdict={victory:'战斗胜利',defeat:'战斗失利',retreat:'部队撤退'};
  wrap.querySelector('h2').textContent=verdict[outcome];wrap.querySelector('.bt-report-banner').dataset.result=outcome;
  wrap.querySelector('.bt-report-banner p').textContent=config.title+' · 用时 '+clock(report.duration)+' · 下达 '+report.orders+' 道军令';
  body.replaceChildren();
  const sides=element('div',{className:'bt-columns'});
  for(const [side,name,key] of [[report.friendly,config.allyName||'本队','home'],[report.enemy,config.enemyName||'敌军','away']]){
    const section=element('section',{className:'bt-tally '+key});
    const head=element('header'),power=key==='home'?config.playerPower:config.enemyPower;
    head.append(element('h3',{},name),element('strong',{},(Number.isFinite(power)?'战前战力 '+Math.round(power)+' · ':'')+'士气 '+side.morale));
    const table=element('table'),thead=element('thead'),tr=element('tr');
    for(const label of ['兵种','出阵','阵亡','溃退','生还'])tr.append(element('th',{},label));
    thead.append(tr);table.append(thead);
    const tbody=element('tbody');
    for(const type of [...keys,'all']){
      const row=element('tr'),t=type==='all'?side:side.byType[type];
      row.append(element('th',{},type==='all'?'合计':labels[type]));
      for(const prop of ['deployed','fallen','routed','survived'])row.append(element('td',{},t[prop]));
      tbody.append(row);
    }
    table.append(tbody);section.append(head,table);sides.append(section);
  }
  body.append(sides);
  const summary=element('div',{className:'bt-outcome'});
  summary.append(element('span',{},'领主亲自击退 '+report.heroKills+' 人'));
  if(deltas){
    const changes=Object.entries({troops:'兵力',silver:'银币',renown:'威望',food:'粮草',morale:'士气'})
      .filter(([key])=>Number.isFinite(deltas[key])&&deltas[key]!==0).map(([key,label])=>label+' '+signed(deltas[key]));
    summary.append(element('strong',{},changes.length?changes.join('　'):'战役资源无变化'));
  }
  body.append(summary,element('p',{className:'bt-report-note'},'溃退者计入生还人数。'));
  if(training?.trained){
    body.append(element('p',{className:'bt-training-award'},training.trained+' 名出阵生还的士兵合计获得 '+training.totalXp+' 点经验。'));
    wrap.querySelector('[data-training]').hidden=false;
  }
  wrap.hidden=false;wrap.querySelector('[data-return]').focus({preventScroll:true});
}

export function startBattle(T,config,{previewResult,onResult,coaching=false}={}){
  if(!document.querySelector('link[data-ride-style]')){
    const css=document.createElement('link');css.rel='stylesheet';
    css.href=new URL('./battle.css', import.meta.url).href;css.dataset.rideStyle='1';document.head.append(css);
  }
  return new Promise(resolve=>{
    const game=createSkirmish(config),previousFocus=document.activeElement;
    const overlay=element('section',{className:'ride-field',tabIndex:-1});
    overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label',config.title+'战场');
    overlay.innerHTML=setupMarkup();document.body.append(overlay);
    const find=sel=>overlay.querySelector(sel);
    find('[data-title]').textContent=config.title;
    find('[data-context]').textContent=(config.scene==='field'?'野战':config.defense?'聚落防守':'领地争夺')+' · '+(config.terrain||'关隘')+' · '+(config.weather||'晴天');
    find('[data-army="home"] .bt-army-name').textContent=config.allyName||'本队';find('[data-army="away"] .bt-army-name').textContent=config.enemyName||'守军';
    for(const [side,house] of [['home',config.allyFaction],['away',config.enemyFaction]]){
      const theme=factionThemes[house]||(side==='home'?independentTheme:null);if(!theme)continue;
      overlay.style.setProperty('--'+side+'-livery',theme.primary);
      overlay.style.setProperty('--'+side+'-light',theme.light);
    }
    find('.bt-help-box p').textContent=helpText;
    const scene=new T.Scene(),listeners=new AbortController(),held=new Set(),touch=new Map();
    const listen=(el,type,handler,options={})=>el.addEventListener(type,handler,{...options,signal:listeners.signal});
    const keyMap={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',
      Space:'attack',KeyJ:'attack',ShiftLeft:'charge',ShiftRight:'charge',KeyK:'charge'};
    const cameraKeys={KeyQ:'left',KeyE:'right',KeyR:'up',KeyF:'down',Equal:'plus',Minus:'minus',Home:'home'};
    let phase='deploy',selected='all',pinning=false,paused=false,last=0,elapsedReal=0,lastHud=-1,hintUntil=0;
    let renderer,view,art,frame=0,result=null,closed=false;
    function clean(finalResult){
      if(closed)return;closed=true;cancelAnimationFrame(frame);listeners.abort();view?.dispose();
      const geometries=new Set(),materials=new Set(),textures=new Set();
      scene.traverse(node=>{
        if(node.geometry)geometries.add(node.geometry);
        if(node.material)for(const m of [].concat(node.material)){materials.add(m);if(m.map)textures.add(m.map);}
        if(node.isInstancedMesh)node.dispose();
      });
      for(const t of textures)t.dispose();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();
      if(renderer){renderer.dispose();renderer.forceContextLoss();}
      overlay.remove();if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
      resolve(finalResult);
    }
    function leave(){
      if(result)return clean(result);
      if(phase==='deploy')return clean({token:config.token,outcome:'cancelled',cancelReason:'deployment',fallen:0});
      finish('retreat');
    }
    function finish(outcome){
      if(result)return;const report=game.report();report.outcome=outcome;
      result={token:config.token,outcome,fallen:report.friendly.fallen,report};phase='result';
      held.clear();touch.clear();find('.bt-rider').hidden=true;find('.bt-help-box').hidden=true;
      const preview=previewResult?.(result);
      const actual=onResult?.(result);
      renderReport(overlay,config,outcome,report,actual?.delta??(Number.isFinite(actual?.troops)?actual:preview),actual?.training);
    }
    function hint(text){
      find('.bt-tactical-hint').textContent=text;hintUntil=elapsedReal+3.3;
    }
    function groups(){return game.groups.filter(g=>g.friendly&&(selected==='all'||g.type===selected));}
    function choose(type){
      if(result)return;selected=type;pinning=false;art?.mark(null);refreshHud();
    }
    function issue(change){
      if(result)return;
      const deploy=phase==='deploy';
      if(change.formation){
        const accepted=deploy?game.deploy(selected,change):game.command(selected,change);
        if(accepted)hint(labels[selected]+' · '+FORMATIONS[change.formation]);
      }else if(change.order==='move'){
        pinning=!pinning;
        hint(pinning?(deploy?'点选己方半场，放置'+labels[selected]:'点选战场地面，命令'+labels[selected]+'移至该处'):'已取消位置选择');
        refreshHud();return;
      }else if(game.command(selected,change)){
        hint(labels[selected]+' · '+orderNames[change.order]);
      }
      pinning=false;art?.mark(null);refreshHud();
    }
    function pickGround(point){
      if(!pinning||result)return;
      if(Math.abs(point.x)>ARENA.x||Math.abs(point.z)>ARENA.z){hint('请在交战区域内选择位置。');return;}
      if(phase==='deploy'&&point.z<2){hint('部署限于我军一侧，请重新选择位置。');return;}
      const destination={x:point.x,z:point.z};
      const accepted=phase==='deploy'?game.deploy(selected,{point:destination}):game.command(selected,{order:'move',point:destination});
      if(accepted){art.mark(destination);hint(labels[selected]+(phase==='deploy'?'已部署到指定位置':'正向指定位置移动'));pinning=false;refreshHud();}
    }
    function refreshHud(){
      const report=game.report(),selectedGroups=groups();
      const active=(node,value)=>{node.classList.toggle('chosen',value);node.setAttribute('aria-pressed',String(value));};
      for(const [army,key] of [[report.friendly,'home'],[report.enemy,'away']]){
        const el=find('[data-army="'+key+'"]'),ready=army.survived-army.routed;
        el.querySelector('strong').textContent=ready+' / '+army.deployed;el.querySelector('small').textContent='士气 '+army.morale;
        const power=key==='home'?config.playerPower:config.enemyPower;
        const factors=(key==='home'?config.playerFactors:config.enemyFactors)||{};
        if(Number.isFinite(power))el.querySelector('small').textContent='战力 '+Math.round(power)+' · 士气 '+army.morale;
        el.title='战场移速 '+Math.round((factors.speed??1)*100)+'% · 战力系数 '+Math.round((factors.combat??1)*100)+'% · 士气 '+army.morale;
        el.querySelector('em').style.width=army.morale+'%';
      }
      overlay.querySelectorAll('[data-group]').forEach(b=>{
        const k=b.dataset.group,side=k==='all'?report.friendly:report.friendly.byType[k];
        b.disabled=side.survived-side.routed<=0;b.querySelector('b').textContent=side.survived-side.routed;
        active(b,k===selected);
      });
      overlay.querySelectorAll('[data-formation]').forEach(b=>active(b,selectedGroups.length>0&&selectedGroups.every(g=>g.formation===b.dataset.formation)));
      overlay.querySelectorAll('[data-order]').forEach(b=>active(b,b.dataset.order==='move'&&pinning||!pinning&&selectedGroups.length>0&&selectedGroups.every(g=>g.order===b.dataset.order)));
      find('[data-phase]').textContent=phase==='deploy'?'战前部署':paused?'战术暂停':'交战中';
      find('[data-time]').textContent=clock(report.duration);
      find('.bt-hero-meter strong').textContent=Math.ceil(game.hero.hp)+' / '+game.hero.maxHp;
      find('.bt-hero-meter em').style.width=100*game.hero.hp/game.hero.maxHp+'%';
      find('[data-leave]').textContent=phase==='deploy'?'取消出阵':'撤退';
      find('[data-accept]').textContent=phase==='deploy'?'开始交战':paused?'继续交战':'战术暂停';
      find('[data-reins]').hidden=phase!=='fight';
      find('.bt-theater').classList.toggle('bt-pointing',pinning);
      overlay.dataset.battlePhase=phase;
      if(elapsedReal>hintUntil||!find('.bt-tactical-hint').textContent){
        const instruction=coaching&&report.orders===0?'新手教程 · 选中全军，点击“列阵推进”下达军令。':coaching&&phase==='deploy'?'军令已下。点击“开始交战”，胜利后可以训练生还的士兵。':'';
        find('.bt-tactical-hint').textContent=pinning?'点击战场地面指定位置':instruction||(phase==='deploy'?'选定编队与阵型，可在己方半场布阵。':paused?'可在暂停时调整阵型与军令。':'');
      }
    }
    function toggleAction(){
      if(result)return;
      if(phase==='deploy'){phase='fight';pinning=false;art?.mark(null);hint('战斗开始');}
      else{paused=!paused;held.clear();touch.clear();}
      refreshHud();overlay.focus({preventScroll:true});
    }
    try{
      renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));renderer.outputColorSpace=T.SRGBColorSpace;
      const holder=find('.ride-scene');holder.append(renderer.domElement);renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('aria-label','战场地图');
      listen(renderer.domElement,'webglcontextlost',e=>{e.preventDefault();clean(result||{token:config.token,outcome:'cancelled',cancelReason:'unavailable',fallen:0});});
      art=makeBattleScene(T,scene,config,game);view=battleCamera(T,renderer,holder,art.ground,listen,pickGround);
      listen(overlay,'click',e=>{
        const button=e.target.closest('button');if(!button||button.disabled)return;
        const d=button.dataset;
        if(result&&'training' in d)return clean({...result,openTraining:true});
        if('return' in d)return clean(result);
        if(result)return;
        if('leave' in d)return leave();
        if('accept' in d)return toggleAction();
        if(d.group)return choose(d.group);
        if(d.formation)return issue({formation:d.formation});
        if(d.order)return issue({order:d.order});
        if('view' in d){
          const tools=find('.bt-camera-tools');tools.hidden=!tools.hidden;
          button.setAttribute('aria-expanded',String(!tools.hidden));
        }
        if(d.camera){view.action(d.camera,game.hero);find('[data-camera="follow"]').setAttribute('aria-pressed',String(view.following));}
        if('help' in d){const help=find('.bt-help-box');help.hidden=!help.hidden;}
        if('reins' in d){const pad=find('.bt-rider');pad.hidden=!pad.hidden;button.textContent=pad.hidden?'骑手操作':'收起控马';}
      });
      listen(window,'keydown',e=>{
        if(e.code==='Tab'){
          const root=result?find('.bt-report-wrap'):overlay;
          const buttons=[...root.querySelectorAll('button:not(:disabled)')].filter(b=>b.getClientRects().length);
          const i=buttons.indexOf(document.activeElement);
          buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus();
          e.preventDefault();e.stopImmediatePropagation();return;
        }
        if(e.code==='Escape'){
          if(e.repeat)return;e.preventDefault();e.stopImmediatePropagation();
          if(!find('.bt-help-box').hidden)find('.bt-help-box').hidden=true;
          else if(pinning){pinning=false;refreshHud();}
          else leave();
          return;
        }
        if(result||e.ctrlKey||e.metaKey)return;
        const groupIndex=Number(e.code.replace('Digit',''));
        if(groupIndex>=1&&groupIndex<=5&&!e.repeat){
          choose(['all',...keys][groupIndex-1]);e.preventDefault();e.stopImmediatePropagation();return;
        }
        if(cameraKeys[e.code]){view.action(cameraKeys[e.code],game.hero);e.preventDefault();e.stopImmediatePropagation();return;}
        if(e.code==='KeyP'&&!e.repeat&&phase==='fight'){toggleAction();e.preventDefault();e.stopImmediatePropagation();return;}
        if(phase==='fight'&&keyMap[e.code]){held.add(e.code);e.preventDefault();e.stopImmediatePropagation();}
      },{capture:true});
      listen(window,'keyup',e=>{if(keyMap[e.code]){held.delete(e.code);e.stopImmediatePropagation();}},{capture:true});
      listen(window,'blur',()=>{held.clear();touch.clear();});
      for(const button of overlay.querySelectorAll('[data-key]')){
        listen(button,'pointerdown',e=>{
          if(phase!=='fight')return;e.preventDefault();button.setPointerCapture(e.pointerId);
          touch.set(e.pointerId,button.dataset.key);button.classList.add('pressed');
        });
        const release=e=>{touch.delete(e.pointerId);button.classList.remove('pressed');};
        for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(button,event,release);
      }
      refreshHud();overlay.focus({preventScroll:true});
      const controls=new Set();
      function draw(time){
        if(closed)return;
        const dt=last?Math.min(.12,(time-last)/1000):0;last=time;elapsedReal+=dt;
        if(phase==='fight'&&!paused&&!document.hidden){
          controls.clear();for(const k of held)controls.add(keyMap[k]);for(const k of touch.values())controls.add(k);
          const input={turn:Number(controls.has('left'))-Number(controls.has('right')),advance:Number(controls.has('up'))-Number(controls.has('down')),
            attack:controls.has('attack'),charge:controls.has('charge')};
          const steps=Math.max(1,Math.ceil(dt/.035));
          for(let i=0;i<steps;i++)game.update(dt/steps,input);
          if(game.outcome)finish(game.outcome);
        }
        if(!result&&elapsedReal-lastHud>.18){refreshHud();lastHud=elapsedReal;}
        if(!document.hidden&&!result){view.update(game.hero);art.draw(elapsedReal,selected);renderer.render(scene,view.camera);}
        frame=requestAnimationFrame(draw);
      }
      frame=requestAnimationFrame(draw);
    }catch(error){
      console.error('战场无法开启。',error);clean({token:config.token,outcome:'cancelled',cancelReason:'unavailable',fallen:0});
    }
  });
}
