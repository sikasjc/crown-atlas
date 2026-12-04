// 风土 —— each country of the chart has its own ground, and breeds soldiers who fight best on it.
import {SEATS} from './nobles.js';
import {TROOP_TREE,HOME_GROUND} from './troop-tree.js';

const CROWN='瓦伦家族',NORTH='灰杉家族',LEAGUE='潮汐商盟',CHURCH='晨钟教团',WEST='苍岭王国',SOUTH='琥珀王国';
export const REGIONS={
  vale:{name:'河谷平原',style:'平原之国',troop:'outrider',icon:'horse',note:'艾尔河两岸一马平川，驿道四通八达。鸦境的骑手从小在麦茬地里赛马。'},
  north:{name:'霜海北地',style:'北地之国',troop:'axeman',icon:'shield',note:'雪线以北的针叶林与冻原。北地人伐木用的斧子，上阵时换一根长柄就是兵器。'},
  coast:{name:'潮汐海岸',style:'海岸之邦',troop:'marine',icon:'bow',note:'盐滩、芦泽与港湾。商盟的弩手在摇晃的甲板上练出来，站在烂泥里一样射得准。'},
  abbey:{name:'晨钟圣丘',style:'丘陵教区',troop:'acolyte',icon:'spear',note:'修院与葡萄园所在的缓丘。护教的杖卫守坡道守了三百年。'},
  highland:{name:'苍岭高原',style:'高原之国',troop:'halberdier',icon:'spear',note:'云顶高原与石楠高沼，比鸦境高出整整一层。高原人的长戟能把骑兵从马上钩下来。'},
  lakes:{name:'琥珀湖区',style:'湖泊之国',troop:'javelin',icon:'bow',note:'金脊山以北一连串的湖。湖民撑船时投鱼叉，上岸后投的是标枪。'}
};
for(const r of Object.values(REGIONS))r.terrain=TROOP_TREE[r.troop].terrain;
export const FACTION_REGION={[CROWN]:'vale',[NORTH]:'north',[LEAGUE]:'coast',[CHURCH]:'abbey',[WEST]:'highland',[SOUTH]:'lakes'};
// A holding keeps the customs of the country it was founded in, whoever holds it now.
const OVERRIDE={icebay:'north'};
export const regionOf=site=>OVERRIDE[site]||FACTION_REGION[SEATS[site]?.faction]||null;
export const REGIONAL_BATCH=2,REGIONAL_PRICE=38;
export const ENEMY_HOME=1.1;
// A realm's own companies know their country's ground.
export const homeGround=(faction,biome)=>!!REGIONS[FACTION_REGION[faction]]?.terrain.includes(biome);
export function regionView(site){
  const key=regionOf(site),r=key&&REGIONS[key];
  if(!r)return null;
  const unit=TROOP_TREE[r.troop],elite=TROOP_TREE[unit.next[0]];
  return {key,...r,troopName:unit.name,eliteName:elite?.name||'',bonus:HOME_GROUND};
}
