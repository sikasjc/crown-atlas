// Troops still form four tactical companies. Each saved band contains soldiers of one rank
// with identical personal experience, so hiring replacements cannot dilute a veteran's training.
function unit(name,arm,tier,price,next,role,stats={}) {
  return {name,arm,tier,price,next,role,xpNeeded:[0,10,22,0][tier],
    hp:1,damage:1,speed:1,reach:1,reload:1,...stats};
}
export const TROOP_TREE={
  levy:unit('乡勇','infantry',1,0,['swordsman','spearman','bowman','knight'],'征自乡野的新兵，可改习步、枪、弓、骑四路军械，胜在易于就近补员。',{hp:.85,damage:.84}),
  shaft:unit('持矛民兵','spear',1,0,['spearman','swordsman'],'手执长矛的民兵，擅守正面阵线，亦可转入剑盾步兵。',{hp:.87,damage:.85,reach:.93}),
  forest:unit('乡野猎手','archer',1,0,['bowman'],'惯用猎弓的山林猎户，在后排齐射中磨砺箭术。',{hp:.87,damage:.87,reach:.90}),
  rider:unit('见习骑兵','knight',1,0,['knight'],'驾驭轻马的初阶骑手，适合绕击敌阵侧翼。',{hp:.85,damage:.85,speed:.96}),
  swordsman:unit('剑盾步兵','infantry',2,10,['houseguard'],'持盾列阵的中坚步卒，能稳固正面战线并掩护后排弓手。'),
  spearman:unit('长枪兵','spear',2,12,['pikeguard'],'长枪如林的步阵中坚，专克敌军骑兵突击。'),
  bowman:unit('弓箭手','archer',2,13,['longbow','crossbow'],'训练有素的战弓手，晋升时可择远射长弓或高伤重弩。'),
  knight:unit('重装骑士','knight',2,22,['banneret','lancer'],'披甲冲阵的精锐骑兵，晋升时可择厚甲掌旗或疾速枪骑。'),
  houseguard:unit('王庭近卫','infantry',3,22,[],'身披重甲的盾卫精锐，耐久与近战杀伤俱佳，阵线的中流砥柱。',{hp:1.42,damage:1.24,speed:.96}),
  pikeguard:unit('方阵枪卫','spear',3,23,[],'加长枪杆的精锐长矛手，极大延展刺距，令敌骑难以近身。',{hp:1.24,damage:1.25,reach:1.18}),
  longbow:unit('长弓神射手','archer',3,24,[],'射程最远且连射迅捷，可在敌军接阵前持续倾泻箭雨。',{hp:1.10,damage:1.15,reach:1.27,reload:.84}),
  crossbow:unit('重弩手','archer',3,24,[],'装填虽缓，但弩矢穿透力极强，单发杀伤冠绝全军。',{hp:1.22,damage:1.63,reach:1.08,reload:1.23}),
  banneret:unit('掌旗骑士','knight',3,32,[],'披挂最厚重板甲的骑士，擅长硬撼敌阵核心并长久周旋。',{hp:1.48,damage:1.21,speed:.95}),
  lancer:unit('枪骑队长','knight',3,30,[],'手持长骑枪、胯下骏马疾驰，兼具高移速、长刺距与凌厉爆发。',{hp:1.14,damage:1.35,reach:1.16,speed:1.12})
};
export const RECRUITS={infantry:'levy',spear:'shaft',archer:'forest',knight:'rider'};
const veterans={infantry:'swordsman',spear:'spearman',archer:'bowman',knight:'knight'};
const arms=Object.keys(RECRUITS);
const initialWeights={infantry:6,spear:5,archer:4,knight:3};
const emptyRoster=()=>({infantry:0,spear:0,archer:0,knight:0});
const total=r=>arms.reduce((sum,arm)=>sum+r[arm],0);
const integer=n=>Number.isSafeInteger(n)&&n>=0;

