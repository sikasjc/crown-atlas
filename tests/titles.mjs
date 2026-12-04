import assert from 'node:assert/strict';
import {createGame,SITES} from '../dist/simulation.js';
import {HOUSES,REALMS,SEATS,CHARACTERS,REALM_ORDER} from '../dist/nobles.js';
import {holderOf,rulerOf,heirOf,passAway,fiefsOf} from '../dist/nobility.js';
import {housesOf,branchesOf,houseFiefs,houseLands,headOf,houseBoard,HOUSE_REALMS} from '../dist/houses.js';
import {KINGDOMS,DUCHIES,DUCHY_OF,titleHolder,liegeOf,vassalsOf,rankOf,titlesOf,dejure,claimOn,duchyOffer,kingdomOffer,takeDuchy,takeKingdom,forgeClaim,
  titlesDay,titlesView,tributeOf,titleMen,restoreTitles,dejureLegend,CREATE_COST,USURP_COST,FORGE_COST,DUCHY_MEN,TRIBUTE,CLAIM_RELIEF} from '../dist/titles.js';
import {companyCap} from '../dist/renown.js';
import {transferSettlement} from '../dist/conquest.js';
import {standing} from '../dist/diplomacy.js';
import {titlesPage,ladderSection} from '../dist/titles-ui.js';
import {housePage,characterPage} from '../dist/nobility-ui.js';
import {biomeAt,extent} from '../dist/terrain-geography.js';

const WEST='苍岭王国',SOUTH='琥珀王国',NORTH='灰杉家族',LEAGUE='潮汐商盟',BANNER='鸦旗领';
const site=id=>SITES.find(x=>x.id===id);
const own=(s,id)=>{s.sites[id].faction=s.player.faction;};

// The chart reaches west and south: two more crowns on their own land, every county on dry ground and inside one duchy.
{
  assert.ok(extent.west<=-260&&extent.south>=230);
  assert.equal(SITES.length,39);
  assert.ok(REALM_ORDER.includes(WEST)&&REALM_ORDER.includes(SOUTH));
  for(const f of [WEST,SOUTH]){
    assert.equal(REALMS[f].tier,'王国');
    assert.equal(SITES.filter(x=>x.faction===f).length,11);
    assert.equal(SITES.find(x=>x.id===REALMS[f].capital).type,'capital');
  }
  for(const x of SITES){assert.notEqual(biomeAt(x.x,x.z),'海域',x.name);assert.ok(DUCHY_OF[x.id],x.name+' 应属于一个公爵领');}
  const counties=Object.values(DUCHIES).flatMap(d=>d.counties);
  assert.equal(counties.length,39);assert.equal(new Set(counties).size,39);
  for(const [key,k] of Object.entries(KINGDOMS))for(const d of k.duchies)assert.equal(DUCHIES[d].kingdom,key);
  assert.equal(Object.keys(KINGDOMS).length,3);assert.equal(Object.keys(DUCHIES).length,9);
}

// Each crown has a king, dukes and counts; the ladder of lieges runs count → duke → king.
{
  const s=createGame().state;
  assert.equal(titleHolder(s,'cangling'),'hadwin');assert.equal(titleHolder(s,'amber'),'casimir');assert.equal(titleHolder(s,'raven'),null,'鸦境王位空悬');
  assert.equal(titleHolder(s,'highmoor'),'aldric');assert.equal(titleHolder(s,'goldthorn'),'dragan');assert.equal(titleHolder(s,'frostsea'),null);
  assert.equal(titleHolder(s,'north'),rulerOf(s,NORTH));assert.equal(titleHolder(s,'tide'),rulerOf(s,LEAGUE));
  assert.equal(rankOf(s,'hadwin'),'king');assert.equal(rankOf(s,'aldric'),'duke');assert.equal(rankOf(s,'wynn'),'count');assert.equal(rankOf(s,'edith'),null);
  assert.equal(liegeOf(s,'wynn'),'aldric');assert.equal(liegeOf(s,'aldric'),'hadwin');assert.equal(liegeOf(s,'hadwin'),null);
  assert.equal(liegeOf(s,'ragna'),'hadwin','王室公爵领内的伯爵直属国王');
  assert.equal(liegeOf(s,'petra'),'dragan');assert.equal(liegeOf(s,'ysolt'),'casimir','蜜谷在法理上的公爵效忠别国，她直属琥珀国王');
  assert.deepEqual(vassalsOf(s,'aldric'),['wynn']);
  assert.ok(vassalsOf(s,'hadwin').includes('aldric')&&!vassalsOf(s,'hadwin').includes('wynn'));
  assert.deepEqual(titlesOf(s,'hadwin').map(t=>t.kind).slice(0,2),['kingdom','duchy']);
  assert.equal(heirOf(s,WEST),'leofric');assert.equal(heirOf(s,SOUTH),'tavian');
  // De jure and de facto disagree at Honeyvale, and nowhere else at the start.
  const law=dejure(s,'honeyvale');
  assert.ok(law.disputed&&law.rightful===WEST&&law.duke==='aldric');
  assert.deepEqual(SITES.filter(x=>dejure(s,x.id).disputed).map(x=>x.id),['honeyvale']);
  assert.equal(dejureLegend(s)[1].duchies[1].disputed,1);
}

