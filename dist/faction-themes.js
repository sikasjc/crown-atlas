// Colours belong to the livery. Heraldic charges stay with the house when a player changes its colours.
export const themePalettes = {
  crimson:  {name:'茜红',primary:'#963d49',light:'#c67a72',dark:'#793340',metal:'#f1ca81'},
  indigo:   {name:'靛蓝',primary:'#3c618c',light:'#85a1bc',dark:'#364b70',metal:'#e4e5cb'},
  teal:     {name:'海绿',primary:'#317766',light:'#84a990',dark:'#345f53',metal:'#f0d493'},
  ochre:    {name:'赭金',primary:'#a36c28',light:'#d4a64f',dark:'#805526',metal:'#ffebae'},
  plum:     {name:'葡萄紫',primary:'#794d83',light:'#b792b5',dark:'#613c69',metal:'#f3d2b0'},
  charcoal: {name:'铁灰',primary:'#53545a',light:'#969798',dark:'#404249',metal:'#e0d5b8'},
  moss:    {name:'苔绿',primary:'#536c38',light:'#8ea86e',dark:'#40542b',metal:'#f2dfa7'},
  azure:   {name:'天青',primary:'#3d86a0',light:'#8fbccb',dark:'#2f6377',metal:'#f0e6c4'},
  rust:    {name:'赭红',primary:'#a9552f',light:'#d18f66',dark:'#7f3f25',metal:'#f5dba0'}
};
export const independentTheme = {primary:'#63685f',light:'#a4a99e',dark:'#484e46',metal:'#e4d9bc',mark:'horse'};
export const defaultHouseColors = {'瓦伦家族':'crimson','灰杉家族':'indigo','潮汐商盟':'teal','晨钟教团':'ochre','鸦旗领':'moss','苍岭王国':'azure','琥珀王国':'rust'};
const marks = {'瓦伦家族':'crown','灰杉家族':'pine','潮汐商盟':'port','晨钟教团':'sun','鸦旗领':'feather','苍岭王国':'flag','琥珀王国':'star'};
export const factionThemes = {};
export const factionColors = {};
export function applyFactionColors(overrides={}){
  let selected={...defaultHouseColors};
  for(const [house,original] of Object.entries(defaultHouseColors)){
    selected[house]=Object.hasOwn(themePalettes,overrides?.[house])?overrides[house]:original;
  }
  if(new Set(Object.values(selected)).size!==Object.keys(selected).length)selected={...defaultHouseColors};
  for(const [house,id] of Object.entries(selected)){
    const palette=themePalettes[id];
    factionThemes[house]={...palette,mark:marks[house]};
    factionColors[house]=palette.primary;
  }
  return selected;
}
applyFactionColors();
