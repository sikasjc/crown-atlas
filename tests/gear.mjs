import assert from 'node:assert/strict';
import {createGame,SITES} from '../dist/simulation.js';
import {ITEMS,RARITY,SLOTS,SLOT_KIND,BAG_LIMIT,wearMax,restoreGear,gearBonus,emptyGear,addItem,fitness,CAPS} from '../dist/gear-data.js';
import {SHOPS,kitOf,gradeOf,kitView,battleWear,battleLoot,gearDay,listPrice,resalePrice,heroStats,spared,TREASURE_RENOWN} from '../dist/gear.js';
import {CHARACTERS} from '../dist/nobles.js';
import {opinionOf,alive} from '../dist/nobility.js';
import {cargoCap} from '../dist/produce.js';
import {newLesson} from '../dist/academy.js';
import {createSkirmish} from '../dist/battle-rules.js';

const ok=r=>{assert.ok(r.ok,r.message);return r;};
const at=(g,id)=>{const s=g.state,x=SITES.find(v=>v.id===id);Object.assign(s.player,{at:id,x:x.x,z:x.z,destination:null,waypoint:null,pursuit:null,route:[]});s.encounter=null;};
const give=(g,id,wear)=>addItem(g.state.player.gear,id,wear);

// The catalogue: five grades, every slot served in every grade below heirloom, dearer as it gets rarer.
assert.equal(RARITY.length,5);
for(const [id,item] of Object.entries(ITEMS)){
  assert.ok(item.name&&item.text&&item.price>0&&Object.keys(item.stats).length,id);
  assert.ok(item.rarity>=0&&item.rarity<5&&Object.values(SLOT_KIND).includes(item.kind),id);
  assert.equal(!!item.feed,item.kind==='mount',id+' 只有坐骑吃草料');
  assert.equal(wearMax(id)>0,item.kind!=='trinket',id+' 饰品不磨损');
}
for(const kind of new Set(Object.values(SLOT_KIND)))for(let r=0;r<5;r++){
  const tier=Object.values(ITEMS).filter(i=>i.kind===kind&&i.rarity===r);
  assert.ok(tier.length,kind+' 缺 '+RARITY[r].name);
  if(r)assert.ok(Math.min(...tier.map(i=>i.price))>Math.max(...Object.values(ITEMS).filter(i=>i.kind===kind&&i.rarity===r-1).map(i=>i.price)),kind+' '+RARITY[r].name+' 应比低一档贵');
}
assert.ok(RARITY.every((r,i)=>!i||r.wear>RARITY[i-1].wear));

// A new rider sets out with an old sword, a studded coat and a plain horse.
{
  const g=createGame(),s=g.state,v=g.gear.view();
  assert.deepEqual(v.slots.filter(r=>r.entry).map(r=>r.entry.id),['rustsword','paddedcoat','rouncey']);
  assert.deepEqual([v.total.power,v.total.ward,v.total.speed,v.feed],[1,3,4,1]);
  // The horse quickens the march and the sword counts in the company's strength.
  const bare=createGame();bare.state.player.gear=emptyGear();
  assert.ok(g.marchStatus().speed>bare.marchStatus().speed);
  assert.equal(g.marchStatus().power,bare.marchStatus().power+1);
  // Saves round-trip, and a campaign from before the armoury is issued the same kit.
  assert.deepEqual(createGame(g.save()).state.player.gear,s.player.gear);
  const old=JSON.parse(g.save());delete old.player.gear;
  assert.deepEqual(createGame(old).gear.view().slots.filter(r=>r.entry).map(r=>r.entry.id),['rustsword','paddedcoat','rouncey']);
  const junk=JSON.parse(g.save());junk.player.gear={items:[{u:1,id:'rustsword',d:999},{u:1,id:'mail'},{u:2,id:'nothing'},{u:3,id:'silverring',d:5}],worn:{weapon:3,trinket1:3,helm:1},next:1};
  const fixed=createGame(junk).state.player.gear;
  assert.deepEqual(fixed.items,[{u:1,id:'rustsword',d:40},{u:3,id:'silverring'}]);assert.deepEqual(fixed.worn,{trinket1:3});assert.equal(fixed.next,4);
}