// Houses hold land under more than one crown.
{
  const s=createGame().state;
  assert.deepEqual(branchesOf('highmoor').sort(),[SOUTH,WEST].sort());
  assert.ok(housesOf(WEST).includes('frostrock')&&housesOf(NORTH).includes('frostrock'),'霜岩家在北境与苍岭都有封地');
  assert.ok(housesOf(SOUTH).includes('silveranchor')&&housesOf(LEAGUE).includes('silveranchor'));
  assert.deepEqual(houseFiefs(s,'highmoor').sort(),['highmoor','larkfield','stonecrown']);
  assert.deepEqual(houseFiefs(s,'highmoor',SOUTH),['honeyvale']);
  assert.deepEqual(houseLands(s,'highmoor').sort(),['highmoor','honeyvale','larkfield','stonecrown']);
  assert.equal(headOf(s,'highmoor'),'aldric');assert.equal(headOf(s,'highmoor',SOUTH),'ysolt');
  assert.deepEqual(houseFiefs(s,'frostrock'),['westgate']);assert.deepEqual(houseFiefs(s,'frostrock',WEST),['stonewell']);
  for(const f of [WEST,SOUTH]){
    assert.ok(HOUSE_REALMS.includes(f));
    const board=houseBoard(s,f);
    assert.ok(board.houses.length>=4);assert.equal(board.houses[0].ruling,true);assert.ok(board.houses.some(h=>h.guest));
  }
  assert.match(housePage(s,'highmoor'),/各国分支/);assert.match(housePage(s,'highmoor'),/旁支/);
  assert.match(characterPage(s,'aldric'),/头衔与封臣 · 公爵/);assert.match(ladderSection(s,'wynn'),/奥尔德里克/);
  for(const c of Object.values(CHARACTERS))if(c.house)assert.ok(HOUSES[c.house],c.name);
}

// A county passes down its holder's own line before it escheats to the crown, and so does a duchy.
{
  const s=createGame().state;
  passAway(s,'aldric');
  assert.equal(holderOf(s,'highmoor'),'wynn','高沼堡由女儿继承');assert.equal(titleHolder(s,'highmoor'),'wynn');assert.equal(rankOf(s,'wynn'),'duke');
  passAway(s,'garrick');
  assert.equal(holderOf(s,'thornpass'),'hadwin','无嗣的伯爵领收归国王');
  passAway(s,'hadwin');
  assert.equal(rulerOf(s,WEST),'leofric');assert.equal(titleHolder(s,'cangling'),'leofric');assert.equal(titleHolder(s,'eyrie'),'leofric');
}

// The two younger crowns go to war over Honeyvale; the land can change hands and the charter then agrees with the banner.
{
  const s=createGame().state,log=[];
  let flipped=false;
  for(let i=0;i<1500;i++){
    s.day++;titlesDay(s,(_,text)=>log.push(text));
    if(s.sites.honeyvale.faction===WEST&&!flipped){
      flipped=true;
      assert.equal(holderOf(s,'honeyvale'),'aldric');assert.equal(dejure(s,'honeyvale').disputed,false);assert.equal(liegeOf(s,'aldric'),'hadwin');
    }
  }
  assert.ok(log.some(t=>t.startsWith('法理之战')&&t.includes('索要蜜谷庄园')));assert.ok(flipped,'一千五百天里苍岭至少得手一次');
  for(const x of SITES.slice(0,16))assert.equal(s.sites[x.id].faction,x.faction,'鸦境旧领不受波及');
  const again=createGame(JSON.parse(JSON.stringify(s))).state;
  assert.deepEqual(again.titles.truce,s.titles.truce);
}

