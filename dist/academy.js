// Each lesson runs in its own campaign. Only successful game actions and observable outcomes earn a mark.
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
  lesson('arrival','认路与领令','locate','ravenhold','摄政官伊索尔德','从鸦冠城南门起步。找到自己的队伍，翻开手记，再亲口接过第一道敕令。',[
    task('locate','在地图上定位自己','点击地图工具中的“定位领主”。可以拖动地图，或用滚轮、双指缩放，再点定位回到队伍。','map','[data-map="locate"]'),
    task('journal','查看当前主线','打开底栏的“任务手记”，找到当前目标和要会见的人。','journal','[data-section="quest"]'),
    task('audience','从伊索尔德手中接令','在鸦冠城的“人物”中找伊索尔德，谈“鸦冠之誓”，选择接过敕令。','ravenhold/人物',crownActor+', '+reply('main')+', '+reply('act-audience'),s=>s.stage>0)
  ]),
  lesson('courier','把药送到白桦村','horse','ravenhold','驿站管事佩林','佩林的驿马伤了腿。替他跑一趟，学会看期限、沿路行军和当面交付。',[
    task('parcel','接下佩林的药匣','去鸦冠城找佩林，打听“蜡封的药匣”。第一次可选四天送达，脚费和失约代价写在答复下面。','ravenhold/人物','[data-talk-person="perrin"], '+reply('story-medicine')+', [data-reply^="accept-"]',s=>!!caravan(s)),
    task('arrive','率队抵达白桦村','在白桦村的地点详情选择“率队前往”。队伍会寻找桥梁和山口。林地和雨天会减慢行军，途中可变速或打开手记查看药匣。','ashford/人物',button('travel'),s=>!!caravan(s)&&at(s,'ashford')),
    task('deliver','亲手把药交给布芮达','与草药师布芮达谈药匣。收下脚费或将钱留给村民，都能完成这一课。','ashford/人物','[data-talk-person="brida"], '+reply('story-medicine')+', '+reply('paid')+', '+reply('gift'),s=>['paid','gift'].includes(caravan(s)?.ending))
  ]),
  lesson('estate','经营一座庄园','wheat','goldfield','谷仓管事玛尔塔','春季将尽，收粮队停在金穗庄园。去市集补给、和佃户一起劳作，再看看修好的粮仓如何带来夏季的第一笔田租。',[
    task('buy-stock','在市集买一批粮草','打开金穗庄园的“市集”，比较报价后购买 10 粮草。','goldfield/市集',button('buy-stock'),(s,e)=>e?.type==='act'&&e.id==='buy-stock'&&e.site==='goldfield'),
    task('work','在庄园协助农事','到“领地”选择“协助农事”。随从获得工钱，当地粮仓也会增加存粮。','goldfield/领地',button('work'),s=>!!s.lastWork.goldfield),
    task('steward','与路过的收粮人交谈','从领地名册找到收粮队，上前与布拉姆交谈，领两份行粮。也可以先问他下一站去哪儿。','steward',command('meet')+', '+reply('service'),s=>s.npcs.some(n=>n.id==='bram'&&n.greetedDay>0)),
    task('repair','出资修缮庄园谷仓','从“领地”投入 70 银币修缮谷仓。今后每天都会收到银币和随收成变化的粮租。','goldfield/领地',button('estate'),s=>s.estate),
    task('rent','收到次日田租','回到大地图，点击“继续战役”让日历翻到次日。每季七日，天气和季节会改变收成。田租和部队耗粮都在换日时结算。','clock','#pause, #speed',s=>held(s,'repair')&&s.day>s.tutorial.marks.repair),
    task('survey','查看庄园发展','点击庄园详情里的繁荣度或人口，查看产粮、交易和领地升降级的条件。','goldfield/领地',button('estate-report'),(s,e)=>e?.type==='survey'&&e.site==='goldfield')
  ]),
  lesson('oath','效忠、征募与议政','banner','ravenhold','鸦冠城军需官','你带着六名随从，已经挣得宣誓所需的威望。试一次正式的征兵，再替领地作出自己的决定。',[
    task('hire','雇用三名独立佣兵','在鸦冠城的“军务”支付 39 银币雇用佣兵。自由骑手可以通过这种方式扩充队伍。','ravenhold/军务',button('hire'),(s,e)=>e?.type==='act'&&e.id==='hire'),
    task('oath','向当地势力宣誓','在鸦冠城的“领地”向瓦伦家族宣誓。正式战役也可以自立，练习中的誓约只在本课生效。','ravenhold/领地',button('swear'),(s,e)=>e?.type==='act'&&e.id==='swear'),
    task('recruit','从本家驻地招募正规兵','在所属势力聚落的“军务”招募当地随从。新兵从驻军中扣除，盟友的村镇也有自己的兵源。','home/军务',button('recruit'),(s,e)=>e?.type==='recruit'||e?.type==='act'&&e.id==='recruit'),
    task('decree','在家族议会颁布政令','打开领主头像中的“家族议会”。在本家领地选择赈济或征召，每季可以颁布一项政令。','court',command('courtact:relief')+', '+command('courtact:levy'),s=>(s.court?.lastCouncil??-1)>=0),
    task('alliance','通过婚约或谈判结盟','可在家族议会选择一桩婚约，也可向外家领主赠礼并谈判结盟。盟约与征兵权是两回事。','court','[data-command^="courtact:marry"]',s=>Object.values(s.relations).some(Boolean))
  ]),
  lesson('field','指挥野战与晋升','swords','ravenhold','随军教习','赤枪游骑在驿道上活动。借给你的步兵和弓手已准备好，战后可用老兵的个人经验晋升。',[
    task('scout','查探赤枪游骑','在“战场军情”找赤枪游骑，查看敌我距离和兵力，再选择追踪截击或迎战。','scouts',command('npc:redlance'),(s,e)=>e?.type==='scout'&&e.id==='redlance'||fieldResult(s,e)),
    task('field','下达军令并打赢野战','接近赤枪游骑后迎战。选择全军，按“列阵推进”或“冲锋”，再按“开始交战”，直到战报显示胜利。','enemy',redlance+', .ride-field [data-order="advance"], .ride-field [data-accept]',(s,e)=>fieldResult(s,e)&&e.result.outcome==='victory'&&e.result.report.orders>0),
    task('promotion','晋升一名参战老兵','在“战场军情 → 兵种晋升”选择有可晋升士兵的一阶兵种，再选分支。乡勇可以升为剑盾步兵或长枪兵。','training','[data-command^="promote:"]:not(:disabled)',(s,e)=>e?.type==='promote')
  ]),
  lesson('siege','突破西风关','castle','ravenhold','围城教习','辎重队在鸦冠城等候。西风关起初驻有十四名练习守军，必须先为步兵打开城防。',[
    task('engine','购置一架攻城器械','在鸦冠城的“军务”置办冲车或云梯。冲车破门，云梯上墙。','ravenhold/军务',button('build-ram')+', '+button('build-ladder'),(s,e)=>e?.type==='act'&&['build-ram','build-ladder'].includes(e.id)),
    task('take','攻破城防并夺取内堡','前往西风关，在“军务”围攻城池。开战后推进冲车或架设云梯，打通后下令“突入内堡”。','westgate/军务',button('conquer')+', [data-siege="storm"]:not(:disabled)',(s,e)=>siegeResult(s,e,false)&&e.result.report?.siege?.keepTaken),
    task('claim','查看失地一方的态度','在“领地名册 → 势力外交”查看灰杉家族的好感变化和收复令。','diplomacy',command('diplomacy'),(s,e)=>e?.type==='diplomacy'&&s.sites.westgate.faction===walen)
  ]),
  lesson('defense','守住夺下的关隘','shield','westgate','西风关守备官','你已驻守西风关。灰杉家族正在邻境集兵，准备好守军，等他们来到城下。',[
    task('reinforce','留下四名随从驻防','在西风关“军务”中选择“留下四人驻防”。这些士兵将加入守城军。','westgate/军务',button('reinforce'),(s,e)=>e?.type==='act'&&e.id==='reinforce'&&e.site==='westgate'),
    task('column','等候收复军出动','关闭名册，在地图上继续时间。次日会发出收复令，来军可以在势力外交中追踪。本课留在西风关。','clock','#pause, #speed',s=>s.npcs.some(n=>n.reclaim&&n.target==='westgate')),
    task('repulse','在西风关亲自击退反攻','留在关内并继续时间。收复军抵达后选择亲自迎战，守住城门或城墙，突破后回防内堡。','guard',command('fight:reclaim-westgate')+', [data-siege="gate"], [data-siege="keep"]',(s,e)=>siegeResult(s,e,true))
  ]),
  lesson('voyage','第一次跨港贸易','port','saltport','领航员埃尔莎','潮汐港的码头有一艘为你准备的商船。把一批织布运往北灯港，完成第一笔海贸。',[
    task('cargo','在潮汐港买入织布','在潮汐港“市集”买入 5 份织布。在目的港出售前，这批货会随队携带。','saltport/市集',button('buy-cloth'),(s,e)=>e?.type==='act'&&e.id==='buy-cloth'&&e.site==='saltport'),
    task('embark','领取商船并登船','在“东境航海”选择“领取首艘商船并登船”。海图上可以查看港口与礁群。','harbor',command('seaEmbark'),s=>s.sea.aboard&&s.sea.claimed),
    task('land','驶到北灯港并下船','在沿岸海图选择“驶向北灯港”。到泊位后选择“下船进港”，船队会停在这里。','crossing',command('seaGo:northhaven')+', '+command('seaDock')+', '+button('dock'),s=>held(s,'embark')&&inPort(s,'northhaven')),
    task('sell','在北灯港出售织布','从北灯港“市集”售出 5 份织布，收下当地市价的货款。','northhaven/市集',button('sell-cloth'),(s,e)=>e?.type==='act'&&e.id==='sell-cloth'&&e.site==='northhaven'&&inPort(s,'northhaven'))
  ]),
  lesson('naval','指挥护航舰队','port','saltport','潮汐港水师教习','黑鳍掠夺船团在港外游荡。用拨给船坞的银币购置战舰，指挥僚舰打一次海战。',[
    task('warship','购置长桨战舰或重帆舰','在“东境航海 → 船队与船坞”购买长桨战舰或楼式重帆舰。晨潮号会随新舰一同编入船队。','shipyard',command('seaBuy:galley')+', '+command('seaBuy:carrack'),s=>s.sea.ships.some(h=>h.kind==='galley'||h.kind==='carrack')),
    task('sail','率舰队出港','从船坞登船。可以通过海上船讯选择目标，追截附近的船队。','harbor',command('seaEmbark'),s=>s.sea.aboard),
    task('naval','发出旗语并打赢海战','在船讯中追截黑鳍掠夺船团，接近后迎战。开战前向僚舰发出旗语，再“升帆交战”。旗舰也能亲自掌舵和齐射。','pirate',command('seaPursue:blackfin')+', '+command('seaFight:blackfin')+', .nv-battle [data-signal="advance"], .nv-battle [data-commit]',(s,e)=>atSeaBattle(e)&&e.result.orders>0)
  ]),
  lesson('crown','带王冠回家','crown','frostwatch','王印保管人鲁娜','你带着两枚盟印抵达霜峭堡。北境领主愿意谈判，鸦冠城的诸侯正等着消息。',[
    task('crown','在霜峭堡取得王冠','与鲁娜谈主线。花 95 银币赎回王冠即可保全守军，也可凭实力选择别的办法。','frostwatch/人物','[data-talk-person="runa"], '+reply('main')+', '+reply('act-pact'),s=>s.stage>=6),
    task('return','将王冠带回鸦冠城','点选鸦冠城，率队返回。手记会标出最后一位要会见的人。','ravenhold/人物',button('travel'),s=>s.stage>=6&&at(s,'ravenhold')),
    task('coronation','在鸦冠厅接受加冕','与伊索尔德谈主线，选择举行加冕典礼。典礼结束后可以回正式战役，亲自选择一条通往王冠的路。','ravenhold/人物',crownActor+', '+reply('main')+', '+reply('act-crown'),s=>s.won)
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
  s.tutorial={id,marks:{},certified};s.speed=0;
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