function distribute(weights,count) {
  const weight=total(weights);
  if(!weight)return {...emptyRoster(),infantry:count};
  const shares=arms.map(arm=>({arm,value:count*weights[arm]/weight}));
  const result=Object.fromEntries(shares.map(({arm,value})=>[arm,Math.floor(value)]));
  const remaining=count-total(result);
  shares.sort((a,b)=>(b.value-result[b.arm])-(a.value-result[a.arm]));
  for(let i=0;i<remaining;i++)result[shares[i].arm]++;
  return result;
}
function bandRoster(bands) {
  const r=emptyRoster();
  for(const b of bands)r[TROOP_TREE[b.id].arm]+=b.count;
  return r;
}
function changeBand(bands,id,xp,count) {
  if(!count)return;
  const band=bands.find(b=>b.id===id&&b.xp===xp);
  if(band){
    band.count+=count;
    if(band.count===0)bands.splice(bands.indexOf(band),1);
  }else if(count>0)bands.push({id,xp,count});
}
function removeFromArm(bands,arm,count){
  const candidates=bands.filter(b=>TROOP_TREE[b.id].arm===arm)
    .sort((a,b)=>TROOP_TREE[a.id].tier-TROOP_TREE[b.id].tier||a.xp-b.xp);
  for(const b of candidates){
    const loss=Math.min(count,b.count);
    changeBand(bands,b.id,b.xp,-loss);count-=loss;
    if(!count)break;
  }
}
function recount(p) {p.roster=bandRoster(p.troopBands);p.troops=total(p.roster);}

export function validTroopBands(bands,roster,count){
  if(!Array.isArray(bands))return false;
  const seen=new Set();
  if(!bands.every(b=>{
    if(!b||!Object.hasOwn(TROOP_TREE,b.id)||!integer(b.xp)||b.xp>TROOP_TREE[b.id].xpNeeded||!integer(b.count)||!b.count)return false;
    const key=b.id+':'+b.xp;
    if(seen.has(key))return false;
    seen.add(key);return true;
  }))return false;
  const actual=bandRoster(bands);
  return total(actual)===count&&(!roster||arms.every(arm=>roster[arm]===actual[arm]));
}
export function startingTroops(count=18){
  const roster=distribute(initialWeights,count);
  return arms.filter(arm=>roster[arm]).map(arm=>({id:RECRUITS[arm],xp:0,count:roster[arm]}));
}

export function playerRoster(state,limit=Infinity){
  const p=state.player;
  if(!p.roster||!arms.every(arm=>integer(p.roster[arm])))p.roster=distribute(initialWeights,p.troops);
  const diff=p.troops-total(p.roster);
  if(diff>0)p.roster.infantry+=diff;
  if(diff<0)p.roster=distribute(p.roster,p.troops);
  if(!p.troopBands){
    p.troopBands=arms.filter(arm=>p.roster[arm]).map(arm=>({id:veterans[arm],xp:0,count:p.roster[arm]}));
  }else{
    // Feeding, levies and older campaign callers can change only the total or four-arm roster.
    const current=bandRoster(p.troopBands);
    for(const arm of arms){
      const delta=p.roster[arm]-current[arm];
      if(delta<0)removeFromArm(p.troopBands,arm,-delta);
      if(delta>0)changeBand(p.troopBands,RECRUITS[arm],0,delta);
    }
  }
  return limit<p.troops?distribute(p.roster,Math.max(0,Math.floor(limit))):{...p.roster};
}
export function enlistTroops(state,id,count) {
  playerRoster(state);
  changeBand(state.player.troopBands,id,0,count);recount(state.player);
}
export function applyRosterLosses(state,byType){
  playerRoster(state);
  for(const arm of arms)if(integer(byType[arm])&&byType[arm])removeFromArm(state.player.troopBands,arm,byType[arm]);
  recount(state.player);
}

