import {RESIDENTS,residentsAt,MAIN_SPEAKERS} from './residents.js';
import {objective} from './personal-quests.js';
import {createResidentModel,createResidentProp,createNobleStandard} from './resident-art.js';
import { figureAt, profile as peerProfile, houseOf, peerParty } from './nobility.js';
import { createTerrain, heightAt } from './terrain.js';
import { updateSettlementModel, createParty, shadow } from './models.js';
import { SITES, ROADS } from './simulation.js';
import { icon } from './art.js';
import { PORTS, fleetFaction } from './maritime.js';
import { createShip, animateShip, setShipTheme } from './naval-art.js';
import { createMapView } from './map-view.js';
import { createMapLife } from './map-life.js';
import { createWilds } from './atlas-wilds.js';
import { createRealmOverlay } from './atlas-realms.js';
import { settlementInfo } from './settlement-economy.js';
import { seatStyle } from './houses.js';
import { factionThemes, independentTheme } from './faction-themes.js';
export { factionColors } from './faction-themes.js';

export const siteKinds = {
  capital: ['王城', 'crown'], village: ['村庄', 'village'], manor: ['庄园', 'manor'],
  pass: ['关隘', 'castle'], port: ['港口', 'port'], fort: ['城堡', 'castle'], abbey: ['修院', 'abbey']
};
let seatTick=0;
const playfield = document.querySelector('#world');
const labelsLayer = document.querySelector('#map-labels');

