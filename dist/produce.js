// 领地产出 —— what each holding of the Marches yields beyond grain and cloth, and the trade in it.
// A good is bought where it is made and fetches more the farther it is carried from any maker;
// a market that has just been sold a load pays less for the next one until the glut clears.
import {buyPrice,sellPrice} from './renown.js';
import {holderOf} from './nobility.js';
import {packRoom} from './gear-data.js';

export const GOODS={
  iron:{name:'铁锭',base:26,icon:'swords',use:'枪头、马掌与甲片'},
  timber:{name:'木材',base:14,icon:'village',use:'梁木、船板与攻城器械'},
  stone:{name:'石料',base:16,icon:'castle',use:'城墙与桥墩'},
  horses:{name:'马匹',base:44,icon:'horse',use:'骑兵的坐骑与驿马'},
  wine:{name:'葡萄酒',base:30,icon:'star',use:'宴席、圣坛与军中犒赏'},
  salt:{name:'盐',base:18,icon:'coin',use:'腌肉、制革与过冬'},
  fish:{name:'腌鱼',base:12,icon:'port',use:'耐放的行军口粮'},
  furs:{name:'毛皮',base:34,icon:'feather',use:'北境的冬衣与贵人的领口'},
  herbs:{name:'草药',base:22,icon:'book',use:'伤药与熏香'},
  wool:{name:'羊毛',base:15,icon:'flag',use:'毡帐、军毯与过冬的呢料'},
  honey:{name:'蜂蜜',base:20,icon:'sun',use:'蜜酒、药引与宴席上的甜食'},
  amber:{name:'琥珀',base:40,icon:'ring',use:'首饰、念珠与送给贵人的礼'},
  oil:{name:'橄榄油',base:24,icon:'coin',use:'灯油、膳食与圣礼'}
};
export const goodIds=Object.keys(GOODS);
// Every holding has its staple (grain, cloth, or the keep of a garrison) and may have specialties.
export const OUTPUTS={
  ravenhold:[],ashford:['timber'],goldfield:[],westgate:['stone'],saltport:['salt'],frostwatch:['furs'],reedmoor:['fish'],
  dawnabbey:['herbs'],northhaven:['fish'],southbay:['wine'],ironvale:['iron'],cedarfall:['timber'],icebay:['furs','fish'],
  westmead:['horses'],vinehill:['wine'],saltpans:['salt'],
  eyrie:[],stonewell:['stone','wool'],thornpass:[],millbrook:['fish','wool'],highmoor:['horses'],larkfield:['wool','timber'],
  honeyvale:['honey'],thornwick:['iron'],lampabbey:['herbs','honey'],amberhall:['amber'],oliveford:['oil','wine'],sunmarch:['amber','salt'],
  pinehold:['timber','furs'],manefold:['horses','wool'],stonecrown:['stone'],reedmere:['fish','herbs'],twinmoon:['fish'],mistmere:['fish'],
  whitesail:['fish'],staghaven:['wool','stone'],goldsail:['oil'],pearlhaven:['fish','amber'],pinehaven:['timber']
};
const STAPLES={谷物:'谷物',织布:'织布',守备:''};
const CRAFT={ravenhold:'织布',westgate:'关税',frostwatch:'军械',thornpass:'关税',eyrie:'织布',amberhall:'织布'};
// What each kind of settlement is short of.
const WANTS={
  capital:{iron:1.12,timber:1.08,stone:1.1,horses:1.12,wine:1.15,salt:1.08,fish:1.05,furs:1.15,herbs:1.1,wool:1.08,honey:1.1,amber:1.2,oil:1.1},
  fort:{iron:1.15,timber:1.08,stone:1.12,horses:1.1,salt:1.05,wool:1.06},pass:{iron:1.12,timber:1.08,horses:1.08,wine:1.05},
  port:{timber:1.15,iron:1.05,wine:1.1,furs:1.08,herbs:1.05,amber:1.1,oil:1.08,wool:1.05},abbey:{wine:1.12,salt:1.05,stone:1.08,fish:1.08,oil:1.1,honey:1.05},
  village:{salt:1.1,iron:1.06,herbs:1.06,oil:1.05,honey:1.05},manor:{salt:1.1,iron:1.06,horses:1.05,timber:1.05}
};
export const LOT=3,GLUT_STEP=.05,GLUT_FLOOR=.55;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const natural=n=>Number.isSafeInteger(n)&&n>=0;
const makes=(site,good)=>(OUTPUTS[site]||[]).includes(good);
const yardCap=level=>8+4*level;

