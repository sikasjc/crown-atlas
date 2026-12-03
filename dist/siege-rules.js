import { createSkirmish } from './battle-rules.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const alive=u=>u.hp>0;
export const WALL_Z=0, WALL_HEIGHT=5, LADDER_X=-9, KEEP_Z=-8.5;
const equipment={ram:85,ladder:47};

function engine(type,count) {
  const size=clamp(Math.floor(Number(count)||0),0,20);
  return {count:size,initial:size,hp:size*equipment[type],travel:0};
}
function move(unit,x,y,z,step) {
  const dx=x-unit.x,dy=y-unit.y,dz=z-unit.z,dist=Math.hypot(dx,dy,dz);
  if(dist<.04)return true;
  const part=Math.min(1,step/dist);unit.x+=part*dx;unit.y+=part*dy;unit.z+=part*dz;
  unit.heading=Math.atan2(dx,dz);return part===1;
}

export function createSiege(config){
  const s=config.siege,defending=!!s.defending,fort=clamp(Number(s.fortification)||1,1,4);
  // The field muster owns rank statistics, casualty slots and the four-company report format.
  const muster=createSkirmish(config),men=muster.soldiers;
  const attackers=men.filter(u=>u.friendly!==defending),defenders=men.filter(u=>u.friendly===defending);
  for(const [side,force] of [[true,attackers],[false,defenders]])force.forEach((u,i)=>{
    u.index=i;u.y=0;u.step=0;u.inside=false;u.attack=side;u.heading=side?Math.PI:0;
    if(side){u.x=(i%9-4)*1.28;u.z=12+Math.floor(i/9)*1.08;}
    else if(i%3!==2){u.x=(i%2?1:-1)*(4.15+(Math.floor(i/2)%8)*1.60);u.z=-.10;u.y=WALL_HEIGHT;}
    else{u.x=(i%7-3)*1.35;u.z=-8+(i%4)*.7;}
  });
  const power=force=>force.reduce((sum,u)=>sum+(alive(u)?Math.sqrt(u.maxHp*u.stats.damage/u.stats.reload)/3.45:0),0);
  const atkDepth=clamp(Math.sqrt((s.attackerStrength||attackers.length)/Math.max(1,attackers.length)),1,2.8);
  const defendingStrength=defending?(config.troops??defenders.length)+(s.garrison??0):s.garrison;
  const defDepth=clamp(Math.sqrt((defendingStrength||defenders.length)/Math.max(1,defenders.length)),1,2.8);
  const engines={ram:engine('ram',s.engines?.ram),ladder:engine('ladder',s.engines?.ladder)};
  const maxGate=75+fort*17;
  const state={phase:'deploy',elapsed:0,outcome:null,defending,fort,engines,gate:maxGate,maxGate,wall:0,keep:0,
    gateBroken:false,wallTaken:false,keepTaken:false,attackOrder:'hold',defenseOrder:'gate',orders:0,
    volleyWait:0,suppressed:0,engaged:false,shots:0,idle:0,reason:''};
  const open=()=>state.gateBroken||state.wallTaken;
  function finish(outcome,reason){state.outcome=outcome;state.phase='result';state.reason=reason;}
  function attackersWin(reason){finish(defending?'defeat':'victory',reason);}
  function defendersWin(reason){finish(defending?'victory':'defeat',reason);}
  function start(){
    if(state.phase!=='deploy')return false;
    state.phase='battle';
    if(defending)state.attackOrder=engines.ram.count?'ram':engines.ladder.count?'ladder':'hold';
    return true;
  }
  function command(id){
    if(state.phase!=='battle')return false;
    if(id==='volley'){
      if(state.volleyWait>0)return false;
      const friendly=defending?defenders:attackers;
      const bows=friendly.filter(u=>alive(u)&&u.type==='archer').length;
      if(!bows)return false;
      state.volleyWait=10;state.engaged=true;state.shots++;
      if(defending){
        wound(attackers,1.8+bows*1.45);
        if(engines[state.attackOrder]?.travel>.45)damageEngine(state.attackOrder,4+bows*.7);
      }else{state.suppressed=5;wound(defenders,1.5+bows*.95);}
    }else if(defending){
      if(!['gate','wall','keep'].includes(id)||state.defenseOrder===id)return false;
      state.defenseOrder=id;
    }else{
      if(!['ram','ladder','storm'].includes(id)||state.attackOrder===id)return false;
      if(id==='storm'&&!open())return false;
      if(id!=='storm'&&(!engines[id].count||(id==='ram'?state.gateBroken:state.wallTaken)))return false;
      state.attackOrder=id;
    }
    state.orders++;return true;
  }
  function damageEngine(type,amount){
    const e=engines[type];if(!e||!e.count)return;
    e.hp=Math.max(0,e.hp-amount);e.count=Math.ceil(e.hp/equipment[type]);
    if(!e.count&&state.attackOrder===type)state.attackOrder='hold';
  }
  function wound(force,damage){
    for(const u of force){
      if(!alive(u)||damage<=0)continue;
      const hit=Math.min(damage,u.hp);u.hp-=hit;damage-=hit;
    }
  }
  function assaultEngine(type,dt,A,D){
    const e=engines[type];
    if(!e.count)return;
    const ratio=clamp(Math.sqrt(A/Math.max(1,D)),.32,1.7);
    const matched=state.defenseOrder===(type==='ram'?'gate':'wall');
    const builders=clamp(A/12,.22,1.4),escorts=clamp(e.count,1,3);
    e.travel=Math.min(1,e.travel+dt*(type==='ram'?.21:.24)*builders);
    if(e.travel<.48)return;
    const exposure=(matched?1.55:.78)*(state.suppressed>0?.45:1);
    damageEngine(type,dt*(.55+D/21)*exposure/ratio);
    if(!e.count||e.travel<1)return;
    if(type==='ram'){
      state.gate=Math.max(0,state.gate-dt*(6.8+escorts*1.9)*builders*(matched?.82:1.12));
      if(!state.gate){state.gateBroken=true;state.attackOrder=defending?'storm':'hold';}
    }else{
      state.wall=Math.min(100,state.wall+dt*(8.4+escorts*1.95)*ratio*(matched?.61:1.03)/(1+.10*(fort-1)));
      if(state.wall===100){state.wallTaken=true;state.attackOrder=defending?'storm':'hold';}
    }
  }
  function advanceOutside(u,dt) {
    // Only the ladder crew ascends during the struggle for the parapet; the army follows after the order to storm.
    const ladder=siegeLadder();
    if(ladder&&u.index%7===0){
      const x=LADDER_X+(u.index%3-1)*.38,pace=dt*u.stats.speed*.85;
      if(!u.climbing&&move(u,x,0,2.85,pace))u.climbing=true;
      if(u.climbing){const height=WALL_HEIGHT*Math.min(1,state.wall/90);move(u,x,height,2.85-height*.55,pace);}
      return;
    }
    u.climbing=false;
    const route=state.attackOrder,approach=route==='ram'||route==='ladder';
    const x=approach?(route==='ram'?0:LADDER_X)+(u.index%7-3)*.92:(u.index%9-4)*1.28;
    const z=approach?4.2+Math.floor(u.index/7)*.82:10.5+Math.floor(u.index/9);
    move(u,x,0,z,dt*(u.stats.speed*.78));
  }
  function siegeLadder(){
    return state.wallTaken||state.attackOrder==='ladder'&&engines.ladder.count&&engines.ladder.travel>=1;
  }
  function manParapet(u,dt){
    const target=state.defenseOrder==='wall'?LADDER_X:0;
    if(state.defenseOrder==='keep'&&u.y===0){move(u,(u.index%8-3.5)*1.2,0,KEEP_Z+.7,dt*u.stats.speed);return;}
    if(u.y<WALL_HEIGHT-.02)return;
    const x=clamp(target+(u.index%13-6)*1.36,-17,17);
    move(u,x,WALL_HEIGHT,-.1,dt*u.stats.speed*.57);
  }
  function advanceInside(u,dt){
    // A soldier cannot enter the courtyard until their route physically passes the opened gate or the ladder top.
    if(!u.route){
      u.route=u.climbing&&state.wallTaken?'wall':state.gateBroken?'gate':'wall';
      if(u.climbing&&u.route==='wall')u.step=u.y>=WALL_HEIGHT-.05?2:1;
    }
    const lane=(u.index%3-1)*.46,pace=dt*Math.min(4.4,u.stats.speed)*(u.route==='wall'?.85:1);
    const x=u.route==='gate'?lane:LADDER_X+lane;
    const points=u.route==='gate'?[[x,0,1.9],[x,0,-1.75]]:[[x,0,2.85],[x,WALL_HEIGHT,.05],[x,WALL_HEIGHT,-.85],[x,0,-3.1]];
    if(u.step<points.length){
      if(move(u,...points[u.step],pace)){u.step++;if(u.step===points.length)u.inside=true;}
    }else move(u,(u.index%6-2.5)*.85,0,KEEP_Z+1.15+Math.floor(u.index/6)*.44,pace);
  }
  function update(dt){
    if(state.phase!=='battle'||!Number.isFinite(dt)||dt<=0)return;
    // Fixed small steps keep travel, damage and victory independent of frame rate.
    let remaining=Math.min(2,dt);
    while(remaining>.000001&&state.phase==='battle'){
      const step=Math.min(.08,remaining);remaining-=step;state.elapsed+=step;
      state.volleyWait=Math.max(0,state.volleyWait-step);state.suppressed=Math.max(0,state.suppressed-step);
      const A=power(attackers)*atkDepth,D=power(defenders)*defDepth;
      if(!A){defendersWin('攻城部队已失去战斗力。');break;}
      if(defending && !open() && !engines[state.attackOrder]?.count)
        state.attackOrder=engines.ram.count?'ram':engines.ladder.count?'ladder':'hold';
      if(!defending && !open())state.defenseOrder=state.attackOrder==='ladder'&&state.elapsed%18>8?'wall':'gate';
      if(!defending && open())state.defenseOrder='keep';
      const order=state.attackOrder,active=order==='ram'||order==='ladder';
      if(active){
        state.engaged=true;assaultEngine(order,step,A,D);
        const cover=state.suppressed>0?.53:1;
        wound(attackers,step*D*(order==='ladder'?.044:.033)*cover);
        wound(defenders,step*A*.009);
      }
      const storm=state.attackOrder==='storm'&&open();
      for(const u of attackers)if(alive(u)){if(storm||u.route)advanceInside(u,step);else advanceOutside(u,step);}
      if(!storm)for(const u of defenders)if(alive(u))manParapet(u,step);
      const inside=attackers.filter(u=>alive(u)&&u.inside);
      if(storm&&inside.length){
        state.engaged=true;
        const defendersInKeep=state.defenseOrder==='keep';
        const forward=power(inside)*atkDepth;
        wound(defenders,step*forward*(state.gateBroken?.21:.165));
        wound(inside,step*D*(defendersInKeep?.15:.095));
        for(const u of defenders)if(alive(u)){
          const guardX=(u.index%7-3)*.98,guardZ=KEEP_Z+(u.index%3)*.60;
          if(u.y>0){if(move(u,u.x,0,-3.40,step*2.8))u.y=0;}
          else move(u,guardX,0,guardZ,step*u.stats.speed);
        }
        const advantage=forward/Math.max(1,D);
        // Resistant garrisons must be weakened. An empty courtyard still takes time for the banner to change hands.
        const atKeep=inside.filter(u=>u.z<KEEP_Z+4).length;
        if(atKeep)state.keep=clamp(state.keep+step*(D===0?23:clamp((advantage-(defendersInKeep?.70:.53))*13,-5,19)),0,100);
        if(state.keep===100){state.keepTaken=true;attackersWin('攻方夺取了内堡军旗。');break;}
      }
      if(!open()&&!engines.ram.count&&!engines.ladder.count){
        state.idle+=step;
        if(state.idle>=11){defendersWin('攻方缺少可用的攻城器械，未能突破城防。');break;}
      }
      if(state.elapsed>=150){defendersWin('守军守住了内堡，攻方被迫结束围攻。');break;}
    }
  }
  function report(){
    const tally=muster.report();
    return {...tally,outcome:state.outcome,engaged:state.engaged,duration:Math.round(state.elapsed),orders:state.orders,
      siege:{gateBroken:state.gateBroken,wallTaken:state.wallTaken,keepTaken:state.keepTaken,
        enginesLost:{ram:engines.ram.initial-engines.ram.count,ladder:engines.ladder.initial-engines.ladder.count}}};
  }
  function retreat(){if(state.phase!=='battle')return false;finish('retreat',defending?'守军随领主撤离城防。':'围城部队已经撤回营地。');return true;}
  return {state,men,attackers,defenders,start,command,retreat,update,report,get outcome(){return state.outcome;}};
}
