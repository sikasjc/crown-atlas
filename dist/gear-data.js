// 行装 —— what a lord wears, carries and rides. This file holds the catalogue and the sums that other
// ledgers read (prices, march pace, pack room, regard); the dealing and wearing-out lives in gear.js.
export const SLOTS=[
  ['weapon','武器','sword'],['offhand','副手','shield'],['helm','头冠','helm'],['armor','衣甲','armor'],
  ['trinket1','饰品','ring'],['trinket2','饰品','ring'],['mount','坐骑','horse']
];
export const SLOT_KIND={weapon:'weapon',offhand:'offhand',helm:'helm',armor:'armor',trinket1:'trinket',trinket2:'trinket',mount:'mount'};
export const KIND_NAMES={weapon:'武器',offhand:'副手',helm:'头冠',armor:'衣甲',trinket:'饰品',mount:'坐骑'};
export const KIND_ICONS={weapon:'sword',offhand:'shield',helm:'helm',armor:'armor',trinket:'ring',mount:'horse'};
// Five grades. A better grade lasts longer between visits to the smith.
export const RARITY=[
  {key:'common',name:'寻常',color:'#7d7566',soft:'#e6dfcf',wear:40,note:'集市上随处可见的货色'},
  {key:'fine',name:'精良',color:'#4c7a48',soft:'#dbe8d2',wear:60,note:'出自熟手，用料扎实'},
  {key:'rare',name:'珍稀',color:'#36689a',soft:'#d3e2ee',wear:80,note:'一座城里也找不出几件'},
  {key:'epic',name:'名器',color:'#7a4a96',soft:'#e4d6ec',wear:100,note:'有名有姓的匠人之作'},
  {key:'legend',name:'传世',color:'#a9781f',soft:'#f1e2b8',wear:140,note:'写进家谱和歌谣的东西'}
];
export const STATS={
  power:['战力','+',''],ward:['护卫','+','%'],command:['统率','+','%'],speed:['行军','+','%'],
  cargo:['驮载','+',' 担'],haggle:['议价','+','%'],charm:['仪容','+',''],morale:['士气','+',' / 日']
};
export const STAT_NOTES={
  power:'直接加在队伍战力上；野战中领主的每一击也更重',ward:'战后少折损相应比例的随从；领主在战场上更耐打',
  command:'全军的战力系数提高',speed:'大地图行军更快',cargo:'驮队多带几担特产',
  haggle:'买价降低，卖价略升',charm:'诸侯与廷臣对你的好感提高',morale:'每天清晨回复队伍士气'
};
export const CAPS={ward:30,command:20,speed:25,haggle:15,charm:15,morale:6};
const I=(kind,rarity,name,price,stats,text,extra={})=>({kind,rarity,name,price,stats,text,...extra});
export const ITEMS={
  // —— 武器 ——
  rustsword:I('weapon',0,'旧骑剑',30,{power:1},'剑脊上有三处补焊的痕迹，握柄缠着新换的麻绳。'),
  boarspear:I('weapon',0,'猎猪矛',26,{power:1},'矛头下横着一根挡铁，免得野猪顺着杆子冲上来。'),
  armingsword:I('weapon',1,'骑士长剑',95,{power:2},'单手可使，剑格平直。受封那天挂在腰上的就是这种。'),
  flangedmace:I('weapon',1,'钉头锤',110,{power:2,ward:1},'六片铁翼。对付穿甲的人，比剑管用。'),
  ashlance:I('weapon',1,'白蜡骑枪',100,{power:2,command:1},'枪杆上系着小旗，冲阵时身后的人看得见往哪儿跟。'),
  westblade:I('weapon',2,'西境宽刃剑',240,{power:4},'西风关的铁匠打的，剑身宽得能当镜子照。'),
  ravenaxe:I('weapon',2,'鸦喙战斧',260,{power:4,morale:1},'斧背打成鸦喙的形状。举起来的时候，老兵会跟着吼一声。'),
  yewbow:I('weapon',2,'紫杉长弓',230,{power:3,command:2},'弓身比人还高。能在两百步外替阵线先开口。'),
  starsteel:I('weapon',3,'星钢大剑',620,{power:6,command:2},'铁料来自落在北岬雪原上的一块陨石，淬了七次火。'),
  tidecutlass:I('weapon',3,'潮纹弯刀',580,{power:5,haggle:3},'刀身上的水波纹是海那边的手艺。商盟船主谈价时喜欢把它放在桌上。'),
  frostfang:I('weapon',4,'霜齿',2400,{power:9,command:4,morale:1},'灰杉家历代公爵的佩剑。据说拔出来的时候，剑身上会凝一层白霜。',{heir:'灰杉家族'}),
  oathblade:I('weapon',4,'鸦冠誓剑',2600,{power:8,command:5,charm:4},'先王加冕时按在上面起誓的剑。剑首是一只合拢翅膀的鸦。',{heir:'瓦伦家族'}),
  dawnmace:I('weapon',4,'晨钟权杖',2200,{power:5,morale:3,charm:5},'杖头是一口拇指大的铜钟。大院长敲它三下，修院的门就开了。',{heir:'晨钟教团'}),
  // —— 副手 ——
  buckler:I('offhand',0,'木圆盾',20,{ward:3},'椴木板外面蒙一层生牛皮，边上钉了一圈铁皮。'),
  kiteshield:I('offhand',1,'鸢盾',80,{ward:5,power:1},'上宽下尖，骑在马上能护住一条腿。'),
  warhorn:I('offhand',1,'牛角号',90,{command:3},'一声长两声短是集合，三声长是冲锋。'),
  tallyboard:I('offhand',1,'镶铜账册',120,{haggle:4},'封面包着铜角。掌柜看见它，就知道来的人会算账。'),
  towershield:I('offhand',2,'塔盾',200,{ward:8,power:1},'立在地上到人胸口。攻城时走在最前面的人背着它。'),
  standard:I('offhand',2,'绣金将旗',250,{command:5,morale:1},'旗面用金线锁边。旗在，阵就不散。'),
  leagueshield:I('offhand',3,'商盟铜面盾',520,{ward:10,power:2,charm:2},'盾面錾着一架天平，擦得能照见对手的脸。'),
  dawnaegis:I('offhand',4,'晨钟圣盾',2000,{ward:14,power:3,morale:2},'盾心嵌着修院第一口钟的碎片。守望军相信箭会绕开它。',{heir:'晨钟教团'}),
  // —— 头冠 ——
  leathercap:I('helm',0,'皮兜帽',16,{ward:2},'煮过的硬皮，里面垫着羊毛。'),
  kettlehat:I('helm',1,'宽檐铁盔',70,{ward:4},'帽檐挡得住城墙上扔下来的东西。'),
  nasalhelm:I('helm',1,'护鼻盔',85,{ward:4,power:1},'一条铁护住鼻梁，其余的脸露在外面让人认得。'),
  silvercirclet:I('helm',2,'银额冠',280,{charm:4},'细银条编成的一圈。戴上它的人不必自报家门。'),
  plumedhelm:I('helm',2,'羽饰巨盔',210,{ward:6,power:1,charm:1},'盔顶插着染过的鹭羽，隔着半个战场也认得出。'),
  ravenhelm:I('helm',3,'鸦翼盔',540,{ward:8,power:2,command:2},'两侧各展一片铁翼。王室护卫只有队长戴这种。'),
  goldcoronet:I('helm',3,'金冠',700,{charm:6,command:2},'公爵与总督的冠。分量不重，戴久了脖子却会酸。'),
  highmitre:I('helm',3,'大院长法冠',660,{charm:5,morale:2},'白缎上绣着七口钟，一口代表一处教区。',{heir:'晨钟教团'}),
  bearhelm:I('helm',4,'熊首盔',2100,{ward:10,power:4,command:3},'整张熊头皮蒙在钢盔上。灰杉家的人说那头熊是初代公爵徒手杀的。',{heir:'灰杉家族'}),
  // —— 衣甲 ——
  paddedcoat:I('armor',0,'镶钉皮甲',36,{ward:3},'两层皮子之间夹着铁片。雨天会有一股味道。'),
  greyhabit:I('armor',0,'灰呢长袍',24,{morale:1},'修士和抄写员穿的。袖子宽，能藏下一本书。'),
  travelcloak:I('armor',0,'旅人斗篷',22,{speed:1},'上过蜡的粗呢，夜里可以当毯子。'),
  mail:I('armor',1,'锁子甲',130,{ward:6,power:1},'两万多个铁环。每天晚上都得滚一遍沙子去锈。'),
  velvetrobe:I('armor',1,'丝绒礼袍',120,{charm:3},'领口滚着松鼠皮。进宴会厅不会被拦在门外。'),
  scalecoat:I('armor',2,'鳞甲',300,{ward:9,power:1},'铁片像鱼鳞一样压着，走起来哗哗响。'),
  brigandine:I('armor',2,'布面甲',280,{ward:8,speed:1},'铁板铆在绒布里面，外头只看得见一排排铜钉。'),
  brocade:I('armor',2,'商盟锦袍',320,{charm:4,haggle:4},'潮汐港的织工花一季织一匹。穿它的人不会被报高价。'),
  plate:I('armor',3,'全身板甲',760,{ward:13,power:2},'量身打的，从脖子护到脚背。得有两个侍从帮忙才穿得上。'),
  goldcope:I('armor',3,'金线祭披',600,{charm:5,morale:2},'节日里才从柜中取出，背上绣着晨钟初鸣的图景。'),
  ravenmail:I('armor',4,'鸦羽甲',2400,{ward:15,power:3,speed:2},'每一片甲叶都打成羽毛的形状，叠起来比锁子甲还轻。王都武具行的镇店之物。',{treasure:true}),
  bearplate:I('armor',4,'熊王甲',2500,{ward:17,power:3,command:3},'黑钢板甲外披整张白熊皮。北境的冬天冻不透它。',{heir:'灰杉家族'}),
  erminemantle:I('armor',4,'貂皮王袍',2300,{charm:9,command:4},'一百二十张白貂皮。披上它的人说话，厅里没有人敢咳嗽。',{heir:'瓦伦家族'}),
  // —— 饰品 ——
  copperamulet:I('trinket',0,'铜护符',24,{morale:1},'正面是晨钟，背面磨得看不清了。'),
  luckycoin:I('trinket',0,'穿孔铜钱',20,{haggle:1},'老商人说，付钱前摸一摸它，对方会先让一步。'),
  silverring:I('trinket',1,'银戒',90,{charm:2},'素面，内圈刻着一句家训。'),
  wolftooth:I('trinket',1,'狼牙项链',85,{power:1,morale:1},'七颗牙，来自同一个冬天。'),
  herbsachet:I('trinket',1,'药草香囊',80,{ward:3},'晨钟修院配的方子。伤口沾上里面的粉不容易烂。'),
  scales:I('trinket',2,'天平坠',260,{haggle:5},'商盟账房的标记。两头的小盘真的能称金粉。'),
  signet:I('trinket',2,'印章戒指',300,{charm:4,command:1},'按在蜡上就是一道命令。'),
  goldspurs:I('trinket',2,'金马刺',240,{speed:4},'只有受过封的骑士才配戴。马似乎也知道这一点。'),
  astrolabe:I('trinket',3,'黄铜星盘',560,{speed:5,command:2},'对着北极星转两圈，就知道离下一口井还有多远。'),
  reliquary:I('trinket',3,'圣物匣',600,{morale:3,charm:3,ward:3},'水晶小窗后面是一截指骨。没人敢问是谁的。'),
  seapearl:I('trinket',4,'海月珠',1900,{charm:6,haggle:6,morale:2},'拳头大的一颗珠子，夜里自己发亮。船主们说它是从沉船的船长室里捞上来的。',{treasure:true}),
  tidecompass:I('trinket',4,'潮汐罗盘',2000,{speed:8,haggle:6,cargo:4},'针尖永远指着潮汐港的灯塔。商盟第一任总督靠它开出了东境航线。',{heir:'潮汐商盟'}),
  kingseal:I('trinket',4,'先王印玺',2600,{charm:10,command:5},'黑玉雕的鸦，爪下按着王国的大印。',{heir:'瓦伦家族'}),
  dawnrelic:I('trinket',4,'晨钟圣骨',2200,{morale:5,ward:8,charm:4},'建院圣徒的遗骨，盛在一口倒扣的小银钟里。',{heir:'晨钟教团'}),
  // —— 坐骑 —— feed 是每日吃掉的粮草。
  packmule:I('mount',0,'驮骡',60,{cargo:6},'走得不快，但从不挑食，也从不摔跤。',{feed:1}),
  rouncey:I('mount',0,'栗色骟马',70,{speed:4},'乡绅和信差骑的普通马，性子温顺。',{feed:1}),
  hillpony:I('mount',1,'北地矮马',150,{speed:5,cargo:3},'腿短毛长，在雪地里比高头大马稳当。',{feed:1}),
  palfrey:I('mount',1,'灰斑走马',180,{speed:8,charm:1},'走的是对侧步，骑一整天腰也不疼。',{feed:1}),
  courser:I('mount',2,'猎马',360,{speed:13,power:1},'追得上鹿。也追得上逃兵。',{feed:2}),
  destrier:I('mount',2,'西牧战马',420,{power:4,speed:5,ward:2},'西牧庄园的种。听见号角不会惊，只会往前顶。',{feed:2}),
  barded:I('mount',3,'披甲战马',880,{power:6,ward:6,speed:3},'连马带甲有一吨重。它跑起来的时候，地在抖。',{feed:3}),
  nightraven:I('mount',4,'夜鸦',2800,{speed:16,power:5,command:3},'通体漆黑的公马，没有一根杂毛。西牧原的牧人说它是自己走进马栏的。',{feed:3,treasure:true}),
  frostmane:I('mount',4,'霜鬃',2600,{power:7,ward:6,speed:8},'北境公爵的白色战马，鬃毛垂到膝盖。',{feed:3,heir:'灰杉家族'})
};
export const itemIds=Object.keys(ITEMS);
// Trinkets never wear out; a mount's figure is its condition rather than an edge or a rivet.
export const wearMax=id=>{const item=ITEMS[id];return !item||item.kind==='trinket'?0:item.kind==='mount'?100:RARITY[item.rarity].wear;};
export const BAG_LIMIT=14;
export const emptyGear=()=>({next:1,items:[],worn:{},sold:{},week:0,given:{},grants:[]});
const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const natural=n=>Number.isSafeInteger(n)&&n>=0;
export const STARTER=['rustsword','paddedcoat','rouncey'];
export function addItem(g,id,wear){
  const max=wearMax(id),entry={u:g.next++,id};
  if(max)entry.d=Math.max(0,Math.min(max,Math.round(wear??max)));
  g.items.push(entry);
  return entry;
}
// A campaign begun before the armoury existed is issued the kit every free rider sets out with.
export function restoreGear(s){
  const saved=s.player.gear,g=emptyGear();
  if(!plain(saved)||!Array.isArray(saved.items)){
    if(!s.tutorial)for(const id of STARTER){const e=addItem(g,id);g.worn[SLOTS.find(([slot])=>SLOT_KIND[slot]===ITEMS[id].kind)[0]]=e.u;}
    g.week=Math.floor((s.day-1)/7);
    s.player.gear=g;return g;
  }
  const seen=new Set();
  for(const e of saved.items.slice(0,40)){
    if(!plain(e)||!Object.hasOwn(ITEMS,e.id)||!natural(e.u)||e.u<1||seen.has(e.u))continue;
    seen.add(e.u);
    const max=wearMax(e.id),entry={u:e.u,id:e.id};
    if(max)entry.d=natural(e.d)?Math.min(max,e.d):max;
    g.items.push(entry);
  }
  g.next=Math.max(natural(saved.next)?saved.next:1,...g.items.map(e=>e.u+1),1);
  if(plain(saved.worn))for(const [slot] of SLOTS){
    const e=g.items.find(x=>x.u===saved.worn[slot]);
    if(e&&ITEMS[e.id].kind===SLOT_KIND[slot]&&!Object.values(g.worn).includes(e.u))g.worn[slot]=e.u;
  }
  g.week=natural(saved.week)?saved.week:Math.floor((s.day-1)/7);
  if(plain(saved.sold))for(const [site,list] of Object.entries(saved.sold))if(Array.isArray(list))g.sold[site]=list.filter(id=>Object.hasOwn(ITEMS,id)).slice(0,20);
  if(plain(saved.given))for(const [who,list] of Object.entries(saved.given))if(Array.isArray(list))g.given[who]=list.filter(id=>Object.hasOwn(ITEMS,id)).slice(-6);
  if(Array.isArray(saved.grants))g.grants=saved.grants.filter(k=>typeof k==='string').slice(0,20);
  s.player.gear=g;return g;
}
// A worn edge still cuts, badly: below three parts in ten a piece gives half, and nothing once it gives out.
export function fitness(entry){
  const max=wearMax(entry.id);
  if(!max)return 1;
  const share=(entry.d??max)/max;
  return share<=0?0:share<.3?.5:1;
}
export const wornEntries=g=>g?SLOTS.map(([slot])=>[slot,g.items.find(e=>e.u===g.worn?.[slot])]).filter(([,e])=>e):[];
export function sumGear(g){
  const total={power:0,ward:0,command:0,speed:0,cargo:0,haggle:0,charm:0,morale:0};
  for(const [,entry] of wornEntries(g)){
    const share=fitness(entry);
    if(!share)continue;
    for(const [key,value] of Object.entries(ITEMS[entry.id].stats))total[key]+=value*share;
  }
  for(const key of Object.keys(total))total[key]=Math.min(CAPS[key]??Infinity,Math.floor(total[key]));
  return total;
}
export const gearBonus=s=>sumGear(s?.player?.gear);
// The few sums other ledgers need without knowing what a helm is.
export const marchPace=party=>party?.gear?1+sumGear(party.gear).speed/100:1;
export const haggleOf=s=>gearBonus(s).haggle/100;
export const packRoom=s=>gearBonus(s).cargo;
export const charmOf=s=>gearBonus(s).charm;
export const feedOf=s=>(s.player.gear?.items||[]).reduce((sum,e)=>sum+(ITEMS[e.id].feed||0),0);
