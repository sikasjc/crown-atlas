import {createDialogue} from './dialogue.js';
import {restoreStories,expireStories,witnessBattle} from './personal-quests.js';
import { initialDevelopment, validDevelopment, recordTrade, dailyDevelopment, settlementInfo, resettlementSize, resettle } from './settlement-economy.js';
import { transferSettlement } from './conquest.js';
import { roadPoint } from './terrain-geography.js';
import { createNavigation, moveAlongRoute, distance as dist, clamp } from './march.js';
import { PLAYER_HOUSE as CROWN, FREE_BANNER, claimantFaction, playerRoster, recruitmentReason } from './army.js';
import { fortificationLevel, siegeWorkshop, restoreSiegeTrain, siegeBreachValid, consumeSiegeEngines } from './siege-campaign.js';
import { standing, changeFavor, makeAlliance, mobilizeCounters, marchCounter, resolveCounterBattle } from './diplomacy.js';
import { startingTroops, validTroopBands, enlistTroops, deployTroops, lockTroopPromotion, settleTroopBattle, troopStrength, homeMen } from './troop-tree.js';
import { homeGround, ENEMY_HOME, regionView } from './regions.js';
import { PORTS, createMaritime } from './maritime.js';
import { createNobility, nobilityDay, marshalBonus, scoutCover, grantSeat } from './nobility.js';
import { restoreVoyage, completeVoyage } from './voyage.js';
import { restoreChains, witnessChainBattle } from './chains.js';
import { restoreLore } from './lore.js';
import { restoreLandmarks, discoverLandmarks, landmarkView, landmarkAct } from './landmarks.js';
import { restoreHappenings, dawnHappening, happeningView, happeningAct } from './happenings.js';
import { restoreOutposts, dawnOutposts, outpostView, outpostAct } from './outposts.js';
import { restoreTalk } from './talk.js';
import { restoreHouses, housesDay, backFeud } from './houses.js';
import { restoreTitles, titlesDay, titlesView, takeDuchy, takeKingdom, forgeClaim, dejure, standingIn, dejureLegend } from './titles.js';
import { restoreProduce, produceDay, goodsMarket, buyGood, sellGood, cargoView, GOODS } from './produce.js';
import { restoreGear } from './gear-data.js';
import { gearDay, battleWear, battleLoot, fealtyGift, grantGear, leaderPower, heroStats, spared, gearView, shopView, kitView, partyKit, equip, unequip, buyGear, sellGear, mendGear, discardGear, giftGear, SHOPS } from './gear.js';
import { gearBonus } from './gear-data.js';
import { restoreRealm, roll as rollFate, combatBonus, siegeBonus, upkeepFactor, allianceNeed } from './realm-state.js';
import { dynastyDay, refreshSuitors, fallInBattle, wound, blessed, setFocus, takePerk, takeLegacy, holdActivity, setEducation, marrySuitor, matchChild } from './dynasty.js';
import { schemesDay, startScheme, abandonScheme, useHook, exposePlot } from './schemes.js';
import { warsDay, atWar, warEvent, warBar, declareWar, makePeace } from './wars.js';
import { restoreAmbitions, checkAmbitions, noteAmbition, ambitionView, claimAmbition } from './ambitions.js';
import { demesneDay, build, grantFief, revokeFief } from './demesne.js';
import { buyPrice, sellPrice, clothBar, tradeNote, musterBar, volunteers, renownNeed, restoreFame, witnessFame, fameView, audienceBar } from './renown.js';

// Every save records the release that wrote it. A campaign from any other release is refused, not migrated.
// Keep this in step with #release-version in index.html.
export const GAME_VERSION = 'v1.3.0';
const versionLabel = value => typeof value === 'string' && /^v\d+(\.\d+){0,3}$/.test(value) ? value : typeof value === 'number' ? '旧版' : '未知版本';
function versionMismatch(value) {
  const found = versionLabel(value), error = new Error('存档版本（' + found + '）与当前版本（' + GAME_VERSION + '）不符，无法加载。');
  error.name = 'SaveVersionMismatch'; error.found = found;
  return error;
}

const NORTH = '灰杉家族';
const LEAGUE = '潮汐商盟';
const CHURCH = '晨钟教团';
const WEST = '苍岭王国';
const SOUTH = '琥珀王国';
const FACTIONS = [CROWN, NORTH, LEAGUE, CHURCH, FREE_BANNER, WEST, SOUTH];
const garrisonBase = {capital:96,fort:76,pass:60,port:54,abbey:40,manor:32,village:32};
const garrisonCapacity = (site,market) => garrisonBase[site.type]+8*market.level;

export const SITES = [
  { id: 'ravenhold', name: '鸦冠城', type: 'capital', x: 4, z: -3, faction: CROWN, product: '织布', description: '鸦境王廷所在，诸领驿道在此交汇。历代领主的盟书与誓约，尽数收存于鸦冠厅的石匣之中。' },
  { id: 'ashford', name: '白桦村', type: 'village', x: -37, z: 14, faction: CROWN, product: '谷物', description: '隐于白桦林间的河谷村落。农户常以新麦换取细布，战时也为路过的领主凑出乡勇。' },
  { id: 'goldfield', name: '金穗庄园', type: 'manor', x: 32, z: 24, faction: CROWN, product: '谷物', description: '艾尔河谷最丰饶的麦田坐落于此，由庄园佃户代代耕作。领主出资修缮谷仓后，既能提升产粮，亦可按日收取田租。' },
  { id: 'westgate', name: '西风关', type: 'pass', x: -34, z: -32, faction: NORTH, product: '守备', description: '灰脊群山间的石垒隘口，扼守北境与河谷之间的商道。无执印文书者，不得越关一步。' },
  PORTS[0],
  { id: 'frostwatch', name: '霜峭堡', type: 'fort', x: 21, z: -44, faction: NORTH, product: '守备', description: '筑于北境峭壁之上的石堡，俯瞰通往王城的北道。先王失落的王冠，至今仍秘藏于堡中印玺室。' },
  { id: 'reedmoor', name: '芦泽村', type: 'village', x: -8, z: 45, faction: LEAGUE, product: '谷物', description: '毗邻艾尔河畔芦苇荡的水磨村落，盛产谷物与河鲜。往来旅人常在此歇脚，顺道捎带寄往邻镇的驿信。' },
  { id: 'dawnabbey', name: '晨钟修院', type: 'abbey', x: 61, z: 43, faction: CHURCH, product: '织布', description: '南境山麓的修院。修士们织造细布、抄录往来名册并照料旅人，赠礼与护助可赢得教团敬重。' },
  PORTS[1], PORTS[2],
  // The lands opened by the northern survey, and the new holdings on the western and southern marches.
  { id: 'ironvale', name: '铁炉镇', type: 'village', x: -42, z: -90, faction: NORTH, product: '守备', description: '霜齿山脉南麓的矿镇。山腹里的赤铁矿由铁桦家的工头看管，炉火昼夜不熄，北境的枪头与马掌大半出自这里。' },
  { id: 'cedarfall', name: '雪松集', type: 'village', x: 2, z: -88, faction: NORTH, product: '守备', description: '两片针叶林之间的伐木集镇。雪松顺着冰封的溪谷拖下山，在这里锯成梁木，再由车队运往霜峭堡与各处船坞。' },
  { id: 'icebay', name: '冰湾站', type: 'village', x: 34, z: -120, faction: LEAGUE, product: '守备', description: '商盟设在北岬峡湾里的皮货站。猎户与渔人每逢开冻便带着貂皮和腌鱼下山，换走南方的盐、布与铁器。' },
  { id: 'westmead', name: '西牧庄园', type: 'manor', x: -74, z: -26, faction: CROWN, product: '谷物', description: '西风海岸的草场庄园。海风吹不倒的矮草养出了鸦境最耐跑的马，王室骑兵的坐骑历来在这里挑选。' },
  { id: 'vinehill', name: '圣藤酒庄', type: 'manor', x: 42, z: 64, faction: CHURCH, product: '谷物', description: '南境丘陵向阳坡上的修会酒庄。修士们照看的老藤已有百年，每年头一桶新酒照例送往晨钟修院的圣坛。' },
  { id: 'saltpans', name: '白盐村', type: 'village', x: 12, z: 80, faction: LEAGUE, product: '守备', description: '南岸滩涂上的煮盐村。退潮后的盐池白得晃眼，商盟的盐车从这里出发，腌肉、制革和过冬都离不开它。' },
  // Beyond the Marchwall: the kingdom of Cangling. South of the Amber Strait: the Amber kingdom.
  { id: 'eyrie', name: '鹰巢城', type: 'capital', x: -190, z: -45, faction: WEST, product: '织布', description: '苍岭王国的王都，筑在两道山梁之间的台地上。王宫的塔楼比城墙高出一倍，据说第一代国王是为了看见界岭那边的炊烟。' },
  { id: 'stonewell', name: '石泉镇', type: 'village', x: -152, z: -78, faction: WEST, product: '守备', description: '松林边上的采石镇。镇中心那口泉眼终年不冻，石匠和牧羊人都说是自己的祖先先找到的。' },
  { id: 'thornpass', name: '荆棘关', type: 'pass', x: -117, z: -41, faction: WEST, product: '守备', description: '界岭两段山脊之间唯一的豁口。关墙外种了三排荆棘，苍岭人说它比护城河便宜，也比护城河记仇。' },
  { id: 'millbrook', name: '磨溪村', type: 'village', x: -228, z: -18, faction: WEST, product: '谷物', description: '西海岸的渔村兼磨坊村。溪水推磨，海风晒鱼，羊群在两者之间的坡地上吃草。' },
  { id: 'highmoor', name: '高沼堡', type: 'fort', x: -196, z: 36, faction: WEST, product: '守备', description: '高沼公爵的石堡，四面都是长着石楠的荒丘。这里养出的马不高，但能驮着披甲的人跑一整天。' },
  { id: 'larkfield', name: '云雀庄园', type: 'manor', x: -166, z: 82, faction: WEST, product: '谷物', description: '西风海西岸的大庄园。剪羊毛的季节，整片坡地白得像落了雪，云雀就在羊背上方叫。' },
  { id: 'honeyvale', name: '蜜谷庄园', type: 'manor', x: -150, z: 136, faction: SOUTH, product: '谷物', description: '两国边境上的养蜂庄园。蜂箱沿着向阳的谷坡一排排码上去，苍岭和琥珀的税吏都说这道坡在自己那一边。' },
  { id: 'thornwick', name: '棘堡', type: 'fort', x: -112, z: 172, faction: SOUTH, product: '守备', description: '金棘公爵的本堡，扼着琥珀王国通往西边的大道。堡下的矿洞出铁，堡上的铁匠只给戴金棘纹章的人打甲。' },
  { id: 'lampabbey', name: '长明修院', type: 'abbey', x: -72, z: 200, faction: SOUTH, product: '织布', description: '金脊山南麓的修院，院里有一盏据说点了三百年的灯。修女们种药、养蜂，也替南方的贵族保管遗嘱。' },
  { id: 'amberhall', name: '琥珀城', type: 'capital', x: -18, z: 160, faction: SOUTH, product: '织布', description: '琥珀王国的王都。城墙用蜜色的砂岩砌成，傍晚的时候整座城像是从里面亮起来的。' },
  { id: 'oliveford', name: '橄榄渡', type: 'village', x: 24, z: 138, faction: SOUTH, product: '谷物', description: '琥珀海峡南岸的渡口村。老橄榄树比村里最老的人家还老，榨油的石磨一年里只歇两个月。' },
  { id: 'sunmarch', name: '朝阳堡', type: 'fort', x: 72, z: 170, faction: SOUTH, product: '守备', description: '王国最东边的海防堡垒。守军每天第一个看见日出，也第一个看见从东境海上来的船。' },
  { id: 'pinehold', name: '松岭镇', type: 'village', x: -196, z: -88, faction: WEST, product: '谷物', description: '云顶高原北坡下的伐木镇。松脂的气味顺风能飘到鹰巢城，镇上的人说话也像锯木头，一句是一句。' },
  { id: 'manefold', name: '霜鬃牧场', type: 'manor', x: -156, z: -8, faction: WEST, product: '谷物', description: '界岭西麓的王家牧场。高原马在这里过冬，开春时鬃毛上还挂着霜，牧场因此得名。' },
  { id: 'stonecrown', name: '石冠堡', type: 'fort', x: -200, z: 104, faction: WEST, product: '守备', description: '高沼南缘的一圈旧石垒，远看像一顶扣在坡顶的王冠。高沼公爵在这里盯着南边的海湾。' },
  { id: 'reedmere', name: '苇泊村', type: 'village', x: -98, z: 158, faction: SOUTH, product: '谷物', description: '银苇湖边的渔村。屋子都架在木桩上，家家门口拴着一条平底船，孩子先学会撑篙再学会走路。' },
  { id: 'twinmoon', name: '双月镇', type: 'village', x: -62, z: 153, faction: SOUTH, product: '织布', description: '双月湖南岸的集镇。满月的夜里湖上有两个月亮，镇上的染坊就照着那个颜色染布。' },
  { id: 'mistmere', name: '晓雾堡', type: 'fort', x: 46, z: 190, faction: SOUTH, product: '守备', description: '晓雾湖与金脊山之间的湖堡，三面是水。清晨起雾的时候，守军只能听桨声辨认来的是谁。' },
  // The harbours opened on the West Wind Sea, the Amber Strait, the far east coast and the pine coast.
  ...PORTS.slice(3)
];

