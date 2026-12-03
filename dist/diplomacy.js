const clampFavor=n=>Math.min(100,Math.max(-100,n));

export function standing(state,house){
  return state.favor?.[house] ?? (state.relations?.[house]?40:0);
}
export function standingLabel(score){
  return score<=-30?'敌对':score<0?'冷淡':score<15?'中立':score<40?'友善':'亲善';
}
export function changeFavor(state,house,amount){
  state.favor??={};
  const next=clampFavor(standing(state,house)+amount);
  state.favor[house]=next;
  if(next<0)delete state.relations[house];
  return next;
}
export function makeAlliance(state,house){
  changeFavor(state,house,Math.max(0,40-standing(state,house)));
  state.relations[house]=true;
}

// The claim follows the holding across saves. A second change of ownership revokes the old claim.
export function occupationClaim(state,site,former,owner){
  const before=standing(state,former),after=changeFavor(state,former,-45);
  delete state.relations[former];
  state.sites[site.id].counterclaim={faction:former,occupier:owner,day:state.day};
  return ' '+former+'对你的好感由 '+before+' 降至 '+after+'，正筹备收复'+site.name+'。';
}
const matchingClaim=(state,npc)=>{
  const market=state.sites[npc.target],claim=market?.counterclaim;
  return market?.faction===npc.occupier&&claim?.faction===npc.faction&&claim.occupier===npc.occupier;
};
function retire(state,army,sites){
  // Return surviving personnel to an allied garrison, even if the original staging point fell.
  const garrison=state.sites[army.home]?.faction===army.faction?army.home:
    Object.keys(sites).filter(id=>state.sites[id].faction===army.faction)
      .sort((a,b)=>Math.hypot(sites[a].x-army.x,sites[a].z-army.z)-Math.hypot(sites[b].x-army.x,sites[b].z-army.z))[0];
  if(garrison)state.sites[garrison].garrison+=army.strength;
  else {
    const patrol=state.npcs.find(n=>!n.reclaim&&n.faction===army.faction&&n.job==='marshal');
    if(patrol)patrol.strength+=army.strength;
  }
  if(matchingClaim(state,army))delete state.sites[army.target].counterclaim;
  if(state.encounter?.npcId===army.id)state.encounter=null;
  if(state.player.pursuit===army.id)Object.assign(state.player,{pursuit:null,route:[]});
  state.npcs=state.npcs.filter(n=>n!==army);
}

export function mobilizeCounters(state,hooks){
  const {sites,plan,record}=hooks;
  for(const [target,market] of Object.entries(state.sites)){
    const claim=market.counterclaim;
    if(!claim||state.day<=claim.day)continue;
    if(market.faction!==claim.occupier||state.relations[claim.faction]){
      delete market.counterclaim;continue;
    }
    if(state.npcs.some(n=>n.reclaim&&n.target===target))continue;
    const targetSite=sites[target],distance=n=>Math.hypot(targetSite.x-n.x,targetSite.z-n.z);
    const holdings=Object.keys(sites).filter(id=>state.sites[id].faction===claim.faction);
    const home=holdings.filter(id=>state.sites[id].garrison>=22)
      .sort((a,b)=>distance(sites[a])-distance(sites[b]))[0];
    // A landless house can still commit its field army, but cannot summon free reinforcements.
    const field=!home&&state.npcs.find(n=>!n.reclaim&&n.job==='marshal'&&n.faction===claim.faction&&n.strength>=16);
    if(!home&&!field){
      if(!holdings.length){
        delete market.counterclaim;
        record(state,claim.faction+'已无可调集的野战军与驻地，本次收复令作废。','war');
      }
      continue;
    }
    const source=home?sites[home]:field,pool=home?state.sites[home].garrison:field.strength;
    const strength=Math.min(72,Math.floor(pool*.62));
    const army={id:'reclaim-'+target,name:targetSite.name+'收复军',kind:'patrol',job:'marshal',reclaim:true,occupier:claim.occupier,
      faction:claim.faction,home:home||field.home,target,x:source.x,z:source.z,heading:0,route:[],atWalls:false,
      strength,morale:86,wait:0,readyAt:0,repathAt:0,chasing:false,hostile:true,cargo:0,silver:32,ware:'stock',trips:0,greetedDay:0,
      task:'收复'+targetSite.name};
    army.route=plan(army,targetSite,army);
    if(!army.route.length&&distance(army)>1)continue;
    if(home)state.sites[home].garrison-=strength;else field.strength-=strength;
    state.npcs.push(army);
    record(state,claim.faction+'从'+(home?source.name:field.name)+'抽调 '+strength+' 人，向'+targetSite.name+'出发。可在途中截击，或回到领地布防。','war');
  }
}

function occupy(state,army,hooks,survivors){
  const site=hooks.sites[army.target];
  army.strength=0;
  const change=hooks.transfer(state,site,army.faction,survivors);
  retire(state,army,hooks.sites);
  return ' '+site.name+'的守军未能守住领地。'+change+survivors+' 名收复军士兵进驻。';
}
function settleGarrison(state,army,hooks){
  const {sites}=hooks,site=sites[army.target],market=state.sites[army.target];
  const fortified=hooks.walls(site,market)>0;
  const defense=market.garrison*(fortified?1.45:1.07);
  const attack=army.strength*(.8+army.morale/400);
  if(attack>defense)return occupy(state,army,hooks,Math.max(1,army.strength-Math.ceil(defense*.54)));
  market.garrison=Math.max(1,market.garrison-Math.ceil(attack*.50));
  delete market.guardRoster;
  army.strength=Math.floor(army.strength*.36);
  retire(state,army,sites);
  return ' '+site.name+'的守军击退了'+army.name+'，仍有 '+market.garrison+' 名驻军。';
}
export function resolveCounterBattle(state,army,playerWon,hooks,capturedKeep=false){
  if(!army.reclaim)return '';
  if(!matchingClaim(state,army)){retire(state,army,hooks.sites);return '';}
  if(army.atWalls&&capturedKeep&&!playerWon)return occupy(state,army,hooks,army.strength);
  if(playerWon||army.strength<3){
    retire(state,army,hooks.sites);
    return ' '+army.faction+'本次收复'+hooks.sites[army.target].name+'的行动结束。';
  }
  if(army.atWalls)return settleGarrison(state,army,hooks);
  return ' '+army.name+'仍在向'+hooks.sites[army.target].name+'行军。';
}
export function marchCounter(state,army,dt,hooks){
  if(!matchingClaim(state,army)||state.relations[army.faction]){retire(state,army,hooks.sites);return;}
  if(state.encounter?.npcId===army.id)return;
  if(army.wait>0){army.wait=Math.max(0,army.wait-dt);return;}
  hooks.move(army,dt,state.weather);
  if(army.route.length)return;
  army.atWalls=true;
  if(!state.sea.aboard&&state.player.at===army.target&&state.player.faction===army.occupier&&state.player.troops>=3&&army.strength>=6){
    if(!state.encounter){
      state.encounter={npcId:army.id,reason:'defense'};
      Object.assign(state.player,{route:[],pursuit:null,waypoint:null,destination:null});
      hooks.record(state,army.name+'已抵达'+hooks.sites[army.target].name+'，等待你下达防守军令。','war');
    }
    return;
  }
  hooks.record(state,settleGarrison(state,army,hooks).trim(),'war');
}