// The lord climbs the ladder: counties first, then a ducal coronet, then the claims and the tribute it brings.
{
  const g=createGame(),s=g.state,p=s.player;
  p.faction=BANNER;p.silver=1000;p.renown=45;
  assert.equal(rankOf(s,'player'),null);
  assert.match(duchyOffer(s,'frostsea').reason,/实际控制/);
  assert.equal(takeDuchy(s,'frostsea').ok,false);
  own(s,'northhaven');own(s,'cedarfall');
  assert.equal(holderOf(s,'northhaven'),'player');
  const offer=duchyOffer(s,'frostsea');
  assert.equal(offer.kind,'create');assert.equal(offer.reason,'');assert.equal(offer.held,2);
  const cap=companyCap(s);
  assert.ok(takeDuchy(s,'frostsea').ok);
  assert.equal(p.silver,1000-CREATE_COST);assert.equal(titleHolder(s,'frostsea'),'player');assert.equal(companyCap(s),cap+DUCHY_MEN);assert.equal(titleMen(s),DUCHY_MEN);
  assert.equal(rankOf(s,'player'),'duke');assert.equal(duchyOffer(s,'frostsea').kind,'held');
  // Ice Bay is now a de jure claim: taking it angers the League less.
  assert.match(claimOn(s,'icebay'),/霜海公爵/);assert.equal(claimOn(s,'saltport'),'');
  const before=standing(s,LEAGUE);
  const text=transferSettlement(s,site('icebay'),BANNER,10,true,true);
  assert.match(text,/师出有名/);assert.equal(standing(s,LEAGUE),before-45+CLAIM_RELIEF);
  const plain=createGame();plain.state.player.faction=BANNER;
  transferSettlement(plain.state,site('icebay'),BANNER,10,true,true);
  assert.equal(standing(plain.state,LEAGUE),-45);
  // A forged claim costs silver, is used up by the conquest, and only one may be drawn a week.
  assert.ok(forgeClaim(s,'saltpans').ok);assert.match(claimOn(s,'saltpans'),/权利文书/);
  assert.match(forgeClaim(s,'reedmoor').message,/本周/);
  transferSettlement(s,site('saltpans'),BANNER,10,true,true);
  assert.ok(!s.titles.claims.saltpans);
  // Usurping a held duchy needs most of its counties and makes an enemy of the duke.
  assert.match(duchyOffer(s,'north').reason,/实际控制/);
  own(s,'frostwatch');own(s,'westgate');
  const usurp=duchyOffer(s,'north');
  assert.equal(usurp.kind,'usurp');assert.equal(usurp.cost,USURP_COST);assert.equal(usurp.reason,'');
  const duke=titleHolder(s,'north');
  assert.ok(takeDuchy(s,'north').ok);
  assert.equal(titleHolder(s,'north'),'player');assert.ok(s.nobility.bonds[duke]<=-30);
  assert.match(kingdomOffer(s,'raven').reason,/加冕礼/);assert.equal(takeKingdom(s,'raven').ok,false);
  assert.match(kingdomOffer(s,'cangling').reason,/公爵头衔/);
  // The page shows all of it.
  const html=titlesPage(g);
  for(const k of Object.values(KINGDOMS))assert.ok(html.includes(k.name));
  for(const d of Object.values(DUCHIES))assert.ok(html.includes(d.name));
  assert.match(html,/你的爵位 · 公爵/);assert.match(html,/你的头衔/);assert.match(html,/法理争议/);
  const v=titlesView(s);
  assert.equal(v.me.titles.filter(t=>t.kind==='duchy').length,2);assert.equal(v.kingdoms.length,3);
  // Titles survive a save.
  const again=createGame(JSON.parse(g.save())).state;
  assert.equal(titleHolder(again,'frostsea'),'player');assert.equal(titleHolder(again,'north'),'player');assert.equal(companyCap(again),companyCap(s));
  restoreTitles(Object.assign(again,{titles:{duchy:{bogus:{id:'player'},north:{id:'nobody'}},claims:{nowhere:true}}}));
  assert.deepEqual(again.titles.duchy,{});assert.deepEqual(again.titles.claims,{});
}

// A duke inside another's realm draws tribute from the counts of his duchy.
{
  const g=createGame(),s=g.state,p=s.player;
  p.faction=WEST;p.silver=500;p.renown=60;
  // The ducal title changes hands on parchment; the old duke keeps his castle and now kneels to the new one.
  s.titles.duchy.highmoor={id:'player'};
  assert.equal(liegeOf(s,'player'),'hadwin');
  assert.equal(liegeOf(s,'wynn'),'player','同一王国里的伯爵改奉新公爵为封君');
  const due=tributeOf(s);
  assert.deepEqual(due.rows.map(r=>r.id).sort(),['aldric','wynn']);assert.equal(due.total,TRIBUTE*3);assert.equal(liegeOf(s,'aldric'),'player');
  const silver=p.silver,log=[];
  for(let i=0;i<7;i++){s.day++;titlesDay(s,(_,text)=>log.push(text));}
  assert.equal(p.silver,silver+TRIBUTE*3);assert.ok(log.some(t=>t.startsWith('封臣贡赋')));
  assert.match(duchyOffer(s,'eyrie').reason,/封君|实际控制/);
}
console.log('三顶王冠与九个公爵领的法理、封臣阶梯、跨国家族、伯爵领继承、法理战争、创建与篡夺头衔、宣称与贡赋均已通过。');