export const ROADS = [
  ['ravenhold', 'ashford'], ['ravenhold', 'goldfield'], ['ravenhold', 'westgate'],
  ['ravenhold', 'saltport'], ['ravenhold', 'frostwatch'], ['ravenhold', 'reedmoor'],
  ['ashford', 'westgate'], ['ashford', 'reedmoor'], ['westgate', 'frostwatch'],
  ['saltport', 'frostwatch'], ['saltport', 'goldfield'], ['goldfield', 'dawnabbey'],
  ['goldfield', 'reedmoor'], ['frostwatch','northhaven'], ['dawnabbey','southbay'],
  ['westgate','westmead'], ['westgate','ironvale'], ['ironvale','cedarfall'], ['frostwatch','cedarfall'], ['cedarfall','icebay'],
  ['northhaven','icebay'], ['goldfield','vinehill'], ['dawnabbey','vinehill'], ['vinehill','saltpans'], ['reedmoor','saltpans'],
  // The road over the Marchwall, the king's roads of Cangling, the border road and the Amber highways.
  ['westmead','thornpass'], ['thornpass','eyrie'], ['eyrie','stonewell'], ['thornpass','stonewell'], ['eyrie','millbrook'], ['eyrie','highmoor'],
  ['millbrook','highmoor'], ['highmoor','larkfield'], ['larkfield','honeyvale'], ['honeyvale','thornwick'], ['thornwick','amberhall'],
  ['thornwick','lampabbey'], ['lampabbey','amberhall'], ['amberhall','oliveford'], ['amberhall','sunmarch'], ['oliveford','sunmarch'],
  ['eyrie','pinehold'], ['stonewell','pinehold'], ['thornpass','manefold'], ['manefold','highmoor'], ['larkfield','stonecrown'], ['highmoor','stonecrown'],
  ['honeyvale','reedmere'], ['reedmere','thornwick'], ['reedmere','twinmoon'], ['twinmoon','amberhall'], ['sunmarch','mistmere'], ['amberhall','mistmere'],
  ['whitesail','ashford'], ['whitesail','reedmoor'], ['staghaven','larkfield'], ['staghaven','manefold'], ['goldsail','oliveford'], ['goldsail','amberhall'],
  ['pearlhaven','sunmarch'], ['pinehaven','pinehold']
];

const byId = Object.fromEntries(SITES.map(site => [site.id, site]));
const navigation = createNavigation(SITES, ROADS);
const DAY_SECONDS = 23;
const SEASONS = ['春季', '夏季', '秋季', '冬季'];
const WEATHER = ['晴天', '阴天', '细雨', '晴天', '暴雨', '阴天', '雷电', '晴天', '细雨'];
const raiderTrail = [{x:24,z:10}, {x:17,z:23}, {x:5,z:15}, {x:-18,z:-20}, {x:-6,z:-14}, {x:10,z:7}];
const now = s => (s.day - 1) * DAY_SECONDS + s.time;
const borderRivals=(a,b)=>(a===CROWN&&b===NORTH)||(a===NORTH&&b===CROWN);
const hostile = (s,npc) => !!npc && (npc.job==='raider' || (npc.job==='marshal' && npc.faction!==s.player.faction && !s.relations[npc.faction] &&
  (npc.reclaim || atWar(s,npc.faction) || standing(s,npc.faction)<=-30 || borderRivals(s.player.faction,npc.faction))));
const planVisit = npc => navigation.plan(npc, npc.job === 'raider' ? raiderTrail[npc.trips % raiderTrail.length] : byId[npc.target], npc);

const arms = ['infantry','spear','archer','knight'];
const countRoster = roster => arms.reduce((sum,kind) => sum + roster[kind],0);
const validRoster = roster => !!roster && arms.every(kind => Number.isSafeInteger(roster[kind]) && roster[kind] >= 0);
const sortieLimit = () => 40;

function fitEnemyRoster(previous, count, raiders = false) {
  const result = validRoster(previous) ? {...previous} : {infantry:0,spear:0,archer:0,knight:0};
  const levy = raiders ? ['infantry','knight','archer','spear','knight','infantry','archer'] :
    ['spear','infantry','archer','knight','spear','infantry','archer','infantry'];
  let strength = countRoster(result);
  // Roster changes outside a battle (e.g. recruitment or a patrol clash) also affect the next muster.
  while (strength > count) {
    const biggest = arms.reduce((a,b) => result[a] >= result[b] ? a : b);
    result[biggest]--; strength--;
  }
  while (strength < count) {
    result[levy[strength % levy.length]]++; strength++;
  }
  return result;
}

function casualties(deployed, report, fallback = 0) {
  const lost = {};
  if (report?.byType) {
    for (const kind of arms) {
      const count = Math.floor(Number(report.byType[kind]?.fallen) || 0);
      lost[kind] = clamp(count,0,deployed[kind]);
    }
  } else {
    let remaining = clamp(Math.floor(Number(report?.fallen ?? fallback) || 0),0,countRoster(deployed));
    for (const kind of arms) {
      lost[kind] = Math.min(remaining,deployed[kind]);
      remaining -= lost[kind];
    }
  }
  return lost;
}

// The realm whose country a point lies in: the holder of the nearest settlement, if one is near enough to claim it.
export function territoryOf(s, position) {
  let best = null, gap = 34;
  for (const site of SITES) { const d = dist(site, position); if (d < gap) { gap = d; best = site; } }
  return best ? s.sites[best.id]?.faction ?? null : null;
}

function localSite(position) {
  return SITES.find(site => dist(site, position) <= (site.type === 'capital' ? 9 : 6.6))?.id ?? null;
}

function newGame() {
  const sites = {};
  for (const site of SITES) {
    const farm = site.product === '谷物';
    sites[site.id] = { faction: site.faction, stock: farm ? 72 : 38, cloth: farm ? 8 : 26,
      garrison:garrisonBase[site.type], ...initialDevelopment(site) };
  }
  const roster = [
    ['mara', '玛拉的骡队', 'caravan', 'trader', LEAGUE, 'ashford', 'ravenhold'],
    ['lyon', '里昂的布商队', 'caravan', 'trader', LEAGUE, 'saltport', 'goldfield'],
    ['owen', '奥文的巡骑', 'patrol', 'marshal', CROWN, 'ravenhold', 'westgate'],
    ['birgit', '北境征召军', 'patrol', 'marshal', NORTH, 'frostwatch', 'westgate'],
    ['ilda', '伊尔妲使团', 'envoy', 'courier', CHURCH, 'dawnabbey', 'goldfield'],
    ['bram', '庄园收粮队', 'caravan', 'steward', CROWN, 'reedmoor', 'goldfield'],
    ['redlance', '赤枪游骑', 'patrol', 'raider', '赤枪佣兵团', 'westgate', 'goldfield'],
    ['tideguard', '商盟护路军', 'patrol', 'marshal', LEAGUE, 'saltport', 'reedmoor'],
    ['abbeyguard', '晨钟守望军', 'patrol', 'marshal', CHURCH, 'dawnabbey', 'southbay'],
    ['sten', '斯滕的矿车队', 'caravan', 'trader', NORTH, 'ironvale', 'cedarfall'],
    ['pia', '皮娅的盐车队', 'caravan', 'trader', LEAGUE, 'saltpans', 'vinehill'],
    ['eyrieguard', '苍岭王家骑队', 'patrol', 'marshal', WEST, 'eyrie', 'thornpass'],
    ['amberguard', '琥珀巡边骑队', 'patrol', 'marshal', SOUTH, 'amberhall', 'thornwick'],
    ['wulf', '伍尔夫的羊毛车队', 'caravan', 'trader', WEST, 'larkfield', 'eyrie'],
    ['dalia', '达莉娅的油车队', 'caravan', 'trader', SOUTH, 'oliveford', 'amberhall']
  ];
  const npcs = roster.map(([id, name, kind, job, faction, home, target], i) => {
    const start = job === 'raider' ? {x:10,z:7} : roadPoint(byId[home], byId[target], .22 + (i % 3) * .16);
    const npc = { id, name, kind, job, faction, home, target, ...start,
      heading: 0, wait: 0, cargo: job === 'trader' ? 12 : 0, ware: i === 1 ? 'cloth' : 'stock',
      silver: 160, strength: {marshal:48,raider:14,trader:12,steward:10,courier:8}[job], trips: 0, greetedDay: 0,
      morale: job === 'raider' ? 73 : 82, readyAt:0, repathAt:0, chasing:false, hostile:job === 'raider',
      task: { trader: '运货', marshal: '巡防', courier: '递送公文', steward: '押运收成', raider:'巡掠荒野' }[job] };
    npc.route = planVisit(npc);
    return npc;
  });
  return {
    version: GAME_VERSION, battleSerial:0, encounter:null, encounterCooldown:0, day: 1, time: 0, speed: 1, season: '春季', weather: '晴天', stage: 0, won: false,
    player: { name: '埃德里克·瓦伦', house: CROWN, faction:null, x: -3.3, z: 1.9, heading: -.8, at: 'ravenhold',
      destination: null, waypoint:null, pursuit:null, repathAt:0, morale:88, route: [], silver: 160, food: 60, troops: 6, troopBands:startingTroops(6), renown: 12, cloth: 0 },
    sites, npcs, estate: false, contract: null, contractCount: 0, lastWork: {}, relations: {},
    logs: [{ id: 1, day: 1, kind: 'quest', text: '你携六名随从抵近鸦冠城南门，尚未向诸领任何一家宣誓。城中摄政官伊索尔德正寻可托付征粮敕令的骑手。' }],
    nextLog: 2
  };
}

