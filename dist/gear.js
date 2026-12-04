// 行装的规矩 —— buying, wearing out, feeding, mending, looting and giving away what gear-data.js lists,
// and the kit each peer of the Marches is turned out in according to station.
import {ITEMS,RARITY,SLOTS,SLOT_KIND,KIND_NAMES,STATS,BAG_LIMIT,wearMax,addItem,restoreGear,fitness,sumGear,wornEntries,feedOf,itemIds} from './gear-data.js';
import {buyPrice,sellPrice,rankIndex,audienceBar} from './renown.js';
import {CHARACTERS} from './nobles.js';
import {person,alive,adult,realmOf,officeOf,presence,peerParty,honor} from './nobility.js';

const G=s=>s.player.gear||restoreGear(s);
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const ARMS=['weapon','offhand','helm','armor'],ALL=['weapon','offhand','helm','armor','trinket','mount'];
// What each settlement's dealers keep. cut bends the price of a kind made or bred on the spot.
export const SHOPS={
  ravenhold:{name:'王都武具行',kinds:ALL,top:3,size:9,treasure:'ravenmail',blurb:'三层楼的铺面，楼上只接待叫得出名字的客人。'},
  ashford:{name:'白桦村杂货铺',kinds:ALL,top:1,size:4,blurb:'农具旁边挂着两把剑，掌柜说是替过路骑士代卖的。'},
  goldfield:{name:'金穗庄园马棚',kinds:['mount','armor','trinket'],top:1,size:4,cut:{mount:.92},blurb:'庄园的马夫兼卖鞍具和旧衣。'},
  westgate:{name:'西风关铁匠铺',arms:true,kinds:ARMS,top:2,size:6,cut:{offhand:.9,helm:.9},blurb:'关城的石料好，淬火的水也冷。'},
  saltport:{name:'潮汐港珍货行',kinds:['trinket','armor','offhand','weapon'],top:3,size:7,treasure:'seapearl',cut:{trinket:.92},blurb:'海那边来的东西先在这里上岸。'},
  frostwatch:{name:'霜峭堡军械库',arms:true,kinds:[...ARMS,'mount'],top:3,size:7,cut:{weapon:.92,armor:.92},blurb:'边堡的军械官肯把多余的甲卖给信得过的人。'},
  reedmoor:{name:'芦泽村货郎担',kinds:['weapon','armor','trinket','mount'],top:1,size:3,blurb:'一副担子，一头是针线，一头是渔叉和护符。'},
  dawnabbey:{name:'晨钟修院圣物室',kinds:['trinket','armor'],top:3,size:5,cut:{trinket:.95},blurb:'修士不说“卖”，只说“请走”，价钱叫做“奉献”。'},
  northhaven:{name:'北灯港船具行',kinds:['trinket','armor','weapon','helm'],top:2,size:5,blurb:'缆绳和鲸油后面，摆着水手们抵账的东西。'},
  southbay:{name:'南湾港货栈',kinds:['trinket','armor','offhand'],top:2,size:5,blurb:'酒桶之间有一张柜台，专收船主们戴腻了的首饰。'},
  ironvale:{name:'铁炉镇锻炉',arms:true,kinds:ARMS,top:3,size:7,cut:{weapon:.82,offhand:.85,helm:.85,armor:.82},mend:.7,blurb:'矿就在镇子后面。这里的铁不用付运费。'},
  cedarfall:{name:'雪松集猎户铺',kinds:['weapon','armor','helm','mount'],top:1,size:4,blurb:'墙上钉满了兽皮，角落里拴着两匹矮马。'},
  icebay:{name:'冰湾站栈房',kinds:['trinket','armor','mount'],top:1,size:3,blurb:'捕鲸人换季时留下的零碎。'},
  westmead:{name:'西牧马市',kinds:['mount','trinket'],top:3,size:5,treasure:'nightraven',cut:{mount:.85},tend:.6,blurb:'每个集日，西牧原的牧人把马赶到这里的木栏里。'},
  vinehill:{name:'圣藤酒庄门房',kinds:['trinket','armor','mount'],top:2,size:4,blurb:'朝圣者用随身的东西换酒，修士再把它们换成修窖的钱。'},
  saltpans:{name:'白盐村小铺',kinds:['weapon','armor','trinket','mount'],top:1,size:3,blurb:'盐工们凑钱开的铺子，什么都卖一点。'},
  eyrie:{name:'鹰巢城御用甲坊',kinds:ALL,top:3,size:8,cut:{helm:.92},blurb:'塔脚下的一排石屋，替王室骑队打甲，也接外客的活。'},
  stonewell:{name:'石泉镇石匠铺',arms:true,kinds:ARMS,top:2,size:5,cut:{offhand:.9},blurb:'凿石头的人顺手也打盾，盾心嵌一块泉边的青石。'},
  thornpass:{name:'荆棘关军需处',arms:true,kinds:[...ARMS,'mount'],top:2,size:6,cut:{armor:.92},blurb:'关上换下来的甲和扣下来的货，都在这里折价。'},
  millbrook:{name:'磨溪村毡坊',kinds:['armor','trinket','mount'],top:1,size:3,blurb:'捶毡的水轮旁边，挂着几件厚实的毡袍。'},
  highmoor:{name:'高沼马场',kinds:['mount','trinket','armor'],top:3,size:6,cut:{mount:.86},tend:.65,blurb:'吃石楠长大的高沼马，腿短、心大、不怕雾。'},
  larkfield:{name:'云雀庄园集棚',kinds:['armor','weapon','trinket','mount'],top:1,size:4,blurb:'剪毛季的集市，牧人用毛换铁器。'},
  honeyvale:{name:'蜜谷庄园蜡坊',kinds:['trinket','armor','mount'],top:2,size:4,cut:{trinket:.94},blurb:'蜂蜡封的护符，据说能让佩戴的人说话好听些。'},
  thornwick:{name:'棘堡矿铁铺',arms:true,kinds:ARMS,top:3,size:7,cut:{weapon:.85,armor:.86,helm:.88,offhand:.88},mend:.75,blurb:'金棘家起家的铁。公爵的亲兵用什么，这里就卖什么。'},
  lampabbey:{name:'长明修院灯具房',kinds:['trinket','armor'],top:3,size:4,cut:{trinket:.95},blurb:'修女们把供过灯的小物件请给远行的人。'},
  amberhall:{name:'琥珀城匠人巷',kinds:ALL,top:3,size:9,cut:{trinket:.88},blurb:'整条巷子都在琢珀，巷尾才是卖刀剑的。'},
  oliveford:{name:'橄榄渡船货摊',kinds:['trinket','armor','offhand','weapon'],top:2,size:5,blurb:'海峡两岸的东西在这里换手，银锚家抽一成。'},
  sunmarch:{name:'朝阳堡军械棚',arms:true,kinds:[...ARMS,'mount'],top:2,size:5,cut:{weapon:.93},blurb:'东墙下的棚子，守军把缴来的海盗兵器摆出来卖。'},
  pinehold:{name:'松岭镇猎具铺',kinds:['weapon','armor','helm','trinket'],top:2,size:4,blurb:'伐木斧、猎弓和几顶皮盔，都带着松脂味。'},
  manefold:{name:'霜鬃牧场马栏',kinds:['mount','trinket'],top:3,size:5,cut:{mount:.88},tend:.65,blurb:'王家牧场每年挑剩下的马，在别处仍是头一等。'},
  stonecrown:{name:'石冠堡军械房',arms:true,kinds:ARMS,top:2,size:5,cut:{offhand:.92},blurb:'石垒里的一间矮房，长戟靠墙排了一整面。'},
  reedmere:{name:'苇泊村船头摊',kinds:['weapon','armor','trinket'],top:1,size:3,blurb:'一条平底船就是铺面，鱼叉旁边摆着琥珀珠串。'},
  twinmoon:{name:'双月镇染坊铺',kinds:['armor','trinket','offhand','mount'],top:2,size:5,cut:{armor:.94},blurb:'月白色的罩袍是这里的招牌，湖区的贵人都来订。'},
  mistmere:{name:'晓雾堡水门库',arms:true,kinds:[...ARMS,'trinket'],top:2,size:5,blurb:'湖堡的库房，投矛按捆卖。'},
  whitesail:{name:'白帆港渔具铺',kinds:['trinket','armor','weapon'],top:2,size:5,blurb:'渔网后面挂着几件旧皮甲，是过冬时渔民拿来抵账的。'},
  staghaven:{name:'鹿湾港羊毛栈',kinds:['armor','helm','trinket','mount'],top:2,size:5,cut:{armor:.94},blurb:'厚呢斗篷堆到房梁。高原人说，海风比山风还冷。'},
  goldsail:{name:'金帆港海关货栈',kinds:['trinket','armor','offhand','weapon'],top:3,size:7,cut:{trinket:.92},blurb:'按帆收来的抵税货，什么都有一点，价钱港务官说了算。'},
  pearlhaven:{name:'朝珠港采珠棚',kinds:['trinket','offhand'],top:2,size:4,cut:{trinket:.9},blurb:'贝壳串、珠母扣和几面渔家圆盾，摆在晒网的竹架上。'},
  pinehaven:{name:'松涛港斧具棚',kinds:['weapon','helm','armor'],top:2,size:4,blurb:'伐木斧磨得能刮胡子，放排工说上阵也用得上。'}
};
// Three pieces no dealer in the Marches made are sold only to a name that carries.
export const TREASURE_RENOWN=55;