export function restoreProduce(s){
  const saved=plain(s.produce)?s.produce:{},book={cargo:{},stock:{},glut:{},week:Math.floor((s.day-1)/7)};
  if(natural(saved.week)&&saved.week<=book.week)book.week=saved.week;
  if(plain(saved.cargo))for(const [good,n] of Object.entries(saved.cargo))if(GOODS[good]&&natural(n)&&n>0)book.cargo[good]=Math.min(n,99);
  for(const [site,goods] of Object.entries(OUTPUTS)){
    if(!s.sites?.[site])continue;
    const cap=yardCap(s.sites[site].level??1);
    for(const good of goods){
      const n=saved.stock?.[site]?.[good];
      (book.stock[site]??={})[good]=natural(n)?Math.min(n,20):Math.round(cap*.6);
    }
  }
  if(plain(saved.glut))for(const [site,goods] of Object.entries(saved.glut)){
    if(!Object.hasOwn(OUTPUTS,site)||!plain(goods))continue;
    for(const [good,n] of Object.entries(goods))if(GOODS[good]&&natural(n)&&n>0)(book.glut[site]??={})[good]=Math.min(n,60);
  }
  s.produce=book;
  return book;
}
const B=s=>s.produce||restoreProduce(s);

export const cargoCount=s=>Object.values(B(s).cargo).reduce((a,n)=>a+n,0);
// Each follower can lead one laden pack beast beside the lord's own six.
export const cargoCap=s=>clamp(6+(s.player.troops||0),8,40)+packRoom(s);
export function outputsOf(site){
  const staple=STAPLES[site.product]||'',craft=CRAFT[site.id]||staple;
  return {staple:craft||staple,goods:(OUTPUTS[site.id]||[]).map(key=>({key,...GOODS[key]}))};
}
export function outputLine(site){
  const o=outputsOf(site),names=[o.staple,...o.goods.map(g=>g.name)].filter(Boolean);
  return [...new Set(names)].join('、')||'守备';
}
// How far the nearest maker of a good lies from a market.
function haul(site,good,sites){
  let best=Infinity;
  for(const other of sites)if(makes(other.id,good))best=Math.min(best,Math.hypot(other.x-site.x,other.z-site.z));
  return best;
}
// Unit prices before the lord's renown bends them.
export function quoteBuy(s,site,good){
  const have=B(s).stock[site.id]?.[good]??0,cap=yardCap(s.sites[site.id].level);
  return GOODS[good].base*.7*(1+.4*clamp(1-have/cap,0,1));
}
export function quoteSell(s,site,good,sites,ahead=0){
  const g=GOODS[good];
  if(makes(site.id,good))return g.base*.5;
  const far=1+Math.min(.34,haul(site,good,sites)/330),want=WANTS[site.type]?.[good]||1;
  const glut=(B(s).glut[site.id]?.[good]||0)+ahead;
  return g.base*far*want*Math.max(GLUT_FLOOR,1-glut*GLUT_STEP);
}
export function goodsMarket(s,site,sites){
  const b=B(s),room=cargoCap(s)-cargoCount(s),p=s.player,offers=[],bids=[];
  for(const good of OUTPUTS[site.id]||[]){
    const have=b.stock[site.id]?.[good]??0,units=Math.min(LOT,have,Math.max(0,room))||Math.min(LOT,Math.max(have,1));
    const price=buyPrice(s,units*quoteBuy(s,site,good));
    offers.push({good,name:GOODS[good].name,units,price,have,
      reason:have<1?'货栈已空，过几日再来':room<1?'驮队已满（'+cargoCount(s)+' / '+cargoCap(s)+' 担）':p.silver<price?'银币不足':''});
  }
  for(const [good,held] of Object.entries(b.cargo)){
    const units=Math.min(LOT,held);
    let value=0;for(let i=0;i<units;i++)value+=quoteSell(s,site,good,sites,i);
    const price=sellPrice(s,value),local=makes(site.id,good);
    bids.push({good,name:GOODS[good].name,units,held,price,local,
      note:local?'本地自产，收价很低':haul(site,good,sites)>70?'远道而来，行情看涨':'邻近产地，行情平平'});
  }
  return {offers,bids};
}
export function buyGood(s,site,good,sites){
  const offer=goodsMarket(s,site,sites).offers.find(o=>o.good===good);
  if(!offer||offer.reason)return null;
  const b=B(s);
  s.player.silver-=offer.price;b.stock[site.id][good]-=offer.units;b.cargo[good]=(b.cargo[good]||0)+offer.units;
  return {units:offer.units,message:'用 '+offer.price+' 银币购入 '+offer.units+' 担'+offer.name+'，驮队现载 '+cargoCount(s)+' / '+cargoCap(s)+' 担。'};
}
export function sellGood(s,site,good,sites){
  const bid=goodsMarket(s,site,sites).bids.find(o=>o.good===good);
  if(!bid)return null;
  const b=B(s);
  s.player.silver+=bid.price;b.cargo[good]-=bid.units;if(!b.cargo[good])delete b.cargo[good];
  if(!bid.local)(b.glut[site.id]??={})[good]=(b.glut[site.id][good]||0)+bid.units;
  return {units:bid.units,message:'售出 '+bid.units+' 担'+bid.name+'，收得 '+bid.price+' 银币。'};
}
// What a holding's specialties pay each week to the lord who holds it in person.
export function lordShare(s,site){
  const level=s.sites[site.id].level??1;
  return (OUTPUTS[site.id]||[]).reduce((sum,good)=>sum+Math.round(GOODS[good].base*(.5+.25*level)),0);
}
const mine=(s,site)=>{
  const f=s.sites[site.id].faction,p=s.player;
  return !!p.faction&&f===p.faction&&holderOf(s,site.id)==='player';
};
export function produceDay(s,record,sites){
  const b=B(s),week=Math.floor((s.day-1)/7);
  if(s.tutorial){b.week=week;return;}
  for(const site of sites){
    const level=s.sites[site.id].level??1,cap=yardCap(level);
    for(const good of OUTPUTS[site.id]||[]){
      const row=b.stock[site.id]??={};
      row[good]=Math.min(cap,(row[good]??0)+(level>=2?2:1));
    }
    const glut=b.glut[site.id];
    if(glut){for(const good of Object.keys(glut)){glut[good]-=1;if(glut[good]<=0)delete glut[good];}if(!Object.keys(glut).length)delete b.glut[site.id];}
  }
  if(week<=b.week)return;
  b.week=week;
  const paid=sites.filter(site=>mine(s,site)&&lordShare(s,site)>0);
  if(!paid.length)return;
  const total=paid.reduce((sum,site)=>sum+lordShare(s,site),0);
  s.player.silver+=total;
  record(s,'领地特产岁入：'+paid.map(site=>site.name+'的'+OUTPUTS[site.id].map(g=>GOODS[g].name).join('、')).join('；')+'，共入账银币 +'+total+'。','trade');
}
export function cargoView(s){
  const b=B(s);
  return {count:cargoCount(s),cap:cargoCap(s),rows:Object.entries(b.cargo).map(([good,n])=>({good,n,...GOODS[good]}))};
}
// Where a good is made, for the ledger.
export const makersOf=(good,sites)=>sites.filter(site=>makes(site.id,good)).map(site=>site.name);
