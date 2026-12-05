// Each lesson runs in its own campaign. Only successful game actions and observable outcomes earn a mark.
import {emptyGear} from './gear-data.js';
import {createGame,SITES} from './simulation.js';
import {enlistTroops} from './troop-tree.js';
import {transferSettlement} from './conquest.js';

const sites=Object.fromEntries(SITES.map(site=>[site.id,site]));
const walen='瓦伦家族';
const task=(id,title,tip,route,focus,achieved)=>({id,title,tip,route,focus,achieved});
const lesson=(id,title,icon,site,mentor,brief,steps)=>({id,title,icon,site,mentor,brief,steps});
const button=id=>'[data-act="'+id+'"]';
const command=id=>'[data-command="'+id+'"]';
const reply=id=>'[data-reply="'+id+'"]';
const at=(s,id)=>s.player.at===id&&!s.sea.aboard;
const held=(s,id)=>!!s.tutorial.marks[id];
const inPort=(s,id)=>at(s,id)&&s.sea.moored===id;
const fieldResult=(s,e)=>e?.type==='land-result'&&e.config.enemyId==='redlance'&&e.result.report?.engaged;
const siegeResult=(s,e,defense)=>e?.type==='land-result'&&e.config.settlement?.id==='westgate'&&!!e.config.siege&&!!e.config.defense===defense&&e.result.outcome==='victory';
const atSeaBattle=e=>e?.type==='sea-result'&&e.result.outcome==='victory';
const caravan=s=>s.stories.medicine;
const crownActor='[data-talk-person="isolde"]';
const redlance=command('pursue:redlance')+', '+command('fight:redlance');