// Every settlement keeps a dealer; shelves hold for a week, sell each piece once, and change with the week.
{
  const g=createGame(),s=g.state;s.player.silver=5000;
  assert.deepEqual(Object.keys(SHOPS).sort(),SITES.map(x=>x.id).sort());
  for(const site of SITES){
    const shop=g.gear.shop(site.id);
    assert.ok(shop.offers.length>=3,site.name);
    assert.ok(shop.offers.every(o=>SHOPS[site.id].kinds.includes(o.kind)&&(o.rarity<=SHOPS[site.id].top||o.treasure)&&!o.heir),site.name);
    assert.ok(g.actions(site.id).some(a=>a.id==='outfitter'&&a.group==='市集'));
  }
  assert.ok(g.gear.shop('ironvale').offers.every(o=>['weapon','offhand','helm','armor'].includes(o.kind)));
  assert.ok(g.gear.shop('westmead').offers.filter(o=>o.kind==='mount').length>=3);
  assert.equal(g.gear.buy('ironvale','nothing').ok,false);
  const far=g.gear.shop('ironvale').offers[0];assert.match(far.reason,/抵达/);assert.equal(g.gear.buy('ironvale',far.id).ok,false);
  at(g,'ironvale');
  const before=g.gear.shop('ironvale').offers.map(o=>o.id),pick=g.gear.shop('ironvale').offers.find(o=>o.kind==='helm');
  const silver=s.player.silver;ok(g.gear.buy('ironvale',pick.id));
  assert.equal(s.player.silver,silver-pick.price);
  assert.equal(g.gear.view().slots.find(r=>r.slot==='helm').entry.id,pick.id,'空位当场换上');
  assert.ok(!g.gear.shop('ironvale').offers.some(o=>o.id===pick.id));
  assert.deepEqual(createGame(g.save()).gear.shop('ironvale').offers.map(o=>o.id),before.filter(id=>id!==pick.id));
  // The forge town undersells the capital on arms, the horse fair on mounts.
  assert.ok(listPrice(s,'ironvale','mail')<listPrice(s,'ravenhold','mail'));
  assert.ok(listPrice(s,'westmead','destrier')<listPrice(s,'frostwatch','destrier'));
  // A second weapon goes to the pack; equipping swaps; a worn piece cannot be sold or dropped.
  const blade=g.gear.shop('ironvale').offers.find(o=>o.kind==='weapon');ok(g.gear.buy('ironvale',blade.id));
  const bagged=g.gear.view().bag.find(i=>i.id===blade.id);assert.ok(bagged&&!bagged.slot);
  ok(g.gear.equip(bagged.u));
  assert.equal(g.gear.view().slots[0].entry.id,blade.id);assert.ok(g.gear.view().bag.some(i=>i.id==='rustsword'));
  assert.equal(g.gear.sell('ironvale',bagged.u).ok,false);assert.equal(g.gear.discard(bagged.u).ok,false);
  const spare=g.gear.view().bag.find(i=>i.id==='rustsword'),purse=s.player.silver;
  assert.ok(spare.resale<listPrice(s,'ironvale','rustsword'),'回收价低于买价');
  ok(g.gear.sell('ironvale',spare.u));assert.equal(s.player.silver,purse+spare.resale);
  ok(g.gear.unequip('weapon'));assert.equal(g.gear.unequip('weapon').ok,false);
  // A week on, the sold pieces are back and the shelves have turned over.
  for(let i=0;i<7;i++){s.day++;gearDay(s,()=>{});}
  assert.deepEqual(s.player.gear.sold,{});
  // The three treasures wait for a name.
  const jewel=g.gear.shop('westmead').offers.find(o=>o.id==='nightraven');assert.ok(jewel&&jewel.rarity===4);
  at(g,'westmead');s.player.renown=TREASURE_RENOWN-1;assert.match(g.gear.shop('westmead').offers.find(o=>o.id==='nightraven').reason,/威望/);
  s.player.renown=TREASURE_RENOWN;assert.equal(g.gear.shop('westmead').offers.find(o=>o.id==='nightraven').reason,'');
  // The pack has a limit.
  while(g.gear.view().bag.length<BAG_LIMIT)give(g,'luckycoin');
  assert.match(g.gear.shop('westmead').offers[0].reason,/行囊已满/);
}

