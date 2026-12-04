import {RESIDENTS,MAIN_SPEAKERS,postalClerk,traveler} from './residents.js';
import {STORIES,storyScene,storiesFor,rememberedLine,objective} from './personal-quests.js';
import {CHAINS,chainTopics,chainScene,chainGoal} from './chains.js';
import {greetingFor,hasMet,markMet,extraTopics,hearTopic,rumour} from './talk.js';
import {applyEffects} from './effects.js';
import {audienceBar} from './renown.js';
import {CHARACTERS} from './nobles.js';

const chapterTalk=[
  ['我可以给你一道敕令，不过它不是封地，也不是官衔。金穗庄园还有十五户人家等粮。把粮交到玛尔塔手里，她才肯拿出庄园的盟印。',
   '为什么把敕令交给一个外人？','你没有向任何人发誓，正好。各家都盯着对方的运粮车，他们不会想到先问一个过客的姓氏。'],
  ['你就是带敕令的人？先给我看看粮袋。十五份，秤够了我就开谷仓。印在我围裙口袋里，不在领主的账房里。',
   '为什么是你收着盟印？','上次开仓时，领主往北走了，钥匙也掉了。是佃户们推开了仓门。从那以后，大家就把印交给管秤的人。'],
  ['我认得这枚麦穗印。请进值房。旧关约就在这里，咱们得把通行的条件一句句说清楚。',
   '关上的人到底在等什么？','一纸能拿回去给家里看的东西。守了这么多年的关，没人愿意被旁人说成是打开城门逃走了。'],
  ['关门就在你身后。你可以给守关人留下通行费，带着盟印走。若决定动兵，我现在就让两边的使者各自回营。',
   '付了通行费，城里的旗会换吗？','不会。你带走的是关防盟印。关上的人仍向原来的领主领饷。'],
  ['让我看看两枚盟印。纹路都对。鸦冠城赶来的四名骑士在外面等着。你若肯当着他们的面展示盟印，我就请诸侯入帐。',
   '那四名骑士为何而来？','他们年轻时给先王牵过马。听说是来找王冠，自己备了马鞍就上路了。'],
  ['王冠放在一只不起眼的木匣里。你想带走它，可以谈代价，也可以去夺内堡。我只求你事先想好，让里面的人知道该等谁。',
   '有不动兵的办法吗？','赎还王冠，就让守臣保住城池。若守臣已经与你同旗，按盟约办理交接即可。'],
  ['大厅已经坐满了。有人穿着甲，也有人鞋上还带着泥。他们看着的是你，不是我。等你点头，我才会请他们起身。',
   '他们都从哪里来？','第一排有金穗的农户，后面站着西风关的守卫。门口那几个人，说是从北境一路跟着你的马队来的。']
];
const mainReplies={audience:'拿好敕令。你若一时筹不到粮，就先去见玛尔塔。她知道谷价，也肯跟赶路的人说实话。',
  provision:'正好十五份。我现在把仓门打开。带上麦穗盟印去西风关，奥斯温认得它。',council:'请坐。桌上有两封没盖印的文书，一封管通行，一封管打仗。要打开哪一封，你说了算。',
  muster:'四副马蹄声，都齐了。诸侯已经到场，下一句话由你来说。',ratify:'印册上已经签好了名。往后有人问起这场交接，就把这一页给他看。',pact:'钱袋和文书都点过了。我会亲眼看着你的人平安出关。',crown:'请诸位起身。让今天亲眼见过的人，记下这顶王冠是怎样回到鸦冠厅的。'};
const actionReply={audience:'接过敕令，我会去见玛尔塔。',provision:'请上秤，这十五份粮草交给你。',council:'让我看看旧关约。',muster:'请骑士入帐，召集诸侯。',ratify:'我们同旗，按誓约办理交接。',ride:'我决定出战，回营布阵。',pact:'我愿付这笔银币，按协议办。',crown:'我愿受冠。请开厅门。'};
const roadServices={trader:['给我五份行粮。','银币 −9 · 粮草 +5'],courier:['我们交换沿途消息。','威望 +1'],steward:['我收下分给旅人的粮食。','粮草 +2'],marshal:['我想交换巡防军情。','威望 +1']};