function record(state, text, kind = 'world') {
  state.logs.unshift({ id: state.nextLog++, day: state.day, text, kind });
  if (state.logs.length > 60) state.logs.pop();
}

function unitPrice(siteId, market, ware) {
  if (ware === 'stock') return Math.max(2, Math.min(8, (byId[siteId].product === '谷物' ? 5 : 8) - Math.floor(market.stock / 20)));
  return Math.max(4, Math.min(15, (byId[siteId].product === '织布' ? 9 : 14) - Math.floor(market.cloth / 14)));
}

function dailyTurn(s) {
  s.day++;
  expireStories(s,record);
  s.season = SEASONS[Math.floor((s.day - 1) / 7) % 4];
  s.weather = WEATHER[Math.floor((s.day - 1) / 2) % WEATHER.length];
  const yieldFactor = { 春季: 1, 夏季: 1.3, 秋季: 1.7, 冬季: .5 }[s.season];
  const weatherFactor = s.weather === '暴雨' || s.weather === '雷电' ? .65 : 1;
  for (const site of SITES) {
    const market = s.sites[site.id];
    const grain = site.product === '谷物' ? 14 : 2;
    const granary=110+market.level*30;
    const households=Math.max(2,Math.ceil(market.population/450));
    market.stock = clamp(market.stock + Math.round(grain * yieldFactor * weatherFactor * market.productionFactor) - households,0,granary);
    market.cloth = Math.min(55+market.level*15, market.cloth + (site.product === '织布' ? 4+market.level : 1));
    const previous=market.level;
    dailyDevelopment(site,market);
    if (previous!==market.level) {
      const info=settlementInfo(site,market);
      record(s,site.name+(market.level>previous?'晋升为':'降级为')+info.title+'，繁荣度 '+market.prosperity+'。','world');
    }
    const capacity=garrisonCapacity(site,market);
    if(market.garrison<capacity)market.garrison=Math.min(capacity,market.garrison+2);
    if (market.guardRoster) {
      const ready = Math.min(sortieLimit(site.id), market.garrison, countRoster(market.guardRoster) + 1);
      market.guardRoster = fitEnemyRoster(market.guardRoster,ready);
    }
  }
  const upkeep = Math.max(1, Math.ceil(s.player.troops / 10 * upkeepFactor(s)));
  if (s.player.food < upkeep && s.player.troops > 6) {
    s.player.troops--;playerRoster(s);
    record(s, '军粮告罄，一名随从因缺粮离队。请尽快前往村庄、庄园或市集补给粮草。', 'army');
  }
  s.player.food = Math.max(0, s.player.food - upkeep);
  if (s.estate) {
    const rent = Math.max(2, Math.round(5 * yieldFactor * weatherFactor));
    s.player.food += rent;
    s.player.silver += 5;
    record(s, '金穗庄园送来本日田租：粮草 +' + rent + '、银币 +5。', 'trade');
  }
  if ((s.day - 1) % 7 === 0) {
    const seasonNote = { 春季: '春季伊始，各领地农产恢复常平。', 夏季: '夏季来临，日照丰沛，各领地谷物收成提高。', 秋季: '秋季将至，麦浪连绵，各领地迎来一年最丰盛的收成。', 冬季: '寒冬降临，农作减产，行军与补给须格外谨慎。' }[s.season];
    record(s, seasonNote);
  }
  nobilityDay(s, record);
  dynastyDay(s, record);
  schemesDay(s, record);
  warsDay(s, SITES, (site,owner)=>transferSettlement(s,byId[site],owner,Math.max(4,s.sites[site].garrison),false), record);
  demesneDay(s, SITES, record);
  housesDay(s, record);
  titlesDay(s, record);
  produceDay(s, record, SITES);
  gearDay(s, record);
  dawnHappening(s, record);
  dawnOutposts(s, record, byId);
  checkAmbitions(s, record);
}

const otherSite = (current, ids, score) => ids.filter(id => id !== current).sort((a, b) => score(b) - score(a))[0];
const allIds = SITES.map(site => site.id);

function tradeVisit(s, npc, here) {
  const local = s.sites[here];
  if (npc.cargo) {
    const amount = npc.cargo;
    npc.silver += amount * unitPrice(here, local, npc.ware);
    local[npc.ware] += amount;
    recordTrade(local,amount);
    const commodity = npc.ware === 'stock' ? '谷物' : '织布';
    record(s, npc.name + '向' + byId[here].name + '交付了 ' + amount + ' 份' + commodity + '。', 'trade');
    npc.cargo = 0;
  }
  // Merchants compare the actual local purchase price against offers elsewhere before departing.
  let best = null;
  for (const ware of ['stock', 'cloth']) {
    const buy = unitPrice(here, local, ware);
    const quantity = Math.min(15, Math.floor(local[ware] / 2), Math.floor(npc.silver / buy));
    if (quantity < 2) continue;
    for (const target of allIds) {
      if (target === here) continue;
      const margin = (unitPrice(target, s.sites[target], ware) - buy) * quantity - dist(byId[here], byId[target]) * .12;
      if (margin > 0 && (!best || margin > best.margin)) best = { ware, buy, quantity, target, margin };
    }
  }
  if (best) {
    npc.ware = best.ware;
    npc.cargo = best.quantity;
    npc.silver -= best.buy * best.quantity;
    local[best.ware] -= best.quantity;
    recordTrade(local,best.quantity);
    npc.task = npc.ware === 'stock' ? '运送谷物' : '运送织布';
    return best.target;
  }
  npc.task = '寻找货源';
  return otherSite(here, allIds, id => s.sites[id].stock + s.sites[id].cloth * .5 - dist(byId[here], byId[id]) * .35);
}

function fulfillVisit(s, npc) {
  const here = npc.target;
  npc.trips++;
  let next;
  if (npc.job === 'trader') next = tradeVisit(s, npc, here);
  if (npc.job === 'courier') {
    const sequence = ['goldfield', 'saltport', 'ravenhold', 'dawnabbey'];
    if(s.sites[here].garrison<garrisonCapacity(byId[here],s.sites[here]))s.sites[here].garrison++;
    record(s, npc.name + '在' + byId[here].name + '递交了领主的通行文书。', 'council');
    next = sequence[npc.trips % sequence.length];
  }
  if (npc.job === 'steward') {
    const crops = Math.min(8, s.sites[here].stock);
    if (here === 'goldfield') {
      s.sites[here].stock += npc.cargo;
      npc.cargo = 0;
      npc.task = '前往收粮';
      next = npc.trips % 4 === 1 ? 'ashford' : 'reedmoor';
    } else {
      npc.cargo = crops;
      s.sites[here].stock -= crops;
      npc.task = '押运收成';
      next = 'goldfield';
    }
  }
  if (npc.job === 'raider') {
    npc.strength = Math.min(19, npc.strength + 1);
    const waypoint = raiderTrail[npc.trips % raiderTrail.length];
    next = SITES.reduce((best,site) => dist(site,waypoint) < dist(best,waypoint) ? site : best).id;
    npc.task = '巡掠荒野';
  }
  if (npc.job === 'marshal') {
    const market = s.sites[here];
    const rivals=borderRivals(npc.faction,market.faction);
    const truce=(s.player.faction===CROWN&&s.relations[NORTH])||(s.player.faction===NORTH&&s.relations[CROWN]);
    const frontier = here==='ashford' || (here==='westgate' && s.stage<4) || here===npc.home;
    if (frontier && rivals && !market.counterclaim && !s.npcs.some(n=>n.reclaim&&n.target===here) && !truce && s.day-(market.lastOccupiedDay??-10)>=3) {
      if (navigation.status(npc,s.weather).power>=market.garrison) {
        const change=transferSettlement(s,byId[here],npc.faction,Math.max(9,Math.floor(npc.strength*.6)));
        record(s,npc.name+'攻占'+byId[here].name+'。'+change,'war');
      } else {
        market.garrison=Math.max(5,market.garrison-5);
        record(s,byId[here].name+'守军击退'+npc.name+'。','war');
      }
      npc.strength=Math.max(10,npc.strength-7);
    } else if (here!==npc.home && market.faction===npc.faction) {
      if(market.garrison<garrisonCapacity(byId[here],market))market.garrison+=Math.min(2,garrisonCapacity(byId[here],market)-market.garrison);
    }
    if (here===npc.home) {
      if (market.faction===npc.faction && npc.strength<60) npc.strength=Math.min(60,npc.strength+8);
      // Both armies maintain a second frontier at Ashford after their initial race for the pass.
      next = npc.faction===LEAGUE ? (npc.trips%4===0?'southbay':'reedmoor') : npc.faction===CHURCH ? (npc.trips%4===0?'southbay':'reedmoor') :
        !truce && s.day>=6 && (npc.trips%8===4 || s.stage>=4) ? 'ashford' :
        s.stage<4 ? 'westgate' : npc.faction===NORTH ? 'northhaven' : 'ashford';
      npc.task=(npc.faction===CHURCH || npc.faction===LEAGUE || s.sites[next].faction===npc.faction || truce?'巡防':'进军')+byId[next].name;
    } else {
      npc.task='返回驻地';next=npc.home;
    }
  }
  npc.target = next;
  npc.route = planVisit(npc);
  npc.wait = 3 + (npc.trips % 3) * 1.3;
}

export const CHAPTERS = [
  { title: '鸦冠之誓', description: '先王辞世后，鸦境诸领各自为政。你携六名随从来到鸦冠城南门，尚无主君——可先觐见摄政官伊索尔德领受敕令，赴金穗庄园送粮换取第一枚盟印；途中也可在城镇雇用独立佣兵，或积蓄威望择主宣誓。',
    steps: [['ravenhold', '在鸦冠城会见摄政官伊索尔德'], ['goldfield', '携 15 粮草交予金穗庄园的玛尔塔']] },
  { title: '西风关的誓旗', description: '灰杉家族据守西部山口，非执印者不得过关。携麦穗盟印赴西风关会见关防官奥斯温，商议重续旧关约——或以银币议和通行，或整备器械强攻夺关。',
    steps: [['westgate', '赴西风关与关防官奥斯温商议关约'], ['westgate', '攻取西风关或议和，取得关防盟印']] },
  { title: '霜堡寻冠', description: '麦穗与关防两枚盟印在手，已足以号召诸领。北上霜峭堡会见王印保管人鲁娜，召集诸侯入帐，在先王王冠另落他手之前将其收回。',
    steps: [['frostwatch', '赴霜峭堡会见鲁娜，召集诸侯'], ['frostwatch', '攻取霜峭堡或谈判赎还先王王冠']] },
  { title: '诸领加冕', description: '先王的王冠已重归掌中。携冠南返鸦冠城，赴鸦冠厅会见摄政官伊索尔德，在诸领代表见证下举行加冕典礼。',
    steps: [['ravenhold', '携王冠返鸦冠厅，举行加冕典礼']] }
];
const allSteps = CHAPTERS.flatMap(chapter => chapter.steps);

