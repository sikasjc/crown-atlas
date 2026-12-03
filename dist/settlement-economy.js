// Population is measured against the size of a developed settlement of the same kind.
const kinds = {
  village: {titles:['村庄','城镇','城市'], size:900, residents:315, wealth:32},
  fort:    {titles:['边堡','城堡','要塞'], size:850, residents:610, wealth:56},
  pass:    {titles:['哨卡','关隘','雄关'], size:600, residents:385, wealth:51},
  manor:   {titles:['田庄','庄园','大庄园'], size:850, residents:560, wealth:48},
  port:    {titles:['渔港','商港','大港'], size:1350, residents:940, wealth:58},
  abbey:   {titles:['小修院','修道院','大修道院'], size:650, residents:440, wealth:49},
  capital: {titles:['王庭城寨','王城','王都'], size:3600, residents:2900, wealth:67}
};
const promote = [null,48,74,null], demote = [null,null,38,62];
const volume = m => m.tradeHistory.reduce((total,units)=>total+units,0);
const clamp = (v,low,high)=>Math.max(low,Math.min(high,v));
const fraction = (value,full)=>Math.min(1,value/full);

export function initialDevelopment(site,oldYield=1) {
  const spec=kinds[site.type];
  return {level:spec.wealth>=48?2:1, population:spec.residents, populationChange:0,
    prosperity:spec.wealth, tradeHistory:Array(7).fill(0), productionFactor:oldYield, lastResettled:0};
}

export function validDevelopment(m,day) {
  const natural=n=>Number.isSafeInteger(n)&&n>=0;
  return Number.isInteger(m.level)&&m.level>=1&&m.level<=3 && natural(m.population)&&m.population>=1 &&
    Number.isSafeInteger(m.populationChange) && natural(m.prosperity)&&m.prosperity<=100 &&
    Array.isArray(m.tradeHistory)&&m.tradeHistory.length===7&&m.tradeHistory.every(natural) &&
    Number.isFinite(m.productionFactor)&&m.productionFactor>=1&&m.productionFactor<=2 &&
    natural(m.lastResettled)&&m.lastResettled<=day;
}

export function settlementInfo(site,m) {
  const track=kinds[site.type].titles;
  return {level:m.level,title:track[m.level-1],track,population:m.population,populationChange:m.populationChange,
    prosperity:m.prosperity,tradeVolume:volume(m),tradeToday:m.tradeHistory[6],nextThreshold:promote[m.level],lowerThreshold:demote[m.level]};
}

export function recordTrade(m,units) {
  m.tradeHistory[6]+=units;
}

export function prosperityFactors(site,m) {
  const population=43*fraction(m.population,kinds[site.type].size);
  const trade=34*fraction(volume(m),120),grain=15*fraction(m.stock,70);
  return {population,trade,grain,target:Math.round(8+population+trade+grain)};
}

function adjustLevel(m) {
  while(m.level<3 && m.prosperity>=promote[m.level])m.level++;
  while(m.level>1 && m.prosperity<demote[m.level])m.level--;
}

export function dailyDevelopment(site,m) {
  m.tradeHistory.shift();
  m.tradeHistory.push(0);
  const size=kinds[site.type].size, trade=fraction(volume(m),120), grain=fraction(m.stock,70);
  // Available food and steady work draw households to busy markets. Daily movement takes time.
  const capacity=Math.round(size*(.12+.19*grain+.94*trade));
  const migration=Math.round((capacity-m.population)*.13)||0;
  m.population+=migration;
  m.populationChange=migration;
  const {target}=prosperityFactors(site,m);
  const gap=target-m.prosperity;
  m.prosperity+=Math.sign(gap)*Math.max(1,Math.round(Math.abs(gap)*.4));
  adjustLevel(m);
}

export function resettlementSize(site,m) {
  const size=kinds[site.type].size;
  return clamp(Math.floor(Math.min(size*.1,size*1.25-m.population)),0,120);
}

export function resettle(state,site) {
  const m=state.sites[site.id],count=resettlementSize(site,m);
  state.player.food-=10;state.player.silver-=15;
  m.population+=count;m.populationChange+=count;m.lastResettled=state.day;
  return '拨付 15 银币和 10 粮草，'+count+' 名流民已在'+site.name+'安家。';
}

export function occupationImpact(state,site) {
  const m=state.sites[site.id];
  const lost=Math.min(m.population-1,Math.ceil(m.population*.11));
  m.population-=lost;m.populationChange-=lost;
  m.prosperity=Math.max(0,m.prosperity-14);
  adjustLevel(m);
  return lost;
}