export const LESSONS=[
  lesson('arrival','认路与领令','locate','ravenhold','摄政官伊索尔德','从鸦冠城南门起步。找到自己的队伍，翻开任务手记，再亲口接过第一道敕令。',[
    task('locate','在地图上定位自己','点击地图右侧工具栏中的“定位领主”。可拖动地图或滚轮、双指缩放，再点定位回到队伍。','map','[data-map="locate"]'),
    task('journal','查看当前主线','打开底栏的“任务手记”，查看当前主线目标、准备条件与要会见的人物。','journal','[data-section="quest"]'),
    task('audience','从伊索尔德手中接令','在鸦冠城“人物”中找到摄政官伊索尔德，商议主线“鸦冠之誓”，亲口接过征粮敕令。','ravenhold/人物',crownActor+', '+reply('main')+', '+reply('act-audience'),s=>s.stage>0)
  ]),
  lesson('courier','把药送到白桦村','horse','ravenhold','驿站管事佩林','佩林的驿马伤了腿。替他跑一趟白桦村，学会看期限、沿路行军与当面交付。',[
    task('parcel','接下佩林的药匣','在鸦冠城“人物”中找佩林，打听“蜡封的药匣”。初次练习建议选四日送达，各选项下方标明了报酬、期限与失约代价。','ravenhold/人物','[data-talk-person="perrin"], '+reply('story-medicine')+', [data-reply^="accept-"]',s=>!!caravan(s)),
    task('arrive','率队抵达白桦村','点选白桦村并点击“率队前往”。队伍会自动寻路过桥与绕行山口；林地和雨天会放慢脚程，途中可变速或打开手记查看药匣。','ashford/人物',button('travel'),s=>!!caravan(s)&&at(s,'ashford')),
    task('deliver','亲手把药交给布芮达','在白桦村“人物”中与草药师布芮达谈药匣。收下脚费或把钱退还村民，均可完成这一课。','ashford/人物','[data-talk-person="brida"], '+reply('story-medicine')+', '+reply('paid')+', '+reply('gift'),s=>['paid','gift'].includes(caravan(s)?.ending))
  ]),
  lesson('estate','经营一座庄园','wheat','goldfield','谷仓管事玛尔塔','春季将尽，收粮队正停在金穗庄园。去市集补给、协助农事，再看看修好的谷仓如何带来夏季的第一笔田租。',[
    task('buy-stock','在市集买一批粮草','打开金穗庄园的“市集”，比较报价后购入 10 份粮草。','goldfield/市集',button('buy-stock'),(s,e)=>e?.type==='act'&&e.id==='buy-stock'&&e.site==='goldfield'),
    task('work','在庄园协助农事','到“领地”选择“协助农事”。随从赚取工钱与行粮，当地存粮与好感也会一并提高。','goldfield/领地',button('work'),s=>!!s.lastWork.goldfield),
    task('steward','与路过的收粮人交谈','从“领地名册”或大地图找到庄园收粮队，上前与收粮人布拉姆交谈并收下行粮（也可顺道打听他的去向）。','steward',command('meet')+', '+reply('service'),s=>s.npcs.some(n=>n.id==='bram'&&n.greetedDay>0)),
    task('repair','出资修缮庄园谷仓','在“领地”投入 70 银币修缮谷仓。不仅提升庄园产粮，次日起每日还会收到银币与随收成浮动的粮租。','goldfield/领地',button('estate'),s=>s.estate),
    task('rent','收到次日田租','回到大地图，点击右下角“继续战役”（或按空格）让日历翻至次日。每季七日，季节与天气会影响收成，田租与部队耗粮均在换日时结算。','clock','#pause, #speed',s=>held(s,'repair')&&s.day>s.tutorial.marks.repair),
    task('survey','查看庄园发展','点击庄园详情里的繁荣度或人口面板，查看产粮、七日成交与领地升降级条件。','goldfield/领地',button('estate-report'),(s,e)=>e?.type==='survey'&&e.site==='goldfield')
  ]),
  lesson('oath','效忠、征募与议政','banner','ravenhold','鸦冠城军需官','你带着六名随从，已攒够宣誓所需的威望。试一次正式募兵，再替领地颁布自己的第一道政令。',[
    task('hire','雇用三名独立佣兵','在鸦冠城“军务”支付 39 银币雇用三名独立佣兵。尚未效忠任何势力的自由骑手，可借此扩充战力。','ravenhold/军务',button('hire'),(s,e)=>e?.type==='act'&&e.id==='hire'),
    task('oath','向当地势力宣誓','在鸦冠城“领地”向瓦伦家族宣誓。正式战役中你也可以择主他家或自立鸦旗领；练习中的誓约仅在本课生效。','ravenhold/领地',button('swear'),(s,e)=>e?.type==='act'&&e.id==='swear'),
    task('recruit','从本家驻地招募正规兵','在本方势力聚落的“军务”招募当地随从。正规新兵从本家驻军中扣除；盟友领地保留独立兵源，不可直接征募。','home/军务',button('recruit'),(s,e)=>e?.type==='recruit'||e?.type==='act'&&e.id==='recruit'),
    task('decree','在家族议会颁布政令','点击左下角领主头像进入“家族议会”，在本家领地颁布赈济或征召政令（每季限颁一项）。','court',command('courtact:relief')+', '+command('courtact:levy'),s=>(s.court?.lastCouncil??-1)>=0),
    task('alliance','通过婚约或谈判结盟','可在家族议会缔结一桩婚约，或向外家赠礼至 30 好感后请求结盟。注意：盟约互不敌对并开放安置流民与赈济，但并不共享征兵权。','court','[data-command^="courtact:marry"]',s=>Object.values(s.relations).some(Boolean))
  ]),
  lesson('field','指挥野战与晋升','swords','ravenhold','随军教习','赤枪游骑正在驿道上出没。借给你的步兵和弓手已准备就绪，战后可用参战老兵的个人经验进行晋升。',[
    task('scout','查探赤枪游骑','打开底栏“战场军情”找到赤枪游骑，查看敌我距离与战力，再选择追踪截击或就近迎战。','scouts',command('npc:redlance'),(s,e)=>e?.type==='scout'&&e.id==='redlance'||fieldResult(s,e)),
    task('field','下达军令并打赢野战','接近赤枪游骑后布阵迎战。选中“全军”，点击“列阵推进”或“冲锋”下达军令，再按“开始交战”直至取胜。','enemy',redlance+', .ride-field [data-order="advance"], .ride-field [data-accept]',(s,e)=>fieldResult(s,e)&&e.result.outcome==='victory'&&e.result.report.orders>0),
    task('promotion','晋升一名参战老兵','进入“战场军情 → 兵种晋升”，选中经验达标的一阶兵种并选择分支。乡勇可晋升为剑盾步兵、长枪兵、弓箭手或重装骑士。','training','[data-command^="promote:"]:not(:disabled)',(s,e)=>e?.type==='promote')
  ]),
  lesson('siege','突破西风关','castle','ravenhold','围城教习','辎重队已在鸦冠城等候。西风关驻有十四名守军，步兵无法徒手越墙，须先备齐器械打开城防。',[
    task('engine','购置一架攻城器械','在鸦冠城“军务”置办一架冲车或云梯。冲车用于撞破城门，云梯用于夺取墙头。','ravenhold/军务',button('build-ram')+', '+button('build-ladder'),(s,e)=>e?.type==='act'&&['build-ram','build-ladder'].includes(e.id)),
    task('take','攻破城防并夺取内堡','率队前往西风关，在“军务”选择“围攻城池”。开战后先推进冲车或架设云梯，通道打开后再下令“突入内堡”夺旗。','westgate/军务',button('conquer')+', [data-siege="storm"]:not(:disabled)',(s,e)=>siegeResult(s,e,false)&&e.result.report?.siege?.keepTaken),
    task('claim','查看失地一方的态度','打开“领地名册 → 势力外交”，查看灰杉家族的好感骤降与收复军动向。','diplomacy',command('diplomacy'),(s,e)=>e?.type==='diplomacy'&&s.sites.westgate.faction===walen)
  ]),
  lesson('defense','守住夺下的关隘','shield','westgate','西风关关防教习','你已入主西风关。灰杉家族正在邻境集结收复军，先充实守军，再静待敌军兵临城下。',[
    task('reinforce','留下四名随从驻防','在西风关“军务”选择“留下四人驻防”，将这些士兵编入城中守军。','westgate/军务',button('reinforce'),(s,e)=>e?.type==='act'&&e.id==='reinforce'&&e.site==='westgate'),
    task('column','等候收复军出动','关闭名册并继续推进时间（按空格或右下角按钮）。次日灰杉家族将发出收复令，可在“势力外交”追踪敌军。本课请留在关内。','clock','#pause, #speed',s=>s.npcs.some(n=>n.reclaim&&n.target==='westgate')),
    task('repulse','在西风关亲自击退反攻','留在关内继续推进时间。收复军抵达后选择亲自迎战，灵活调度守门、守墙，城防若破则回防内堡守住军旗。','guard',command('fight:reclaim-westgate')+', [data-siege="gate"], [data-siege="keep"]',(s,e)=>siegeResult(s,e,true))
  ]),
  lesson('voyage','第一次跨港贸易','port','saltport','领航员埃尔莎','你还没有船。先在潮汐港船坞买下圆帆商船“晨潮号”，再运一批织布北上北灯港，完成第一笔跨港海贸。',[
    task('cargo','在潮汐港买入织布','在潮汐港“市集”买入 5 份织布。在目的港卖出前，货物会随队携带。','saltport/市集',button('buy-cloth'),(s,e)=>e?.type==='act'&&e.id==='buy-cloth'&&e.site==='saltport'),
    task('embark','购船并登船出海','在潮汐港点“港务与船坞”，切到“船队与船坞”，向塞拉买下“晨潮号”（或购置任意船只），再点“登上船队”。有了船、从港口登船，队伍才会化作船队。','shipyard',command('seaCharter')+', '+command('seaBuy:cog')+', '+command('seaEmbark'),s=>s.sea.aboard&&s.sea.claimed),
    task('land','驶到北灯港并下船','在“诸国舆图”选择“驶向北灯港”，抵近泊位后点选“下船进港”，船队会停泊于此。','crossing',command('seaGo:northhaven')+', '+command('seaDock')+', '+button('dock'),s=>held(s,'embark')&&inPort(s,'northhaven')),
    task('sell','在北灯港出售织布','打开北灯港“市集”售出 5 份织布，赚取跨港差价。','northhaven/市集',button('sell-cloth'),(s,e)=>e?.type==='act'&&e.id==='sell-cloth'&&e.site==='northhaven'&&inPort(s,'northhaven'))
  ]),
  lesson('naval','指挥护航舰队','port','saltport','潮汐港水师教习','黑鳍掠夺船团正在港外游弋。用拨给船坞的银币添置战舰，率护航船队打赢一场海战。',[
    task('warship','购置长桨战舰或重帆舰','在潮汐港点“港务与船坞”，切到“船队与船坞”，购买长桨战舰或楼式重帆舰，编成你的护航船队。','shipyard',command('seaBuy:galley')+', '+command('seaBuy:carrack'),s=>s.sea.ships.some(h=>h.kind==='galley'||h.kind==='carrack')),
    task('sail','率舰队出港','在船坞点击登船出海。航行时可在“海上船讯”中查看各支船队动向并展开追截。','harbor',command('seaEmbark'),s=>s.sea.aboard),
    task('naval','发出旗语并打赢海战','在“海上船讯”中追截黑鳍掠夺船团并迎战。开战前先选择“旗舰信号”向僚舰发令，再点“升帆交战”；交战中亦可亲自掌舵与齐射。','pirate',command('seaPursue:blackfin')+', '+command('seaFight:blackfin')+', .nv-battle [data-signal="advance"], .nv-battle [data-commit]',(s,e)=>atSeaBattle(e)&&e.result.orders>0)
  ]),
  lesson('crown','带王冠回家','crown','frostwatch','王印保管人鲁娜','你携两枚盟印抵达霜峭堡。北境领主愿意坐下来谈判，鸦冠厅的诸侯正静候佳音。',[
    task('crown','在霜峭堡取得王冠','在霜峭堡“人物”中找鲁娜商议主线。支付 95 银币即可赎还王冠并保全守军，也可凭实力强攻夺堡。','frostwatch/人物','[data-talk-person="runa"], '+reply('main')+', '+reply('act-pact'),s=>s.stage>=6),
    task('return','将王冠带回鸦冠城','点选鸦冠城并率队南返。打开任务手记可随时确认最后一位要会见的人物。','ravenhold/人物',button('travel'),s=>s.stage>=6&&at(s,'ravenhold')),
    task('coronation','在鸦冠厅接受加冕','抵达鸦冠城后与摄政官伊索尔德会面，举行加冕典礼。典礼结束后，即可回到正式战役，亲手走出自己的称王之路。','ravenhold/人物',crownActor+', '+reply('main')+', '+reply('act-crown'),s=>s.won)
  ])
];
const byId=new Map(LESSONS.map(l=>[l.id,l]));
export const getLesson=id=>byId.get(id);
export const lessonKey=id=>'crown-chronicles.tutorial.v1.'+id;
export const lastLessonKey='crown-chronicles.tutorial.last';