// What is worn changes the sums other ledgers read, up to each cap.
{
  const g=createGame(),s=g.state,gear=s.player.gear;
  const wear=(id,slot)=>{const e=give(g,id);ok(g.gear.equip(e.u,slot));return e;};
  const cap0=cargoCap(s),regard0=opinionOf(s,'isolde').value,quote0=listPrice(s,'ravenhold','mail');
  wear('packmule');wear('brocade');wear('scales','trinket1');wear('signet','trinket2');
  assert.equal(cargoCap(s),cap0+6);
  assert.equal(gearBonus(s).haggle,9);assert.ok(listPrice(s,'ravenhold','mail')<quote0);
  assert.equal(opinionOf(s,'isolde').value,regard0+8);assert.ok(opinionOf(s,'isolde').lines.some(l=>l[0].includes('仪容')));
  wear('seapearl','trinket1');wear('tidecompass','trinket2');
  assert.equal(gearBonus(s).haggle,CAPS.haggle);
  wear('starsteel');wear('standard');
  const drilled=g.marchStatus(),plainGame=createGame();plainGame.state.player.gear=emptyGear();
  assert.ok(drilled.combat>plainGame.marchStatus().combat*1.06);
  // The lord himself is harder to kill and hits harder in the press.
  wear('plate');wear('towershield');
  const hero=heroStats(s);assert.ok(hero.hp>25&&hero.strike>1.2);
  const fight=createSkirmish({hero,allyRoster:{infantry:4,spear:0,archer:0,knight:0},enemyRoster:{infantry:4,spear:0,archer:0,knight:0}});
  assert.equal(fight.hero.maxHp,hero.hp);
  // Good plate brings men home: a fifth of the fallen, never more than fell.
  assert.ok(gearBonus(s).ward>=20);
  const kept=spared(s,{infantry:6,spear:3,archer:1,knight:0}),lost=Object.values(kept).reduce((a,n)=>a+n,0);
  assert.ok(lost<10&&lost>=7&&Object.values(kept).every(n=>n>=0));
  assert.deepEqual(spared(s,{infantry:0,spear:0,archer:0,knight:0}),{infantry:0,spear:0,archer:0,knight:0});
  assert.ok(gear.items.length);
}

// Arms wear with every fight, worse in a rout; below three parts in ten they give half, at nothing none.
{
  const g=createGame(),s=g.state,gear=s.player.gear,sword=gear.items.find(e=>e.id==='rustsword'),horse=gear.items.find(e=>e.id==='rouncey');
  battleWear(s,'victory');assert.equal(sword.d,35);assert.equal(horse.d,91);
  battleWear(s,'defeat');assert.equal(sword.d,25);
  assert.equal(battleWear(s,'cancelled'),'');
  sword.d=13;const note=battleWear(s,'victory');
  assert.match(note,/旧骑剑已经破损/);assert.equal(fitness(sword),.5);assert.equal(gearBonus(s).power,0);
  sword.d=3;assert.match(battleWear(s,'victory'),/彻底损坏/);assert.equal(sword.d,0);assert.equal(fitness(sword),0);
  // The smith mends it for a price that follows the damage, cheaper at the forge town.
  s.player.at=null;assert.equal(g.gear.mend('ravenhold',sword.u).ok,false,'不在聚落不能修');
  at(g,'ravenhold');const dear=g.gear.view().slots[0].entry.mend;
  at(g,'ironvale');const cheap=g.gear.view().slots[0].entry.mend;assert.ok(cheap<dear&&cheap>0);
  s.player.silver=0;assert.match(g.gear.mend('ironvale',sword.u).message,/尚缺/);
  s.player.silver=200;const all=g.gear.view().mendAll;ok(g.gear.mend('ironvale','all'));
  assert.equal(s.player.silver,200-all);assert.equal(sword.d,40);assert.equal(horse.d,100);assert.equal(gearBonus(s).power,1);
  assert.equal(g.gear.mend('ironvale','all').ok,false);
  // A fought battle through the campaign wears the kit too.
  const before=sword.d;s.player.troops=12;
  const raider=s.npcs.find(n=>n.id==='redlance');Object.assign(s.player,{at:null,x:0,z:30});Object.assign(raider,{x:1,z:30,readyAt:0,strength:14,wait:0});
  const begun=g.beginFieldBattle('redlance');
  if(begun.ok){
    assert.ok(begun.battle.hero.hp>=25&&begun.battle.enemyJob==='raider');
    ok(g.resolveBattle(begun.battle.siteId,{token:begun.battle.token,outcome:'victory',fallen:0}));
    assert.equal(sword.d,before-5);
  }
}