function currentQuest(s) {
  const index = s.stage < 6 ? Math.floor(s.stage / 2) : 3;
  const chapter = CHAPTERS[index];
  const steps = chapter.steps.map(([target, text], i) => ({ text, target, done: s.stage > index * 2 + i }));
  return { title: chapter.title, description: chapter.description, steps, target: allSteps[s.stage]?.[0] ?? 'ravenhold',
    chapter: index + 1, totalChapters: CHAPTERS.length, stage: s.stage, totalSteps: allSteps.length,
    progress: s.stage / allSteps.length, objective: allSteps[s.stage]?.[1] ?? '诸领已经加冕' };
}

function advance(s, message, rewards = {}) {
  s.stage++;
  for (const [key, amount] of Object.entries(rewards)) s.player[key] += amount;
  if(rewards.troops)playerRoster(s);
  s.won = s.stage === allSteps.length;
  return message;
}

function options(s, siteId) {
  const site = byId[siteId];
  if (!site) return [];
  const p = s.player, market = s.sites[siteId];
  const list = [];
  function add(id, group, label, detail, requirement, run) {
    const reason = p.at !== siteId ? '请先率队抵达' + site.name : requirement || '';
    list.push({ id, group, label, detail, disabled: !!reason, reason, run });
  }

  if (!s.won && allSteps[s.stage][0] === siteId) {
    const addQuest = (id, label, detail, reason, run) => add(id, '主线', label, detail, reason, run);
    switch (s.stage) {
      case 0:
        addQuest('audience', '觐见摄政官伊索尔德', '领受征粮敕令 · 威望 +3（达 15 威望即可宣誓效忠）', '', () =>
          advance(s, '伊索尔德递来蜡封敕令：请携 15 粮草送往金穗庄园交予玛尔塔。你的威望已增至宣誓门槛，此后可在各领“领地”择主效忠。', { renown: 3 }));
        break;
      case 1:
        addQuest('provision', '交付赈济粮草', '粮草 −15 · 得麦穗盟印、银币 +35、威望 +5', p.food < 15 && '尚缺 ' + (15 - p.food) + ' 粮草（需 15 粮草）', () =>
          advance(s, '粮秤校验无误，金穗谷仓重新启封。谷仓管事玛尔塔交出麦穗盟印，并由公账拨付 35 银币作军资（威望 +5）。', { food: -15, silver: 35, renown: 5 }));
        break;
      case 2:
        addQuest('council', '商议西风关旧约', '查验麦穗盟印，商定通行或动兵之策', '', () =>
          advance(s, '关防官奥斯温验过麦穗盟印，摊开旧关约。你可以付 65 银币议和取印，也可备齐冲车或云梯强攻夺关。'));
        break;
      case 4:
        addQuest('muster', '展示盟印、召集诸侯', '出示两枚盟印 · 4 名瓦伦重装骑士入队', '', () => {
          enlistTroops(s,'knight',4);
          return advance(s, '两枚盟印在霜峭堡下传阅，四名自鸦冠城驰援的重装骑士纳入麾下。诸侯与守臣正静候你的决断。');
        });
        break;
      case 3:
      case 5: {
        const siege = s.stage === 5;
        const tribute = siege ? 95 : 65;
        const engines = (p.siegeEngines?.ram || 0) + (p.siegeEngines?.ladder || 0);
        function resolve(costs, method) {
          return advance(s, method + '。' + (siege ? '守臣交还了先王的王冠，携冠返回鸦冠城即可举行加冕典礼。' : '关隘重开，你取得关防盟印。两枚盟印已齐，可北上霜峭堡召集诸侯。'),
            { ...costs, renown: siege ? 9 : 6 });
        }
        if (market.faction===p.faction) addQuest('ratify',siege?'依誓接收王冠':'依誓接收关防盟印',siege?'本方守臣呈交先王王冠 · 威望 +9':'本方守臣呈交关防盟印 · 威望 +6','',
          ()=>resolve({},'守臣依誓在印册上签押'));
        else if (!s.relations[market.faction]) addQuest('ride', siege?'亲率部队围攻霜峭堡':'亲率部队围攻西风关',
          '城中守军 '+market.garrison+' 人 · 破防须备冲车或云梯 · 至少 6 名随从'+(engines?'':'（当前未携攻城器械）'),
          p.troops < 6 && '至少需要 6 名随从（当前 '+p.troops+' 人）', () => '你带领亲卫驰入战场。');
        addQuest('pact', siege ? '谈判赎还王冠' : '议和换取通行盟印',
          '银币 −' + tribute + ' · 取得'+(siege?'先王王冠 · 威望 +9'+(market.faction!==p.faction?' · 与'+market.faction+'结盟':''):'关防盟印 · 威望 +6')+'，当地领主保留领地',
          p.silver < tribute && '尚缺 '+(tribute-p.silver)+' 银币（需 '+tribute+' 银币）', () => {
            if (siege && market.faction!==p.faction) makeAlliance(s,market.faction);
            return resolve({ silver: -tribute }, '双方签订条约，当地领主保留领地');
          });
        break;
      }
      case 6:
        addQuest('crown', '举行加冕典礼', '威望 +20 · 完成主线战役（加冕后可继续治理诸领）', '', () =>
          advance(s, '晨钟回荡在鸦冠城上空，埃德里克·瓦伦接过先王王冠，获封鸦境之王。诸领归于盟约，王国仍在你的治下继续前行。', { renown: 20 }));
        break;
    }
  }

  if (s.contract) {
    if (s.contract.target === siteId) add('deliver', '委托', '交付密封公文', '银币 +' + s.contract.reward + ' · 威望 +2 · ' + market.faction + '好感 +4', '', () => {
      const reward = s.contract.reward;
      p.silver += reward;
      p.renown += 2;
      s.contract = null;
      s.contractCount++;
      changeFavor(s,market.faction,4);
      return '收信人在蜡封上按下印记。获得 ' + reward + ' 银币、2 威望，'+market.faction+'好感 +4。';
    });
  } else {
    const neighbors = ROADS.filter(road => road.includes(siteId)).map(road => road.find(id => id !== siteId));
    const target = neighbors[(s.day + s.contractCount) % neighbors.length];
    const reward = Math.round(18 + dist(site, byId[target]) * .55);
    add('contract', '委托', '承接驿站委托', '送往' + byId[target].name + ' · 报酬 ' + reward + ' 银币、威望 +2、当地势力好感 +4', '', () => {
      s.contract = { title: '驿站送信', from: siteId, target, reward };
      return '你收下密封的公文。请前往' + byId[target].name + '当面交付。';
    });
  }

  for (const [ware, resource, name, units] of [['stock', 'food', '粮草', 10], ['cloth', 'cloth', '织布', 5]]) {
    // Quote each successive unit so a stock threshold cannot reward an immediate buyback.
    let buy = 0, saleValue = 0;
    for (let i = 0; i < units; i++) {
      buy += unitPrice(siteId, { ...market, [ware]: market[ware] - i }, ware);
      saleValue += unitPrice(siteId, { ...market, [ware]: market[ware] + i + 1 }, ware);
    }
    // The lord's standing bends the quote: a stranger pays over the odds and is offered less.
    buy = buyPrice(s, buy);
    const sell = sellPrice(s, saleValue), wary = ware === 'cloth' ? clothBar(s) : '';
    add('buy-' + ware, '市集', '购买' + name, units + ' ' + name + ' · ' + buy + ' 银币' + (tradeNote(s) && ' · ' + tradeNote(s)),
      wary || (market[ware] < units ? '本地库存不足' : p.silver < buy && '银币不足'), () => {
        p.silver -= buy;
        p[resource] += units;
        market[ware] -= units;
        recordTrade(market,units);
        return '用 ' + buy + ' 银币购入 ' + units + ' ' + name + '。';
      });
    add('sell-' + ware, '市集', '出售' + name, units + ' ' + name + ' · 收入 ' + sell + ' 银币' + (tradeNote(s) && ' · ' + tradeNote(s)),
      wary || (p[resource] < units && '需要 ' + units + ' ' + name), () => {
        p[resource] -= units;
        p.silver += sell;
        market[ware] += units;
        recordTrade(market,units);
        return '售出 ' + units + ' ' + name + '，收得 ' + sell + ' 银币。';
      });
  }
  // Local specialties are bought where they are made; whatever the pack train carries can be sold anywhere.
  if (!s.tutorial) {
    if (SHOPS[siteId]) add('outfitter', '市集', '逛' + SHOPS[siteId].name, '武器、衣甲、饰品与坐骑 · 修整行装 · 每七日换一批货', '', () => '你走进' + SHOPS[siteId].name + '。' + SHOPS[siteId].blurb);
    const goods = goodsMarket(s, site, SITES), note = tradeNote(s) && ' · ' + tradeNote(s);
    for (const o of goods.offers) add('buy-good-' + o.good, '市集', '购入' + o.name, o.units + ' 担 · ' + o.price + ' 银币 · 货栈存 ' + o.have + ' 担 · ' + GOODS[o.good].use + note, o.reason, () => {
      const done = buyGood(s, site, o.good, SITES);
      recordTrade(market, done.units);
      return done.message;
    });
    for (const o of goods.bids) add('sell-good-' + o.good, '市集', '出售' + o.name, o.units + ' 担 · 收入 ' + o.price + ' 银币 · ' + o.note + '（驮队尚有 ' + o.held + ' 担）' + note, '', () => {
      const done = sellGood(s, site, o.good, SITES);
      recordTrade(market, done.units);
      return done.message;
    });
  }
  const house = market.faction;
  const allies = house === p.faction || s.relations[house];
  if (!p.faction) {
    add('swear','领地','宣誓效忠'+house,'加入'+house+'，可在其领地征兵；日后攻占的土地亦归其所有。',
      p.renown<15?'需 15 威望（可先在鸦冠城领受敕令）':standing(s,house)<0?'当地领主要求好感达到 0':'',()=>{
        p.faction=house;
        const gift=fealtyGift(s,house,null);
        return '你向'+house+'宣誓效忠，获得在其领地征募正规兵的资格。'+(gift?' '+gift:'');
      });
    add('found','领地','自立'+FREE_BANNER,'建立独立势力，日后攻占的土地归你统治 · 需 18 威望、70 银币',
      p.renown<18?'需 18 威望（可通过主线或委托积累）':p.silver<70?'尚缺 '+(70-p.silver)+' 银币（需 70 银币）':'',()=>{
        p.silver-=70;p.faction=FREE_BANNER;
        const gift=fealtyGift(s,FREE_BANNER,null);
        return '你以自己的名义升起鸦旗。'+FREE_BANNER+'正式成立，第一块领地仍需亲自争取。'+(gift?' '+gift:'');
      });
  }
  const movers=resettlementSize(site,market);
  add('resettle','领地','安置流民','人口 +'+movers+' · '+house+'好感 +4 · 耗 15 银币、10 粮草（每地每日一次）',
    !allies?'须由本家或盟友治理':market.lastResettled===s.day?'今日已安置流民':!movers?'领地住户已满':
      p.silver<15||p.food<10?'需 15 银币与 10 粮草':'',()=>{changeFavor(s,house,4);return resettle(s,site);});
  if (!allies) add('conquer','军务',fortificationLevel(site,market)?'围攻城池':'攻占领地','守军 '+market.garrison+' 人 · '+(fortificationLevel(site,market)?'破防须备冲车或云梯':'将在聚落外与守军交战')+'。得胜后归属'+(p.faction||'新建的'+FREE_BANNER)+'，原主好感 −45 并可能发兵收复。',
    (p.troops<6 && '至少需要 6 名随从（当前 '+p.troops+' 人）') || (p.faction && !s.tutorial && !atWar(s,house) ? '须先向'+house+'宣战（领地页“宣战”或王朝页“战争”）' : ''));
  if (!allies && p.faction && !s.tutorial && !atWar(s,house)) add('declare','军务','向'+house+'宣战','开战须有正当理由：宣称、收复或征服。战争期间'+house+'的部队与你为敌，攻城与野战计入战争分数。',warBar(s,house),()=>null);
  const recruitCost = 36, extra = Math.max(0, Math.min(volunteers(s), market.garrison - 6));
  add('recruit', '军务', '招募当地随从', '新募 6 名一阶乡勇 · 耗 ' + recruitCost + ' 银币（从本方驻军调拨）' + (extra ? ' · 慕名另有 ' + extra + ' 人自愿相随' : ''),
    recruitmentReason(s,siteId) || (p.silver < recruitCost ? '尚缺 '+(recruitCost-p.silver)+' 银币（需 '+recruitCost+' 银币）' : market.garrison < 6 ? '当地可供招募的驻军不足 6 人' : musterBar(s,6)), () => {
      const join = 6 + (musterBar(s,6+extra) ? 0 : extra);
      p.silver -= recruitCost;
      enlistTroops(s,'levy',join);
      market.garrison -= join;
      return (join>6?join+' 名':'六名')+'乡勇响应号召，从'+house+'的驻军编入你的队伍。'+(join>6?'其中 '+(join-6)+' 人是冲着你的名声来的，没有要安家钱。':'');
    });
  if (site.type==='capital'||site.type==='port'||(site.type==='village'&&market.level>=2)) {
    const landless=p.faction===null||(p.faction===FREE_BANNER&&!Object.values(s.sites).some(m=>m.faction===FREE_BANNER));
    const hiringBar=p.faction!==house&&!landless?'已效忠势力的队伍须在本方市镇补员':standing(s,house)<=-25?'当地营地拒绝接待敌军':'';
    add('hire','军务','雇用独立佣兵','3 名二阶剑盾步兵 · 耗 39 银币（独立受雇，每镇每日一队）',
      hiringBar||(market.lastHired===s.day?'今日佣兵已被雇走':p.silver<39?'尚缺 '+(39-p.silver)+' 银币（需 39 银币）':musterBar(s,3)),()=>{
        market.lastHired=s.day;p.silver-=39;enlistTroops(s,'swordsman',3);
        return '三名游历至此的独立剑盾步兵接受雇佣，编入你的队伍。';
      });
  }
  siegeWorkshop(s,site,add);
  if (site.type === 'manor' && !s.estate) {
    add('estate', '领地', '修缮庄园谷仓', '耗 70 银币 · 提升庄园产粮，次日起每日收取 5 银币与粮租', p.silver < 70 && '尚缺 '+(70-p.silver)+' 银币（需 70 银币）', () => {
      p.silver -= 70;
      s.estate = true;
      market.productionFactor = Math.min(2,market.productionFactor+.5);
      return '谷仓管事玛尔塔将谷仓钥匙交给你。次日起，庄园田租将随收成按日发放。';
    });
  }
  add('work', '领地', site.product === '谷物' ? '协助农事' : '协助整备物资',
    '粮草 +5 · 银币 +11 · '+house+'好感 +2 · 本地存粮 +4（每地每日一次）', s.lastWork[siteId] === s.day && '今日劳作已完成', () => {
      s.lastWork[siteId] = s.day;
      market.stock += 4;
      p.food += 5;
      p.silver += 11;
      changeFavor(s,house,2);
      return '你与随从完成劳作，获 5 粮草、11 银币，'+house+'好感 +2。';
    });
  if (house!==p.faction) {
    add('envoy', '领地', '拜访并赠送礼物', house+'好感 +18 · 耗 30 银币（每地每日一次）',
      market.lastGift===s.day?'今日已向当地领主赠礼':p.silver<30?'尚缺 '+(30-p.silver)+' 银币（需 30 银币）':'', () => {
        p.silver-=30;market.lastGift=s.day;changeFavor(s,house,18);
        return house+'收下礼物，当前好感升至 '+standing(s,house)+'。';
      });
    if (!s.relations[house]) add('alliance','领地','与'+house+'缔结盟约','需 '+house+'好感达 '+allianceNeed(s)+'、威望 20 · 结盟后互不敌对，可安置流民并参与家族议政',
      atWar(s,house)?'正与'+house+'交战':standing(s,house)<allianceNeed(s)?'当前好感 '+standing(s,house)+'，需达 '+allianceNeed(s)+' 才可结盟':renownNeed(s,20,'，诸侯才肯与你对等立约'),()=>{
        makeAlliance(s,house);return '你与'+house+'正式缔结盟约。';
    });
  }
  for (const npc of s.npcs) {
    if (dist(npc, site) > 9 || hostile(s,npc)) continue;
    add('meet-' + npc.id, '交谈', '拜访' + npc.name, meetingTerms(npc),
      meetingRequirement(s, npc), () => meetParty(s, npc));
  }
  return list;
}