export function createAtlas(T, game, onSelect, onNpc, onWalk) {
  const renderer = new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.setClearColor(0xddceab);
  renderer.outputColorSpace = T.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.ariaLabel = '战役地图。点击聚落查看详情，按 W A S D 移动领主。';
  playfield.append(canvas);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-80,80,44,-44,.1,600);
  scene.add(new T.HemisphereLight(0xfff4d9,0x827966,1.75));
  const sun = new T.DirectionalLight(0xffe9c2,1.45);
  sun.position.set(-45,65,-26);
  scene.add(sun);

  const terrain = createTerrain(T,scene,SITES,ROADS);
  const life=createMapLife(T,scene,SITES.filter(site=>site.type==='port'));
  const siteModels = new Map(), units = new Map(), labels = new Map(), towns=[];
  for (const site of SITES) {
    const model = new T.Group();
    model.position.set(site.x,heightAt(site.x,site.z),site.z);
    model.userData.siteId = site.id;
    siteModels.set(site.id,model);
    scene.add(model);
    const label = document.createElement('button');
    label.className = 'town-label' + (site.type === 'capital' ? ' capital' : '');
    label.dataset.siteId=site.id;
    label.innerHTML='<span class="site-sigil"></span><span class="town-lettering"><span class="town-name"></span><small class="settlement-rank"></small></span>';
    label.querySelector('.town-name').textContent=site.name;
    label.onclick = () => onSelect(site.id);
    labelsLayer.append(label);
    labels.set(site.id,label);towns.push({site,model,label,width:0,height:0,x:0,y:0,placed:0});
  }
  function addPartyModel(person){
    const model = new T.Group();
    model.userData.partyId = person.id;
    model.scale.setScalar(person.id==='player'?1.6:1.22);
    scene.add(model);
    units.set(person.id, model);return model;
  }
  for(const person of [...game.state.npcs,{id:'player',kind:'player'}])addPartyModel(person);
  const playerLand=units.get('player'),residents=new Map();
  for(const site of SITES){
    residentsAt(site.id).forEach((id,i)=>{
      const model=createResidentModel(T,RESIDENTS[id]),side=i?1:-1;
      const x=site.x+side*(site.type==='capital'?5.1:3.6),z=site.z+(site.type==='capital'?4.0:2.7);
      model.position.set(x,heightAt(x,z),z);model.rotation.y=side*-.48;model.scale.setScalar(1.08);
      shadow(T,model,.46,.40,0);
      const prop=createResidentProp(T,RESIDENTS[id]),px=x+side*1.25,pz=z+.35;
      prop.position.set(px,heightAt(px,pz),pz);prop.rotation.y=side*-.3;prop.scale.setScalar(1.08);scene.add(prop);
      Object.assign(model.userData,{yaw:side*-.48,turn:side*-.48,beat:residents.size*1.9,body:model.children[0],greet:0,hail:0,met:false});
      model.userData.partyId='resident-'+id;residents.set(id,model);scene.add(model);
    });
  }
  // Beside each settlement stands the most eminent peer staying there, under the colours of the house.
  const peers=new Map();
  const peerSpots=site=>site.type==='capital'?[[7.6,1.3],[-7.4,.9],[2.6,-6.8]]:[[3.5,2.6],[-3.4,-1.9],[2.3,-3.7],[-5.7,.7]];
  const dry=(x,z)=>heightAt(x,z)>.35;
  for(const site of SITES){
    const spots=peerSpots(site),spot=spots.find(([dx,dz])=>dry(site.x+dx,site.z+dz)&&dry(site.x+dx+(dx>0?1.2:-1.2),site.z+dz-.45))||spots[0];
    const slot=new T.Group(),x=site.x+spot[0],z=site.z+spot[1];
    slot.position.set(x,heightAt(x,z),z);slot.visible=false;
    Object.assign(slot.userData,{site:site.id,key:'',figure:null,side:spot[0]>0?1:-1});
    peers.set(site.id,slot);scene.add(slot);
  }
  const peerCall=document.createElement('button');peerCall.className='resident-call peer-call';peerCall.hidden=true;
  peerCall.innerHTML=icon('crown',11)+'<span></span>';
  peerCall.onclick=()=>onNpc('peer-'+peerCall.dataset.person,peerCall);labelsLayer.append(peerCall);
  function release(object){object.traverse(part=>{part.geometry?.dispose();part.material?.dispose?.();});}
  let peersCheckedAt=-1;
  function refreshPeers(state){
    for(const site of SITES){
      const slot=peers.get(site.id),id=figureAt(state,site.id),person=id&&peerProfile(state,id);
      const key=person?[id,person.crown||'',person.aged,person.coat].join('|'):'';
      slot.visible=!!person;
      if(key===slot.userData.key)continue;
      for(const child of [...slot.children]){slot.remove(child);release(child);}
      Object.assign(slot.userData,{key,id:person?id:null,figure:null,partyId:person?'peer-'+id:undefined});
      if(!person)continue;
      const side=slot.userData.side,model=createResidentModel(T,person),colors=houseOf(id)?.colors;
      model.scale.setScalar(1.08);shadow(T,model,.46,.40,0);
      Object.assign(model.userData,{yaw:side*-.42,turn:side*-.42,beat:site.x*.37,body:model.children[0],greet:0,hail:0,met:false});
      slot.add(model);slot.userData.figure=model;
      if(colors){
        const standard=createNobleStandard(T,colors),sx=slot.position.x+side*1.15,sz=slot.position.z-.5;
        standard.position.set(side*1.15,heightAt(sx,sz)-slot.position.y,-.5);standard.rotation.y=side>0?-.35:Math.PI+.35;standard.scale.setScalar(1.12);
        slot.add(standard);slot.userData.standard=standard;
      }
    }
  }
  const call=document.createElement('button');call.className='resident-call';call.hidden=true;
  call.innerHTML=icon('feather',11)+'<span></span>';
  call.onclick=()=>onNpc('resident-'+call.dataset.person,call);labelsLayer.append(call);
  const fleets=new Map();
  function fleetMarker(id,side){
    const model=new T.Group();
    model.userData.partyId=id;scene.add(model);
    const tag=id==='player'?null:document.createElement('button');
    if(tag){
      tag.className='sea-marker '+side;
      tag.onclick=()=>onNpc(id);
      labelsLayer.append(tag);
    }
    fleets.set(id,{model,side,tag,signature:null});
  }
  fleetMarker('player','ally');
  fleets.get('player').model.userData.partyId='player-fleet';
  for(const f of game.state.sea.fleets)fleetMarker(f.id,f.role==='pirate'?'enemy':f.role==='navy'?'navy':'merchant');

  // Hulls stay attached between frames. Detached ships can be reused after a purchase or a repair.
  const spareHulls=new Map();
  function updateFleet(id,fleet,x,z,heading,visible,time){
    const entry=fleets.get(id),model=entry.model,tag=entry.tag;
    model.visible=visible&&fleet.ships.length>0;
    if(tag)tag.hidden=!model.visible;
    if(!model.visible)return;
    const house=id==='player'?game.state.player.faction:fleetFaction(fleet),theme=factionThemes[house]||(id==='player'?independentTheme:null);
    const signature=fleet.ships.map(ship=>ship.kind).join(',');
    if(signature!==entry.signature){
      for(const hull of [...model.children]){
        model.remove(hull);
        spareHulls.get(hull.userData.poolKey).push(hull);
      }
      for(const [i,ship] of fleet.ships.entries()){
        const key=entry.side+'-'+ship.kind;
        if(!spareHulls.has(key))spareHulls.set(key,[]);
        const hull=spareHulls.get(key).pop()||createShip(T,ship.kind,entry.side);
        hull.userData.poolKey=key;
        hull.position.set(i?(i%2?1:-1)*1.7*Math.ceil(i/2):0,0,-2.7*Math.ceil(i/2));
        hull.scale.setScalar(id==='player'?1:.82);
        model.add(hull);
      }
      entry.signature=signature;
      entry.tint=null;
    }
    if(entry.tint!==theme?.primary){
      for(const hull of model.children)setShipTheme(T,hull,theme);
      if(tag&&theme){tag.style.backgroundColor=theme.dark;tag.style.borderColor=theme.metal;tag.dataset.faction=house;}
      entry.tint=theme?.primary;
    }
    model.position.set(x,heightAt(x,z)+.12,z);model.rotation.y=heading||0;
    for(let i=0;i<model.children.length;i++)animateShip(model.children[i],time+i,fleet.route.length?1.8:0,1);
    if(tag){
      const brief=!game.state.sea.aboard&&hovered!==id;
      if(tag.dataset.brief!==String(brief)){
        tag.dataset.brief=String(brief);
        tag.innerHTML=icon(fleet.role==='pirate'?'swords':fleet.role==='navy'?'shield':'coin',11)+(brief?'':'<span></span>');
        if(!brief)tag.querySelector('span').textContent=fleet.name;
        tag.ariaLabel='查看'+fleet.name;
      }
      project(tag,x,model.position.y+3.9,z,-3);
    }
  }
  const enemyLabels=new Map();
  function addEnemyLabel(person){
    const tag=document.createElement('button');
    tag.className='hostile-marker';
    tag.ariaLabel='侦察'+person.name;
    tag.innerHTML=icon('swords',12);
    tag.append(document.createTextNode(person.name));
    tag.onclick=()=>onNpc(person.id);
    labelsLayer.append(tag);
    enemyLabels.set(person.id,tag);
  }
  for(const person of game.state.npcs.filter(n=>n.job==='marshal'||n.job==='raider'))addEnemyLabel(person);
  const playerTag = document.createElement('span');
  playerTag.className='player-tag';
  playerTag.textContent='你的队伍';
  labelsLayer.append(playerTag);
  const npcTag=document.createElement('span');
  npcTag.className='npc-tag';
  npcTag.hidden=true;
  labelsLayer.append(npcTag);

  function ring(radius, color, opacity) {
    const geometry = new T.RingGeometry(radius-.09,radius+.09,80);
    const material = new T.MeshBasicMaterial({color,opacity,transparent:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
    const mesh=new T.Mesh(geometry,material);
    mesh.rotation.x=-Math.PI/2;
    scene.add(mesh);
    return mesh;
  }
  const waypointRing=ring(1.35,0x7a492d,1);
  waypointRing.visible=false;
  const selectionRing=ring(6.3,0x85582c,.9);
  const playerRing=ring(1.95,0x80562e,.85);
  selectionRing.visible=false;

  let hovered=null,follow=false,lastFollowX,lastFollowZ;
  const location = new T.Vector3();
  const raycaster=new T.Raycaster();
  raycaster.params.Line.threshold=.36;
  const wilds=createWilds(T,scene,labelsLayer,(id,tag)=>onNpc(id,tag));
  const realmOverlay=createRealmOverlay(T,scene);
  const selectable=[...siteModels.values(),...units.values(),...residents.values(),...peers.values(),...[...fleets.values()].map(f=>f.model),...wilds.roots];
  function pick(event) {
    const rect=canvas.getBoundingClientRect();
    raycaster.setFromCamera({x:2*(event.clientX-rect.left)/rect.width-1,y:1-2*(event.clientY-rect.top)/rect.height},camera);
    const hits=raycaster.intersectObjects(selectable.filter(root=>root.visible),true);
    for(const hit of hits){
      let obj=hit.object;
      while(obj && !obj.userData.siteId && !obj.userData.partyId) obj=obj.parent;
      if(obj) return obj.userData;
    }
    return {};
  }
  const view=createMapView(camera,renderer,canvas,{
    pick,
    tap(event){
      const obj=pick(event);
      if(obj.siteId)onSelect(obj.siteId);
      else if(obj.partyId)onNpc(obj.partyId);
      else{
        const ground=raycaster.intersectObject(terrain.ground,false)[0];
        if(ground)onWalk(ground.point.x,ground.point.z);
      }
    },
    hover(hit){hovered=hit?.partyId;canvas.style.cursor=hit?.siteId||hovered?'pointer':'grab';},
    onPan(){follow=false;}
  });
  function project(label,x,y,z,offsetY=0) {
    location.set(x,y,z).project(camera);
    label.style.left=((location.x+1)*view.width/2).toFixed(1)+'px';
    label.style.top=((1-location.y)*view.height/2+offsetY).toFixed(1)+'px';
  }
  function select(id){
    for(const [key,label] of labels) label.classList.toggle('selected',key===id);
    const site=SITES.find(s=>s.id===id);
    selectionRing.visible=!!site;
    if(site){
      selectionRing.position.set(site.x,heightAt(site.x,site.z)+.24,site.z);
      selectionRing.scale.setScalar(site.type==='capital'?1.38:.85);
    }
  }
  function center(x,z) {view.center(x,z);lastFollowX=x;lastFollowZ=z;}
  // Dust rises behind marching hooves and wheels. The pool is shared by every party on the map.
  const puffShape=new T.SphereGeometry(1,7,5),puffs=[];
  for(let i=0;i<40;i++){
    const puff=new T.Mesh(puffShape,new T.MeshBasicMaterial({color:0xd9c7a0,transparent:true,opacity:0,depthWrite:false}));
    puff.visible=false;puff.userData.age=9;scene.add(puff);puffs.push(puff);
  }
  let nextPuff=0;
  function raiseDust(x,z,size){
    const puff=puffs[nextPuff++%puffs.length],spread=(Math.sin(nextPuff*12.9898)*.5)*size*.7;
    puff.position.set(x+spread,heightAt(x,z)+.16,z-spread*.6);
    Object.assign(puff.userData,{age:0,size:size*(.8+.4*Math.abs(Math.sin(nextPuff*7.1)))});
    puff.visible=true;
  }
  function driftDust(dt,weather){
    const damp=/雨|雪|雷/.test(weather);
    for(const puff of puffs){
      if(!puff.visible)continue;
      const age=puff.userData.age+=dt,life=damp?.5:1.05,k=age/life;
      if(k>=1){puff.visible=false;continue;}
      const r=puff.userData.size*(.22+.55*k);
      puff.scale.set(r,r*.62,r);puff.position.y+=dt*.42;
      puff.material.opacity=(damp?.2:.42)*(1-k)*Math.min(1,k*8);
    }
  }
  const turnTo=(from,to,share)=>from+(((to-from+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI)*share;
  function placeParty(person,id,dt=0){
    const obj=units.get(id),theme=factionThemes[person.faction]||(id==='player'?independentTheme:null);
    if(!obj.children.length||obj.userData.tint!==theme?.primary){
      const previous=obj.children[0];
      if(previous){obj.remove(previous);previous.traverse(part=>{part.geometry?.dispose();part.material?.dispose();});}
      obj.add(createParty(T,id==='player'?'player':person.kind,theme,person.job));
      obj.userData.tint=theme?.primary;
    }
    let x=person.x,z=person.z;
    // Park visitors at the gate so the roofs do not hide a party standing in the settlement.
    if(!person.destination && id==='player' && person.at){
      const s=SITES.find(v=>v.id===person.at);
      if(Math.hypot(x-s.x,z-s.z)<2){x-=1;z+=s.type==='capital'?6:3.7;}
    }
    // Gait follows the distance actually covered, so hooves keep pace at any campaign speed.
    const m=obj.userData,size=obj.scale.x,step=m.seen?Math.hypot(x-obj.position.x,z-obj.position.z):0;
    const marching=dt>0&&step>1e-4&&step<4;
    m.pace=(m.pace||0)+((marching?1:0)-(m.pace||0))*Math.min(1,dt*6);
    if(marching)m.stride=(m.stride||0)+Math.min(step/size*3.9,dt*13);
    obj.position.set(x,heightAt(x,z),z);
    obj.rotation.y=m.seen&&dt>0&&step<4?turnTo(obj.rotation.y,person.heading||0,Math.min(1,dt*9)):person.heading||0;
    m.seen=true;
    obj.children[0].userData.animate(elapsed+id.length*1.37+id.charCodeAt(0),m.pace,m.stride||0);
    if(marching&&m.pace>.55&&elapsed>=(m.dustAt||0)&&obj.visible){
      m.dustAt=elapsed+.2;
      const back=(person.kind==='caravan'?1.5:.8)*size;
      raiseDust(x-Math.sin(obj.rotation.y)*back,z-Math.cos(obj.rotation.y)*back,size);
    }
    if(id==='player'){
      playerRing.position.set(x,obj.position.y+.18,z);
      const front=view.facing(0,2.3);
      project(playerTag,x+front.x,obj.position.y,z+front.z,14);
    }
  }
  const lineGeometry=new T.BufferGeometry();
  const routePositions=new T.BufferAttribute(new Float32Array(768*3),3);
  const routeDistance=new T.BufferAttribute(new Float32Array(768),1);
  lineGeometry.setAttribute('position',routePositions);
  lineGeometry.setAttribute('lineDistance',routeDistance);
  lineGeometry.setDrawRange(0,0);
  const trail=new T.Line(lineGeometry,new T.LineDashedMaterial({color:0x8e5528,dashSize:1.05,gapSize:.6,depthWrite:false,transparent:true,opacity:.95}));
  trail.frustumCulled=false;scene.add(trail);
  let nextTrail=0, lastRoute=null;
  function drawTrail(p,time){
    const sea=game.state.sea,route=sea.aboard?sea.route:p.route;
    trail.visible=!!route?.length;
    const target=sea.aboard?(sea.pursuit?sea.fleets.find(f=>f.id===sea.pursuit):route?.at(-1)):(p.waypoint || (p.pursuit&&game.state.npcs.find(n=>n.id===p.pursuit)));
    waypointRing.visible=!!target;
    if(target)waypointRing.position.set(target.x,heightAt(target.x,target.z)+.14,target.z);
    if(!trail.visible || (lastRoute===route && time<nextTrail))return;
    lastRoute=route;nextTrail=time+.16;
    let count=0,length=0,prev=p;
    function emit(x,z,d){
      routePositions.setXYZ(count,x,heightAt(x,z)+.21,z);
      routeDistance.setX(count++,d);
    }
    emit(p.x,p.z,0);
    for(const point of route){
      const dx=point.x-prev.x,dz=point.z-prev.z,gap=Math.hypot(dx,dz);
      const steps=Math.max(1,Math.ceil(gap/1.55));
      for(let i=1;i<=steps && count<routePositions.count;i++){
        emit(prev.x+dx*i/steps,prev.z+dz*i/steps,length+gap*i/steps);
      }
      length+=gap;prev=point;
      if(count===routePositions.count)break;
    }
    lineGeometry.setDrawRange(0,count);
    routePositions.needsUpdate=true;routeDistance.needsUpdate=true;
  }
  let labelViewport=0;
  function placeTownLabels(measure){
    if(labelsLayer.classList.contains('no-labels')){labelViewport=0;return;}
    if(measure||labelViewport!==view.width){
      for(const town of towns){town.width=town.label.offsetWidth;town.height=town.label.offsetHeight;}
      labelViewport=view.width;
    }
    for(let i=0;i<towns.length;i++){
      const town=towns[i],preferred=town.y<view.height*.76?1:-1;
      let y=town.y;
      // Neighbouring harbours and abbeys often share a latitude. Stagger only colliding labels.
      for(const step of [0,1,-1,2,-2]){
        y=town.y+step*preferred*(town.height+4);
        let clear=true;
        for(let j=0;j<i;j++){
          const other=towns[j];
          if(Math.abs(town.x-other.x)<(town.width+other.width)/2+2 &&
             y<other.placed+other.height+2 && y+town.height+2>other.placed){clear=false;break;}
        }
        if(clear)break;
      }
      town.placed=y;
      town.label.style.left=town.x.toFixed(1)+'px';town.label.style.top=y.toFixed(1)+'px';
    }
  }
  let elapsed=0;
  function animateFigure(model,x,z,meeting,dt){
    const m=model.userData;
    const aim=meeting?Math.atan2(playerLand.position.x-x,playerLand.position.z-z):m.yaw;
    m.turn=turnTo(m.turn,aim,Math.min(1,dt*3.5));
    m.greet+=((meeting?1:0)-m.greet)*Math.min(1,dt*3);
    // A hand goes up for a few seconds when the lord rides in, then settles into small gestures.
    if(meeting&&!m.met)m.hail=3.4;
    m.met=!!meeting;m.hail=Math.max(0,m.hail-dt);
    const raise=Math.min(1,m.hail*1.6)*Math.min(1,(3.4-m.hail)*3);
    m.arm.rotation.x=-1.75*raise+Math.sin(elapsed*.9+m.beat)*.05*(1-raise)-m.greet*.12*(1-raise)*Math.max(0,Math.sin(elapsed*.8+m.beat));
    m.arm.rotation.z=raise*(.35+Math.sin(elapsed*9)*.28);
    const breath=1+Math.sin(elapsed*1.55+m.beat)*.011;
    m.body.scale.y=breath;m.head.position.y=m.headY*breath;
    model.rotation.set(Math.sin(elapsed*.5+m.beat)*.012+m.greet*.05*Math.max(0,Math.sin(elapsed*1.1+m.beat)),m.turn,Math.sin(elapsed*.74+m.beat)*.022);
    m.head.rotation.y=Math.sin(elapsed*.68+m.beat)*(.34-.2*m.greet);
    m.head.rotation.x=Math.sin(elapsed*.41+m.beat*2)*.05+m.greet*.06*Math.sin(elapsed*1.1+m.beat);
  }
  function draw(dt){
    elapsed+=dt;
    const state=game.state,p=state.player,ownTheme=factionThemes[p.faction]||independentTheme;
    if(ownTheme&&playerTag.dataset.tint!==ownTheme.primary){
      playerTag.dataset.tint=ownTheme.primary;
      playerTag.style.backgroundColor=ownTheme.dark;playerTag.style.borderColor=ownTheme.metal;
      playerRing.material.color.set(ownTheme.primary);
    }
    if(follow && (Math.abs(lastFollowX-p.x)>.07||Math.abs(lastFollowZ-p.z)>.07)) center(p.x,p.z);
    terrain.update?.(state.season,state.weather,elapsed);
    life.update(elapsed,state.weather);
    let measure=false;
    seatTick=(seatTick+1)%45;
    const wind={'晴天':.12,'阴天':.3,'细雨':.45,'暴雨':.85,'雷电':1}[state.weather]??.2;
    for(const town of towns){
      const {site,label,model}=town,market=state.sites[site.id];
      const seat=seatTick?town.seat:(town.seat=state.tutorial?'':seatStyle(state,site.id)?.capital?seatStyle(state,site.id).style:'');
      if(updateSettlementModel(T,model,site,market)||town.seatShown!==seat){
        town.seatShown=seat;label.classList.toggle('seat-capital',!!seat);
        measure=true;
        const info=settlementInfo(site,market),theme=factionThemes[market.faction];
        label.dataset.faction=market.faction;label.dataset.level=String(info.level);
        label.style.setProperty('--sigil',theme.primary);label.style.setProperty('--heraldic-metal',theme.metal);
        label.querySelector('.site-sigil').innerHTML=icon(theme.mark,12);
        label.querySelector('.settlement-rank').textContent=(seat&&seat!==info.title?seat+' · ':'')+info.title+' '+['','Ⅰ','Ⅱ','Ⅲ'][info.level];
        label.title=label.ariaLabel=site.name+'，'+market.faction+(seat?'的'+seat:'')+'，'+info.title+'，'+info.level+' 级';
      }
      model.children[0].userData.animate?.(elapsed+site.x,wind);
      const offset=site.type==='capital'?5.4:site.type==='village'&&market.level===3?4.8:site.type==='fort'?4.1:3.25;
      const front=view.facing(0,offset);
      location.set(site.x+front.x,heightAt(site.x,site.z),site.z+front.z).project(camera);
      town.x=(location.x+1)*view.width/2;town.y=(1-location.y)*view.height/2;
    }
    placeTownLabels(measure);
    const here=p.at&&!state.sea.aboard&&residentsAt(p.at);
    call.hidden=!here?.length;
    if(here?.length){
      const task=Object.entries(state.stories).find(([id,r])=>r.phase!=='closed'&&here.includes(objective(id,r).person));
      const key=task?objective(task[0],task[1]).person:here.includes(MAIN_SPEAKERS[state.stage])?MAIN_SPEAKERS[state.stage]:here[0];
      if(call.dataset.person!==key){call.dataset.person=key;call.querySelector('span').textContent='会见'+RESIDENTS[key].name;call.ariaLabel='与'+RESIDENTS[key].name+'交谈';}
      const model=residents.get(key),pos=model.position;project(call,pos.x,pos.y+3.6,pos.z,-5);
    }
    // Residents and peers breathe and glance about. They turn to greet a lord who has just ridden in.
    for(const [id,model] of residents)animateFigure(model,model.position.x,model.position.z,here&&here.includes(id),dt);
    if(elapsed-peersCheckedAt>.6||elapsed<peersCheckedAt){peersCheckedAt=elapsed;refreshPeers(state);}
    let host=null;
    for(const slot of peers.values()){
      const figure=slot.userData.figure;if(!slot.visible||!figure)continue;
      const meeting=p.at===slot.userData.site&&!state.sea.aboard;
      animateFigure(figure,slot.position.x,slot.position.z,meeting,dt);
      const flag=slot.userData.standard?.userData.flag;
      if(flag)flag.rotation.y=(.12+.3*wind)*Math.sin(elapsed*(1.4+wind*2.2)+slot.position.x)-.08;
      if(meeting)host=slot;
    }
    peerCall.hidden=!host;
    if(host){
      const id=host.userData.id,person=peerProfile(state,id);
      if(peerCall.dataset.person!==id){peerCall.dataset.person=id;peerCall.querySelector('span').textContent='拜见'+person.name;peerCall.ariaLabel='拜见'+person.role+person.name;}
      project(peerCall,host.position.x,host.position.y+3.6,host.position.z,-5);
    }

    // Reuse the marker if a later army contests the same settlement.
    for(const [id,obj] of units)if(id.startsWith('reclaim-')&&!state.npcs.some(n=>n.id===id)){
      obj.visible=false;enemyLabels.get(id).hidden=true;
    }
    for(const npc of state.npcs){
      if(!units.has(npc.id)){selectable.push(addPartyModel(npc));addEnemyLabel(npc);}
      units.get(npc.id).visible=true;
      placeParty(npc,npc.id,dt);
      const tag=enemyLabels.get(npc.id);
      if(tag){
        tag.hidden=!game.isHostile(npc.id);
        const theme=factionThemes[npc.faction];
        if(theme&&tag.dataset.tint!==theme.primary){
          tag.dataset.tint=theme.primary;tag.style.setProperty('--standard',theme.dark);
          tag.style.borderColor=theme.metal;
        }
        if(!tag.hidden)project(tag,npc.x,heightAt(npc.x,npc.z)+4.4,npc.z,-2);
      }
    }
    wilds.update(state,project);
    realmOverlay.update(state);
    drawTrail(p,elapsed);
    for(const f of state.sea.fleets)updateFleet(f.id,f,f.x,f.z,f.heading,true,elapsed);
    playerLand.visible=!state.sea.aboard;
    const berth=PORTS.find(port=>port.id===state.sea.moored)?.berth;
    const flagship=state.sea.aboard?p:berth;
    if(flagship)updateFleet('player',state.sea,flagship.x,flagship.z,state.sea.aboard?p.heading:Math.PI*.33,true,elapsed);
    if(state.sea.aboard){
      const y=heightAt(p.x,p.z);
      playerRing.position.set(p.x,y+.19,p.z);
      const offset=view.facing(2.8,-2.5);
      project(playerTag,p.x+offset.x,y+1.8,p.z+offset.z,-5);playerTag.textContent='你的船队';
    }else{placeParty(p,'player',dt);playerTag.textContent='你的队伍';}
    driftDust(dt,state.weather);
    const npc=hovered&&state.npcs.find(n=>n.id===hovered),noble=hovered?.startsWith?.('peer-')&&[...peers.values()].find(slot=>slot.visible&&slot.userData.partyId===hovered);
    npcTag.hidden=!npc&&!noble;
    if(npc){
      const leader=peerParty(state,npc.id),chief=leader&&peerProfile(state,leader);
      npcTag.textContent=npc.name+' · '+npc.task+(chief?' · 统领 '+chief.name:'');
      project(npcTag,npc.x,heightAt(npc.x,npc.z)+3.7,npc.z,-3);
    }else if(noble){
      const person=peerProfile(state,noble.userData.id);
      npcTag.textContent=person.name+' · '+person.role;
      project(npcTag,noble.position.x,noble.position.y+3.3,noble.position.z,-3);
    }
    renderer.render(scene,camera);
  }
  return {realms(on,mode){realmOverlay.show(on,mode);return realmOverlay.visible;},draw,select,center,zoomBy:view.zoomBy,facing:view.facing,rotate:view.rotate,north:view.north,locate(){follow=true;center(game.state.player.x,game.state.player.z);},reset(){follow=false;view.reset();},setFollow(value){follow=value;}};
}