// Mounts eat. A fed horse rests in town and thins slowly on the road; an unfed one fails fast.
{
  const g=createGame(),s=g.state,gear=s.player.gear,horse=gear.items.find(e=>e.id==='rouncey'),log=[];
  const mule=give(g,'packmule');give(g,'destrier');
  assert.equal(g.gear.view().feed,4,'备用坐骑也要吃');
  horse.d=60;mule.d=60;s.player.food=50;s.day++;gearDay(s,(_,t)=>log.push(t));
  assert.equal(s.player.food,46);assert.equal(horse.d,68,'在聚落过夜恢复');
  s.player.at=null;s.day++;gearDay(s,(_,t)=>log.push(t));
  assert.equal(horse.d,67,'骑着行军略减');assert.equal(mule.d,70,'牵着的坐骑缓慢恢复');
  s.player.food=2;s.day++;gearDay(s,(_,t)=>log.push(t));
  assert.equal(s.player.food,2,'草料不够时不扣粮');assert.equal(horse.d,52);assert.ok(log.some(t=>t.includes('草料不足')));
  horse.d=20;s.day++;gearDay(s,(_,t)=>log.push(t));
  assert.equal(horse.d,5);assert.equal(fitness(horse),.5);
  s.day++;gearDay(s,(_,t)=>log.push(t));assert.equal(horse.d,0);assert.ok(log.some(t=>t.includes('累垮')));
  assert.equal(gearBonus(s).speed,0);
  // The daily turn of the campaign feeds them after the men.
  const fresh=createGame(),food=fresh.state.player.food;fresh.tick(24);
  assert.equal(fresh.state.day,2);assert.equal(fresh.state.player.food,food-1-1);
  // Trinkets that hearten lift morale each dawn.
  const e=give(g,'reliquary');ok(g.gear.equip(e.u));s.player.morale=50;s.player.food=40;s.day++;gearDay(s,()=>{});assert.equal(s.player.morale,53);
}

// Every peer is turned out by station; rulers and a few others carry heirlooms.
{
  const g=createGame(),s=g.state;
  for(const id of Object.keys(CHARACTERS)){
    if(!alive(s,id)){assert.equal(kitOf(s,id),null);continue;}
    const kit=kitOf(s,id),grade=gradeOf(s,id);
    assert.ok(grade>=1&&grade<=5,id);
    for(const [slot] of SLOTS)if(kit[slot]){assert.ok(ITEMS[kit[slot]],id+' '+kit[slot]);assert.equal(ITEMS[kit[slot]].kind,SLOT_KIND[slot],id+' '+slot);}
  }
  const worth=id=>kitView(s,id).worth;
  assert.equal(gradeOf(s,'sigurd'),5);assert.equal(kitOf(s,'sigurd').weapon,'frostfang');assert.equal(kitView(s,'sigurd').gradeName,'君主');
  assert.equal(gradeOf(s,'torstein'),4);assert.equal(gradeOf(s,'roderick'),3);assert.equal(gradeOf(s,'gareth'),2);assert.equal(gradeOf(s,'sela'),1);
  assert.ok(worth('sigurd')>worth('torstein')&&worth('torstein')>worth('roderick')&&worth('roderick')>worth('gareth')&&worth('gareth')>worth('sela'));
  assert.equal(kitOf(s,'mathilda').helm,'highmitre');assert.equal(kitOf(s,'runa').trinket1,'kingseal');assert.equal(kitOf(s,'agnes').armor,'greyhabit');
  assert.equal(kitView(s,'roland').gradeName,'未成年');assert.equal(kitOf(s,'roland').weapon,null);
  const owners={};
  for(const id of Object.keys(CHARACTERS))for(const item of Object.values(kitOf(s,id)||{}))if(item&&ITEMS[item].rarity===4)(owners[item]??=[]).push(id);
  assert.ok(Object.keys(owners).length>=8&&Object.values(owners).every(list=>list.length===1),'传世之物各有其主');
  // Party leaders: a peer's own kit, or the trade's.
  assert.equal(g.gear.party('birgit').leader,'birgit');assert.equal(g.gear.party('mara').leader,null);
  assert.ok(g.gear.party('mara').rows.some(r=>r.item?.id==='packmule'));
  assert.ok(g.gear.kit('player')!==undefined);
  // A gift from the pack is worn if it betters what they had, and is remembered.
  at(g,'ravenhold');s.player.renown=60;
  const ring=give(g,'silverring'),blade=give(g,'starsteel'),torn=give(g,'mail',5);
  const regard=opinionOf(s,'cedric').value;
  assert.equal(g.gear.gift(torn.u,'cedric').ok,false,'破损之物不可相赠');
  assert.equal(g.gear.gift(blade.u,'roland').ok,false);
  ok(g.gear.gift(blade.u,'cedric'));
  assert.equal(opinionOf(s,'cedric').value,regard+8+21);assert.equal(kitOf(s,'cedric').weapon,'starsteel');
  assert.ok(!s.player.gear.items.includes(blade));assert.deepEqual(kitView(s,'cedric').given,['starsteel']);
  ok(g.gear.gift(ring.u,'cedric'));assert.ok(Object.values(kitOf(s,'cedric')).includes('silverring'));
  assert.deepEqual(createGame(g.save()).state.player.gear.given,s.player.gear.given);
}

