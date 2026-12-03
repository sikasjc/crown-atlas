import {changeFavor,standing} from './diplomacy.js';
import {RESIDENTS} from './residents.js';

export const STORIES={
  medicine:{title:'蜡封的药匣',tag:'限时递送',summary:'驿马伤腿，替佩林将铜扣药匣亲手送往白桦村',giver:'perrin',receiver:'brida',item:'铜扣药匣',icon:'horse',
    opening:'白桦村的布芮达托我取一匣药。我答应亲自跑一趟，谁知驿马伤了腿。你能亲手交给她吗？袋子里的钱，是村里几户人家凑的脚费。',
    question:'她怎么知道是你托我去的？',answer:'匣底有个歪歪扭扭的“佩”字，是我小时候刻的。布芮达是我姐姐，一看就认得。',
    offers:{steady:{label:'我走大路，四日之内送到。',days:4},express:{label:'我今晚赶路，明日收工前送到。',days:2}},
    outcomes:['paid','gift'],failure:{renown:-2,favor:-6},
    failed:{giver:'姐姐等急了，又托车夫捎了一匣。我替她垫了第二趟脚费。那匹马的腿倒是好了。',receiver:'药是过路的车夫捎来的。下回若是赶不及，托人给我递句话，我好早点想办法。'}},
  seed:{title:'水磨的种粮',tag:'限时筹粮',summary:'水磨断轴，为芦泽村筹措 12 份粮草以保谷种',giver:'marta',receiver:'toma',icon:'wheat',
    opening:'芦泽村的磨轴裂了。托马打算修好就把谷种磨来充饥。你若能替他找来十二份粮，明年春天还有种子可播。我托他留好了你的脚钱。',
    question:'一定得从这里带粮去吗？',answer:'哪里的粮都一样。如果你到了才发现口袋空了，村里也有粮贩。替托马付了钱，他一样认这份情。',
    offers:{supply:{label:'我去凑这十二份粮。',days:5}},outcomes:['grain','funded'],failure:{renown:-1,favor:-5},
    failed:{giver:'托马叫人捎话，说水磨能转了，种袋也拆了。等开春，我得替他找别的种子。',receiver:'那天等面粉的人排到了河边。我只好把种袋拆了。等春天来了，再想春天的办法吧。'}},
  accounts:{title:'盐册上的空名',tag:'查账调查',summary:'船工遭欠薪，赴西风关查证关税底册签名',giver:'sela',receiver:'oswin',icon:'book',
    opening:'船坞十二个人，只有十一份工钱。柜上说第十二个人没来过。我亲自把他从水里拉上来过。去西风关找奥斯温，关税底册里有那天的签名。',
    question:'你为什么不能亲自去？',answer:'我在港里作保，船下水以前不能走。你把账页带回来，我只要那人拿到他应得的一份。',
    offers:{audit:{label:'我去西风关查底册。',days:0}},outcomes:['returned','bribe'],failure:{renown:-1,favor:-4},
    failed:{giver:'那一页终究没从关上拿回来。大伙儿各让出几枚银币，好歹让他能带点钱回家。',receiver:'港里来的人说，这份工钱最后是船工们自己凑的。那天的签名还在我册子里。'}},
  riders:{title:'驿道上的赤枪',tag:'限时悬赏',summary:'粮车被劫，率队在野战中击退驿道赤枪游骑',giver:'oswin',receiver:'oswin',icon:'swords',
    opening:'两辆空车回来了，载着粮的那辆没有。车辙尽头捡到了赤枪游骑的断旗。把他们从驿道上赶走，我给你七天。胜了，回值房领赏。',
    question:'怎样让你相信他们真的退了？',answer:'关外有我的哨兵。他会看着交锋。只要是你带队击退赤枪游骑，回报会比你先到。',
    offers:{patrol:{label:'我接下这道悬赏。',days:7}},outcomes:['bounty'],failure:{renown:-2,favor:-4},
    failed:{giver:'我另雇了一队护卫。出关的车夫现在都得多掏几个子儿，才能带着粮车上路。'}}
};
const outcomeNames={paid:'送达药匣',gift:'送药并谢绝脚费',grain:'保住种粮',funded:'出资购粮',returned:'送还账页',bribe:'收下封口费',bounty:'肃清驿道',expired:'逾期失约',abandoned:'主动解约'};
const resources={silver:'银币',food:'粮草',renown:'威望'};
const signed=n=>(n>0?'+':'')+n;
const quote=(terms)=>Object.keys(resources).filter(k=>terms[k]).map(k=>resources[k]+' '+signed(terms[k]));
function termText(terms,house){
  const parts=quote(terms);
  if(terms.favor)parts.push(house+'好感 '+signed(terms.favor));
  if(terms.stock)parts.push('芦泽村存粮 +'+terms.stock);
  return parts.join(' · ');
}
function effects(id,ending,path){
  if(ending==='expired'||ending==='abandoned')return STORIES[id].failure;
  switch(ending){
    case 'paid':return {silver:path==='express'?48:32,renown:path==='express'?3:2,favor:4};
    case 'gift':return {renown:5,favor:9};
    case 'grain':return {food:-12,silver:48,renown:2,favor:6,stock:12};
    case 'funded':return {silver:-24,renown:4,favor:8,stock:12};
    case 'returned':return {silver:52,renown:3,favor:8};
    case 'bribe':return {silver:68,renown:-3,favor:-12};
    case 'bounty':return {silver:70,renown:4,favor:8};
  }
}
const initialEnding={medicine:'paid',seed:'grain',accounts:'returned',riders:'bounty'};
export function agreementTerms(id,{path,patron,due}){
  return '履约报酬：'+termText(effects(id,initialEnding[id],path),patron)+'；'+(due?'逾期或解约':'主动解约')+'代价：'+termText(STORIES[id].failure,patron)+'。';
}
const lastWords={
  paid:'这个歪字……佩林把我的旧匣子找回来了。麻烦你把脚费带走。我得先把这几包药分下去。',gift:'那我把这袋钱还给凑钱的人。等我弟弟来了，我会说，是你让他守住了自己的诺言。',
  grain:'数过了，十二份。我现在就给种袋重新扎口。明年第一捧面粉，我替你留着。',funded:'这笔钱够村里买十二份粮。我让粮贩把袋子放在秤上，种袋今天不用拆了。',
  returned:'就是这个十字签名，他的右手摔过才写成这样。明天发钱的时候，我亲自叫他的名字。',bribe:'钱就在桌上。账页留在这儿。回港以后，塞拉问起来，你自己跟她说。',
  bounty:'探马比你早到了半日。那辆粮车已经进关。赏银归你，今晚值哨的人能歇一班。'
};