function meetingTerms(npc) {
  return { trader: '购买行粮 · 9 银币换取 5 粮草', marshal: '交换军情 · 威望 +1',
    steward: '分享收成 · 粮草 +2', courier: '交换消息 · 威望 +1' }[npc.job];
}

function meetingRequirement(s, npc) {
  if (npc.greetedDay === s.day) return '今日已经会面。';
  if (npc.job === 'trader' && s.player.silver < 9) return '购买行粮需要 9 银币。';
  return '';
}

function meetParty(s, npc) {
  npc.greetedDay = s.day;
  if (npc.job === 'trader') {
    s.player.silver -= 9;
    npc.silver += 9;
    s.player.food += 5;
    const local=s.player.at;
    if(local && localSite(npc)===local)recordTrade(s.sites[local],5);
    return npc.name + '收下 9 银币，为你的队伍备好了 5 粮草。';
  }
  if (npc.job === 'steward') {
    s.player.food += 2;
    return npc.name + '送来两袋行粮，随后沿驿道继续' + npc.task + '。';
  }
  s.player.renown++;
  return npc.name + '与你互通消息。对方正在' + npc.task + '，目的地是' + byId[npc.target].name + '。威望 +1。';
}

const positiveInt = value => Number.isSafeInteger(value) && value >= 0;
const pointIsValid = point => point && Number.isFinite(point.x) && Number.isFinite(point.z)
  && point.x >= -267 && point.x <= 101 && point.z >= -149 && point.z <= 229;
const siteExists = id => typeof id === 'string' && Object.hasOwn(byId, id);
const routeIsValid = route => Array.isArray(route) && route.length <= 800 && route.every(pointIsValid);
const moraleIsValid = value => Number.isFinite(value) && value >= 0 && value <= 100;
const timeIsValid = value => Number.isFinite(value) && value >= 0;

function restore(saved) {
  const baseline = newGame();
  if (saved === undefined || saved === null) return baseline;
  let s;
  try {
    s = typeof saved === 'string' ? JSON.parse(saved) : JSON.parse(JSON.stringify(saved));
  } catch {
    throw new Error('存档内容无法读取。');
  }
  const invalid = () => { throw new Error('存档数据无效。'); };
  if (s?.version !== GAME_VERSION) {
    if (typeof s?.version === 'string' || typeof s?.version === 'number') throw versionMismatch(s.version);
    invalid();
  }
  // Holdings added to the chart after a save was written start from their founding state.
  if (s.sites && typeof s.sites === 'object') for (const site of SITES.slice(10)) s.sites[site.id] ??= baseline.sites[site.id];
  if (s.sea === undefined && s.sites) {
    for (const port of PORTS.slice(1,3)) s.sites[port.id] ??= baseline.sites[port.id];
  }
  if (!positiveInt(s.battleSerial) || !positiveInt(s.stage) || s.stage > allSteps.length || s.won !== (s.stage === allSteps.length)
      || !positiveInt(s.day) || s.day < 1 || !Number.isFinite(s.time) || s.time < 0 || s.time >= DAY_SECONDS
      || ![0, 1, 2, 3].includes(s.speed) || !SEASONS.includes(s.season) || !WEATHER.includes(s.weather)) invalid();
  const p = s.player;
  if(p&&!Object.hasOwn(p,'faction'))p.faction=CROWN;
  if(p&&p.faction!==null&&!FACTIONS.includes(p.faction))invalid();
  if (!Array.isArray(s.npcs) || !pointIsValid(p) || ![p.food, p.silver, p.troops, p.renown, p.cloth].every(positiveInt)
      || !Number.isFinite(p.heading) || !routeIsValid(p.route) || (p.destination !== null && !siteExists(p.destination))
      || !moraleIsValid(p.morale) || !timeIsValid(p.repathAt) || !timeIsValid(s.encounterCooldown)
      || (p.waypoint !== null && !pointIsValid(p.waypoint)) || (p.pursuit !== null && !s.npcs?.some(n => n.id === p.pursuit))
      || [p.destination,p.waypoint,p.pursuit].filter(Boolean).length > 1
      || (!!p.route.length !== !!(p.destination || p.waypoint) && !p.pursuit)
      || (s.encounter !== null && (!s.npcs?.some(n => n.id === s.encounter?.npcId) || !['ambush','intercept','defense'].includes(s.encounter?.reason)))) invalid();
  p.at = s.sea?.aboard ? null : localSite(p);
  if (!s.sites || !SITES.every(site => {
    const m = s.sites[site.id];
    if (m && m.population===undefined && m.level===undefined && m.tradeHistory===undefined &&
        Number.isFinite(m.prosperity) && m.prosperity>=1 && m.prosperity<=2) {
      Object.assign(m,initialDevelopment(site,m.prosperity));
    }
    return m && FACTIONS.includes(m.faction) && ['lastOccupiedDay','lastGift','lastHired'].every(k=>m[k]===undefined||(positiveInt(m[k])&&m[k]<=s.day)) && [m.stock, m.cloth, m.garrison].every(positiveInt)
      && (!m.guardRoster || (validRoster(m.guardRoster) && countRoster(m.guardRoster) <= 40))
      && (!m.counterclaim || (FACTIONS.includes(m.counterclaim.faction) && m.counterclaim.occupier===m.faction && m.counterclaim.faction!==m.faction && positiveInt(m.counterclaim.day) && m.counterclaim.day<=s.day))
      && validDevelopment(m,s.day);
  })) invalid();
  if(s.favor!==undefined && (!s.favor || typeof s.favor!=='object' || Array.isArray(s.favor) || !Object.entries(s.favor).every(([house,n])=>FACTIONS.includes(house)&&Number.isInteger(n)&&Math.abs(n)<=100)))invalid();
  // Wagon trains raised after a save was written join the roads from their home yards.
  if (Array.isArray(s.npcs)) baseline.npcs.forEach((known,index) => { if (!s.npcs.some(n => n?.id === known.id)) s.npcs.splice(index,0,known); });
  if (s.npcs.length < baseline.npcs.length || s.npcs.length>baseline.npcs.length+SITES.length || new Set(s.npcs.map(n=>n?.id)).size!==s.npcs.length || !s.npcs.every((npc, index) => {
    const known = baseline.npcs[index];
    if(!pointIsValid(npc)||!siteExists(npc.target))return false;
    const identity=known ? !npc.reclaim && npc.id===known.id && npc.kind===known.kind && npc.job===known.job && npc.home===known.home && npc.name===known.name && npc.faction===known.faction :
      npc.reclaim===true && npc.id==='reclaim-'+npc.target && npc.name===byId[npc.target].name+'收复军' && npc.kind==='patrol' && npc.job==='marshal' && FACTIONS.includes(npc.faction) && FACTIONS.includes(npc.occupier) && siteExists(npc.home) && typeof npc.atWalls==='boolean';
    return identity
      && typeof npc.task === 'string' && Number.isFinite(npc.heading) && routeIsValid(npc.route)
      && (!npc.battleRoster || (validRoster(npc.battleRoster) && countRoster(npc.battleRoster) <= 40))
      && moraleIsValid(npc.morale) && timeIsValid(npc.readyAt) && timeIsValid(npc.repathAt) && typeof npc.chasing === 'boolean' && typeof npc.hostile === 'boolean'
      && Number.isFinite(npc.wait) && npc.wait >= 0 && [npc.trips, npc.cargo, npc.silver, npc.strength, npc.greetedDay].every(positiveInt)
      && ['stock', 'cloth'].includes(npc.ware);
  })) invalid();
  if(s.encounter?.reason==='defense' && !s.npcs.some(n=>n.id===s.encounter.npcId&&n.reclaim&&n.atWalls&&n.target===s.player.at))invalid();
  if (s.contract !== null && (!s.contract || !siteExists(s.contract.from) || !siteExists(s.contract.target)
    || !positiveInt(s.contract.reward))) invalid();
  if (typeof s.estate !== 'boolean' || !positiveInt(s.contractCount)
    || !s.lastWork || typeof s.lastWork !== 'object' || !s.relations || typeof s.relations !== 'object'
    || !positiveInt(s.nextLog) || !Array.isArray(s.logs) || s.logs.length > 60
    || !s.logs.every(log => log && typeof log.text === 'string' && typeof log.kind === 'string'
      && positiveInt(log.day) && positiveInt(log.id))) invalid();
  return s;
}