// Grants: a token on swearing, the late king's sword with the crown, the regalia at the coronation.
{
  const g=createGame(),s=g.state;s.player.renown=20;at(g,'ravenhold');
  const sworn=ok(g.act('swear','ravenhold'));assert.match(sworn.message,/鸢盾/);
  assert.equal(g.gear.view().slots.find(r=>r.slot==='offhand').entry.id,'kiteshield');
  s.stage=6;s.day++;gearDay(s,()=>{});assert.ok(s.player.gear.items.some(e=>e.id==='oathblade'));
  s.day++;gearDay(s,()=>{});assert.equal(s.player.gear.items.filter(e=>e.id==='oathblade').length,1);
  assert.equal(kitOf(s,'runa').trinket1,'kingseal');
  s.won=true;s.day++;gearDay(s,()=>{});
  assert.ok(['kingseal','erminemantle'].every(id=>s.player.gear.items.some(e=>e.id===id)));
  assert.notEqual(kitOf(s,'runa').trinket1,'kingseal');assert.notEqual(kitOf(s,'rosamund').armor,'erminemantle');
}

// Loot: about one field victory in two, never in a lesson, never past a full pack.
{
  const g=createGame(),s=g.state;let found=0;
  for(let i=0;i<60;i++){const n=s.player.gear.items.length;battleLoot(s,{token:'battle-'+i,enemyId:'redlance',enemyJob:'raider'},true);if(s.player.gear.items.length>n)found++;if(g.gear.view().bag.length>=BAG_LIMIT)s.player.gear.items.splice(3);}
  assert.ok(found>18&&found<42,'拾得 '+found+' 次');
  assert.equal(battleLoot(s,{token:'x',enemyId:'redlance',enemyJob:'raider'},false),'');
  assert.equal(battleLoot(s,{token:'x',enemyId:null},true),'');
  while(g.gear.view().bag.length<BAG_LIMIT)give(g,'luckycoin');
  let full='';for(let i=100;i<140&&!full;i++)full=battleLoot(s,{token:'battle-'+i,enemyId:'redlance',enemyJob:'raider'},true);
  assert.match(full,/行囊已满/);
}

// Lessons are fought in the instructor's kit: no gear, no dealers, the old numbers.
{
  const lesson=newLesson('field'),s=lesson.state??lesson;
  const state=s.state||s;
  assert.deepEqual(state.player.gear.items,[]);
  const g=createGame(JSON.stringify(state));
  assert.deepEqual(g.state.player.gear.items,[]);assert.equal(g.gear.view().feed,0);
  assert.ok(!SITES.some(site=>g.actions(site.id).some(a=>a.id==='outfitter')));
}
console.log('gear: ok');