export function restoreStories(state,factions){
  if(state.stories===undefined)state.stories={};
  const book=state.stories;
  if(!book||typeof book!=='object'||Array.isArray(book))throw Error('人物委托存档无效。');
  for(const [id,r] of Object.entries(book)){
    const q=Object.hasOwn(STORIES,id)&&STORIES[id];
    const offer=q&&r&&Object.hasOwn(q.offers,r.path)&&q.offers[r.path];
    const validPhase=r&&(r.phase==='active'||r.phase==='closed'||(r.phase==='return'&&['riders','accounts'].includes(id)));
    if(!offer||!validPhase||!factions.includes(r.patron)||!Number.isSafeInteger(r.since)||r.since<1||r.since>state.day||
        r.due!==(offer.days?r.since+offer.days-1:0))throw Error('人物委托记录无效。');
    if(r.phase==='closed'&&(![...q.outcomes,'expired','abandoned'].includes(r.ending)||!Number.isSafeInteger(r.ended)||r.ended<r.since||r.ended>state.day||typeof r.receipt!=='string'))throw Error('人物委托结局无效。');
  }
}
export function deadlineText(r,day){
  if(!r?.due)return '不限期限';
  return '第 '+r.due+' 日截止'+(r.phase==='closed'?'':r.due===day?' · 今日截止':' · 余 '+Math.max(0,r.due-day)+' 日');
}
export function objective(id,r){
  const q=STORIES[id];
  if(!r)return {person:q.giver,text:'向'+RESIDENTS[q.giver].name+'打听'};
  if(r.phase==='closed')return {person:q.giver,text:outcomeNames[r.ending]};
  if(id==='accounts'&&r.phase==='return')return {person:'sela',text:'把盖印的账页带回潮汐港，交给塞拉'};
  if(id==='riders')return r.phase==='return'?{person:'oswin',text:'回西风关向奥斯温领取赏金'}:{party:'redlance',text:'在野战中亲自带队击退赤枪游骑'};
  return {person:q.receiver,text:{medicine:'把铜扣药匣亲手交给白桦村的布芮达',seed:'到芦泽村向托马交付 12 粮草，或出资 24 银币购粮',accounts:'在西风关与奥斯温核对关税底册'}[id]};
}
export function storyItem(id,r){
  if(!r||r.phase==='closed')return '';
  if(id==='medicine')return '铜扣药匣';
  if(id==='accounts'&&r.phase==='return')return '盖印的账页';
  if(id==='riders'&&r.phase==='return')return '关防哨兵的捷报';
  return '';
}
export function storiesFor(state,person){
  return Object.keys(STORIES).filter(id=>{
    const q=STORIES[id],r=state.stories[id];
    return q.giver===person||r&&q.receiver===person;
  });
}
function settle(s,id,ending,record){
  const r=s.stories[id],q=STORIES[id],t=effects(id,ending,r.path),actual={};
  for(const k of Object.keys(resources)){
    if(!t[k])continue;
    const before=s.player[k];s.player[k]=Math.max(0,before+t[k]);actual[k]=s.player[k]-before;
  }
  const old=standing(s,r.patron);actual.favor=changeFavor(s,r.patron,t.favor)-old;
  if(t.stock){s.sites.reedmoor.stock+=t.stock;actual.stock=t.stock;}
  r.phase='closed';r.ending=ending;r.ended=s.day;r.receipt=termText(actual,r.patron)||'资源与好感均已达界限';
  const message=q.title+' · '+outcomeNames[ending]+'。'+r.receipt+'。';
  record(s,message,'contract');
  return {ok:true,changed:true,line:lastWords[ending]||q.failed.giver,notice:message};
}
export function expireStories(state,record){
  for(const [id,r] of Object.entries(state.stories)){
    if(r.phase!=='closed'&&r.due&&state.day>r.due)settle(state,id,'expired',record);
  }
}
export function witnessBattle(state,battle,result,record){
  const r=state.stories.riders;
  if(r?.phase!=='active'||battle.enemyId!=='redlance'||result.outcome!=='victory'||!result.report?.engaged)return '';
  r.phase='return';const line='关防哨兵记下了赤枪游骑的败退，回西风关向奥斯温领取赏金。';record(state,line,'contract');return ' '+line;
}
export function rememberedLine(s,id,person){
  const r=s.stories[id],q=STORIES[id];
  if(!r||r.phase!=='closed')return '';
  if(r.ending==='expired'||r.ending==='abandoned')return person===q.giver?q.failed.giver:q.failed.receiver;
  if(r.ending==='bribe'&&person==='sela')return '西风关来过两趟人，谁也没带回那一页。船工们凑了自己的钱给他。你收的那一份，我也听说了。';
  if(id==='medicine'&&person==='perrin')return r.ending==='gift'?'姐姐叫人捎话，说你连脚费都没拿。我把这件事记在驿册的第一页了。':'姐姐把空匣子捎回来了。她说你送到的时候，屋里那壶水还温着。';
  if(id==='seed'&&person==='marta')return '托马来报过数了。那十二份谷种还在，他托我跟你道一声谢。';
  if(id==='accounts'&&person==='oswin'&&r.ending==='returned')return '那张账页已经当着船工们的面念过了。现在谁抹掉一个名字，都得留上自己的。';
  return {paid:'药都分下去了。还有人来问，那位送药的骑手下回什么时候过村。',gift:'村里人后来拿那袋脚费补了一扇漏风的窗。你下回进晒药棚，就不会再觉得冷了。',
    grain:'种袋上的绳结还是那天你看着我系的。等开春，我带你去看第一行新苗。',funded:'粮贩写的那张收据，我夹在账本里。孩子们问种袋怎么留下的，我就翻给他们看。',
    returned:'发钱那天，他的孩子也来了。我把那一份工钱当着大伙儿的面数清楚了。',bribe:'那本册子还在原处。港里来的船工经过值房时，已经不肯再进门了。',
    bounty:'今早又有一辆粮车过关。孩子们坐在车尾，你替他们赶走赤枪游骑的事，他们还记得。'}[r.ending];
}

