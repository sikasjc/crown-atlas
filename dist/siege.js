import { icon } from './art.js';
import { battleCamera } from './battle-camera.js';
import { createSiege, LADDER_X } from './siege-rules.js';
import { buildSiegeScene } from './siege-art.js';
import { ARMS } from './army.js';

const buttons={
  ram:['推进冲车','冲击城门','shield'],ladder:['架设云梯','夺取墙头','tower'],storm:['突入内堡','突破后夺旗','swords'],
  gate:['据守城门','截击冲车','shield'],wall:['布防城墙','阻止登墙','tower'],keep:['回守内堡','守住军旗','banner'],
  volley:['弓手齐射','压制敌军','bow']
};
const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const element=(tag,cl,t)=>{const e=document.createElement(tag);e.className=cl;if(t!==undefined)e.textContent=t;return e;};

function markup(defending){
  const actions=defending?['gate','wall','keep','volley']:['ram','ladder','storm','volley'];
  return '<header class="sg-header"><i>'+icon('tower',28)+'</i><div><small data-field="kind"></small><h2 data-field="title"></h2></div><div class="sg-sides"><span>我方 <b data-field="allies"></b></span><span>敌方 <b data-field="foes"></b></span></div><button data-siege="pause" hidden>暂停</button><button data-siege="leave">取消部署</button></header>'+
    '<div class="sg-scene"><div class="sg-objectives">'+[['gate','城门耐久'],['wall','墙头争夺'],['keep','内堡争夺']].map(([id,name])=>'<div><span>'+name+'</span><strong data-value="'+id+'"></strong><i><b data-bar="'+id+'"></b></i></div>').join('')+'</div>'+
    '<div class="sg-camera"><button data-view="minus" aria-label="缩小">−</button><button data-view="home" aria-label="复位视角">'+icon('compass',17)+'</button><button data-view="plus" aria-label="放大">＋</button></div></div>'+
    '<footer class="sg-command"><div class="sg-instruction"><strong data-field="stage"></strong><span data-field="hint" aria-live="polite"></span></div><button data-siege="start">开始'+(defending?'守城':'攻城')+'</button><div class="sg-orders" hidden>'+actions.map(id=>'<button data-siege="'+id+'">'+icon(buttons[id][2],19)+'<span><b>'+buttons[id][0]+'</b><small>'+buttons[id][1]+'</small></span></button>').join('')+'</div></footer>'+
    '<div class="sg-report-wrap" hidden><article class="siege-report" aria-label="攻守战结算"><header><small>战役军报</small><h2></h2><p></p></header><section></section><footer><button data-siege="training" hidden>查看兵种晋升</button><button data-siege="return">返回大地图</button></footer></article></div>';
}