// —— A small seeded shuffle, so a dealer's shelves are the same each time the door is opened in one week ——
function seeded(text){
  let h=2166136261;
  for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}
  return ()=>{h+=0x6D2B79F5;let t=h;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};
}
const WEIGHT=[6,4,2.2,1,0];
function shelf(s,siteId){
  const shop=SHOPS[siteId],g=G(s);
  if(!shop)return [];
  const pool=itemIds.filter(id=>{const it=ITEMS[id];return shop.kinds.includes(it.kind)&&it.rarity<=shop.top&&!it.heir&&!it.treasure&&(!shop.arms||it.kind==='mount'||it.stats.ward||it.stats.power||it.stats.command);});
  const roll=seeded(siteId+'|'+g.week),picked=[];
  // Every dealer keeps at least one piece of each kind on the sign before the rest is left to chance.
  for(const kind of shop.kinds){
    const options=pool.filter(id=>ITEMS[id].kind===kind&&!picked.includes(id));
    if(options.length&&picked.length<shop.size)picked.push(draw(options,roll));
  }
  while(picked.length<shop.size){
    const options=pool.filter(id=>!picked.includes(id));
    if(!options.length)break;
    picked.push(draw(options,roll));
  }
  if(shop.treasure)picked.push(shop.treasure);
  const gone=g.sold[siteId]||[];
  return picked.filter(id=>!gone.includes(id)).sort((a,b)=>ALL.indexOf(ITEMS[a].kind)-ALL.indexOf(ITEMS[b].kind)||ITEMS[a].rarity-ITEMS[b].rarity);
}
function draw(options,roll){
  const total=options.reduce((sum,id)=>sum+WEIGHT[ITEMS[id].rarity],0);
  let at=roll()*total;
  for(const id of options){at-=WEIGHT[ITEMS[id].rarity];if(at<=0)return id;}
  return options[options.length-1];
}
const cutOf=(siteId,kind)=>SHOPS[siteId]?.cut?.[kind]??1;
export const listPrice=(s,siteId,id)=>buyPrice(s,ITEMS[id].price*cutOf(siteId,ITEMS[id].kind));
const share=entry=>{const max=wearMax(entry.id);return max?(entry.d??max)/max:1;};
export const resalePrice=(s,entry)=>sellPrice(s,ITEMS[entry.id].price*.45*(.35+.65*share(entry)));
export function mendCost(s,siteId,entry){
  const max=wearMax(entry.id);
  if(!max||entry.d>=max)return 0;
  const item=ITEMS[entry.id],shop=SHOPS[siteId]||{};
  const rate=item.kind==='mount'?.22*(shop.tend??1):.3*(shop.mend??1);
  return Math.max(1,Math.ceil(item.price*(1-entry.d/max)*rate));
}
const stateOf=entry=>{
  const max=wearMax(entry.id);
  if(!max)return '';
  const mount=ITEMS[entry.id].kind==='mount',f=share(entry);
  return f<=0?(mount?'累垮':'损坏'):f<.3?(mount?'疲惫':'破损'):f<.7?(mount?'略乏':'磨损'):(mount?'膘壮':'完好');
};
export function statLine(stats){
  return Object.entries(stats).map(([key,value])=>STATS[key][0]+' '+STATS[key][1]+value+STATS[key][2].trim()).join(' · ');
}
function entryView(s,entry,siteId){
  const item=ITEMS[entry.id],max=wearMax(entry.id),g=G(s);
  const slot=SLOTS.find(([k])=>g.worn[k]===entry.u)?.[0]||null;
  return {u:entry.u,id:entry.id,...item,grade:RARITY[item.rarity],d:entry.d??null,max,share:share(entry),fit:fitness(entry),state:stateOf(entry),slot,
    resale:resalePrice(s,entry),mend:siteId?mendCost(s,siteId,entry):0};
}
const bagCount=g=>g.items.filter(e=>!Object.values(g.worn).includes(e.u)).length;
const here=s=>s.sea?.aboard?null:s.player.at;
export function gearView(s){
  const g=G(s),site=here(s),worn=Object.fromEntries(wornEntries(g));
  return {
    slots:SLOTS.map(([slot,label,glyph])=>({slot,label,glyph,kind:SLOT_KIND[slot],entry:worn[slot]?entryView(s,worn[slot],site):null})),
    bag:g.items.filter(e=>!Object.values(g.worn).includes(e.u)).map(e=>entryView(s,e,site))
      .sort((a,b)=>ALL.indexOf(a.kind)-ALL.indexOf(b.kind)||b.rarity-a.rarity),
    bagLimit:BAG_LIMIT,total:sumGear(g),feed:feedOf(s),site,shop:site&&SHOPS[site]?SHOPS[site].name:'',
    mendAll:site?g.items.reduce((sum,e)=>sum+mendCost(s,site,e),0):0,silver:s.player.silver,food:s.player.food
  };
}
export function shopView(s,siteId){
  const shop=SHOPS[siteId];
  if(!shop)return null;
  const g=G(s),p=s.player,local=here(s)===siteId,famous=rankIndex(p.renown)>=4,worn=Object.fromEntries(wornEntries(g));
  const offers=shelf(s,siteId).map(id=>{
    const item=ITEMS[id],price=listPrice(s,siteId,id),slot=SLOTS.find(([k])=>SLOT_KIND[k]===item.kind)[0];
    const rival=worn[slot]&&item.kind!=='trinket'?ITEMS[worn[slot].id]:null;
    const reason=!local?'须率队抵达此地':item.treasure&&!famous?'掌柜只肯把它卖给名声在外的人（需 '+TREASURE_RENOWN+' 威望）':
      bagCount(g)>=BAG_LIMIT?'行囊已满（'+BAG_LIMIT+' 件）':p.silver<price?'尚缺 '+(price-p.silver)+' 银币':'';
    return {id,...item,grade:RARITY[item.rarity],price,max:wearMax(id),cut:cutOf(siteId,item.kind)<1,reason,rival:rival?.name||'',
      delta:rival?diff(item.stats,rival.stats):null};
  });
  return {site:siteId,...shop,local,offers,silver:p.silver,restock:7-((s.day-1)%7),view:gearView(s)};
}
function diff(next,now){
  const out={};
  for(const key of new Set([...Object.keys(next),...Object.keys(now)])){const d=(next[key]||0)-(now[key]||0);if(d)out[key]=d;}
  return out;
}
const fail=message=>({ok:false,message});
const find=(g,u)=>g.items.find(e=>e.u===Number(u));
export function equip(s,u,slot){
  const g=G(s),entry=find(g,u);
  if(!entry)return fail('行囊里没有这件东西。');
  const kind=ITEMS[entry.id].kind,slots=SLOTS.map(([k])=>k).filter(k=>SLOT_KIND[k]===kind);
  for(const k of Object.keys(g.worn))if(g.worn[k]===entry.u)delete g.worn[k];
  const target=slots.includes(slot)?slot:slots.find(k=>!g.worn[k])||slots[0];
  g.worn[target]=entry.u;
  return {ok:true,message:(kind==='mount'?'你跨上':'你换上')+ITEMS[entry.id].name+'。'};
}
export function unequip(s,slot){
  const g=G(s),entry=find(g,g.worn[slot]);
  if(!entry)return fail('这个位置本来就空着。');
  delete g.worn[slot];
  return {ok:true,message:ITEMS[entry.id].name+(ITEMS[entry.id].kind==='mount'?'交给马夫牵着。':'收进了行囊。')};
}
export function buyGear(s,siteId,id){
  const offer=shopView(s,siteId)?.offers.find(o=>o.id===id);
  if(!offer)return fail('这里没有这件货。');
  if(offer.reason)return fail(offer.reason);
  const g=G(s),entry=addItem(g,id);
  s.player.silver-=offer.price;(g.sold[siteId]??=[]).push(id);
  // An empty place is filled straight from the counter.
  const slot=SLOTS.map(([k])=>k).find(k=>SLOT_KIND[k]===offer.kind&&!g.worn[k]);
  if(slot)g.worn[slot]=entry.u;
  return {ok:true,units:1,message:'用 '+offer.price+' 银币'+(offer.kind==='mount'?'牵走了':'买下')+offer.name+(slot?'，当即'+(offer.kind==='mount'?'骑上':'换上')+'。':'，收进行囊。')};
}
export function sellGear(s,siteId,u){
  const g=G(s),entry=find(g,u);
  if(!entry)return fail('行囊里没有这件东西。');
  if(here(s)!==siteId||!SHOPS[siteId])return fail('须在聚落的铺子里出手。');
  if(Object.values(g.worn).includes(entry.u))return fail('请先卸下再出售。');
  const price=resalePrice(s,entry);
  g.items=g.items.filter(e=>e!==entry);s.player.silver+=price;
  return {ok:true,units:1,message:'把'+ITEMS[entry.id].name+'卖给'+SHOPS[siteId].name+'，得 '+price+' 银币。'};
}
export function mendGear(s,siteId,u){
  const g=G(s);
  if(here(s)!==siteId||!SHOPS[siteId])return fail('须在聚落里找铁匠或马夫。');
  const list=u==='all'?g.items.filter(e=>mendCost(s,siteId,e)>0):[find(g,u)].filter(Boolean);
  const cost=list.reduce((sum,e)=>sum+mendCost(s,siteId,e),0);
  if(!list.length||!cost)return fail('没有需要修整的行装。');
  if(s.player.silver<cost)return fail('尚缺 '+(cost-s.player.silver)+' 银币（需 '+cost+' 银币）');
  s.player.silver-=cost;
  for(const e of list)e.d=wearMax(e.id);
  const mounts=list.every(e=>ITEMS[e.id].kind==='mount');
  return {ok:true,message:(list.length===1?ITEMS[list[0].id].name:list.length+' 件行装')+(mounts?'刷洗喂饱，重新精神起来':'修整一新')+'，花去 '+cost+' 银币。'};
}
export function discardGear(s,u){
  const g=G(s),entry=find(g,u);
  if(!entry)return fail('行囊里没有这件东西。');
  if(Object.values(g.worn).includes(entry.u))return fail('请先卸下。');
  g.items=g.items.filter(e=>e!==entry);
  return {ok:true,message:ITEMS[entry.id].kind==='mount'?'你解开'+ITEMS[entry.id].name+'的缰绳，把它留给了路边的农户。':'你把'+ITEMS[entry.id].name+'留在了路边。'};
}
export const giftGain=(s,id,item)=>8+7*item.rarity+(person(s,id)?.traits?.includes('贪婪')?5:0);
export function giftBar(s,id){
  const c=person(s,id);
  if(!c||id==='player'||!alive(s,id))return '查无此人';
  if(!adult(s,id))return '孩子用不上这些';
  return presence(s,id)||(c.resident?'':audienceBar(s,id))||'';
}
export function giftGear(s,u,id){
  const g=G(s),entry=find(g,u),bar=giftBar(s,id);
  if(!entry)return fail('行囊里没有这件东西。');
  if(bar)return fail(bar);
  if(Object.values(g.worn).includes(entry.u))return fail('请先卸下再相赠。');
  if(fitness(entry)<1)return fail('拿破损的东西送人有失体面，请先修整。');
  const item=ITEMS[entry.id],gain=giftGain(s,id,item),c=person(s,id);
  g.items=g.items.filter(e=>e!==entry);
  (g.given[id]??=[]).push(entry.id);g.given[id]=g.given[id].slice(-6);
  honor(s,id,gain,'赠以'+item.name);
  return {ok:true,message:'你把'+item.name+'赠给'+c.name+'。'+(item.rarity>=3?'对方端详了许久才开口道谢。':item.rarity?'对方当场试了试，很是满意。':'对方客气地收下了。')+'好感 +'+gain+'。'};
}

