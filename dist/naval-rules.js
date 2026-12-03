import { SHIP_TYPES } from './naval-ships.js';

// Speed, turning and signal ranges are measured in the naval encounter's local coordinates.
export const HULLS = {
  cog: { speed: 2.45, turn: .9, range: 7, salvo: 8, reload: 3.15, size: 1.12 },
  galley: { speed: 3.75, turn: 1.22, range: 8, salvo: 14, reload: 2.85, size: 1.05 },
  carrack: { speed: 2.65, turn: .72, range: 10.5, salvo: 21, reload: 3.7, size: 1.34 }
};
for(const [kind,spec] of Object.entries(HULLS)){spec.label=SHIP_TYPES[kind].name;spec.hp=SHIP_TYPES[kind].maxHp;}
export const FORMATIONS = { line: '横列', column: '纵队', crescent: '雁阵' };
export const SIGNALS = { advance: '自由接敌', escort: '护卫旗舰', hold: '原地守备', rally: '前往旗标' };
const clamp = (x,a,b) => Math.min(b,Math.max(a,x));
const wrap = a => Math.atan2(Math.sin(a),Math.cos(a));
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const validPoint = p => p && Number.isFinite(p.x) && Number.isFinite(p.z);
const bound = (point) => ({x:clamp(point.x,-24,24),z:clamp(point.z,-16,16)});