// All transactions below are rebuilt from the live campaign when a reply is chosen.
export function storyScene(s,id,person,record){
  const q=STORIES[id],r=s.stories[id],options=[],patron=r?.patron||s.sites[RESIDENTS[q.giver].site].faction;
  const add=(key,label,note,act,reason='')=>options.push({key,label,note,act,reason});
  const end=(key,label,reason='')=>add(key,label,termText(effects(id,key,r.path),patron),()=>settle(s,id,key,record),reason);
  let line;
  if(!r){
    line=q.opening;
    for(const [path,offer] of Object.entries(q.offers)){
      const due=offer.days?s.day+offer.days-1:0;
      const terms=agreementTerms(id,{path,patron,due});
      add('accept-'+path,offer.label,(due?'第 '+due+' 日前完成（含今日共 '+offer.days+' 日）':'不限期限')+' · '+terms,()=>{
        const entry={phase:'active',path,patron,since:s.day,due};s.stories[id]=entry;
        const next=objective(id,entry).text;
        record(s,'答应'+RESIDENTS[q.giver].name+'办理「'+q.title+'」：'+next+'。','contract');
        return {ok:true,changed:true,line:{medicine:'给，搭扣要朝上。你告诉她，小马已经肯吃草了，别惦记。',seed:'那我把最后一袋种粮扎好。到了水磨边，喊托马的名字就行。',accounts:'认准值房里的蓝线装订册。上面的印泥干得慢，别叠了。',riders:'路上小心。你可以从战场军情追踪他们。回来时，我会在这里。'}[id],notice:next+'（'+deadlineText(entry,s.day)+'）'};
      });
    }
  }else if(r.phase==='closed')line=rememberedLine(s,id,person);
  else{
    const atGoal=objective(id,r).person===person;
    line=atGoal?{medicine:'这是我弟弟的字。你把药匣递给我，脚费就在门后的小袋里。',seed:'你看，种粮的封绳还在。带了粮就上秤。若想向村里的粮贩买，也还来得及。',accounts:r.phase==='return'?'找到了？你把那一页摊在这里，让干活的人自己认签名。':'册上有名字，钱却没有发。这一页你可以拿走。也可以把它留给我，桌上这只钱袋就是你的。',riders:'我接到了哨兵的捷报。赏银点过了，你数数看。'}[id]:
      ({medicine:'药匣带好了吗？白桦村的晒药棚就在村口，布芮达会等你。',seed:'粮草得交到托马手上。还有袋子要称的话，你可以在这里补给。',accounts:'账页在西风关值房。没有那页签名，到柜上也只是各说各话。',riders:'还没接到哨兵的捷报。赤枪游骑在外面活动，斥候能替你追踪。'}[id]);
    if(atGoal&&id==='medicine'){end('paid','把药匣交给她，收下脚费');end('gift','把药匣交给她，脚费退还村民');}
    if(atGoal&&id==='seed'){
      end('grain','把 12 份粮草放上秤',s.player.food<12?'尚缺 '+(12-s.player.food)+' 粮草（需 12 粮草）':'');
      end('funded','我出资 24 银币，请村里粮贩当天交粮',s.player.silver<24?'尚缺 '+(24-s.player.silver)+' 银币（需 24 银币）':'');
    }
    if(atGoal&&id==='accounts'&&r.phase==='active'){
      add('copy','取走盖印的账页','带回潮汐港交予塞拉 · 履约可得 '+termText(effects('accounts','returned',r.path),patron),()=>{r.phase='return';const next=objective(id,r).text;record(s,'取得盖印的账页。'+next+'。','contract');return {ok:true,changed:true,line:'拿着吧。船坞里等钱的人，恐怕比等判词的人更多。',notice:next};});
      end('bribe','留下账页，收下封口费');
    }
    if(atGoal&&id==='accounts'&&r.phase==='return')end('returned','当着船工的面，把账页交给塞拉');
    if(atGoal&&id==='riders')end('bounty','交还捷报，领取赏金');
    if(person===q.giver)end('abandoned','我无法履约，撤回承诺');
  }
  return {title:q.title,line,options};
}