// —— Wear, feed and the day's turn ——
const WEAR={weapon:5,offhand:4,helm:3,armor:4,mount:9};
export function battleWear(s,outcome){
  const g=G(s),factor={victory:1,retreat:.6,defeat:2}[outcome]||0,notes=[];
  if(!factor)return '';
  for(const [,entry] of wornEntries(g)){
    const kind=ITEMS[entry.id].kind,base=WEAR[kind];
    if(!base||!entry.d)continue;
    const was=fitness(entry);
    entry.d=Math.max(0,entry.d-Math.round(base*factor));
    const now=fitness(entry);
    if(now<was)notes.push(ITEMS[entry.id].name+(now?(kind==='mount'?'已显疲态':'已经破损')+'，效用减半':(kind==='mount'?'累垮了':'彻底损坏')+'，须修整后才能再用'));
  }
  return notes.length?' '+notes.join('；')+'。':'';
}
const LOOT={raider:[['rustsword','boarspear','buckler','leathercap','paddedcoat','wolftooth','luckycoin'],['armingsword','flangedmace','kiteshield','nasalhelm','mail'],['ravenaxe','brigandine']],
  marshal:[['kettlehat','kiteshield','armingsword','ashlance','mail','warhorn'],['westblade','towershield','plumedhelm','scalecoat','standard'],['goldspurs','signet']]};