export function currentTask(s){
  const t=s.tutorial;
  return getLesson(t?.id)?.steps.find(step=>!Object.hasOwn(t.marks,step.id));
}
export function recordLesson(s,event){
  const t=s.tutorial,course=getLesson(t?.id);
  if(!course)return false;
  let changed=false;
  for(const step of course.steps){
    if(Object.hasOwn(t.marks,step.id))continue;
    if(step.achieved?step.achieved(s,event):event?.type===step.id){
      t.marks[step.id]=s.day;changed=true;
    }
  }
  if(changed&&!currentTask(s))t.certified=true;
  return changed;
}
export function lessonStateValid(state,id){
  const course=getLesson(id),t=state?.tutorial;
  if(!course||t?.id!==id||typeof t.certified!=='boolean'||!t.marks||typeof t.marks!=='object'||Array.isArray(t.marks))return false;
  return Object.entries(t.marks).every(([key,day])=>course.steps.some(step=>step.id===key)&&Number.isSafeInteger(day)&&day>0&&day<=state.day)&&
    (t.certified||Object.keys(t.marks).length<course.steps.length);
}

export function newLesson(id,certified=false){
  const course=getLesson(id);
  if(!course)throw Error('没有这节新手课程。');
  const g=createGame(),s=g.state,p=s.player,site=sites[course.site];
  if(site.id!=='ravenhold')Object.assign(p,{at:site.id,x:site.x,z:site.z});
  s.tutorial={id,marks:{},certified};s.speed=0;s.player.gear=emptyGear();
  if(id!=='arrival'){s.stage=1;p.renown=18;p.silver=260;p.food=80;}
  if(['field','siege','defense','crown'].includes(id))p.faction=walen;
  if(id==='estate'||id==='defense')s.time=21;
  if(id==='estate'){
    s.day=7;
    const steward=s.npcs.find(n=>n.id==='bram');
    Object.assign(steward,{x:site.x+2,z:site.z,route:[],wait:95});
  }
  if(['field','siege','defense'].includes(id)){
    enlistTroops(s,'levy',id==='field'?12:18);enlistTroops(s,'bowman',id==='field'?6:12);
    enlistTroops(s,'swordsman',id==='field'?3:10);p.morale=96;
  }
  if(id==='field'){
    const foe=s.npcs.find(n=>n.id==='redlance');
    Object.assign(foe,{x:p.x-11,z:p.z+2,route:[],wait:20,strength:8,morale:68});
  }
  if(id==='siege')s.sites.westgate.garrison=14;
  if(id==='defense'){
    transferSettlement(s,sites.westgate,walen,30,true,true);
    s.sites.frostwatch.garrison=32;
  }
  if(id==='voyage'||id==='naval'){
    const pirate=s.sea.fleets.find(f=>f.role==='pirate');
    if(id==='voyage')pirate.grace=300;
    else{Object.assign(pirate,{x:71,z:-19,wait:18});pirate.ships[0].hp=54;}
  }
  if(id==='crown')s.stage=5;
  s.logs=[{id:s.nextLog++,day:s.day,kind:'quest',text:'新手教程 · '+course.title+'。'+course.brief}];
  return g;
}