export function createDialogue(game,sites,{record,occupied,meetingRequirement}){
  function houseLine(noble){
    const house=game.nobility.house(noble);
    return house?'我们'+house.dynasty+'的家训是“'+house.motto+'”。'+house.note:'';
  }
  function regardLine(noble){
    const value=game.nobility.opinion(noble),kin=game.nobility.kin(noble);
    const lead=kin?'你是我的'+kin+'。':'';
    return lead+(value>=60?'我信得过你。你若开口，我能办到的都会去办。':value>=30?'你做事有分寸，我愿意和你往来。':value>=10?'眼下还谈不上交情，不过你给我留下的印象不坏。':
      value>-10?'我还看不清你。诸领的人我见得多了，开头都说得好听。':value>-30?'恕我直言，我对你没什么好感。':'我们之间没什么可谈的。');
  }
  const s=game.state;
  let id=null,page='greeting',lastReply='',receipt=null,stranger=false;
  const npc=()=>s.npcs.find(n=>n.id===id);
  // Peers of the great houses speak through the same window. Their ids carry a peer- prefix.
  const peerId=actor=>typeof actor==='string'&&actor.startsWith('peer-')?actor.slice(5):null;
  const peer=()=>peerId(id);
  const profile=()=>RESIDENTS[id]||(npc()&&traveler(npc()))||(peer()&&game.nobility.profile(peer()));
  function unavailable(actor){
    if(occupied()||s.encounter||s.sea.encounter)return '请先处理眼前的交锋。';
    if(s.sea.aboard)return '请先下船，再与岸上的人会面。';
    const noble=peerId(actor);
    if(noble)return game.nobility.profile(noble)?game.nobility.presence(noble)||audienceBar(s,noble):'眼前没有可以交谈的人。';
    if(Object.hasOwn(RESIDENTS,actor)){
      const site=RESIDENTS[actor].site;
      return s.player.at===site?'':'请先前往'+sites[site].name+'。';
    }
    const n=s.npcs.find(person=>person.id===actor);
    if(!n||!traveler(n))return '眼前没有可以交谈的人。';
    if(game.isHostile(actor))return '对方正与你敌对，无法坐下来交谈。';
    return Math.hypot(s.player.x-n.x,s.player.z-n.z)<=9?'':'请先率队靠近'+n.name+'。';
  }
  const link=(key,label,next,note='')=>({key,label,next,note});
  // Chains, once-only questions and hearsay are offered by residents, peers and road parties alike.
  const actor=()=>peer()||id;
  function chainLinks(){
    return chainTopics(s,actor()).map(({id:chain,kind})=>{
      const q=CHAINS[chain],goal=chainGoal(s,chain).text;
      return link('chain-'+chain,kind==='offer'?'打听「'+q.title+'」':kind==='closed'?'回访「'+q.title+'」':'关于「'+q.title+'」','chain-'+chain,
        kind==='offer'?'任务链 · '+q.tag:kind==='closed'?'已了结 · '+goal:kind==='step'?'任务链 · '+goal:'进行中 · '+goal);
    }).sort((a,b)=>a.note.startsWith('已了结')-b.note.startsWith('已了结'));
  }
  function onceLinks(kind){
    return extraTopics(s,actor(),kind).map(o=>({key:o.key,label:o.label,note:o.note,reason:o.reason,once:true,act:()=>{
      const {fx,cost}=hearTopic(s,actor(),o.topic),notice=applyEffects(s,fx,cost);
      if(notice)record(s,'与'+profile().name+'交谈：'+notice+'。','council');
      return {ok:true,changed:true,line:o.topic.line,notice};
    }}));
  }
  const grownPeer=()=>{const c=CHARACTERS[peer()];return !c||!!c.edu;};
  function topicList(){
    const person=profile(),n=npc(),options=[];
    if(peer()){
      options.push(...chainLinks().filter(o=>!o.note.startsWith('已了结')));
      options.push(link('lore',person.question,'lore'),link('house',houseLine(peer())?'说说你的家族。':'说说你的来历。','house'),link('mind','你怎么看我？','mind'));
      options.push(...onceLinks('peer'));
      if(grownPeer())options.push(link('rumour','近来诸领有什么消息？','rumour'));
      options.push(...chainLinks().filter(o=>o.note.startsWith('已了结')));
      for(const it of game.nobility.interactions(peer()))if(it.key!=='dismiss')options.push({key:'peer-'+it.key,label:it.label,note:it.note,reason:it.reason,act:()=>{
        const r=game.nobility.interact(it.key,peer());return {...r,changed:r.ok,notice:r.message};
      }});
      return options;
    }
    if(n){
      options.push(link('road','你们下一站去哪儿？','road'));
      const service=roadServices[n.job];
      options.push({key:'service',label:service[0],note:service[1],reason:meetingRequirement(s,n),act:()=>{
        const r=game.interactNpc(id);return {...r,changed:r.ok,notice:r.message,line:n.job==='trader'?'袋口我给你绑紧了。一路上别让雨淋着。':n.job==='steward'?'拿着吧，路上能吃一顿热乎的，比赶快半天都有用。':'你说的这段路我记下了。下次碰见斥候，我会让他也留意。'};
      }});
      options.push(...onceLinks('traveler'),link('rumour','路上有什么风声？','rumour'));
    }else{
      if(!s.won&&MAIN_SPEAKERS[s.stage]===id)options.push(link('main','商议主线「'+game.quest().title+'」','main','主线 · '+game.quest().objective));
      const priority=story=>{const entry=s.stories[story];return entry?(entry.phase==='closed'?2:0):1;};
      const stories=storiesFor(s,id).sort((a,b)=>priority(a)-priority(b));
      for(const story of stories){
        const q=STORIES[story],r=s.stories[story];
        const label=!r?'打听「'+q.title+'」':r.phase==='closed'?'回访「'+q.title+'」':'关于「'+q.title+'」';
        const note=!r?'人物委托 · '+q.tag:r.phase==='closed'?'已结案 · '+objective(story,r).text:'进行中 · '+objective(story,r).text;
        options.push(link('story-'+story,label,'story-'+story,note));
      }
      options.push(...chainLinks());
      if(postalClerk(person.site)===id){
        const postAct=game.actions(person.site).find(a=>a.group==='委托');
        if(postAct){
          const delivering=postAct.id==='deliver';
          options.push(link('post',delivering?'交付来自'+sites[s.contract.from].name+'的密封公文':'打听驿站待送公文','post','驿站委托 · '+postAct.detail));
        }
      }
      // Residents who are also peers of a house accept the same courtesies as any lord.
      if(game.nobility.profile(id))for(const it of game.nobility.interactions(id))if(it.key!=='dismiss')options.push({key:'peer-'+it.key,label:it.label,note:it.note,reason:it.reason,act:()=>{
        const r=game.nobility.interact(it.key,id);return {...r,changed:r.ok,notice:r.message};
      }});
      options.push(link('lore',person.question,'lore'),...onceLinks('resident'),link('rumour','近来有什么消息？','rumour'));
    }
    return options;
  }
  function greeting(){
    const person=profile(),n=npc();
    if(peer()){
      const regard=game.nobility.opinion(peer());
      return regard<=-30?'……你来做什么？有话就说，我没有多少工夫。':greetingFor(s,peer(),person,{peer:true,regard,stranger});
    }
    if(!n){
      const closed=storiesFor(s,id).filter(k=>s.stories[k]?.phase==='closed').sort((a,b)=>s.stories[b].ended-s.stories[a].ended);
      if(closed.length)return rememberedLine(s,closed[0],id);
      const m=s.sites[person.site];
      if(m.counterclaim)return m.counterclaim.faction+'要把这里夺回去。门口刚有人来问，今夜还能不能在家里点灯。你来找我，是有事要谈？';
      return greetingFor(s,id,person,{stranger});
    }else if(n.greetedDay===s.day)return '刚才说好的事情已经办妥了。你若还想打听路上的事，我还有一会儿工夫。';
    return person.opening;
  }
  function originalActions(group){
    return game.actions(profile().site).filter(a=>a.group===group).map(a=>({
      key:'act-'+a.id,label:actionReply[a.id]||(a.id==='contract'?'把这封公文交给我。':'这是你要的密封公文。'),note:a.detail,reason:a.reason,
      act:()=>{
        const site=profile().site,r=game.act(a.id,site);
        const reply=a.id==='pact'&&site==='frostwatch'?'银币已经点清。木匣给你，匣盖卡得紧。回鸦冠厅时，把王冠亲手交给伊索尔德。':mainReplies[a.id];
        return {...r,changed:r.ok&&!r.battle,notice:r.message,line:reply||(a.id==='contract'?'拿好，火漆别碰破。收信人见了封印，自会当面付你脚费。':'火漆还完整。劳你跑这一趟，报酬在这里。')};
      }
    }));
  }
  function scene(){
    const person=profile(),n=npc(),options=[];
    let title='会面',line;
    if(page==='greeting')return {title,line:greeting(),options:topicList()};
    if(page==='receipt')return {title:receipt.title,line:receipt.line,notice:receipt.notice,options:[link('back','我还有一件事想问。','greeting')]};
    if(page==='main'||page==='main-lore'){
      const script=chapterTalk[s.stage];
      title=game.quest().title;
      const sameBanner=(s.stage===3||s.stage===5)&&s.sites[person.site]?.faction===s.player.faction;
      if(page==='main'){
        line=sameBanner?(s.stage===5?'霜峭堡既已与你同旗，先王王冠不必再以金银相赎，亦无须动兵。请依盟约签押领受。':'关头飘的已是你的旗帜。旧关约无须再费银币或刀兵，依誓签押，关防盟印即刻奉上。'):script[0];
        options.push(link('ask',script[1],'main-lore'),...originalActions('主线'));
      }
      else{line=s.stage===0&&s.player.faction?'你既已向'+s.player.faction+'宣誓，就更明白粮车有多难走。这趟路上，我需要一个肯亲自把粮过秤的人。':script[2];options.push(link('continue','我们接着谈正事。','main'));}
    }else if(page==='post'){
      title='驿站文书';line=s.contract?'你带的是从'+sites[s.contract.from].name+'发出的密封公文。蜡封完整的话，我这就在驿册上签收结算。':'今日正有一封公文待送邻镇。报酬写在递送单上，收信人验过火漆便当面结清。';
      options.push(...originalActions('委托'));
    }else if(page==='lore')line=person.answer;
    else if(page==='rumour'){title='风闻';line=rumour(s,actor(),sites);}
    else if(page.startsWith('chain-')||page.startsWith('askc-')){
      const detail=page.startsWith('askc-'),chain=page.slice(detail?5:6),q=CHAINS[chain];
      title=q.title;
      if(detail){line=q.answer;options.push(link('continue','说说要我做什么。','chain-'+chain));}
      else{
        const chainPage=chainScene(s,chain,actor(),record);
        line=chainPage.line;
        if(chainPage.question)options.push(link('ask',chainPage.question,'askc-'+chain));
        options.push(...chainPage.options);
      }
    }
    else if(page==='house'){title='家世';line=houseLine(peer())||'我没有可以夸口的姓氏。走到哪里，哪里就算是家；跟着谁，就替谁把活干好。';}
    else if(page==='mind'){title='看法';line=regardLine(peer());}
    else if(page==='road'){
      title='行路见闻';
      const targetName=sites[n.target].name;
      const errand=n.task.includes(targetName)?'我们正奉命'+n.task+'。':'我们正赶往'+targetName+'，此行是为了'+n.task+'。';
      line=errand+
        (['细雨','暴雨','雷电'].includes(s.weather)?'今天有雨，土路慢得多。你若也去那边，带足路粮。':n.job==='trader'?'到了先问集市的价钱，货有去处，车才不必空着回来。':n.job==='marshal'?'碰见孤身赶路的人，我们会把他送到下一块路碑。':'等到了下一个驿站，我还得回头看看有没有人落在后面。');
    }else{
      const detail=page.startsWith('ask-'),story=page.slice(detail?4:6),q=STORIES[story];
      if(detail){title=q.title;line=q.answer;options.push(link('continue','说说这件事的条件。','story-'+story));}
      else{
        const storyPage=storyScene(s,story,id,record);
        title=storyPage.title;line=storyPage.line;
        if(!s.stories[story])options.push(link('ask',q.question,'ask-'+story));
        options.push(...storyPage.options);
      }
    }
    options.push(link('back',(page.startsWith('story-')&&!s.stories[page.slice(6)])||(page.startsWith('chain-')&&!s.chains[page.slice(6)])?'我先想想。':'换个话题。','greeting'));
    return {title,line,options};
  }
  function view(){
    if(!id||!profile()||unavailable(id))return null;
    const person=profile(),available=topicList();
    if(page==='main'||page==='main-lore'){if(!available.some(o=>o.next==='main'))page='greeting';}
    if(page==='post'&&!available.some(o=>o.next==='post'))page='greeting';
    if((page.startsWith('chain-')||page.startsWith('askc-'))&&!available.some(o=>o.next==='chain-'+page.slice(page.indexOf('-')+1)))page='greeting';
    const data=scene();
    return {id,person,location:person.site?sites[person.site].name:npc()?.name||'随行营地',day:s.day,season:s.season,page,lastReply,
      stranger,...data,options:data.options.map(({key,label,note,reason,once})=>({key,label,note,reason,once:!!once,chain:key.startsWith('chain-')}))};
  }
  function close(){id=null;page='greeting';lastReply='';receipt=null;stranger=false;}
  function open(actor,topic='greeting'){
    const reason=unavailable(actor);
    if(reason)return {ok:false,message:reason};
    close();id=actor;
    // The first meeting is remembered as soon as the two stand face to face.
    const known=peerId(actor)||actor;
    if(!npc()){stranger=!hasMet(s,known);markMet(s,known);}
    if(topicList().some(o=>o.next===topic))page=topic;
    return {ok:true,view:view()};
  }
  function choose(key){
    const reason=id?unavailable(id):'请先与对方会面。';
    if(reason){close();return {ok:false,message:reason};}
    view();
    const current=scene(),option=current.options.find(o=>o.key===key);
    if(!option||option.reason)return {ok:false,message:option?.reason||'这句答复已经不适用。',view:view()};
    lastReply=option.label;
    if(option.next){page=option.next;return {ok:true,view:view()};}
    const result=option.act();
    if(!result.ok)return {...result,view:view()};
    if(result.battle){close();return result;}
    receipt={title:current.title,line:result.line,notice:result.notice};page='receipt';
    return {...result,view:view()};
  }
  return {open,choose,view,close};
}