// One field victory in two leaves something worth picking up among what the beaten side dropped.
export function battleLoot(s,battle,win){
  if(!win||s.tutorial||!battle.enemyId||battle.defense)return '';
  const table=LOOT[battle.enemyJob]||LOOT.marshal,roll=seeded('loot|'+battle.token+'|'+s.day);
  if(roll()>.5)return '';
  const tier=roll(),pool=table[tier<.62?0:tier<.93?1:2],id=pool[Math.floor(roll()*pool.length)],g=G(s);
  if(bagCount(g)>=BAG_LIMIT)return ' 战场上有人丢下一件'+ITEMS[id].name+'，可惜行囊已满，没能带走。';
  const max=wearMax(id);
  addItem(g,id,max?max*(.35+roll()*.35):undefined);
  return ' 打扫战场时拾得'+RARITY[ITEMS[id].rarity].name+'的'+ITEMS[id].name+'，已收入行囊。';
}
export function grantGear(s,key,ids,record,text){
  const g=G(s);
  if(s.tutorial||g.grants.includes(key))return '';
  g.grants.push(key);
  for(const id of ids){
    const entry=addItem(g,id),slot=SLOTS.map(([k])=>k).find(k=>SLOT_KIND[k]===ITEMS[id].kind&&!g.worn[k]);
    if(slot)g.worn[slot]=entry.u;
  }
  const line=text+'（'+ids.map(id=>RARITY[ITEMS[id].rarity].name+'·'+ITEMS[id].name).join('、')+'已收入行装）';
  record?.(s,line,'council');
  return line;
}
const FEALTY={瓦伦家族:['kiteshield','王都的军需官按例发给新宣誓的骑士一面绘着鸦纹的鸢盾。'],灰杉家族:['wolftooth','北境的规矩：宣誓的人从公爵的猎获里分一串狼牙。'],
  潮汐商盟:['tallyboard','商盟的书记递来一本镶铜账册：从今天起，你的账也算商盟的账。'],晨钟教团:['herbsachet','修院的药师把一只香囊系在你的腰带上。'],
  鸦旗领:['warhorn','你的随从凑钱买了一只牛角号：自家的旗，得有自家的号声。']};