export function troopSummary(state,id){
  playerRoster(state);
  const unit=TROOP_TREE[id],xpNeeded=unit?.xpNeeded||0;
  let count=0,ready=0,maxXp=0;
  for(const b of state.player.troopBands)if(b.id===id){
    count+=b.count;maxXp=Math.max(maxXp,b.xp);if(xpNeeded&&b.xp>=xpNeeded)ready+=b.count;
  }
  return {count,ready,maxXp,xpNeeded};
}
// Returning to an old save always returns to the campaign map; the active deployment is transient.
const fighting=new WeakSet();
export function lockTroopPromotion(state,active){
  if(active)fighting.add(state);else fighting.delete(state);
}
export function promotionQuote(state,from,to){
  const source=TROOP_TREE[from],target=TROOP_TREE[to];
  if(!Object.hasOwn(TROOP_TREE,from)||!source.next.includes(to))return {ok:false,reason:'没有这条晋升路线。',ready:0,affordable:0,maxCount:0,price:0,xpNeeded:0};
  const {ready,count}=troopSummary(state,from),affordable=Math.floor(state.player.silver/target.price);
  const reason=fighting.has(state)?'请先结束当前战斗。':!count?'队中没有'+source.name+'。':!ready?'需要个人经验 '+source.xpNeeded+' 点。':!affordable?'银币不足。':'';
  return {ok:!reason,reason,ready,affordable,maxCount:Math.min(ready,affordable),price:target.price,xpNeeded:source.xpNeeded};
}
export function promoteTroops(state,from,to,count=1){
  const q=promotionQuote(state,from,to);
  if(!q.ok)return {ok:false,message:q.reason,count:0};
  if(!Number.isSafeInteger(count)||count<=0||count>q.maxCount)return {ok:false,message:'晋升人数超过合格兵员或可付军费。',count:0};
  const bands=state.player.troopBands;
  changeBand(bands,from,q.xpNeeded,-count);changeBand(bands,to,0,count);
  state.player.silver-=q.price*count;recount(state.player);
  const message=count+' 名'+TROOP_TREE[from].name+'晋升为'+TROOP_TREE[to].name+'，支付 '+q.price*count+' 银币。';
  state.logs.unshift({id:state.nextLog++,day:state.day,kind:'army',text:message});
  if(state.logs.length>60)state.logs.pop();
  return {ok:true,message,count};
}

export function deployTroops(state,roster){
  const deployed=[];
  for(const arm of arms){
    let left=roster[arm];
    const bands=state.player.troopBands.filter(b=>TROOP_TREE[b.id].arm===arm)
      .sort((a,b)=>TROOP_TREE[b.id].tier-TROOP_TREE[a.id].tier||b.xp-a.xp);
    for(const b of bands){
      const take=Math.min(left,b.count);
      for(let i=0;i<take;i++)deployed.push({id:b.id,xp:b.xp,arm});
      left-=take;if(!left)break;
    }
  }
  return deployed;
}
export function troopStrength(list){
  let strength=0;
  for(const b of list){
    const u=TROOP_TREE[b.id];
    strength+=(b.count??1)*Math.sqrt(u.hp*u.damage*u.reach/u.reload)*Math.sqrt(u.speed);
  }
  return strength;
}

export function settleTroopBattle(state,deployment,losses,result,enemyLoss){
  const report=result.report,bands=state.player.troopBands;
  // New battle reports identify fallen soldiers by deployment slot; older aggregate reports
  // take the same losses within each deployed arm, without drawing casualties from reserves.
  const remaining={...losses},dead=new Set();
  const fallenSlots=report?.friendly?.fallenSlots;
  for(const i of Array.isArray(fallenSlots)?fallenSlots:[]){
    const soldier=deployment[i];
    if(Number.isInteger(i)&&soldier&&!dead.has(i)&&remaining[soldier.arm]>0){dead.add(i);remaining[soldier.arm]--;}
  }
  deployment.forEach((s,i)=>{if(!dead.has(i)&&remaining[s.arm]>0){dead.add(i);remaining[s.arm]--;}});
  const experience=report?.engaged===true?(result.outcome==='victory'?10+Math.min(4,enemyLoss):Math.min(8,2*enemyLoss)):0;
  const training={xpPerSoldier:experience,trained:0,survivors:deployment.length-dead.size,totalXp:0};
  deployment.forEach((soldier,i)=>{
    if(dead.has(i)){changeBand(bands,soldier.id,soldier.xp,-1);return;}
    const xp=Math.min(TROOP_TREE[soldier.id].xpNeeded,soldier.xp+experience);
    if(xp===soldier.xp)return;
    changeBand(bands,soldier.id,soldier.xp,-1);changeBand(bands,soldier.id,xp,1);
    training.trained++;training.totalXp+=xp-soldier.xp;
  });
  recount(state.player);return training;
}
