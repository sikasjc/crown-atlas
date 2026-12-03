import { applyRosterLosses, playerRoster } from './army.js';
import { standing } from './diplomacy.js';

const workshops = [
  {kind:'ram',name:'冲车',cost:80,food:8,description:'撞开城门，为全军打通入口'},
  {kind:'ladder',name:'云梯',cost:38,food:4,description:'登上城墙，从城头进攻内堡'}
];
export function fortificationLevel(site,market){
  const level=market.level;
  if(site.type==='manor'||site.type==='village'&&level===1)return 0;
  if(site.type==='village')return level-1;
  if(site.type==='capital'||site.type==='fort')return Math.min(4,level+1);
  return Math.max(1,level);
}
export function restoreSiegeTrain(player){
  player.siegeEngines??={ram:0,ladder:0};
  if(!workshops.every(({kind})=>Number.isSafeInteger(player.siegeEngines[kind])&&player.siegeEngines[kind]>=0&&player.siegeEngines[kind]<=3))throw Error('攻城器械存档无效。');
  return player.siegeEngines;
}
export function siegeWorkshop(s,site,add){
  const p=s.player,market=s.sites[site.id],train=restoreSiegeTrain(p);
  if(fortificationLevel(site,market)||site.type==='manor'){
    for(const {kind,name,cost,food,description} of workshops){
      const reason=train[kind]>=3?'辎重队最多携带三架'+name:market.faction!==p.faction&&standing(s,market.faction)<=-30?'当地工坊拒绝向敌军出售器械':p.silver<cost||p.food<food?'需要 '+cost+' 银币与 '+food+' 粮草':'';
      add('build-'+kind,'军务','置办'+name,description+' · '+cost+' 银币、'+food+' 粮草 · 已有 '+train[kind]+' 架',reason,()=>{
        train[kind]++;p.silver-=cost;p.food-=food;return '工坊已将一架'+name+'交付辎重队。现有 '+train[kind]+' 架'+name+'。';
      });
    }
  }
  if(market.faction===p.faction){
    add('reinforce','军务','留下四人驻防','随行兵力 −4，当地驻军 +4，可参加守城',p.troops<7?'至少需要 7 名随从，队中须留下 3 人':'',()=>{
      const roster=playerRoster(s),moved={};let left=4;
      for(const arm of ['infantry','spear','archer','knight']){moved[arm]=Math.min(roster[arm],left);left-=moved[arm];}
      applyRosterLosses(s,moved);market.garrison+=4;
      return '四名士兵已脱离行军队伍，在'+site.name+'驻防。';
    });
  }
}
export function siegeBreachValid(config,result){
  const siege=config.siege;
  if(!siege)return true;
  const attackerTookKeep=result.outcome===(siege.defending?'defeat':'victory');
  if(!attackerTookKeep)return true;
  const objective=result.report?.siege;
  return !!(objective?.keepTaken&&((siege.engines.ram>0&&objective.gateBroken)||(siege.engines.ladder>0&&objective.wallTaken)));
}
export function consumeSiegeEngines(p,config,result){
  if(!config.siege||config.siege.defending)return '';
  const lost=result.report?.siege?.enginesLost;
  if(!lost)return '';
  const notes=[];
  for(const {kind,name} of workshops){
    const n=Number.isSafeInteger(lost[kind])?Math.max(0,Math.min(lost[kind],config.siege.engines[kind],p.siegeEngines[kind])):0;
    p.siegeEngines[kind]-=n;if(n)notes.push(name+' '+n+' 架');
  }
  return notes.length?' 损失器械：'+notes.join('、')+'。':'';
}