export const fealtyGift=(s,faction,record)=>FEALTY[faction]?grantGear(s,'fealty',[FEALTY[faction][0]],record,FEALTY[faction][1]):'';
export function gearDay(s,record){
  const g=G(s),p=s.player,week=Math.floor((s.day-1)/7);
  if(s.tutorial)return;
  if(week!==g.week){g.week=week;g.sold={};}
  const mounts=g.items.filter(e=>ITEMS[e.id].kind==='mount'),need=feedOf(s);
  if(mounts.length){
    const fed=p.food>=need;
    if(fed)p.food-=need;
    else record(s,'草料不足：坐骑每日要吃 '+need+' 粮草，眼下只剩 '+p.food+'。'+mounts.map(e=>ITEMS[e.id].name).join('、')+'饿着肚子，体况下降。','army');
    for(const entry of mounts){
      const ridden=Object.values(g.worn).includes(entry.u),was=fitness(entry);
      entry.d=clamp(entry.d+(fed?(here(s)?8:ridden?-1:2):-15),0,100);
      if(fitness(entry)<was&&ridden)record(s,ITEMS[entry.id].name+(fitness(entry)?'已显疲态，脚力减半。进聚落歇一夜或找马夫调养可以恢复。':'累垮了，再也驮不动人。须找马夫调养。'),'army');
    }
  }
  const lift=sumGear(g).morale;
  if(lift)p.morale=Math.min(100,p.morale+lift);
  if(s.stage>=6)grantGear(s,'oath',['oathblade'],record,'霜峭堡的守臣连同王冠一并交出了先王的佩剑。');
  if(s.won)grantGear(s,'crown',['kingseal','erminemantle'],record,'加冕礼上，王印保管人鲁娜呈上先王印玺，王太后亲手为你披上貂皮王袍。');
}