function slot(index,formation) {
  // Keep the first vessel at the head of the formation when an uneven pair is added.
  if (formation === 'column') return {x:Math.floor(index/4)*3.8,z:(index%4)*4.5};
  const col=index%7, colRank=Math.ceil(col/2);
  return {x:(col%2?-1:1)*colRank*3.75,z:Math.floor(index/7)*4.1+(formation==='crescent'?colRank*2.55:0)};
}
function fleet(rows,friendly){
  return (rows || []).map((raw,index)=>{
    const kind=Object.hasOwn(HULLS,raw.kind)?raw.kind:'cog', spec=HULLS[kind];
    const maxHp=Math.max(1,Number(raw.maxHp)||spec.hp);
    const hp=clamp(Number.isFinite(raw.hp)?raw.hp:maxHp,0,maxHp);
    return {id:raw.id??(friendly?'ally-':'enemy-')+index,name:raw.name||spec.label,kind,maxHp,hp,startHp:hp,
      friendly,index,x:0,z:0,heading:friendly?Math.PI:0,speed:0,cooldown:.65+(index%4)*.27,
      fireFlash:0,hitFlash:0,damage:0,hits:0,hold:null};
  });
}
function nearest(ship,others){
  let best=null,d=Infinity;
  for(const target of others)if(target.hp>0){const gap=distance(ship,target);if(gap<d){d=gap;best=target;}}
  return best;
}
function track(ship,point,top,halt,spec,dt,wind,weatherFactor){
  const dx=point.x-ship.x,dz=point.z-ship.z,gap=Math.hypot(dx,dz);
  const desired=gap>.06?Math.atan2(dx,dz):ship.heading;
  ship.heading=wrap(ship.heading+clamp(wrap(desired-ship.heading),-spec.turn*dt,spec.turn*dt));
  const target=top*clamp((gap-halt)/2,0,1)*(.84+.16*Math.cos(ship.heading-wind))*weatherFactor;
  ship.speed+=(target-ship.speed)*Math.min(1,dt*2.1);
}
function totals(ships){return ships.reduce((a,s)=>a+s.hp,0);}
export function createSeaFight(config) {
  const allies=fleet(config.allies,true),enemies=fleet(config.enemies,false), ships=[...allies,...enemies];
  const weather=String(config.weather?.id??config.weather?.name??config.weather??'');
  const rough=/storm|thunder|heavy|暴雨|雷/i.test(weather),travelFactor=rough?.84:1;
  let formation='crescent', signal='advance', phase='deploy',outcome=null, time=0,orders=0,shots=0, manual=false;
  let flagPoint=null,focusId=null,wind=-.8;
  const projectiles=[];
  function flagship(){return allies.find(s=>s.hp>0);}
  function arrange(side,friendly,layout){
    const sign=friendly?1:-1,base=layout==='column'?3.8:6;
    side.forEach((s,i)=>{const pos=slot(i,layout);s.x=sign*(pos.x-.7);s.z=sign*(base+pos.z);s.hold={x:s.x,z:s.z};});
  }
  function setFormation(id){
    if(!Object.hasOwn(FORMATIONS,id)||phase==='ended')return false;
    formation=id;if(phase==='deploy')arrange(allies,true,id);
    else {orders++;if(signal!=='rally')signal='escort';}
    return true;
  }
  function setSignal(id,point){
    if(!Object.hasOwn(SIGNALS,id)||phase==='ended'||(id==='rally'&&!validPoint(point)))return false;
    signal=id;orders++;
    if(id==='hold')allies.forEach(s=>s.hold={x:s.x,z:s.z});
    if(id==='rally')flagPoint=bound(point);
    return true;
  }
  function selectTarget(id){
    if(phase==='ended'||!enemies.some(s=>s.hp>0&&s.id===id))return false;
    focusId=id;orders++;return true;
  }
  function start(){
    if(phase!=='deploy')return false;
    phase='battle';
    if(!flagship()||!enemies.some(s=>s.hp>0))finish(flagship()?'victory':'defeat');
    return true;
  }
  function discharge(source,target,commanded=false){
    const spec=HULLS[source.kind];
    if(!target||source.hp<=0||target.hp<=0||source.cooldown>0||distance(source,target)>spec.range+(commanded?1:0))return false;
    const power=spec.salvo*(.84+.16*source.hp/source.maxHp)*(source.friendly&&signal==='hold'?1.12:1)*(commanded?1.2:1);
    const flight=.28+distance(source,target)*.045;
    projectiles.push({id:++shots,source,target,from:{x:source.x,z:source.z},to:{x:target.x,z:target.z},time:0,duration:flight,power});
    source.cooldown=spec.reload;source.fireFlash=.28;
    return true;
  }
  function preferred(s){
    const marked=s.friendly&&enemies.find(e=>e.id===focusId&&e.hp>0);
    return marked||nearest(s,s.friendly?enemies:allies);
  }
  function volley(){
    const hero=flagship();if(phase!=='battle'||!hero)return false;
    if(discharge(hero,preferred(hero),true))return true;
    return false;
  }
  function setManual(enabled){
    if(phase!=='battle'||!flagship())return false;
    manual=Boolean(enabled);return true;
  }
  function moveShip(s,dt,input,leader){
    const spec=HULLS[s.kind], enemy=preferred(s);if(!enemy)return;
    if(s===leader&&manual){
      const rudder=clamp((Number(input.left)||0)-(Number(input.right)||0),-1,1);
      s.heading=wrap(s.heading+rudder*spec.turn*dt);
      const throttle=input.ahead?1:input.astern?-.42:0;
      const speed=spec.speed*throttle*(.84+.16*Math.cos(s.heading-wind))*travelFactor;
      s.speed+=(speed-s.speed)*Math.min(1,dt*1.9);
      if(input.fire)volley();
    }else{
      let point=enemy,halt=spec.range*.78,pace=spec.speed;
      if(s.friendly&&signal==='hold'){point=s.hold;halt=.2;}
      if(s.friendly&&(signal==='rally'||(signal==='escort'&&s!==leader))){
        const pos=slot(s.index,formation);
        const base=signal==='rally'?flagPoint:leader;
        const bearing=signal==='rally'?Math.PI:leader.heading;
        const dx=-pos.x*Math.cos(bearing)-pos.z*Math.sin(bearing);
        const dz=pos.x*Math.sin(bearing)-pos.z*Math.cos(bearing);
        point=bound({x:base.x+dx,z:base.z+dz});halt=.35;
      }
      track(s,point,pace,halt,spec,dt,wind,travelFactor);
      const closeEnemy=distance(s,enemy)<=spec.range?enemy:nearest(s,s.friendly?enemies:allies);
      discharge(s,closeEnemy);
    }
    s.x=clamp(s.x+Math.sin(s.heading)*s.speed*dt,-24,24);s.z=clamp(s.z+Math.cos(s.heading)*s.speed*dt,-16,16);
  }
  function step(dt,input={}){
    if(phase!=='battle'||!Number.isFinite(dt)||dt<=0)return;
    dt=Math.min(dt,.1);time+=dt;wind=-.8+Math.sin(time*.035)*.55;
    const leader=flagship();
    if(!leader){finish('defeat');return;}
    if(input.left||input.right||input.ahead||input.astern||input.fire)manual=true;
    for(const s of ships)if(s.hp>0){
      s.cooldown=Math.max(0,s.cooldown-dt);s.hitFlash=Math.max(0,s.hitFlash-dt);s.fireFlash=Math.max(0,s.fireFlash-dt);
      moveShip(s,dt,input,leader);
    }
    // Hull centres maintain their own water space even when several escorts share one order.
    for(let i=0;i<ships.length;i++)for(let j=i+1;j<ships.length;j++){
      const a=ships[i],b=ships[j];if(!a.hp||!b.hp)continue;
      const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),space=HULLS[a.kind].size+HULLS[b.kind].size;
      if(d>=space)continue;
      const push=Math.min(space-d,dt*2.6)*.5,ux=d>1e-6?dx/d:1,uz=d>1e-6?dz/d:0;
      a.x=clamp(a.x-push*ux,-24,24);a.z=clamp(a.z-push*uz,-16,16);
      b.x=clamp(b.x+push*ux,-24,24);b.z=clamp(b.z+push*uz,-16,16);
    }
    for(let i=projectiles.length-1;i>=0;i--){
      const p=projectiles[i];p.time+=dt;if(p.time<p.duration)continue;
      projectiles.splice(i,1);
      if(p.target.hp>0){const dmg=Math.min(p.target.hp,p.power);p.target.hp-=dmg;p.target.hitFlash=.35;p.source.damage+=dmg;p.source.hits++;}
    }
    if(!allies.some(s=>s.hp>0))finish('defeat');
    else if(!enemies.some(s=>s.hp>0))finish('victory');
    else if(time>=160){
      const readiness=side=>totals(side)/side.reduce((n,s)=>n+s.startHp,0);
      finish(readiness(allies)>readiness(enemies)?'victory':'defeat');
    }
  }
  function finish(result){
    if(phase==='ended'||!['victory','defeat','retreat','cancelled'].includes(result))return false;
    phase='ended';outcome=result;return true;
  }
  function leave(){return finish(phase==='deploy'?'cancelled':'retreat');}
  function report(){
    const side=rows=>rows.map(s=>({id:s.id,kind:s.kind,name:s.name,maxHp:s.maxHp,startHp:s.startHp,
      hp:s.hp<=0?0:Math.ceil(s.hp),sunk:s.hp<=0,damage:Math.round(s.damage),hits:s.hits}));
    return {token:config.token,outcome,allies:side(allies),enemies:side(enemies),duration:Math.floor(time),orders,shots};
  }
  arrange(allies,true,formation);arrange(enemies,false,enemies.length>2?'line':'crescent');
  return {allies,enemies,ships,projectiles,start,step,leave,report,setSignal,setFormation,setManual,selectTarget,volley,
    get flagship(){return flagship();},get phase(){return phase;},get outcome(){return outcome;},get formation(){return formation;},get orders(){return orders;},
    get signal(){return signal;},get flagPoint(){return flagPoint;},get focusId(){return focusId;},get manual(){return manual;},get time(){return time;},get wind(){return wind;}};
}