export function startSiege(T,config,{previewResult,onResult}={}){
  if(!document.querySelector('link[data-siege-style]')){
    const link=document.createElement('link');link.rel='stylesheet';link.dataset.siegeStyle='1';
    link.href=new URL('./siege.css', import.meta.url).href;document.head.append(link);
  }
  return new Promise(resolve=>{
    const game=createSiege(config),s=game.state,def=s.defending;
    const prev=document.activeElement,overlay=element('section','siege-field');
    overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label',config.title+'攻守战');overlay.tabIndex=-1;
    overlay.innerHTML=markup(def);document.body.append(overlay);
    const q=sel=>overlay.querySelector(sel),btn=id=>q('[data-siege="'+id+'"]'),field=id=>q('[data-field="'+id+'"]');
    const resource=new AbortController(),scene=new T.Scene(),holder=q('.sg-scene');
    const listen=(el,event,cb,opts={})=>el.addEventListener(event,cb,{...opts,signal:resource.signal});
    let renderer,view,art,frame=0,closed=false,last=0,paused=false,result=null,hudAt=0,clock=0;
    field('kind').textContent=def?'守城战 · 防守方':'围城战 · 进攻方';field('title').textContent=config.title;
    const army=game.men.filter(u=>u.friendly);
    function clear(value){
      if(closed)return;closed=true;cancelAnimationFrame(frame);resource.abort();view?.dispose();
      const meshes=new Set(),mats=new Set();
      scene.traverse(n=>{if(n.geometry)meshes.add(n.geometry);for(const m of [].concat(n.material||[]))mats.add(m);if(n.isInstancedMesh)n.dispose();});
      for(const g of meshes)g.dispose();for(const m of mats)m.dispose();renderer?.dispose();renderer?.forceContextLoss();
      overlay.remove();if(prev?.isConnected)prev.focus({preventScroll:true});resolve(value);
    }
    function finish(){
      if(result||!game.outcome)return;
      const report=game.report();result={token:config.token,outcome:game.outcome,fallen:report.friendly.fallen,report};
      const preview=previewResult?.(result),actual=onResult?.(result);
      const panel=q('.siege-report'),body=panel.querySelector('section');
      panel.querySelector('h2').textContent=game.outcome==='victory'?(def?'守城成功':'攻占内堡'):game.outcome==='defeat'?(def?'城防失守':'攻城失利'):'部队撤离';
      panel.querySelector('header p').textContent=config.title+' · '+fmt(s.elapsed)+' · '+s.orders+' 道军令';
      body.append(element('p','sg-reason',s.reason));
      body.append(element('div','sg-facts',(s.gateBroken?'城门已破':'城门完整')+'　'+(s.wallTaken?'墙头已失':'城墙尚存')+'　'+(s.keepTaken?'内堡易手':'内堡守住')));
      for(const [title,side] of [['我方部队',report.friendly],[config.enemyName||'敌方部队',report.enemy]]){
        const line=element('div','sg-side-tally'),name=element('strong','',title);
        line.append(name,element('span','','出阵 '+side.deployed+' · 阵亡 '+side.fallen+' · 生还 '+side.survived));body.append(line);
        const detail=element('small','sg-units',Object.entries(side.byType).filter(([,v])=>v.deployed).map(([id,v])=>ARMS[id].formation+' '+v.survived+'/'+v.deployed).join('　'));body.append(detail);
      }
      const lost=report.siege.enginesLost;
      body.append(element('p','sg-kit','攻方器械损失：冲车 '+lost.ram+' 架 · 云梯 '+lost.ladder+' 架'));
      const delta=actual?.delta||preview;
      if(delta){
        const names={troops:'兵力',silver:'银币',renown:'威望',food:'粮草',morale:'士气'};
        const changes=Object.keys(names).filter(k=>Number.isFinite(delta[k])&&delta[k]!==0).map(k=>names[k]+' '+(delta[k]>0?'+':'')+Math.round(delta[k]*10)/10);
        if(changes.length)body.append(element('p','sg-kit',changes.join('　')));
      }
      if(actual?.training?.trained){const t=actual.training;body.append(element('p','sg-kit',t.trained+' 名生还者共获得 '+t.totalXp+' 点经验。'));btn('training').hidden=false;}
      q('.sg-report-wrap').hidden=false;btn('return').focus({preventScroll:true});
    }
    function refresh(){
      const deployed=s.phase==='deploy',ram=s.engines.ram,ladder=s.engines.ladder;
      field('allies').textContent=army.filter(u=>u.hp>0).length;field('foes').textContent=game.men.filter(u=>!u.friendly&&u.hp>0).length;
      for(const [id,value] of [['gate',s.gate/s.maxGate*100],['wall',s.wall],['keep',s.keep]]){
        q('[data-value="'+id+'"]').textContent=Math.round(value)+'%';q('[data-bar="'+id+'"]').style.width=value+'%';
      }
      btn('start').hidden=!deployed;q('.sg-orders').hidden=deployed;btn('pause').hidden=deployed;
      btn('pause').textContent=paused?'继续':'暂停';btn('leave').textContent=deployed?'取消部署':def?'撤离':'撤围';
      const order=def?s.defenseOrder:s.attackOrder;
      for(const b of q('.sg-orders').children){
        const id=b.dataset.siege;b.setAttribute('aria-pressed',String(id===order));b.disabled=false;
        if(id==='ram'||id==='ladder'){
          const e=s.engines[id],done=id==='ram'?s.gateBroken:s.wallTaken;
          b.disabled=!e.count||done;b.querySelector('small').textContent=done?'已打开通道':e.count+' 架'+(e.count?' · 完好 '+Math.ceil(e.hp/(e.count*(id==='ram'?85:47))*100)+'%':'');
        }
        if(id==='storm')b.disabled=!s.gateBroken&&!s.wallTaken;
        if(id==='volley'){const hasBows=army.some(u=>u.type==='archer'&&u.hp>0);b.disabled=!hasBows||s.volleyWait>0;b.querySelector('small').textContent=!hasBows?'无在阵弓兵':s.volleyWait>0?Math.ceil(s.volleyWait)+' 秒后就绪':'准备就绪';}
      }
      field('stage').textContent=deployed?'战前部署':paused?'战术暂停':(buttons[order]?.[0]||'等待军令')+' · '+fmt(s.elapsed);
      let hint;
      if(deployed){
        const supply='攻方携冲车 '+ram.count+' 架、云梯 '+ladder.count+' 架。';
        hint=supply+(def?'选择守门、守墙或回防内堡，击退围城军。':!ram.count&&!ladder.count?'当前没有破门或登墙途径，可取消部署返回筹备。':'先打通城门或墙头，再下令突入内堡夺旗。');
      }else if(def)hint=s.gateBroken||s.wallTaken?'敌军已突破，调回守军保护内堡。':'观察冲车和云梯，调兵守住敌军的突破点。';
      else if(s.gateBroken||s.wallTaken)hint=s.attackOrder==='storm'?'部队已开始入城。守军仍在抵抗，齐射可支援夺旗。':'通道已打开。下令“突入内堡”争夺军旗。';
      else hint=order==='ram'?'冲车抵近城门后会持续撞击，弓手齐射可掩护车组。':order==='ladder'?'云梯正在靠墙，攻城部队需要夺取墙头。':ram.count||ladder.count?'下令推进冲车或架设云梯，步兵无法直接越墙。':'攻城器械已耗尽，可下令撤围重整。';
      if(field('hint').textContent!==hint)field('hint').textContent=hint;
    }
    function act(id){
      if(result){if(id==='return'||id==='training')clear(id==='training'?{...result,openTraining:true}:result);return;}
      if(id==='leave'){if(s.phase==='deploy')clear({token:config.token,outcome:'cancelled',cancelReason:'deployment',fallen:0});else{game.retreat();finish();}return;}
      if(id==='start')game.start();else if(id==='pause')paused=!paused;else game.command(id);refresh();
    }
    try{
      renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));renderer.outputColorSpace=T.SRGBColorSpace;
      renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
      renderer.domElement.tabIndex=0;holder.prepend(renderer.domElement);
      const gloom=['雷电','暴雨','阴天'].includes(config.weather);
      scene.background=new T.Color(gloom?'#aeb7ae':'#c5d0be');scene.fog=new T.Fog(scene.background,gloom?71:91,169);
      scene.add(new T.HemisphereLight(0xfff1d4,0x87927c,gloom?1.48:1.63));
      const sun=new T.DirectionalLight(0xffe0a9,gloom?1.75:2.45);sun.position.set(-22,35,24);
      sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-32,right:32,top:30,bottom:-28,near:1,far:96});sun.shadow.normalBias=.05;scene.add(sun,sun.target);
      art=buildSiegeScene(T,scene,config,game);
      view=battleCamera(T,renderer,holder,art.ground,listen,point=>{
        if(s.phase!=='battle'||result)return;
        if(point.z<-4)act(def?'keep':'storm');else if(Math.abs(point.x-LADDER_X)<4)act(def?'wall':'ladder');
        else if(Math.abs(point.x)<4.2)act(def?'gate':'ram');
      });
      if(holder.clientWidth>holder.clientHeight)view.action('minus',{});
      listen(overlay,'click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.view)view.action(b.dataset.view,{});if(b.dataset.siege)act(b.dataset.siege);});
      listen(window,'keydown',e=>{
        if(closed||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
        const key=e.code,id=key==='Escape'?(result?'return':'leave'):key==='KeyP'?'pause':key==='Space'?'volley':
          ({KeyR:'ram',KeyL:'ladder',KeyS:'storm',KeyG:'gate',KeyW:'wall',KeyK:'keep'})[key];
        if(!id||key==='Space'&&document.activeElement?.tagName==='BUTTON')return;
        e.preventDefault();e.stopImmediatePropagation();if(id==='leave'||id==='return'||s.phase==='battle')act(id);
      },{capture:true});
      listen(renderer.domElement,'webglcontextlost',e=>{e.preventDefault();clear(result||{token:config.token,outcome:'cancelled',cancelReason:'unavailable',fallen:0});});
      overlay.focus({preventScroll:true});refresh();
      function draw(now){
        if(closed)return;
        const dt=last?Math.min((now-last)/1000,.18):0;last=now;
        if(!document.hidden&&!result){
          if(!paused){clock+=dt;game.update(dt);if(game.outcome)finish();}
          if(now-hudAt>180){refresh();hudAt=now;}
          art.render(paused?s.elapsed:clock);renderer.render(scene,view.camera);
        }
        frame=requestAnimationFrame(draw);
      }
      frame=requestAnimationFrame(draw);
    }catch(error){console.error('围城战场未能展开。',error);clear({token:config.token,outcome:'cancelled',cancelReason:'unavailable',fallen:0});}
  });
}