// —— 诸侯的行装 —— station decides the kit; a few carry heirlooms no one else may.
const MARTIAL=['lord','knight','warden','watchman'],CLERICAL=['cleric','scribe','keeper'];
const K=(weapon,offhand,helm,armor,trinket1,trinket2,mount)=>({weapon,offhand,helm,armor,trinket1,trinket2,mount});
const KITS={
  martial:[K('boarspear',null,'leathercap','paddedcoat',null,null,null),K('rustsword','buckler','leathercap','paddedcoat',null,null,'rouncey'),
    K('armingsword','kiteshield','nasalhelm','mail','wolftooth',null,'palfrey'),K('westblade','towershield','plumedhelm','scalecoat','signet','goldspurs','destrier'),
    K('starsteel','leagueshield','ravenhelm','plate','signet','astrolabe','barded'),K('starsteel','standard','goldcoronet','plate','signet','reliquary','barded')],
  courtly:[K(null,null,null,'travelcloak',null,null,null),K(null,null,null,'travelcloak','luckycoin',null,'rouncey'),
    K(null,'tallyboard',null,'velvetrobe','silverring',null,'palfrey'),K(null,'tallyboard','silvercirclet','brocade','scales','silverring','palfrey'),
    K(null,null,'silvercirclet','brocade','signet','reliquary','palfrey'),K(null,'tallyboard','goldcoronet','brocade','signet','scales','courser')],
  clerical:[K(null,null,null,'greyhabit',null,null,null),K(null,null,null,'greyhabit','copperamulet',null,'packmule'),
    K(null,null,null,'greyhabit','herbsachet','copperamulet','packmule'),K(null,null,null,'greyhabit','reliquary','herbsachet','palfrey'),
    K('flangedmace',null,null,'goldcope','reliquary','signet','palfrey'),K('dawnmace',null,'highmitre','goldcope','reliquary','signet','palfrey')]
};
const SIGNATURE={
  sigurd:{weapon:'frostfang',helm:'bearhelm',armor:'bearplate',mount:'frostmane'},erik:{weapon:'westblade',mount:'destrier'},
  mathilda:{weapon:'dawnmace',helm:'highmitre'},tia:{offhand:'dawnaegis',weapon:'flangedmace',armor:'mail',helm:'kettlehat'},benedict:{trinket1:'dawnrelic'},
  bernard:{trinket1:'tidecompass',weapon:'tidecutlass'},runa:{trinket1:'kingseal'},rosamund:{armor:'erminemantle',helm:'goldcoronet'},
  brand:{weapon:'starsteel',helm:'ravenhelm',armor:'plate'},cedric:{helm:'ravenhelm',armor:'scalecoat'},isolde:{helm:'goldcoronet',trinket1:'signet'},
  owen:{weapon:'ashlance',mount:'destrier'},gareth:{mount:'destrier'},birgit:{weapon:'ravenaxe',mount:'hillpony',offhand:'standard'},
  kaspar:{weapon:'ravenaxe',offhand:'kiteshield',helm:'nasalhelm',armor:'brigandine',mount:'courser',trinket1:'wolftooth',trinket2:'goldspurs'},lorenzo:{armor:'brocade',trinket1:'silverring',mount:'palfrey'},arno:{offhand:'leagueshield'},
  severin:{weapon:'westblade',armor:'mail',mount:'rouncey'},rowena:{weapon:'armingsword',mount:'courser',armor:'brigandine'},
  vesper:{armor:'travelcloak',weapon:'rustsword',mount:null},lucien:{trinket1:'astrolabe'},ludovica:{trinket2:'scales',helm:'goldcoronet'},
  torstein:{weapon:'westblade',helm:'plumedhelm'},olaf:{weapon:'ravenaxe',mount:'hillpony'}
};
export const GRADES=['平民','廷臣与游士','骑士与乡绅','重臣与男爵','显贵','君主'];
export function gradeOf(s,id){
  const c=person(s,id);
  if(!c)return 0;
  if(realmOf(s,id))return 5;
  if(c.rank==='伯爵'||c.crown)return 4;
  if(c.rank==='男爵'||officeOf(s,id))return 3;
  if(c.rank||['knight','warden'].includes(c.look))return 2;
  return 1;
}
const styleOf=c=>MARTIAL.includes(c.look)?'martial':CLERICAL.includes(c.look)?'clerical':'courtly';
export function kitOf(s,id){
  const c=person(s,id);
  if(!c||!alive(s,id))return null;
  const g=G(s),grade=gradeOf(s,id),young=!adult(s,id);
  const kit=young?K(null,null,c.crown?'silvercirclet':null,c.crown?'velvetrobe':'travelcloak',null,null,null):{...KITS[styleOf(c)][grade],...(SIGNATURE[id]||{})};
  // The regalia pass to the crowned king.
  if(g.grants.includes('crown')){if(kit.trinket1==='kingseal')kit.trinket1='signet';if(kit.armor==='erminemantle')kit.armor='brocade';}
  for(const given of g.given[id]||[]){
    const item=ITEMS[given],slots=SLOTS.map(([k])=>k).filter(k=>SLOT_KIND[k]===item.kind);
    const slot=slots.find(k=>!kit[k])||[...slots].sort((a,b)=>ITEMS[kit[a]].rarity-ITEMS[kit[b]].rarity)[0];
    if(!kit[slot]||ITEMS[kit[slot]].rarity<=item.rarity)kit[slot]=given;
  }
  return kit;
}
const kitRows=kit=>SLOTS.map(([slot,label,glyph])=>({slot,label,glyph,kind:SLOT_KIND[slot],item:kit?.[slot]?{id:kit[slot],...ITEMS[kit[slot]],grade:RARITY[ITEMS[kit[slot]].rarity]}:null}));
export function kitView(s,id){
  const kit=kitOf(s,id);
  if(!kit)return null;
  const rows=kitRows(kit),worth=rows.reduce((sum,r)=>sum+(r.item?.price||0),0);
  return {grade:gradeOf(s,id),gradeName:adult(s,id)?GRADES[gradeOf(s,id)]:'未成年',rows,worth,given:(G(s).given[id]||[]).slice()};
}
// Wagon masters and patrol captains without a name at court are turned out by their trade.
const JOB_KITS={trader:K(null,'tallyboard',null,'travelcloak','luckycoin',null,'packmule'),steward:K(null,null,null,'travelcloak','luckycoin',null,'packmule'),
  courier:K(null,null,null,'greyhabit','copperamulet',null,'rouncey'),marshal:KITS.martial[2],raider:K('ravenaxe','buckler','nasalhelm','paddedcoat','wolftooth',null,'rouncey')};
export function partyKit(s,npc){
  const lead=peerParty(s,npc.id),kit=(lead&&kitOf(s,lead))||JOB_KITS[npc.job]||JOB_KITS.steward;
  return {leader:lead,rows:kitRows(kit)};
}
// What a captain's own arms add to the company behind him.
export function leaderPower(s,npc){
  if(s.tutorial||!npc)return 0;
  return partyKit(s,npc).rows.reduce((sum,r)=>sum+(r.item?.stats.power||0),0);
}
// The lord in the press: sturdier behind good plate, heavier-handed with a good blade, quicker on a good horse.
export function heroStats(s){
  const b=sumGear(G(s));
  return {hp:25+Math.round(b.ward*.7),strike:1+b.power*.045,pace:1+b.speed/200};
}
// Good plate and a shield wall around the lord bring a few more men home.
export function spared(s,losses){
  const ward=sumGear(G(s)).ward,total=Object.values(losses).reduce((a,n)=>a+n,0);
  let save=Math.floor(total*ward/100);
  if(!save)return losses;
  const out={...losses};
  while(save>0){
    const arm=Object.keys(out).sort((a,b)=>out[b]-out[a])[0];
    if(!out[arm])break;
    out[arm]--;save--;
  }
  return out;
}