export function createGame(saved) {
  const state = restore(saved);
  restoreStories(state,FACTIONS);
  expireStories(state,record);
  restoreVoyage(state);
  restoreLore(state);restoreChains(state);restoreLandmarks(state);restoreHappenings(state);restoreOutposts(state,FACTIONS);restoreTalk(state);restoreFame(state);restoreHouses(state);restoreTitles(state);restoreProduce(state);restoreGear(state);restoreRealm(state);restoreAmbitions(state);if(!state.tutorial)refreshSuitors(state);
  if(!state.court||typeof state.court!=='object')state.court={spouse:null,lastCouncil:-1};
  const p = state.player;
  restoreSiegeTrain(p);
  if(p.troopBands!==undefined&&!validTroopBands(p.troopBands,p.roster,p.troops))throw new Error('兵种名册数据无效。');
  playerRoster(state);
  let pendingBattle = null;
  const sea = createMaritime(state,record,unitPrice,()=>!!pendingBattle);
  // The Eastern Waters chain in the journal advances on these sea actions. Its notice rides on the action's own message.
  const voyageHook=(name,step)=>{
    const run=sea[name];
    sea[name]=(...args)=>{
      const foe=state.sea.encounter,result=run(...args),id=result?.ok&&step(args,foe);
      const note=id?completeVoyage(state,id,record):'';
      return note?{...result,message:result.message+' '+note}:result;
    };
  };
  voyageHook('embark',()=>'claim');
  voyageHook('buyShip',([kind])=>(kind==='galley'||kind==='carrack')&&'escort');
  voyageHook('trade',()=>'barter');
  voyageHook('resolveBattle',([outcome],foe)=>outcome?.outcome==='victory'&&foe==='blackfin'&&'pirates');
  const npcById = id => state.npcs.find(n => n.id === id);
  const disputeHooks={sites:byId,record,transfer:transferSettlement,plan:(from,to,party)=>navigation.plan(from,to,party),
    move:(who,dt,weather)=>moveAlongRoute(navigation,who,dt,weather),walls:fortificationLevel};
  const marchStatus = (who = p) => {
    const party = typeof who === 'string' ? who === 'player' ? p : npcById(who) : who;
    if (party === p && state.sea.aboard) return sea.status();
    if(!party)return null;
    const status=navigation.status(party,state.weather);
    if(party===p){
      playerRoster(state);
      // A marshal on the family council drills the household troops.
      const kit=gearBonus(state),drill=(1+marshalBonus(state))*(1+kit.command/100)*(1+combatBonus(state))*(blessed(state)?1.04:1);status.combat*=drill;status.powerFactor*=drill;
      status.power=Math.round(troopStrength(p.troopBands,status.biome)*status.powerFactor)+kit.power;status.gearPower=kit.power;
      status.homeMen=homeMen(p.troopBands,status.biome);
    }
    else if(state.npcs.includes(party)&&['marshal','raider'].includes(party.job)){
      // A realm's own companies fight harder on the ground their country is made of.
      if(homeGround(party.faction,status.biome)){status.combat*=ENEMY_HOME;status.powerFactor*=ENEMY_HOME;status.power=Math.round(status.troops*status.powerFactor);status.homeGround=true;}
      const lead=leaderPower(state,party);status.power+=lead;status.gearPower=lead;
    }
    return status;
  };
  function stopPlayer() {
    p.destination = null; p.waypoint = null; p.pursuit = null; p.route = [];
  }
  function refreshLocation() {
    p.at = localSite(p);
    if (p.destination && p.at === p.destination) {
      record(state, '你的队伍抵达' + byId[p.at].name + '。', 'travel');
      stopPlayer();
    }
    if (p.waypoint && !p.route.length) stopPlayer();
  }
  function engageable(npc) {
    if (state.sea.aboard) return '舰队须在港口登岸后才能组织野战。';
    if (!npc || !hostile(state, npc)) return '这支队伍与你处于和平状态。';
    if ((!npc.atWalls && npc.readyAt > now(state)) || npc.strength < 6) return '对方正在整队，暂时无法交战。';
    if (p.troops < 3) return '至少需要 3 名随从才能组织野战。';
    return '';
  }
  function closeEnough(npc) {
    if(!npc)return false;
    if(npc.reclaim&&npc.atWalls&&state.encounter?.reason==='defense'&&state.encounter.npcId===npc.id)return p.at===npc.target&&!state.sea.aboard;
    return !p.at && !localSite(npc) && dist(npc,p) <= 7 && navigation.canWalk(p, npc);
  }
  function offer(npc, reason) {
    if (state.encounter || engageable(npc) || !closeEnough(npc)) return false;
    state.encounter = {npcId:npc.id,reason};
    if (p.pursuit === npc.id) stopPlayer();
    record(state,npc.name + (reason === 'ambush' ? '逼近你的队伍，正在野外列阵。' : '已被你的队伍截住。'),'war');
    return true;
  }
  function evade() {
    if (!state.encounter || pendingBattle) return {ok:false,message:'当前没有需要撤离的遭遇。'};
    const npc = npcById(state.encounter.npcId);
    if(state.encounter.reason==='defense'){
      const message=resolveCounterBattle(state,npc,false,disputeHooks).trim();
      state.encounter=null;record(state,message,'war');return {ok:true,message};
    }
    npc.readyAt = Math.max(npc.readyAt,now(state) + 16);
    npc.wait = Math.max(npc.wait,3);
    p.morale = Math.max(20,p.morale - 2);
    state.encounter = null; state.encounterCooldown = now(state) + 16;
    if (p.pursuit) stopPlayer();
    const message='队伍避开敌军，士气下降 2 点。';
    record(state,message,'war');
    return {ok:true,message};
  }
  function marchPlayer(dt) {
    if (p.pursuit) {
      const target = npcById(p.pursuit);
      if (engageable(target)) stopPlayer();
      else if (!offer(target,'intercept') && (now(state) >= p.repathAt || !p.route.length)) {
        p.route = navigation.plan(p,target,p);
        p.repathAt = now(state) + 1.3;
      }
    }
    if (p.route.length) {
      if (!moveAlongRoute(navigation,p,dt,state.weather)) {
        stopPlayer();
        record(state,'前方地形无法通行，队伍已停在安全位置，可以重新选择目的地。','travel');
      }
      refreshLocation();
    } else if (p.at) p.morale = Math.min(100,p.morale + dt * .46);
  }
  function marchNpc(npc,dt) {
    npc.hostile = hostile(state,npc);
    if(npc.reclaim){marchCounter(state,npc,dt,disputeHooks);return;}
    if (state.encounter?.npcId === npc.id) return;
    if (npc.wait > 0) {
      npc.wait = Math.max(0,npc.wait - dt);
      npc.morale = Math.min(100,npc.morale + dt * (localSite(npc) ? .78 : .22));
      return;
    }
    if (npc.strength < 6 && npc.job === 'raider' && npc.readyAt <= now(state)) npc.strength = 12;
    // Raiders patrol the open country and pursue an exposed party, then resume their own itinerary.
    // A hostile realm's army rides out after a lord crossing its own country, but is leashed to the lands it guards.
    const exposed = !state.sea.aboard && !p.at && !localSite(npc) && npc.readyAt <= now(state) && state.encounterCooldown <= now(state) && p.troops >= 3;
    const chase = exposed && (npc.job === 'raider' ? dist(npc,p) < 16 - scoutCover(state) :
      npc.job === 'marshal' && npc.hostile && !state.tutorial && dist(npc,p) < 13 - scoutCover(state) &&
      territoryOf(state,p) === npc.faction && dist(npc,byId[npc.home]) < 70);
    if (chase) {
      if (offer(npc,p.pursuit === npc.id ? 'intercept' : 'ambush')) return;
      if (!npc.chasing || now(state) >= npc.repathAt) {
        npc.route = navigation.plan(npc,p,npc);
        npc.repathAt = now(state) + 1.8;
      }
      npc.chasing = true; npc.task = '追击暴露的队伍';
    } else if (npc.chasing) {
      npc.chasing = false; npc.task = npc.job === 'raider' ? '巡掠荒野' : '返回驻地'; if (npc.job !== 'raider') npc.target = npc.home; npc.route = planVisit(npc);
    }
    moveAlongRoute(navigation,npc,dt,state.weather);
    if (!npc.route.length && !npc.chasing) fulfillVisit(state,npc);
  }
  function patrolClashes() {
    const raider = npcById('redlance');
    if (raider.readyAt > now(state) || localSite(raider) || raider.chasing || state.encounter?.npcId === raider.id || p.pursuit === raider.id) return;
    const rival = state.npcs.find(n => n.job === 'marshal' && !n.reclaim && n.readyAt <= now(state) && !localSite(n) && dist(n,raider) < 3.5 && navigation.canWalk(raider,n));
    if (!rival) return;
    const winner = marchStatus(rival).power >= marchStatus(raider).power ? rival : raider;
    const loser = winner === rival ? raider : rival;
    loser.strength = Math.max(2,loser.strength - 3); winner.strength = Math.max(2,winner.strength - 1);
    loser.morale = Math.max(20,loser.morale - 10); winner.morale = Math.min(100,winner.morale + 3);
    winner.readyAt = now(state) + 22; loser.readyAt = now(state) + 30;
    record(state,winner.name + '在' + marchStatus(loser).terrain + '击退' + loser.name + '，双方各自重整队列。','war');
  }
  function tick(seconds) {
    if (pendingBattle || sea.fighting || !Number.isFinite(seconds) || seconds <= 0 || !state.speed) return;
    // When the house of Valen has no one left to carry it, the campaign stops.
    if (state.realm?.ended && !state.tutorial) { state.speed = 0; return; }
    let remaining = Math.min(seconds,120) * state.speed;
    while (remaining > .00001) {
      const dt = Math.min(.5,remaining);
      if (!state.sea.aboard) { marchPlayer(dt); discoverLandmarks(state,record); }
      witnessFame(state,record);
      sea.tick(dt);
      for (const npc of state.npcs) marchNpc(npc,dt);
      if (state.encounter && (!closeEnough(npcById(state.encounter.npcId)) || !hostile(state,npcById(state.encounter.npcId)))) {
        state.encounter = null; state.encounterCooldown = now(state) + 12;
      }
      patrolClashes();
      state.time += dt;
      if (state.time >= DAY_SECONDS) { state.time -= DAY_SECONDS; dailyTurn(state); mobilizeCounters(state,disputeHooks); }
      remaining -= dt;
    }
  }
  function travel(id) {
    if (state.sea.aboard) return sea.sailTo(id);
    if (pendingBattle) return {ok:false,message:'请先结束当前战斗。'};
    if (!siteExists(id)) return {ok:false,message:'没有这个地点。'};
    if (p.at === id) {stopPlayer();return {ok:true,message:'队伍已在' + byId[id].name + '，可以就地交互。'};}
    const route = navigation.plan(p,byId[id],p);
    if (!route.length) return {ok:false,message:'找不到可通行的路线。'};
    stopPlayer(); p.route = route; p.destination = id;
    return {ok:true,message:'部队已规划最佳路线，正前往' + byId[id].name + '。'};
  }
  function travelTo(x,z) {
    if (state.sea.aboard) return sea.sailPoint(x,z);
    if (pendingBattle) return {ok:false,message:'请先结束当前战斗。'};
    const picked={x,z},target=navigation.groundTarget(picked);
    if (!target) return {ok:false,message:'此处无法驻足，请选择陆地或桥面。'};
    const route = navigation.plan(p,target,p);
    if (!route.length) return {ok:false,message:'找不到前往此地的陆路。'};
    stopPlayer(); p.route = route; p.waypoint = target;
    const snapped=target!==picked;
    return {ok:true,snapped,message:snapped?'目标已自动调整至附近河岸，部队正在前往。':'部队正朝选定地点行军。'};
  }
  function intercept(id) {
    const target = npcById(id), reason = engageable(target);
    if (reason || pendingBattle) return {ok:false,message:reason || '战斗正在进行。'};
    const route = navigation.plan(p,target,p);
    if (!route.length) return {ok:false,message:'当前无法抵达这支队伍。'};
    stopPlayer();p.route = route;p.pursuit = id;p.repathAt = now(state) + 1.3;
    offer(target,'intercept');
    return {ok:true,message:'斥候已锁定' + target.name + '，部队正沿途追截。'};
  }
  function move(dx,dz,seconds) {
    if (state.sea.aboard) return sea.move(dx,dz,seconds);
    const length = Math.hypot(dx,dz);
    if (pendingBattle || !Number.isFinite(length) || !Number.isFinite(seconds) || !length || seconds <= 0 || !state.speed) return false;
    let remaining = Math.min(seconds,.5) * state.speed, moved = false;
    stopPlayer();
    while (remaining > 1e-7) {
      const profile = marchStatus();
      if (!profile.speed) break;
      const dt = Math.min(remaining,.45 / profile.speed);
      const stride=profile.speed*dt/length,next=navigation.manualStep(p,dx*stride,dz*stride);
      if(!next)break;
      p.heading=Math.atan2(next.x-p.x,next.z-p.z);
      p.x = next.x; p.z = next.z;
      p.morale = clamp(p.morale + profile.moraleRate * dt,20,100);
      remaining -= dt; moved = true;
    }
    refreshLocation();
    return moved;
  }
  function fieldReadiness(id) {
    const npc = npcById(id), reason = engageable(npc);
    const ready = !reason && !pendingBattle, near = ready && closeEnough(npc);
    return {hostile:!!npc && hostile(state,npc), ready, canIntercept:ready, canFight:!!near,
      distance:npc ? dist(p,npc) : Infinity, cooldown:npc ? Math.max(0,Math.ceil(npc.readyAt - now(state))) : 0,
      reason:reason || (pendingBattle ? '战斗正在进行。' : near ? '双方已进入野战距离。' : '可在野外拦截，须离开聚落并接近敌军。')};
  }
  function prepareBattle(siteId, npc, conquest=false) {
    const defense=!!npc?.atWalls && state.encounter?.npcId===npc.id && state.encounter.reason==='defense';
    const site=byId[defense?npc.target:siteId],market=site&&state.sites[site.id],ally=marchStatus();
    const walls=site?fortificationLevel(site,market):0;
    // A withdrawn garrison sortie refills over time. The rest of a fortified garrison still contributes to defending the keep.
    const available=market?.guardRoster&&countRoster(market.guardRoster);
    const garrisonReady=market?Math.min(market.garrison,available||40):0;
    const enemyParty=npc||{...site,job:'marshal',strength:garrisonReady,morale:walls?84:76};
    const enemy=marchStatus(enemyParty);
    if(!npc&&market&&homeGround(market.faction,ally.biome)){enemy.combat*=ENEMY_HOME;enemy.powerFactor*=ENEMY_HOME;enemy.homeGround=true;}
    const allies=Math.min(40,p.troops),enemies=Math.min(40,enemyParty.strength);
    const allyRoster=playerRoster(state,allies),allyDeployment=deployTroops(state,allyRoster);
    const opposition=fitEnemyRoster(npc?npc.battleRoster:market.guardRoster,enemies,npc?.job==='raider');
    const factors=profile=>({speed:profile.speedFactor,combat:profile.combat,morale:profile.morale});
    const title=site?site.name+(defense?'守卫战':walls?'攻城战':'争夺战'):ally.biome+'遭遇战';
    const siege=walls?{defending:defense,fortification:walls,garrison:market.garrison,attackerStrength:defense?npc.strength:p.troops,
      engines:defense?{ram:1,ladder:npc.strength>=24?2:1}:{...p.siegeEngines}}:null;
    pendingBattle={token:'battle-'+(++state.battleSerial),siteId,scene:walls?'siege':site?'settlement':'field',
      conquest,siege,defense,allyFaction:p.faction,enemyFaction:npc?npc.faction:market.faction,allyName:p.faction?p.faction+'军':'自由小队',
      settlement:site?{...site,faction:market.faction,level:market.level}:null,title,enemyName:npc?npc.name:site.name+'守备军',
      enemyId:npc?.id??null,terrain:ally.biome,routeTerrain:ally.terrain,enemies,allies,troops:p.troops,
      allyRoster,allyDeployment,enemyRoster:opposition,playerFactors:walls&&!defense&&siegeBonus(state)?{...factors(ally),combat:factors(ally).combat*(1+siegeBonus(state))}:factors(ally),enemyFactors:factors(enemy),
      homeMen:homeMen(allyDeployment,ally.biome),enemyHome:!!enemy.homeGround,playerPower:Math.round(troopStrength(allyDeployment,ally.biome)*ally.powerFactor)+(ally.gearPower||0),enemyPower:Math.round(enemies*enemy.powerFactor)+(npc?leaderPower(state,npc):0),weather:state.weather,season:state.season,
      enemyJob:npc?.job||null,hero:state.tutorial?null:heroStats(state)};
    lockTroopPromotion(state,true);
    return {ok:true,message:'部队准备列阵。',battle:structuredClone(pendingBattle)};
  }
  function beginFieldBattle(id) {
    const readiness = fieldReadiness(id);
    if (!readiness.canFight) return {ok:false,message:readiness.reason};
    stopPlayer();
    return prepareBattle('field:' + id,npcById(id));
  }
  function lossByArm(result) {
    const report = result.report?.friendly;
    // Old rider-only callers report one loss count plus the campaign's fixed cost for that outcome.
    const legacyCost = {victory:1,defeat:4,retreat:1}[result.outcome] || 0;
    return spared(state,casualties(pendingBattle.allyRoster,report,legacyCost + (Number(result.fallen) || 0)));
  }
  function previewBattle(result) {
    const delta = {troops:0,silver:0,renown:0,food:0,morale:0};
    if (!pendingBattle || result?.token !== pendingBattle.token || !['victory','defeat','retreat'].includes(result.outcome)) return delta;
    const win = result.outcome === 'victory', field = !!pendingBattle.enemyId;
    const loss = Object.values(lossByArm(result)).reduce((sum,n) => sum+n,0);
    delta.troops = loss ? -loss : 0;
    // A lost field is talked about for as long as a won one; an orderly retreat is not.
    delta.renown = win ? (field ? 3 : pendingBattle.conquest ? 4 : state.stage === 5 ? 9 : 6) : result.outcome === 'defeat' ? -Math.min(2,p.renown) : 0;
    delta.silver = field && win ? Math.min(npcById(pendingBattle.enemyId).silver,18 + pendingBattle.enemies) : 0;
    delta.food = field && win ? 5 : 0;
    const shift = win ? 7 : result.outcome === 'retreat' ? -3 : -10;
    delta.morale = clamp(p.morale + shift,20,100) - p.morale;
    return delta;
  }
  function resolveBattle(siteId,result) {
    const battle = pendingBattle;
    if (!battle || battle.siteId !== siteId || result?.token !== battle.token)
      return {ok:false,message:'没有这场尚待结算的战斗。'};
    if (!['victory','defeat','retreat','cancelled'].includes(result.outcome))
      return {ok:false,message:'战斗结果无法识别。'};
    if (!battle.enemyId && (p.at !== siteId ||
        (!battle.conquest && (![3,5].includes(state.stage) || allSteps[state.stage][0]!==siteId))))
      return {ok:false,message:'当前战役位置与军令不符。'};
    if (!siegeBreachValid(battle,result))return {ok:false,message:'尚未攻破城门或登上城墙并控制内堡。'};
    lockTroopPromotion(state,false);
    if (result.outcome === 'cancelled') {
      pendingBattle = null;
      if (battle.enemyId && !battle.defense) {
        state.encounter = null; state.encounterCooldown = now(state) + 12;
      }
      const message = result.cancelReason === 'unavailable' ? '战场暂时无法载入，兵力和物资均已保留。' :
        '队伍已退出部署，尚未交战。兵力和物资均已保留。';
      return {ok:false,cancelled:true,message};
    }
    const delta = previewBattle(result), losses = lossByArm(result);
    const foeLosses = casualties(battle.enemyRoster,result.report?.enemy);
    const enemyLoss = countRoster(foeLosses);
    const survivors = Object.fromEntries(arms.map(type => [type,battle.enemyRoster[type] - foeLosses[type]]));
    const win = result.outcome === 'victory';
    const training=settleTroopBattle(state,battle.allyDeployment,losses,result,enemyLoss);
    for (const key of ['silver','renown','food','morale']) p[key] += delta[key];
    // However badly a field goes, the lord's own bodyguard brings him home.
    let guard = '';
    if (!state.tutorial && p.troops < 3) { enlistTroops(state,'levy',3-p.troops); guard = ' 三名亲卫护着领主杀出重围。'; }
    pendingBattle = null; state.encounter = null;
    let message;
    if (battle.enemyId) {
      const enemy = npcById(battle.enemyId);
      enemy.strength = Math.max(0,enemy.strength - enemyLoss);
      enemy.battleRoster = survivors;
      enemy.silver -= delta.silver;
      enemy.morale = clamp(enemy.morale + (win ? -13 : 4),20,100);
      enemy.readyAt = now(state) + (win ? 30 : 18);
      enemy.wait = win ? 6 : 3; enemy.chasing = false; enemy.route = planVisit(enemy);
      state.encounterCooldown = now(state) + 16;
      message = win ? '你击退了' + enemy.name + '，缴获 ' + delta.silver + ' 银币和 5 粮草。' :
        (result.outcome === 'retreat' ? '你的队伍撤出野战。' : '队伍失利，随从护送领主撤回营地。');
      message+=resolveCounterBattle(state,enemy,win,disputeHooks,battle.defense && result.outcome==='defeat' && result.report?.siege?.keepTaken===true);
    } else if (win) {
      const siege = state.stage === 5;
      const change=transferSettlement(state,byId[siteId],claimantFaction(state),Math.min(12,Math.floor((state.sites[siteId].garrison-enemyLoss)/3)),true,true);
      if(state.sites[siteId].faction===p.faction)grantSeat(state,siteId);
      message=battle.conquest ? change : advance(state,change+(siege ? '霜峭堡守军交还了先王的王冠。' : '骑队击退关前守军，取得关防盟印。'));
    } else {
      const market = state.sites[siteId];
      market.garrison = Math.max(0,market.garrison - enemyLoss);
      market.guardRoster = survivors;
      message = result.outcome === 'retreat' ? '你收拢队伍撤离战场。' : '你的部队退回营地，可以招募援军后再次出阵。';
    }
    if (win && battle.enemyId) noteAmbition(state,'fieldwin');
    // Field battles and failed assaults both tell in the war; a taken holding is scored when it changes hands.
    if (battle.enemyId || (!win && result.outcome !== 'retreat')) message += warEvent(state,battle.enemyFaction,win?'field-win':'field-loss',null,record);
    if (!state.tutorial && state.realm) state.realm.stress = Math.min(400, Math.max(0, state.realm.stress + (win ? 8 : 25)));
    if (!state.tutorial && result.outcome==='defeat') message += fallInBattle(state,record);
    else if (!state.tutorial && win && (result.heroDown || (battle.hero && rollFate('hurt',state.battleSerial,state.day)<.06))) message += ' '+wound(state,result.heroDown?'grave':'light');
    message += witnessBattle(state,battle,result,record);
    message += witnessChainBattle(state,battle,result,record);
    message += consumeSiegeEngines(p,battle,result);
    if(!state.tutorial){
      message += battleLoot(state,battle,win);
      message += battleWear(state,result.outcome);
      if(win&&!battle.enemyId&&!battle.conquest&&state.stage===6)message += ' '+grantGear(state,'oath',['oathblade'],null,'霜峭堡的守臣连同王冠一并交出了先王的佩剑。');
    }
    message += ' 本战折损 ' + (-delta.troops) + ' 兵。';
    message += guard;
    record(state,message,win && !battle.enemyId && !battle.conquest ? 'quest' : 'war');
    const goals=checkAmbitions(state,record);if(goals.length)message+=' '+goals.join(' ');
    return {ok:true,message,delta,training};
  }
  function act(id, siteId) {
    if (pendingBattle) return { ok: false, message: '战斗正在进行。' };
    const action = options(state, siteId).find(option => option.id === id);
    if (!action) return { ok: false, message: '当前无法进行这项行动。' };
    if (action.disabled) return { ok: false, message: action.reason };
    stopPlayer();
    if (id === 'ride' || id === 'conquer') return prepareBattle(siteId,null,id==='conquer');
    const message = action.run();
    const kind = { 主线: 'quest', 市集: 'trade', 军务: 'army', 委托: 'contract', 交谈: 'council', 领地: 'council' }[action.group];
    record(state, message, kind);
    nobilityDay(state, record);
    // Cloth carried by ship to another harbour completes the first sea trade of the journal chain.
    const shipped = id === 'sell-cloth' && ['northhaven','southbay'].includes(siteId) && state.sea.ships.length > 0 && state.sea.moored === siteId;
    const note = shipped ? completeVoyage(state, 'cargo', record) : '';
    const goals = checkAmbitions(state, record).join(' ');
    return { ok: true, message: [message, note, goals].filter(Boolean).join(' ') };
  }
  const game={
    state,sea,tick,travel,travelTo,move,act,intercept,beginFieldBattle,previewBattle,resolveBattle,evade,marchStatus,fieldReadiness,
    isHostile: id => !!npcById(id) && hostile(state,npcById(id)),
    interactNpc(id) {
      if (state.sea.aboard) return {ok:false,message:'请先在港口下船，再与陆上队伍会面。'};
      if (pendingBattle) return { ok: false, message: '请先结束当前战斗。' };
      const npc = state.npcs.find(party => party.id === id);
      if (!npc) return { ok: false, message: '队伍不存在。' };
      if (hostile(state,npc)) return {ok:false,message:'这支队伍与你敌对，可以在野外拦截。'};
      if (dist(npc, p) > 9) return { ok: false, message: '请先靠近这支队伍，双方相距 9 里以内即可会面。' };
      const reason = meetingRequirement(state, npc);
      if (reason) return { ok: false, message: reason };
      const message = meetParty(state, npc);
      record(state, message, 'council');
      return { ok: true, message };
    },
    actions: siteId => options(state, siteId).map(({ run, ...view }) => view),
    quest: () => currentQuest(state),
    fame: () => fameView(state),
    // Landmarks, road happenings and outposts are settled where the lord stands; each writes its own line in the chronicle.
    produce:{cargo:()=>cargoView(state)},
    titles:{view:()=>titlesView(state),legend:()=>dejureLegend(state),dejure:site=>dejure(state,site),standing:id=>standingIn(state,id),
      duchy:key=>pendingBattle?{ok:false,message:'请先结束当前战斗。'}:takeDuchy(state,key,record),kingdom:key=>pendingBattle?{ok:false,message:'请先结束当前战斗。'}:takeKingdom(state,key,record),
      forge:site=>pendingBattle?{ok:false,message:'请先结束当前战斗。'}:forgeClaim(state,site,record)},
    gear:(()=>{
      const run=(kind,fn)=>(...args)=>{
        if(pendingBattle)return {ok:false,message:'请先结束当前战斗。'};
        const result=fn(state,...args);
        if(result.ok){record(state,result.message,kind);if(result.units&&state.sites[args[0]])recordTrade(state.sites[args[0]],result.units);}
        return result;
      };
      return {view:()=>gearView(state),shop:id=>shopView(state,id),kit:id=>kitView(state,id),party:id=>{const npc=npcById(id);return npc?partyKit(state,npc):null;},
        equip:(u,slot)=>pendingBattle?{ok:false,message:'请先结束当前战斗。'}:equip(state,u,slot),unequip:slot=>pendingBattle?{ok:false,message:'请先结束当前战斗。'}:unequip(state,slot),
        buy:run('trade',buyGear),sell:run('trade',sellGear),mend:run('army',mendGear),discard:run('army',discardGear),gift:run('council',giftGear)};
    })(),
    // The lord's own life and reign (dynasty.js, schemes.js, wars.js, demesne.js). Each action is refused mid-battle.
    realm:(()=>{
      const guard=fn=>(...args)=>{
        if(pendingBattle||state.sea.fighting)return {ok:false,message:'请先结束当前战斗。'};
        if(state.realm?.ended)return {ok:false,message:'瓦伦家族已经断绝。'};
        const result=fn(...args);
        if(result?.ok){const goals=checkAmbitions(state,record);if(goals.length)return {...result,message:result.message+' '+goals.join(' ')};}
        return result;
      };
      const transfer=(site,owner)=>transferSettlement(state,byId[site],owner,Math.max(4,state.sites[site].garrison),false);
      const logged=r=>{if(r.ok)record(state,r.message,'council');return r;};
      return {
        focus:guard(key=>setFocus(state,key)),perk:guard(key=>logged(takePerk(state,key))),legacy:guard(key=>logged(takeLegacy(state,key))),
        activity:guard(key=>holdActivity(state,key,record)),educate:guard((id,focus)=>setEducation(state,id,focus)),
        marry:guard(id=>marrySuitor(state,id,record)),match:guard((child,id)=>matchChild(state,child,id,record)),
        scheme:guard((kind,id)=>startScheme(state,kind,id,record)),abandon:guard(()=>abandonScheme(state)),
        hook:guard((id,key)=>useHook(state,id,key,record)),expose:guard(id=>exposePlot(state,id,record)),
        declare:guard((faction,cb,target)=>{const r=declareWar(state,faction,cb,target,SITES,record);if(r.ok)noteAmbition(state,'war');return r;}),
        peace:guard((id,key)=>{const r=makePeace(state,id,key,transfer,record);if(r.ok&&key==='enforce')noteAmbition(state,'victory');return r;}),
        build:guard((site,key)=>build(state,site,key,record)),grant:guard((site,id)=>grantFief(state,site,id,record)),revoke:guard(site=>revokeFief(state,site,record))
      };
    })(),
    ambitions:{view:()=>ambitionView(state),check:()=>checkAmbitions(state,record),claim:id=>pendingBattle?{ok:false,message:'请先结束当前战斗。'}:claimAmbition(state,id,record)},
    houses:{back:(faction,side)=>pendingBattle?{ok:false,message:'请先结束当前战斗。'}:backFeud(state,faction,side,record)},
    landmarks:{view:id=>landmarkView(state,id),act:(id,key)=>pendingBattle?{ok:false,message:'请先结束当前战斗。'}:landmarkAct(state,id,key,record)},
    happenings:{view:()=>happeningView(state),act:key=>pendingBattle?{ok:false,message:'请先结束当前战斗。'}:happeningAct(state,key,record)},
    outposts:{view:id=>outpostView(state,id,marchStatus().power),
      act(id,key){
        if(pendingBattle||state.encounter)return {ok:false,message:'请先处理眼前的交锋。'};
        const result=outpostAct(state,id,key,record,marchStatus().power);
        if(result.ok&&key==='storm')stopPlayer();
        return result;
      }},
    save() {playerRoster(state);return JSON.stringify(state);}
  };
  game.nobility=createNobility(game,record);
  game.dialogue=createDialogue(game,byId,{record,meetingRequirement,occupied:()=>!!pendingBattle||sea.fighting});
  return game;
}
