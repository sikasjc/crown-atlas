import {RESIDENTS,MAIN_SPEAKERS,postalClerk} from './residents.js';
import {STORIES} from './personal-quests.js';
import {LESSONS,getLesson,lessonKey,lastLessonKey,newLesson,lessonStateValid,recordLesson,currentTask} from './academy.js';
import {readCourseBook,resumeLesson,courseHandbook,courseNote,stranded} from './academy-ui.js';
import {readSlot,writeSlot,campaignKey,writeCampaign,screenRoute,screenHash,visitScreen,setting,setSetting} from './campaign-files.js';
import {createDialogueWindow,peopleList,personalJournal} from './dialogue-ui.js';
import { diplomacyLedger } from './diplomacy-ledger.js';
import { fortificationLevel } from './siege-campaign.js';
import { standing } from './diplomacy.js';
import { SITES,CHAPTERS,createGame } from './simulation.js';
import { createAtlas } from './atlas.js';
import { icon,crest,compass,knight } from './art.js';
import { createCourt } from './court.js';
import { playerRoster, recruitArm, recruitRegional } from './army.js';
import { regionView } from './regions.js';
import { promoteTroops } from './troop-tree.js';
import { militaryContent, contactContent, marchDetails, rememberBattle } from './military.js';

import { harborContent, fleetContent, voyageChain } from './harbor-ui.js';
import { seaName, SEA_EN } from './maritime.js';
import { factionThemes, themePalettes, applyFactionColors } from './faction-themes.js';
import { settlementInfo } from './settlement-economy.js';
import { siteMasthead, estateSummary, estateReport, realmRegister, heraldryPage } from './settlement-ledger.js';
import { characterPage, realmsPage, housePage, councilSection, peerRows, suitorChips } from './nobility-ui.js';
import { peersAt, person as peerOf, spouseId, peerParty, titleOf as peerTitle } from './nobility.js';
import { HOUSES } from './nobles.js';
import { codexPage, chainJournal, wildsJournal, landmarkPage, happeningPage, outpostPage } from './chronicle-ui.js';
import { CHAINS, activeChains } from './chains.js';
import { LANDMARKS } from './landmarks.js';
import { OUTPOST_SLOTS } from './outposts.js';
import { HAPPENINGS } from './happenings.js';
import { loreCount, LORE_TOTAL } from './lore.js';
import { RANKS } from './renown.js';
import { seatStyle, realmLegend } from './houses.js';
import { outputLine, outputsOf, makersOf, lordShare } from './produce.js';
import { gearPage, shopPage, kitStrip } from './gear-ui.js';
import { titlesPage } from './titles-ui.js';
import { reignPage, schemeButtons, ambitionsPage, ambitionGoal } from './realm-ui.js';
import { schemeBar } from './schemes.js';
import { SHOPS } from './gear.js';

const $ = selector => document.querySelector(selector);
const sites = Object.fromEntries(SITES.map(s=>[s.id,s]));
const numbers = ['零','一','二','三','四','五'];
const romanNames = {ravenhold:'RAVENHOLD',ashford:'ASHFORD',goldfield:'GOLDFIELD',westgate:'WESTGATE',saltport:'SALTPORT',frostwatch:'FROSTWATCH',reedmoor:'REEDMOOR',dawnabbey:'DAWN ABBEY',northhaven:'NORTH HAVEN',southbay:'SOUTH BAY',ironvale:'IRONVALE',cedarfall:'CEDARFALL',icebay:'ICE BAY',westmead:'WESTMEAD',vinehill:'VINE HILL',saltpans:'SALT PANS',eyrie:'EYRIE',stonewell:'STONEWELL',thornpass:'THORN PASS',millbrook:'MILLBROOK',highmoor:'HIGHMOOR',larkfield:'LARKFIELD',honeyvale:'HONEYVALE',thornwick:'THORNWICK',lampabbey:'LAMP ABBEY',amberhall:'AMBERHALL',oliveford:'OLIVEFORD',sunmarch:'SUNMARCH',pinehold:'PINEHOLD',manefold:'MANEFOLD',stonecrown:'STONECROWN',reedmere:'REEDMERE',twinmoon:'TWINMOON',mistmere:'MISTMERE',whitesail:'WHITESAIL',staghaven:'STAG HAVEN',goldsail:'GOLDSAIL',pearlhaven:'PEARL HAVEN',pinehaven:'PINE HAVEN'};
const resourceTypes = [['silver','银币','coin'],['food','粮草','wheat'],['troops','兵力','swords'],['renown','威望','star']];
const sections = [['map','王国地图','map'],['military','战场军情','swords'],['gear','行装','armor'],['quest','任务手记','book'],['realm','领地名册','castle'],['nobles','诸侯宫廷','crown'],['reign','王朝与生活','star'],['events','王国纪事','feather']];
const chapters = {gear:['ARMS & HARNESS','行装与坐骑'],gearshop:['OUTFITTER','铺子'],diplomacy:['DIPLOMACY','势力外交'],estate:['ESTATE SURVEY','领地发展'],heraldry:['HOUSE HERALDRY','势力纹章'],harbor:['HARBOURS & SEAS','港务与航海'],fleet:['FLEET INTELLIGENCE','海上船讯'],military:['FIELD COMMAND','战场军情'],contact:['FIELD ENCOUNTER','野外遭遇'],court:['DYNASTIC COUNCIL','家族议事'],lord:['HOUSE VALEN','领主与部队'],quest:['CAMPAIGN JOURNAL','任务手记'],realm:['GAZETTEER','领地名册'],events:['ROYAL CHRONICLE','王国纪事'],settings:['CAMPAIGN SETTINGS','战役设置'],npc:['ON THE ROAD','行军队伍'],victory:['THE CORONATION','鸦境加冕']};
chapters.academy=['FIELD MANUAL','新手教程'];
Object.assign(chapters,{nobles:['GREAT HOUSES','诸侯宫廷'],peer:['CHARACTER','人物'],dynasty:['DYNASTY','家族谱系'],codex:['GAZETTEER OF THE MARCHES','鸦境志'],landmark:['OFF THE ROAD','野外地标'],happening:['ON THE MARCH','路途见闻'],outpost:['STRONGHOLD','据点'],titles:['TITLES & CLAIMS','头衔谱牒'],reign:['DYNASTY & LIFE','王朝与生活']});
const route=screenRoute(location.hash),course=getLesson(route.lesson);
const keyName=course?lessonKey(course.id):campaignKey(route.slot);
const lessonExitLabel=route.slot?'返回正式战役':'返回主菜单';
const book=readCourseBook();
let handbookSelection=course?.id||resumeLesson(book),confirmLessonReset=false,lastLessonHud='';
const safe = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let game,s,p,court,conversation,storageAvailable=true,loadWarning='',protectOldSave=false,lastSaved=null,saveConflict=false;
let estateId=null,houseFilter='all',peerId=null,dynastyKey=null,ledgerTrail=[];
let gearPick=null,gearNote='',gearGift=null,shopSite=null,titleNote='',realmMode='realm';
let harborPage='chart',requestedHarbor=null,fleetId=null,militaryPage='scouts',three=null,inBattle=false,atlas=null,selected=null,siteTab=null,section=null,npcId=null,lastPanelKey='',pauseSpeed=1;
let sound=false,audioContext=null,toastTimer,confirmRestart=false,settingsMessage='';
let reignTab='lord',reignFocus=null,journalPage='main',shownRank=null,landmarkId=null,outpostId=null,sceneLine='',seenMarks=new Set(),shownHappening=null;
const held=new Set();
const conversations={
  changed(){learn();save();chime();renderHud();renderSite(true);if($('#ledger').open)renderLedger();},
  closed(won){if(won){openLedger('victory');chime(true);}},
  battle:config=>playBattle(config),notice:notify
};
function speak(id,topic,trigger){held.clear();conversation.open(id,topic,trigger);}
function findPerson(id,trigger){
  const person=RESIDENTS[id];if(!person)return;
  if(!s.sea.aboard&&p.at===person.site)return speak(id,undefined,trigger);
  showSite(person.site,true);siteTab='人物';renderSite(true);
}

const weatherIcon=()=>s.weather==='晴天'?'sun':s.weather==='阴天'?'cloud':s.weather==='雷电'?'lightning':'rain';

function notify(message){
  $('#notice').textContent=message;
  $('#notice').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('#notice').classList.remove('show'),4200);
}
function save(manual=false){
  if(saveConflict||(protectOldSave&&!manual))return false;
  try{
    const data=game.save();
    if(protectOldSave && manual)writeSlot(keyName+'.recovered',readSlot(keyName)||'');
    storageAvailable=course?writeSlot(keyName,data):writeCampaign(route.slot,lastSaved,data);
    lastSaved=data;
    protectOldSave=false;
    return true;
  }catch(error){
    if(error.name==='CampaignConflict'){saveConflict=true;notify(error.message);}
    else storageAvailable=false;
    return false;
  }
}
function learn(event){if(course&&recordLesson(s,event)){save();renderLessonHud();}}
function leaveScreen(hash){
  if(!save()&&!protectOldSave&&!saveConflict){notify('当前进度暂时无法保存，请留在此页重试。');return;}
  restarting=true;visitScreen(hash);
}
function changeLesson(id,reset=false){
  if(id&&!getLesson(id))return;
  if(!reset)return leaveScreen(screenHash(route.slot,id));
  try{
    if(protectOldSave)writeSlot(keyName+'.recovered',readSlot(keyName)||'');
    writeSlot(lessonKey(id),newLesson(id,!!book[id]?.certified).save());
  }catch{notify('浏览器暂时无法重新开始本课，请重试。');return;}
  restarting=true;visitScreen(screenHash(route.slot,id));
}
function openHandbook(){
  Object.assign(book,readCourseBook());if(course)book[course.id]=s.tutorial;
  handbookSelection=course?.id||resumeLesson(book);confirmLessonReset=false;openLedger('academy');
  $('#ledger').scrollTop=0;
}
function practiceSite(site){
  if(site!=='home')return site;
  return s.sites[p.at]?.faction===p.faction?p.at:SITES.find(v=>s.sites[v.id].faction===p.faction)?.id||'ravenhold';
}
function lessonPath(){
  if(!course)return openHandbook();
  const step=currentTask(s);
  if(!step||stranded(s))return openHandbook();
  const route=step.route;
  if(route.includes('/')){
    const [site,tab]=route.split('/');
    showSite(practiceSite(site),true);siteTab=tab;renderSite(true);return;
  }
  switch(route){
    case 'map':case 'clock':openLedger('map');notify(route==='clock'&&!s.speed?'点击右下角“继续战役”，让战役时间前进。':step.tip);return;
    case 'journal':return openLedger('quest');
    case 'court':case 'diplomacy':return openLedger(route);
    case 'steward':{
      const team=s.npcs.find(n=>n.id==='bram');
      if(Math.hypot(team.x-p.x,team.z-p.z)>9){
        openLedger('map');walkTo(team.x,team.z);notify('队伍正在前往收粮人刚经过的位置。接近后，点击当前练习与他会面。');return;
      }
      return inspectNpc('bram');
    }
    case 'scouts':case 'training':militaryPage=route==='scouts'?'scouts':'training';return openLedger('military');
    case 'enemy':if(s.encounter?.npcId==='redlance'){npcId='redlance';return openLedger('contact');}return inspectNpc('redlance');
    case 'guard':
      if(s.encounter?.reason==='defense'){npcId=s.encounter.npcId;return openLedger('contact');}
      if(p.at!=='westgate')return showSite('westgate',true);
      openLedger('map');notify(s.speed?'留在西风关，等待收复军抵达。':'点“继续战役”，等待收复军抵达。');return;
    case 'shipyard':harborPage='fleet';return openLedger('harbor');
    case 'crossing':case 'harbor':harborPage='chart';return openLedger('harbor');
    case 'pirate':fleetId='blackfin';return openLedger('fleet');
  }
}
const lessonFocus=document.createElement('style');document.head.append(lessonFocus);
function renderLessonHud(){
  if(!course)return;
  const count=Object.keys(s.tutorial.marks).length;
  const step=currentTask(s),blocked=stranded(s),site=step?.route.includes('/')?practiceSite(step.route.split('/')[0]):null;
  const key=(step?.id||'done')+count+'|'+blocked+'|'+site;
  if(key===lastLessonHud)return;lastLessonHud=key;
  $('#mission-kind').textContent='当前练习';$('#chapter-small').textContent=count+' / '+course.steps.length;
  $('#quest-title').textContent=blocked?'本课可以重试':step?course.title:'本课已完成';
  $('#quest-step').textContent=blocked?'打开目录，重新演练':step?step.title:'打开目录，继续修习';
  $('#quest-extra').hidden=true;
  $('#mission').ariaLabel=step?'指引当前操作 · '+step.title:'打开新手教程目录';
  $('#quest-step').setAttribute('aria-live','polite');
  const focus=step&&!blocked?[...step.focus.split(', ').map(selector=>selector+':not(:disabled)'),...(site?['#site-panel[data-site="'+site+'"] [data-act="travel"]:not(:disabled)']:[])].join(', '):'';
  lessonFocus.textContent=focus?focus+'{outline:2px solid #b88a3c;outline-offset:-2px;box-shadow:inset 3px 0 #bd974c}':'';
}
function chime(high=false){
  if(!sound) return;
  try{
    if(!audioContext) audioContext=new AudioContext();
    if(audioContext.state==='suspended') audioContext.resume().catch(()=>{});
    const time=audioContext.currentTime;
    (high?[349.2,440,523.3]:[293.7,440]).forEach((frequency,i)=>{
      const osc=audioContext.createOscillator(),amp=audioContext.createGain(),start=time+i*.07;
      osc.type='sine';osc.frequency.value=frequency;
      amp.gain.setValueAtTime(.0001,start);amp.gain.exponentialRampToValueAtTime(.055,start+.014);
      amp.gain.exponentialRampToValueAtTime(.0001,start+.42);osc.connect(amp);amp.connect(audioContext.destination);osc.start(start);osc.stop(start+.45);
    });
  }catch{sound=false;}
}
function toggleSound(){
  sound=!sound;chime(true);
  try{setSetting('sound',sound);}catch{/* Use the selected setting for this game. */}
  renderSound();
  if(section==='settings')renderLedger();
}
function showLabels(visible){
  $('#map-labels').classList.toggle('no-labels',!visible);
  $('[data-map="layers"]').setAttribute('aria-pressed',String(visible));
}
// The political map: territory is tinted by owner and a legend names each power, its ruling house and its seat.
let realmKey='';
function renderRealms(force){
  const legend=$('#realm-legend');
  if(legend.hidden)return;
  const dejure=realmMode==='dejure'&&!s.tutorial,rows=dejure?game.titles.legend():realmLegend(s),key=realmMode+JSON.stringify(rows);
  if(!force&&key===realmKey)return;
  realmKey=key;
  const head='<div class="view-heading"><strong>'+icon('realms',14)+(dejure?' 法理版图':' 势力范围')+'</strong><button class="paper-close" data-realms-close aria-label="关闭势力范围">'+icon('close',14)+'</button></div>'+
    (s.tutorial?'':'<div class="realm-modes" role="tablist"><button role="tab" data-realm-mode="realm" aria-selected="'+!dejure+'" class="'+(dejure?'':'selected')+'">实际势力</button><button role="tab" data-realm-mode="dejure" aria-selected="'+dejure+'" class="'+(dejure?'selected':'')+'">法理头衔</button></div>');
  if(dejure){
    legend.innerHTML=head+rows.map(k=>'<div class="realm-crown">'+icon('crown',12)+'<strong>'+k.name+'</strong><small>'+k.holder+'</small></div>'+k.duchies.map(d=>
      '<button class="realm-key duchy'+(d.mine?' mine':'')+'" data-realm-site="'+d.site+'" style="--house:'+d.color+';--trim:#f3e9cf" title="在地图上查看'+d.name+'"><i>'+icon('castle',12)+'</i><span><strong>'+d.name+(d.disputed?'<em>争议 '+d.disputed+'</em>':'')+'</strong><small>'+d.holder+'</small></span><b>'+d.counties+'<small>伯爵领</small></b></button>').join('')).join('')+
      '<p>按谱牒着色：每块颜色是一个公爵领，粗线是王国之间的法理边界。与“实际势力”对不上的地方，就是宣称与战争的由头。</p>';
    return;
  }
  legend.innerHTML=head+
    rows.map(r=>{const t=factionThemes[r.faction]||{};
      return '<button class="realm-key'+(r.mine?' mine':'')+'" data-realm-site="'+(r.capital||'')+'" style="--house:'+(t.primary||'#63685f')+';--trim:'+(t.metal||'#e4d9bc')+'" title="在地图上查看'+r.title+'"><i>'+icon(t.mark||'banner',13)+'</i><span><strong>'+r.title+
        '<em>'+r.tier+'</em></strong><small>'+[r.house?'执政 '+r.house:r.ruler,r.capitalName?r.style+' '+r.capitalName:''].filter(Boolean).join(' · ')+'</small></span><b>'+r.seats+'<small>领地'+(r.posts?'+'+r.posts:'')+'</small></b></button>';}).join('')+
    '<p>疆域按各家据点所及着色，深色为边界，未着色处是无主的荒野。点一行可把地图移到该势力的治所。</p>';
}
function showRealms(on){
  const legend=$('#realm-legend');
  legend.hidden=!on;atlas?.realms(on,s.tutorial?'realm':realmMode);
  $('[data-map="realms"]').setAttribute('aria-pressed',String(!!on));
  if(on)renderRealms(true);
}
$('#realm-legend').onclick=e=>{
  if(e.target.closest('[data-realms-close]'))return showRealms(false);
  const mode=e.target.closest('[data-realm-mode]')?.dataset.realmMode;
  if(mode){realmMode=mode;atlas?.realms(true,mode);return renderRealms(true);}
  const site=e.target.closest('[data-realm-site]')?.dataset.realmSite,spot=site&&SITES.find(x=>x.id===site);
  if(spot){atlas?.setFollow(false);atlas?.center(spot.x,spot.z);}
};
function toggleLabels(){
  const visible=$('#map-labels').classList.contains('no-labels');
  showLabels(visible);
  try{setSetting('labels',visible);}catch{/* Use the selected setting for this game. */}
  if(section==='settings')renderLedger();
}
function renderSound(){
  $('#sound').innerHTML=icon(sound?'volume':'mute',17);
  $('#sound').title=sound?'关闭声音':'开启声音';$('#sound').ariaLabel=$('#sound').title;
  $('#sound').setAttribute('aria-pressed',String(sound));
}
function initializeHud(){
  $('#game').classList.toggle('in-lesson',!!course);
  $('#game-version').ariaLabel='游戏版本 '+$('#game-version').textContent;
  document.title='王冠纪年 · '+(course?'新手教程 · '+course.title:'鸦境诸领')+' '+$('#game-version').textContent;
  $('#academy-entry i').innerHTML=icon('book',15);
  $('#academy-entry-label').textContent=course?'第 '+(LESSONS.indexOf(course)+1)+' 课 · 目录':Object.keys(book).length?'修习手册':'开始修习';
  $('#brand-crest').innerHTML=crest();$('#compass').innerHTML=compass();$('#knight').innerHTML=knight();
  $('#resources').innerHTML=resourceTypes.map(([k,label,image])=>'<div class="resource" title="'+label+'">'+icon(image,27)+'<div><small>'+label+'</small><strong id="r-'+k+'"></strong></div></div>').join('');
  $('#nav').innerHTML=sections.map(([id,name,image])=>'<button data-section="'+id+'" class="'+(id==='map'?'active':'')+'">'+icon(image)+'<span>'+name+'</span></button>').join('');
  $('#settings').innerHTML=icon('settings',17);$('#close-ledger').innerHTML=icon('close',16);
  $('#mission-icon').innerHTML=icon('scroll',15);$('#quest-chevron').innerHTML=icon('right',12);$('#tip-mouse').innerHTML=icon('mouse',13);
  document.querySelectorAll('[data-map]').forEach(button=>button.innerHTML=icon(button.dataset.map,18));
  sound=setting('sound',false);showLabels(setting('labels',true));
  renderSound();
}
let lastWeather='',lastQuest='';
function questExtraSummary(){
  const active=Object.entries(s.stories).filter(([,r])=>r.phase!=='closed');
  const urgent=active.find(([,r])=>r.due&&r.due===s.day);
  if(urgent)return {text:'今日截止 · '+STORIES[urgent[0]].title,urgent:true};
  const pending=s.happenings?.pending;
  if(pending)return {text:'路途见闻待决 · '+HAPPENINGS[pending.id].title,urgent:pending.day+2<=s.day};
  const chains=activeChains(s);
  const total=active.length+(s.contract?1:0)+chains.length;
  if(!total)return null;
  if(chains.length===1&&total===1)return {text:'任务链 · '+CHAINS[chains[0]].title,urgent:false};
  if(active.length===1&&!s.contract){
    const [id,r]=active[0];
    return {text:'委托 · '+STORIES[id].title+(r.due?'（余 '+Math.max(0,r.due-s.day)+' 日）':''),urgent:false};
  }
  if(!active.length&&s.contract)return {text:'驿站公文 · 送往'+sites[s.contract.target].name,urgent:false};
  return {text:'另有 '+total+' 项委托与任务链进行中',urgent:false};
}
function mainQuestGuide(q){
  const engines='当前冲车 '+(p.siegeEngines?.ram||0)+' 架、云梯 '+(p.siegeEngines?.ladder||0)+' 架';
  switch(s.stage){
    case 0:return '前往鸦冠城与摄政官伊索尔德会面，即可领受征粮敕令（威望 +3，达 15 威望后可在领地宣誓效忠）。';
    case 1:return '向金穗庄园谷仓管事玛尔塔交付 15 粮草（当前持有 '+p.food+' 粮草'+(p.food>=15?'，已备齐':'，尚缺 '+(15-p.food)+' 粮草')+'），可得麦穗盟印、35 银币与 5 威望。';
    case 2:return '携麦穗盟印赴西风关会见关防官奥斯温，商议重续旧关约。';
    case 3:
      if(s.sites.westgate.faction===p.faction)return '西风关已归属'+p.faction+'，可直接向关防官奥斯温依誓接收关防盟印（威望 +6）。';
      return '两条路径可选：① 议和通行需 65 银币（当前 '+p.silver+' 银币'+(p.silver>=65?'，已足够':'，尚缺 '+(65-p.silver))+'）；② 强攻夺关需至少 6 名随从（当前 '+p.troops+' 人）并携带攻城器械（'+engines+'）。';
    case 4:return '携两枚盟印赴霜峭堡会见王印保管人鲁娜，召集诸侯入帐，4 名瓦伦重装骑士将加入麾下。';
    case 5:
      if(s.sites.frostwatch.faction===p.faction)return '霜峭堡已归属'+p.faction+'，可直接向王印保管人鲁娜依誓接收先王王冠（威望 +9）。';
      return '两条路径可选：① 谈判赎冠需 95 银币（当前 '+p.silver+' 银币'+(p.silver>=95?'，已足够':'，尚缺 '+(95-p.silver))+'，并可结盟）；② 强攻夺堡需至少 6 名随从（当前 '+p.troops+' 人）并携带攻城器械（'+engines+'）。';
    case 6:return '携先王王冠南返鸦冠城，在鸦冠厅会见摄政官伊索尔德举行加冕典礼（威望 +20）。';
    default:return q.description;
  }
}
function questOverview(){
  let index=0;
  return '<div class="chapter-overview">'+CHAPTERS.map((chapter,ci)=>{
    const items=chapter.steps.map(([,text])=>{
      const stage=index++,done=s.stage>stage,current=!s.won&&s.stage===stage;
      return '<li class="'+(done?'done':current?'current':'')+'"><i></i><span>'+safe(text)+'</span></li>';
    }).join('');
    return '<div class="chapter-block"><strong>第'+numbers[ci+1]+'章 · '+chapter.title+'</strong><ul>'+items+'</ul></div>';
  }).join('')+'</div>';
}
function renderHud(){
  renderRealms();
  const allegiance=p.faction||'无势力 · 自由骑手';
  if($('#allegiance').textContent!==allegiance)$('#allegiance').textContent=allegiance;
  resourceTypes.forEach(([key])=>{const el=$('#r-'+key),value=String(p[key]);if(el.textContent!==value)el.textContent=value;});
  const fame=game.fame(),tile=$('#r-renown').closest('.resource'),label='威望 · '+fame.rank.name;
  if(tile.dataset.rank!==label){
    tile.dataset.rank=label;tile.querySelector('small').textContent=fame.rank.name;
    tile.title=label+(fame.next?'（'+fame.next.min+' 威望晋为「'+fame.next.name+'」）':'')+' · '+fame.perks;
  }
  const army=$('#r-troops').closest('.resource'),cap=course?'':'兵力 · 上限 '+fame.cap+' 人（随威望提高）';
  if(army.title!==(cap||'兵力'))army.title=cap||'兵力';
  $('#calendar-date').textContent='王历 '+(1124+Math.floor((s.day-1)/28))+' 年';
  $('#calendar-season').textContent=s.season+' · 第 '+((s.day-1)%7+1)+' 日 · '+s.weather;
  if(lastWeather!==s.weather){
    lastWeather=s.weather;$('#weather-glyph').innerHTML=icon(weatherIcon(),25);
    $('#weather-overlay').className=({'雷电':'storm lightning','暴雨':'storm','细雨':'drizzle','阴天':'overcast'})[s.weather]||'';
  }
  if(course)renderLessonHud();
  else{
    const extra=questExtraSummary();
    const questKey=[s.stage,s.won,extra?.text||'',extra?.urgent||false].join('|');
    if(lastQuest!==questKey){
      lastQuest=questKey;
      const q=game.quest();
      $('#quest-title').textContent=s.won?'诸领加冕':q.title;
      $('#quest-step').textContent=s.won?'查看加冕纪事':q.objective;
      $('#chapter-small').textContent=s.won?'已完成':'第'+numbers[q.chapter]+'章';
      const el=$('#quest-extra');
      el.hidden=!extra;
      if(extra){el.textContent=extra.text;el.classList.toggle('urgent',extra.urgent);}
    }
  }
  const aboard=s.sea.aboard,march=game.marchStatus();
  const strip=[[ '#march-terrain','route',march.terrain ],['#march-morale',aboard?'port':'banner',aboard?s.sea.ships.length+' 艘船':'士气 '+Math.round(march.morale)],['#march-power','swords','战力 '+Math.round(march.power)]];
  for(const [selector,glyph,value] of strip){
    const el=$(selector);if(el.dataset.value!==value){el.dataset.value=value;el.innerHTML=icon(glyph,13)+safe(value);}
  }
  const region=$('.region-title');
  const waters=aboard?seaName(s.player.x,s.player.z):'';
  if(region.dataset.aboard!==String(aboard)||region.dataset.waters!==waters){
    region.dataset.aboard=String(aboard);region.dataset.waters=waters;
    region.querySelector('h2').textContent=aboard?waters:'鸦境诸领';
    region.querySelector('.region-en').textContent=aboard?SEA_EN[waters]:'THE RAVEN MARCHES';
    $('#march-strip').ariaLabel=aboard?'查看船队与船坞':'查看行军状态与部队';
    $('#march-strip').title=$('#march-strip').ariaLabel;
  }
  const paused=s.speed===0;
  const pause=$('#pause');
  if(pause.dataset.paused!==String(paused)){
    pause.dataset.paused=String(paused);pause.innerHTML=icon(paused?'play':'pause',15);
    pause.ariaLabel=paused?'继续战役':'暂停战役';pause.title=pause.ariaLabel+'（空格）';
  }
  $('#speed').textContent=(s.speed||pauseSpeed)+'×';
}
function showViewControls(shown){
  $('#view-controls').hidden=!shown;
  $('[data-map="orbit"]').setAttribute('aria-expanded',String(shown));
}
function walkTo(x,z){
  if(!s.sea.aboard&&(Math.abs(x)>98||Math.abs(z)>68)){notify('此处位于领地边界之外。');return;}
  requestedHarbor=null;closeSite();atlas?.setFollow(false);
  if(!s.speed)s.speed=pauseSpeed;
  const result=game.travelTo(x,z);
  if(result.ok)save();
  if(!result.ok||result.snapped)notify(result.message);
}
function closeSite(){
  selected=null;siteTab=null;lastPanelKey='';$('#site-panel').hidden=true;atlas?.select(null);
}
function showSite(id,center=false){
  if(!sites[id])return;
  if($('#ledger').open)$('#ledger').close();
  showViewControls(false);selected=id;siteTab=null;lastPanelKey='';
  atlas?.select(id);
  if(center){atlas?.setFollow(false);atlas?.center(sites[id].x,sites[id].z);}
  $('#site-panel').hidden=false;renderSite(true);chime();
}
function buttonAction(id,label,detail='',primary=false,disabled=false){
  return '<button class="game-action'+(primary?' primary':'')+'" data-act="'+safe(id)+'" '+(disabled?'disabled':'')+'><span><strong>'+safe(label)+'</strong>'+(detail?'<small>'+safe(detail)+'</small>':'')+'</span>'+icon(primary?'banner':'right',14)+'</button>';
}
function renderSite(force=false){
  if(!selected)return;
  const site=sites[selected],market=s.sites[selected],atSea=s.sea.aboard;
  const local=atSea?game.sea.nearPort()===selected:p.at===selected,going=(atSea?s.sea.destination:p.destination)===selected;
  const actions=atSea?[]:game.actions(selected);
  const groups=['人物',...new Set(actions.map(a=>a.group))];
  if(!groups.includes(siteTab))siteTab=groups[0];
  const stateKey=[selected,siteTab,course&&Object.keys(s.tutorial.marks).length,s.contract?.target||'',...Object.entries(s.stories).map(([id,r])=>id+r.phase),...Object.entries(s.chains).map(([id,r])=>id+r.step),local,going,atSea,s.stage,market.faction,s.tutorial?'':seatStyle(s,selected)?.note,s.tutorial?'':game.titles.dejure(selected)?.line,market.level,market.population,market.prosperity,market.tradeHistory.join(','),standing(s,market.faction),market.stock,market.garrison,...actions.map(a=>a.id+a.detail+a.reason),siteTab==='人物'?peersAt(s,selected).join(','):''].join('|');
  if(!force&&stateKey===lastPanelKey)return;
  lastPanelKey=stateKey;
  $('#site-panel').dataset.site=selected;
  const seat=s.tutorial?null:seatStyle(s,selected),law=s.tutorial?null:game.titles.dejure(selected),region=s.tutorial?null:regionView(selected);
  const tabs=groups.map(g=>'<button class="'+(g===siteTab?'selected':'')+'" data-group="'+g+'">'+g+'</button>').join('');
  const services=siteTab==='人物'?peopleList(s,selected,local&&!atSea)+peerRows(s,selected,local&&!atSea):actions.filter(a=>a.group===siteTab).map(a=>buttonAction(a.id,a.label,a.disabled&&local?a.reason:a.detail,a.group==='主线',a.disabled)).join('');
  $('#site-panel').innerHTML='<div class="panel-top"><span class="eyebrow">'+icon('pin',14)+' 领地详情</span><button class="paper-close" data-close-site aria-label="关闭地点详情">'+icon('close',15)+'</button></div>'+
    siteMasthead(site,market,romanNames[selected],seat)+(seat?'<p class="seat-note">'+icon(seat.capital?'crown':'banner',13)+'<span>'+seat.note+'</span></p>':'')+(region?'<p class="seat-note region" title="'+safe(region.note)+'">'+icon(region.icon,13)+'<span>风土 · '+region.style+' · 特色兵种 '+region.troopName+'（擅长'+region.terrain.join('、')+'）</span></p>':'')+(law?'<button class="seat-note dejure'+(law.disputed?' disputed':'')+'" data-command="titles" title="查看头衔谱牒">'+icon('book',13)+'<span>法理 · '+safe(law.line)+'</span></button>':'')+(course?courseNote(s):'')+estateSummary(site,market)+
    '<div class="site-facts"><span title="本地产出">'+icon('coin',11)+' '+outputLine(site)+'</span><span>驻军 '+market.garrison+'</span><span>'+(fortificationLevel(site,market)?'城防 '+fortificationLevel(site,market)+' 级':'无城墙')+'</span><span>好感 '+standing(s,market.faction)+'</span></div>'+
    (local?'<div class="site-arrival">'+icon(atSea?'port':'horse',15)+(atSea?' 船队已抵达泊位':' 你的队伍已抵达')+'</div>':atSea&&site.type!=='port'?'<p>请先到港口下船，再率队前往此地。</p>':buttonAction('travel',going?'正在前往'+site.name:(atSea?'驶向':'率队前往')+site.name,atSea?'沿沿岸航道前往泊位':'沿可通行的路线行军，到达后即可交互',true,going))+
    (site.type==='port'&&local?buttonAction(atSea?'dock':'harbor',atSea?'下船进港':'港务与船坞',atSea?'系好缆绳，进入港口市集':'登船出海、购买船只或修理船体',true):'')+
    '<div class="site-tabs">'+tabs+'</div>'+services;
}
function activeNav(id){document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('active',b.dataset.section===(id||'map')));}
function openLedger(id){
  if(id==='map'){if($('#ledger').open)$('#ledger').close();closeSite();return;}
  showViewControls(false);section=id;confirmRestart=false;settingsMessage='';
  if(id==='quest')learn({type:'journal'});
  if(id==='diplomacy')learn({type:'diplomacy'});
  if(id==='estate')learn({type:'survey',site:estateId});
  if(id==='npc'||id==='contact')learn({type:'scout',id:npcId});
  closeSite();held.clear();renderLedger();
  if(!$('#ledger').open)$('#ledger').showModal();
  activeNav(id==='gearshop'?'gear':['heraldry','estate','diplomacy'].includes(id)?'realm':['peer','dynasty','court','titles'].includes(id)?'nobles':['harbor','fleet','codex','landmark','happening','outpost'].includes(id)?'quest':sections.some(([key])=>key===id)?id:'map');chime();
}
// Opening a peer's page from inside the ledger remembers where the player came from.
function visitLedger(next,setup){
  if(section&&$('#ledger').open)ledgerTrail=[...ledgerTrail,[section,peerId,dynastyKey]].slice(-12);
  setup?.();openLedger(next);$('#ledger').scrollTop=0;
}
function inspectNpc(id,trigger){
  if(id.startsWith('resident-'))return findPerson(id.slice(9),trigger);
  if(id.startsWith('peer-')){
    const noble=id.slice(5);if(!peerOf(s,noble))return;
    if(!game.nobility.presence(noble))return speak(id,undefined,trigger);
    return visitLedger('peer',()=>{peerId=noble;});
  }
  if(id.startsWith('landmark-')&&LANDMARKS[id.slice(9)]){landmarkId=id.slice(9);sceneLine='';return openLedger('landmark');}
  if(id.startsWith('outpost-')&&OUTPOST_SLOTS[id.slice(8)]){outpostId=id.slice(8);settingsMessage='';return openLedger('outpost');}
  if(id==='player-fleet'){harborPage='fleet';openLedger('harbor');return;}
  if(id==='player'){openLedger(s.sea.aboard?'harbor':'lord');return;}
  if(s.sea.fleets.some(f=>f.id===id)){fleetId=id;openLedger('fleet');return;}
  if(s.npcs.some(n=>n.id===id)){npcId=id;openLedger('npc');}
}
function row(command,label,sub='',name='right'){
  return '<button class="row-button" data-command="'+safe(command)+'"><span>'+safe(label)+(sub?'<small>'+safe(sub)+'</small>':'')+'</span>'+icon(name,15)+'</button>';
}
function renderLedger(){
  if(!section)return;
  const q=game.quest(),[kicker,title]=chapters[section];
  $('#ledger-title').textContent=title;$('#ledger-kicker').textContent=kicker;
  $('#close-ledger').ariaLabel=section==='contact'?(s.encounter?.reason==='defense'?'交由驻军守城并关闭':'避开交锋并关闭'):'关闭窗口';
  const body=$('#ledger-body');
  if(section==='peer'&&peerOf(s,peerId))$('#ledger-title').textContent=peerOf(s,peerId).name;
  if(section==='gearshop'&&SHOPS[shopSite])$('#ledger-title').textContent=SHOPS[shopSite].name;
  if(section==='dynasty'&&dynastyKey)$('#ledger-kicker').textContent='DYNASTY · '+dynastyKey.toUpperCase();
  switch(section){
    case 'nobles':body.innerHTML=realmsPage(s);break;
    case 'gear':body.innerHTML=gearPage(game,gearPick,gearNote,gearGift);break;
    case 'gearshop':body.innerHTML=shopPage(game,shopSite,gearNote);break;
    case 'codex':body.innerHTML=codexPage(s);break;
    case 'landmark':body.innerHTML=landmarkPage(game,landmarkId,sceneLine);break;
    case 'happening':body.innerHTML=happeningPage(game);break;
    case 'outpost':body.innerHTML=outpostPage(game,outpostId,settingsMessage);break;
    case 'peer':body.innerHTML=characterPage(s,peerId)+(course?'':schemeButtons(s,peerId,schemeBar));break;
    case 'reign':body.innerHTML=reignPage(game,SITES,reignTab,reignFocus)+(settingsMessage?'<div class="modal-status" role="status">'+safe(settingsMessage)+'</div>':'');break;
    case 'dynasty':body.innerHTML=housePage(s,dynastyKey);break;
    case 'titles':body.innerHTML=titlesPage(game,titleNote);break;
    case 'academy':
      body.innerHTML=courseHandbook(s,book,handbookSelection,confirmLessonReset,lessonExitLabel);
      break;
    case 'harbor':
    case 'fleet':
      body.innerHTML=section==='harbor'?harborContent(game,harborPage):fleetContent(game,fleetId);
      if(settingsMessage)body.innerHTML+='<div class="modal-status" role="status">'+safe(settingsMessage)+'</div>';
      break;
    case 'military':
      body.innerHTML=militaryContent(game,militaryPage);
      if(settingsMessage)body.innerHTML+='<div class="modal-status" role="status">'+safe(settingsMessage)+'</div>';
      break;
    case 'contact': {
      const enemy=s.npcs.find(n=>n.id===npcId);
      if(enemy)body.innerHTML=contactContent(game,enemy,true);
      break;
    }
    case 'quest': {
      const speakerId=!s.won&&MAIN_SPEAKERS[s.stage],speaker=speakerId&&RESIDENTS[speakerId];
      const atMain=!s.won&&!s.sea.aboard&&p.at===q.target&&speaker;
      const postTarget=s.contract&&sites[s.contract.target],postClerkId=s.contract&&postalClerk(s.contract.target),postClerk=postClerkId&&RESIDENTS[postClerkId];
      const atPost=s.contract&&!s.sea.aboard&&p.at===s.contract.target&&postClerk;
      const pendingId=!course&&s.happenings.pending?.id,chains=course?[]:activeChains(s);
      const errands=Object.values(s.stories).filter(r=>r.phase!=='closed').length+(s.contract?1:0);
      const goals=course?null:game.ambitions.view();
      const tabs=[...(course?[]:[['ambitions','志向',goals.unclaimed||goals.total-goals.count]]),['main','主线',s.won?0:1],...(course?[]:[['chains','纪事',chains.length+(pendingId?1:0)]]),['errands','委托',errands],
        ...(course?[]:[['sea','航海',0],['wilds','见闻录',0]])];
      if(!tabs.some(([id])=>id===journalPage))journalPage='main';
      let html='<div class="military-tabs journal-tabs" role="tablist">'+tabs.map(([id,label,n])=>'<button role="tab" class="'+(id===journalPage?'selected':'')+'" aria-selected="'+(id===journalPage)+'" data-command="journal:'+id+'">'+label+(n?'<b>'+n+'</b>':'')+'</button>').join('')+'</div>';
      if(journalPage==='main')html+=(goals?.next?ambitionGoal(goals.next):'')+'<div class="eyebrow">第'+numbers[q.chapter]+'章 / 共四章 · 总进度 '+q.stage+' / '+q.totalSteps+'</div><h3>'+q.title+'</h3>'+
        '<div class="fame-bar chapter-bar" role="img" aria-label="主线进度 '+q.stage+' / '+q.totalSteps+'"><i style="width:'+Math.round(q.stage/q.totalSteps*100)+'%"></i></div><p>'+q.description+'</p>'+
        (s.won?'':'<div class="quest-brief"><strong>当前目标与准备</strong><p>'+safe(mainQuestGuide(q))+'</p></div>')+
        '<ul class="quest-list">'+q.steps.map(step=>'<li class="'+(step.done?'done':'')+'"><i></i>'+safe(step.text)+(step.done?'（已完成）':'')+'</li>').join('')+'</ul>'+
        (s.won?row('victory','查看加冕纪事','回顾鸦境加冕与战役战绩','crown'):
          atMain?row('talk:'+speakerId+':main','与'+speaker.name+'商议主线',speaker.role+' · 正在'+sites[q.target].name+'等候会面','crown'):
          row('site:'+q.target,'查看'+sites[q.target].name,'当前目标所在地 · 会见'+(speaker?speaker.role+speaker.name:'当地领主'),'locate'))+
        (pendingId?row('happening','路途见闻 · '+HAPPENINGS[pendingId].title,'有一件事等你决断','feather'):'')+
        '<details class="story-notes"><summary>战役全章总览 · 已完成 '+q.stage+' / '+q.totalSteps+' 步</summary>'+questOverview()+'</details>'+
        (course?'':row('academy','新手教程','在独立练习中演练行军、军务、航海与领地治理','book'));
      else if(journalPage==='ambitions')html+=ambitionsPage(goals);
      else if(journalPage==='chains')html+=(pendingId?row('happening','路途见闻 · '+HAPPENINGS[pendingId].title,'有一件事等你决断','feather'):'')+chainJournal(s);
      else if(journalPage==='errands')html+='<h4>驿站公文</h4>'+(s.contract?row(atPost?'talk:'+postClerkId+':post':'site:'+s.contract.target,atPost?'向'+postClerk.name+'交付密封公文':'送信至'+postTarget.name,'从'+sites[s.contract.from].name+'发往'+postTarget.name+'（收件：'+postClerk.role+postClerk.name+'）· 银币 +'+s.contract.reward+' · 威望 +2 · '+s.sites[s.contract.target].faction+'好感 +4','scroll'):
          '<p>当前未承接驿站公文。前往各地驿站可接单送信，赢取银币、威望与当地势力好感（累计已完成 '+s.contractCount+' 件）。</p>')+personalJournal(s,sites);
      else if(journalPage==='sea')html+='<h4>航海任务链</h4>'+voyageChain(game);
      else html+=wildsJournal(s)+row('codex','鸦境志','已录 '+loreCount(s)+' / '+LORE_TOTAL+' 条旧事、诸家、风土与秘闻','book');
      body.innerHTML=html;
      break;
    }
    case 'estate':
      body.innerHTML=estateReport(sites[estateId],s.sites[estateId],s.day,romanNames[estateId],outputsPanel(sites[estateId]));
      break;
    case 'heraldry':
      body.innerHTML=heraldryPage(s.houseColors);
      break;
    case 'diplomacy':
      body.innerHTML=diplomacyLedger(s,SITES);break;
    case 'realm':
      body.innerHTML=row('diplomacy','势力外交','好感、盟约与收复军动向','banner')+row('nobles','诸侯宫廷','统治者、继承人、议会与家族','crown')+realmRegister(SITES,s,houseFilter)+row('heraldry','势力纹章','选择各势力的地图主题色','shield')+
        '<h4>行军队伍</h4>'+s.npcs.map(n=>row('npc:'+n.id,n.name,n.task+(sites[n.target]?' · '+sites[n.target].name:''),'horse')).join('');
      break;
    case 'lord':
      body.innerHTML='<div class="lord-profile">'+knight()+'<div><h3>'+safe(peerOf(s,'player').name)+'</h3><p>'+safe(p.faction||'无势力')+' · '+(s.won?'鸦境之王':p.faction?'领主':'自由骑手')+'</p></div></div><div class="roster">'+[['随从',p.troops],['威望',p.renown],['粮草',p.food],['织布',p.cloth]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')+'</div>'+(course?'':famePanel()+cargoPanel())+'<h4>行军与补给</h4><p>'+ (s.sea.aboard?'领主正率船队航行于东境海':p.pursuit?'正在追截'+(s.npcs.find(n=>n.id===p.pursuit)?.name||'敌军'):p.destination?'正在前往'+sites[p.destination].name:p.waypoint?'正在向选定地点行军':p.at?'队伍驻扎在'+sites[p.at].name:'队伍驻扎在野外')+'。每日消耗 '+Math.max(1,Math.ceil(p.troops/10))+' 粮草，可在各地市集或村庄补给。正规新兵须于本方势力领地招募，自由骑手可在市镇雇用独立佣兵。</p>'+row('diplomacy','查看势力外交','查看诸侯好感、盟约与收复军动向','banner')+'<h4>领地与盟友</h4><p>'+ (s.estate?'金穗庄园谷仓已修缮，每日按收成收取田租。':'可在金穗庄园出资修缮谷仓，次日起按日收取田租。')+'<br>缔盟势力：'+(Object.keys(s.relations).filter(k=>s.relations[k]).map(safe).join('、')||'尚未缔结盟约')+'。</p>'+(course?'':row('gear','行装与坐骑',gearLine(),'armor'))+row('milarmy','查看部队编制','查看兵种路线、晋升老兵或招募新兵','swords')+row('court','召集家族议会',s.court.spouse?'现任配偶 · '+s.court.spouse:'议会职位、季节政令与家族婚约','shield')+row('nobles','诸侯宫廷','各势力统治者、继承人、议会与家族','crown')+row('peer:player','你的人物卡','能力、性格与家人','feather')+row('locate','在地图上定位队伍','','locate');
      if(!course)body.insertAdjacentHTML('afterbegin',row('reign','王朝与生活','健康与压力、生活方式、家族与继承、阴谋、战争与亲领','star'));
      break;
    case 'court': {
      const options=court.decisions(),spouse=spouseId(s),kinRealm=spouse&&peerOf(s,spouse).faction;
      const choices=group=>options.filter(d=>d.id.startsWith('marry')===group).map(d=>'<button class="game-action" data-command="courtact:'+d.id+'" '+(d.reason?'disabled':'')+'><span><strong>'+safe(d.title)+'</strong><small>'+safe(d.detail)+'</small>'+(d.reason?'<small>'+safe(d.reason)+'</small>':'')+'</span>'+icon('shield',15)+'</button>').join('');
      body.innerHTML=councilSection(s)+'<h4>领地政令</h4><p>每季可颁布一项政令。征召守军须在本家领地下令，兵员从本家各处驻军调拨；拨粮赈济亦可在盟友领地办理，并增进对应势力好感。</p>'+choices(false)+'<h4>家族婚约</h4>'+(s.court.spouse?'<p>现任配偶 · '+safe(s.court.spouse)+'。'+(kinRealm&&s.relations[kinRealm]?'家族已与'+safe(kinRealm)+'结盟，可在盟友领地安置流民与拨粮赈济。':'姻亲'+safe(kinRealm||'')+'对你多了几分好感。')+'</p>':'<p>联姻可建立稳固的家族同盟并提升威望。对方的父母若是一方统治者，婚约即缔结盟约，需 15 威望；否则需 10 威望。对方好感须不低于 0。</p>'+choices(true)+suitorChips(s));
      break;
    }
    case 'events':
      body.innerHTML=(course?'':row('codex','鸦境志','已录 '+loreCount(s)+' / '+LORE_TOTAL+' 条 · 你亲耳听来的鸦境','book'))+chronicle();
      break;
    case 'npc': {
      const n=s.npcs.find(v=>v.id===npcId);if(!n)break;
      // A party led by a peer links to its commander's character sheet.
      const leader=peerParty(s,n.id),command=leader?row('peer:'+leader,'统领 · '+peerOf(s,leader).name,peerTitle(s,leader)+' · 查看人物卡','crown'):'';
      if(game.isHostile(n.id)){body.innerHTML=contactContent(game,n)+command;break;}
      const near=Math.hypot(n.x-p.x,n.z-p.z)<=9;
      body.innerHTML='<h3>'+safe(n.name)+'</h3><p>'+safe(n.faction)+' · '+safe(n.task)+'<br>出行目标为'+sites[n.target].name+'，已完成 '+n.trips+' 趟行程。</p>'+marchDetails(game.marchStatus(n))+
        command+(course?'':'<h4>领队的行装</h4>'+kitStrip(game.gear.party(n.id).rows))+'<div class="fact-line"><span>与你的距离</span><strong>'+Math.round(Math.hypot(n.x-p.x,n.z-p.z)*4)+' 里</strong></div>'+
        '<p class="meeting-note">'+({trader:'商队愿以 9 银币出售 5 粮草。',marshal:'与巡骑交换军情，可获得 1 威望。',courier:'与使团交换沿途消息，可获得 1 威望。',steward:'收粮队可与你分享 2 粮草。'}[n.job])+'</p>'+
        (near?row('meet','上前交谈','','horse'):'<p>率队靠近后可以会面。可用 WASD 或方向键移动。</p>')+row('npcmap','在地图上定位队伍','','locate');
      break;
    }
    case 'victory':
      body.innerHTML='<div class="victory-icon">'+icon('crown',57)+'</div><h3 class="victory-title">诸领共戴一冠</h3><p class="victory-text">两枚盟印陈列于鸦冠厅。王历 '+(1124+Math.floor((s.day-1)/28))+' 年，埃德里克·瓦伦接受诸侯宣誓，加冕为鸦境之王。</p><div class="roster">'+[['战役天数',s.day],['王室威望',p.renown],['麾下随从',p.troops],['完成委托',s.contractCount]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')+'</div>'+row('return','继续治理诸领','','crown');
      if(course?.id==='crown')body.innerHTML+=row('academy','查看修习记录','加冕已记入本课，可以返回正式战役或继续其他课程。','book');
      break;
    case 'settings':
      body.innerHTML='<h4>地图与行军</h4>'+[['移动领主','W A S D 或方向键'],['自由行军','点击地图空地'],['查看聚落或队伍','点击地图上的模型或地名'],['平移与缩放','拖动地图、滚轮或双指缩放'],['环绕与俯仰','右键拖动、双指旋转，或使用视角面板'],['野战','从战场军情选择敌军，追踪截击'],['攻城','在城镇军务置办冲车或云梯，攻破城防后争夺内堡'],['外交','在领地名册查看诸侯好感与收复军'],['航海','在任务手记的“航海”页查看海图，前往潮汐港领取商船出海'],['暂停或继续','空格'],['与所在地交互','E'],['关闭窗口','Esc']].map(([a,b])=>'<div class="help-row"><span>'+a+'</span><kbd>'+b+'</kbd></div>').join('')+'<h4>战役设置</h4>'+
        row('academy','新手教程','十节可单独练习的课程','book')+row('sound',sound?'关闭交互音效':'开启交互音效','',sound?'volume':'mute')+row('labels',$('#map-labels').classList.contains('no-labels')?'显示地图标记':'隐藏地图标记','','layers')+row('save',course?'保存当前课程':'保存当前战役',storageAvailable?'进度会自动保存在此浏览器中':'进度保存在当前标签页','book')+row('overview','恢复地图全景','','map')+
        (course?(route.slot?row('academyExit',lessonExitLabel,'当前课程会保留进度','banner'):''):row('restart',confirmRestart?'确认重新开始':'重新开始战役',confirmRestart?'仅替换存档 '+route.slot:'从鸦冠城开始新的旅程','banner'))+'<div class="help-row"><span>游戏版本</span><strong>'+$('#game-version').textContent+'</strong></div>'+(settingsMessage?'<div class="modal-status" role="status">'+safe(settingsMessage)+'</div>':'');
      body.insertAdjacentHTML('afterbegin',row('mainmenu','返回主菜单',course?'保存本课进度':'保存到战役存档 '+route.slot,'map'));
  }
  if(['nobles','peer','dynasty','court','titles','harbor','fleet','codex','landmark','outpost'].includes(section)){
    if(settingsMessage&&!['harbor','fleet','codex','landmark','outpost','titles'].includes(section))body.insertAdjacentHTML('afterbegin','<div class="modal-status" role="status">'+safe(settingsMessage)+'</div>');
    if(ledgerTrail.length){
      const [previous,lastPeer,lastHouse]=ledgerTrail.at(-1),name=previous==='peer'?peerOf(s,lastPeer)?.name:previous==='dynasty'?HOUSES[lastHouse]?.dynasty:null;
      body.insertAdjacentHTML('afterbegin','<button class="ledger-back" data-command="back">'+icon('right',13)+'<span>返回'+safe(name||chapters[previous][1])+'</span></button>');
    }
  }
  if(course&&section!=='academy')body.insertAdjacentHTML('afterbegin',courseNote(s));
}
const logKinds={war:['swords','战事'],army:['swords','军务'],quest:['crown','任务'],contract:['scroll','委托'],trade:['coin','商贸'],travel:['horse','行旅'],council:['banner','政事'],world:['feather','见闻']};
function chronicle(){
  let day=null,html='';
  for(const log of s.logs){
    if(log.day!==day){day=log.day;html+='<h4>第 '+day+' 日'+(day===s.day?' · 今日':'')+'</h4>';}
    const [image,label]=logKinds[log.kind]||logKinds.world;
    html+='<div class="chronicle-line" data-kind="'+safe(log.kind||'world')+'"><i title="'+label+'">'+icon(image,14)+'</i><span>'+safe(log.text)+'</span></div>';
  }
  return html||'<p>纪事尚是空白。</p>';
}
// What a holding yields: its staple, and each specialty with the stock in its yard and where else it is made.
function outputsPanel(site){
  const o=outputsOf(site),stock=s.produce?.stock?.[site.id]||{};
  const rows=o.goods.map(g=>'<div class="output-row"><i>'+icon(g.icon,15)+'</i><span><strong>'+g.name+'</strong><small>'+g.use+' · 产地：'+makersOf(g.key,SITES).join('、')+'</small></span><b>'+(stock[g.key]??0)+'<small>担在栈</small></b></div>').join('');
  const share=lordShare(s,site);
  return '<div class="trade-heading"><h4>领地产出</h4><span>'+outputLine(site)+'</span></div>'+(o.staple?'<p class="estate-note">本地'+(o.staple==='关税'?'靠过关的车马抽税':o.staple==='军械'?'的工匠为驻军修造军械':'出产'+o.staple)+(o.goods.length?'，另有特产：':'，没有可供驮运的特产。各地特产在这里都卖得上价。')+'</p>':'')+
    (rows?'<div class="output-list">'+rows+'</div><p class="estate-note">特产只在产地的市集购入，运得离产地越远卖价越高；同一处连续出货会压低行情，过几日恢复。'+(share?'亲领此地的领主每七日可得特产岁入 '+share+' 银币。':'')+'</p>':'');
}
function gearLine(){
  const v=game.gear.view(),worn=v.slots.filter(r=>r.entry),weak=worn.filter(r=>r.entry.fit<1).length;
  return '已装备 '+worn.length+' / '+v.slots.length+' 件 · 战力 +'+v.total.power+' · 行军 +'+v.total.speed+'%'+(v.feed?' · 坐骑日耗 '+v.feed+' 粮草':'')+(weak?' · '+weak+' 件需要修整':'');
}
function cargoPanel(){
  const c=game.produce.cargo();
  return '<h4>驮队货物 · '+c.count+' / '+c.cap+' 担</h4>'+(c.rows.length?'<div class="output-list">'+c.rows.map(g=>'<div class="output-row"><i>'+icon(g.icon,15)+'</i><span><strong>'+g.name+'</strong><small>'+g.use+' · 产地：'+makersOf(g.good,SITES).join('、')+'</small></span><b>'+g.n+'<small>担</small></b></div>').join('')+'</div>':
    '<p class="story-meta">驮队还空着。各地特产只在产地的市集购入，运到远处的市集出售；每名随从可多带 1 担。</p>');
}
function famePanel(){
  const f=game.fame();
  return '<h4>声望 · '+safe(f.rank.name)+'</h4><p class="fame-blurb">'+safe(f.rank.blurb)+'</p>'+
    '<div class="fame-bar" role="img" aria-label="威望 '+f.renown+(f.next?'，距下一阶还差 '+(f.next.min-f.renown):'，已至最高一阶')+'"><i style="width:'+Math.round(f.progress*100)+'%"></i></div>'+
    '<p class="story-meta">威望 '+f.renown+(f.next?' · 再得 '+(f.next.min-f.renown)+' 点晋为「'+safe(f.next.name)+'」':' · 已是鸦境最响亮的名字')+' · 队伍 '+f.troops+' / '+f.cap+' 人</p>'+
    '<p class="story-meta">眼下：'+safe(f.perks)+'</p>'+(f.next?'<p class="story-meta">晋阶后：'+safe(f.nextPerks)+'</p>':'')+
    '<details class="story-notes"><summary>声望阶梯与用处</summary><ol class="fame-ladder">'+RANKS.map((r,i)=>'<li class="'+(i===f.index?'now':i<f.index?'past':'')+'"><strong>'+safe(r.name)+'</strong><small>'+r.min+' 威望起 · 队伍 '+r.cap+' 人 · 买价 '+Math.round(r.buy*100)+'% · 卖价 '+Math.round(r.sell*100)+'%'+(r.volunteers?' · 征兵多得 '+r.volunteers+' 人':'')+'</small></li>').join('')+'</ol>'+
    '<p class="story-meta">威望还决定谁肯见你：各家之主须 30 威望、伯爵与廷臣须 20 威望方肯通传（血亲与本家主君的廷臣例外）；缔结盟约须 20 威望；不少任务链要等名声够响才有人开口相托。野战落败会折损威望。</p></details>';
}
function respond(result){
  if(!result)return;
  // A goal on the ambitions ladder reached by this action is announced with it.
  const goals=result.ok&&!course?game.ambitions.check():[];
  notify(goals.length?result.message+' '+goals.join(' '):result.message);if(result.ok){chime(!!goals.length);save();}
  renderHud();renderSite(true);
}
$('#site-panel').addEventListener('click',async event=>{
  const btn=event.target.closest('button');if(!btn)return;
  if(btn.hasAttribute('data-handbook'))return openHandbook();
  if(btn.hasAttribute('data-school-route'))return lessonPath();
  if(btn.hasAttribute('data-close-site'))return closeSite();
  if(btn.dataset.talkPerson)return btn.dataset.talkPerson.startsWith('peer-')?inspectNpc(btn.dataset.talkPerson,btn):speak(btn.dataset.talkPerson,undefined,btn);
  if(btn.dataset.group){siteTab=btn.dataset.group;return renderSite(true);}
  if(!btn.dataset.act)return;
  if(btn.dataset.act==='estate-report'){estateId=selected;return openLedger('estate');}
  if(btn.dataset.act==='outfitter'&&!btn.disabled){shopSite=selected;gearNote='';gearGift=null;return openLedger('gearshop');}
  if(btn.dataset.act==='harbor'){harborPage='chart';return openLedger('harbor');}
  if(btn.dataset.act==='declare'&&!btn.disabled){reignTab='war';reignFocus=selected;settingsMessage='';ledgerTrail=[];return openLedger('reign');}
  if(btn.dataset.act==='dock'){const outcome=game.sea.dock();if(outcome.ok)learn();respond(outcome);return;}
  if(btn.dataset.act==='travel'){
    if(!s.speed)s.speed=pauseSpeed;
    const result=game.travel(selected);
    respond(result);return;
  }
  const option=game.actions(selected).find(a=>a.id===btn.dataset.act);
  if(option?.group==='主线')return speak(MAIN_SPEAKERS[s.stage],'main',btn);
  if(option?.group==='委托')return speak(postalClerk(selected),'post',btn);
  const result=game.act(btn.dataset.act,selected);
  if(result.battle)await playBattle(result.battle);
  else{if(result.ok)learn({type:'act',id:btn.dataset.act,site:selected});respond(result);}
});
async function playSeaBattle(config){
  if(inBattle)return;
  inBattle=true;held.clear();closeSite();showViewControls(false);
  if($('#ledger').open)$('#ledger').close();
  let settlement;
  const commit=outcome=>{
    if(!settlement){settlement=game.sea.resolveBattle(outcome);if(settlement.ok){learn({type:'sea-result',result:outcome});save();}}
    return settlement;
  };
  try{
    const {startNavalBattle}=await import('./naval-battle.js');
    const result=await startNavalBattle(three,config,{onResult:commit,coaching:course?.id==='naval'});
    commit(result);
  }catch(error){
    console.error('海战加载失败',error);
    commit({token:config.token,outcome:'cancelled'});
  }finally{inBattle=false;respond(settlement);}
}

async function seaCommand(cmd,id){
  const api=game.sea;
  if(cmd==='seaPage'){harborPage=id;return openLedger('harbor');}
  if(cmd==='seaContact'){fleetId=id;return openLedger('fleet');}
  if(cmd==='seaLocate'){
    const fleet=s.sea.fleets.find(f=>f.id===id);
    if(fleet){if(s.sea.encounter===id)respond(api.evade());$('#ledger').close();atlas?.setFollow(false);atlas?.center(fleet.x,fleet.z);}
    return;
  }
  if(cmd==='seaMarket'){
    if(s.sea.aboard){const result=api.dock();if(!result.ok){settingsMessage=result.message;return renderLedger();}respond(result);}
    showSite(id);siteTab='市集';return renderSite(true);
  }
  if(cmd==='seaFight'){
    const result=api.beginBattle(id);
    if(result.battle)return playSeaBattle(result.battle);
    settingsMessage=result.message;return renderLedger();
  }
  const travel=cmd==='seaGo'||cmd==='seaPursue';
  const actions={seaGo:()=>game.travel(id),seaPursue:()=>api.pursue(id),seaBuy:()=>api.buyShip(id),seaCharter:()=>api.charter(),seaSummon:()=>api.summon(),seaRepair:()=>api.repair(),seaTrade:()=>api.trade(id),seaEmbark:()=>api.embark(),seaDock:()=>api.dock(),seaEvade:()=>api.evade()};
  const result=actions[cmd]?.();
  if(!result)return;
  if(result.ok)learn();
  if(result.ok&&(travel||cmd==='seaEmbark'||cmd==='seaEvade'||cmd==='seaDock')){
    $('#ledger').close();
    if(travel&&!s.speed)s.speed=pauseSpeed;
    requestedHarbor=cmd==='seaGo'?id:null;
    atlas?.locate();respond(result);
    if(cmd==='seaDock'&&p.at)showSite(p.at);
  }else{respond(result);settingsMessage=result.message;renderLedger();}
}

async function playBattle(config){
  if(inBattle)return;
  inBattle=true;held.clear();showViewControls(false);
  if($('#ledger').open)$('#ledger').close();
  let result={outcome:'cancelled',cancelReason:'unavailable',token:config.token},settlement;
  function commit(outcome){
    if(settlement)return settlement;
    settlement=game.resolveBattle(config.siteId,outcome);
    if(settlement.ok){rememberBattle(s,config,outcome,settlement);learn({type:'land-result',config,result:outcome});save();}
    return settlement;
  }
  try{
    const enter=config.siege?(await import('./siege.js')).startSiege:(await import('./battle.js')).startBattle;
    result=await enter(three,config,{previewResult:outcome=>game.previewBattle(outcome),onResult:commit,coaching:course?.id==='field'});
  }catch(error){console.error('战场加载失败',error);}
  finally{inBattle=false;}
  respond(commit(result));
  if(result.openTraining){militaryPage='training';openLedger('military');}
}
// Holdings drawn on the world map answer the keyboard like the buttons beside them.
$('#ledger-body').addEventListener('keydown',e=>{
  const mark=e.target.closest?.('.map-site[data-command]');
  if(mark&&(e.key==='Enter'||e.key===' ')){e.preventDefault();mark.dispatchEvent(new MouseEvent('click',{bubbles:true}));}
});
$('#ledger-body').addEventListener('click',async e=>{
  if(e.target.closest('[data-handbook]'))return openHandbook();
  if(e.target.closest('[data-school-route]'))return lessonPath();
  const button=e.target.closest('[data-command]');if(!button)return;
  const [cmd,id,choice]=button.dataset.command.split(':');
  if(cmd==='mainmenu')return leaveScreen('');
  if(cmd==='academy')return openHandbook();
  if(cmd==='academySelect'&&getLesson(id)){handbookSelection=id;confirmLessonReset=false;renderLedger();$('#ledger').scrollTop=0;$('.course-intro h3')?.focus({preventScroll:true});return;}
  if(cmd==='academyEnter'&&getLesson(id))return id===course?.id?lessonPath():changeLesson(id);
  if(cmd==='academyGo')return lessonPath();
  if(cmd==='academyExit'&&course)return changeLesson(null);
  if(cmd==='academyReset'&&course){
    if(confirmLessonReset)return changeLesson(course.id,true);
    confirmLessonReset=true;renderLedger();return;
  }
  if(cmd==='house'&&(id==='all'||Object.hasOwn(factionThemes,id))){houseFilter=id;return renderLedger();}
  if(cmd==='heraldry'||cmd==='realm'||cmd==='diplomacy')return openLedger(cmd);
  if(cmd==='paint'&&Object.hasOwn(factionThemes,id)&&Object.hasOwn(themePalettes,choice)){
    if(Object.entries(s.houseColors).some(([house,palette])=>house!==id&&palette===choice))return;
    s.houseColors=applyFactionColors({...s.houseColors,[id]:choice});
    save();atlas?.draw(0);renderLedger();
    const swatch=$('[data-command="paint:'+id+':'+choice+'"]');
    swatch?.focus({preventScroll:true});return;
  }
  if(cmd.startsWith('sea'))return seaCommand(cmd,id);
  if(cmd==='milpage'){
    militaryPage=id;settingsMessage='';renderLedger();
    if(id==='training')$('#ledger').scrollTop=0;
    if(id.startsWith('training-')&&matchMedia('(max-width:600px)').matches){
      $('.troop-focus h3').focus({preventScroll:true});
      $('.troop-focus header').scrollIntoView({block:'start'});
    }
    return;
  }
  if(cmd==='troopmap'){
    $('.troop-node[aria-pressed="true"]')?.focus({preventScroll:true});
    $('#ledger').scrollTop=0;
    return;
  }
  if(cmd==='milarmy'){militaryPage='army';return openLedger('military');}
  if(cmd==='muster'||cmd==='promote'){
    const result=cmd==='muster'?(id==='regional'?recruitRegional(s):recruitArm(s,id)):promoteTroops(s,id,choice,Number(button.dataset.count??1));
    settingsMessage=result.message;if(result.ok){learn({type:cmd==='muster'?'recruit':'promote'});save();chime();}
    renderHud();renderLedger();
    return;
  }
  if(cmd==='pursue'){
    const result=game.intercept(id);
    $('#ledger').close();
    if(result.ok){if(!s.speed)s.speed=pauseSpeed;atlas?.locate();}
    return respond(result);
  }
  if(cmd==='fight'){
    const result=game.beginFieldBattle(id);
    if(result.battle)await playBattle(result.battle);
    else{settingsMessage=result.message;notify(result.message);}
    return;
  }
  if(cmd==='evade'){
    const result=game.evade();$('#ledger').close();return respond(result);
  }
  if(cmd==='back'&&ledgerTrail.length){
    const [previous,lastPeer,lastHouse]=ledgerTrail.at(-1);ledgerTrail=ledgerTrail.slice(0,-1);
    peerId=lastPeer;dynastyKey=lastHouse;openLedger(previous);$('#ledger').scrollTop=0;return;
  }
  if(cmd==='gearshop'&&SHOPS[id]){shopSite=id;gearNote='';gearGift=null;return visitLedger('gearshop');}
  if(cmd==='gear'){
    const api=game.gear,again=()=>{renderHud();renderSite(true);renderLedger();};
    if(!id||id==='open'){gearNote='';return section==='gear'?renderLedger():visitLedger('gear');}
    if(id==='pick'){gearPick=Number(choice)===gearPick?null:Number(choice);gearNote='';return renderLedger();}
    if(id==='slot'){gearPick=null;gearNote='这个位置空着。从下面的行囊里点选一件'+({weapon:'武器',offhand:'副手',helm:'头冠',armor:'衣甲',trinket1:'饰品',trinket2:'饰品',mount:'坐骑'}[choice]||'行装')+'，再点“装备”。';return renderLedger();}
    if(id==='giftto'&&peerOf(s,choice)){gearGift=choice;gearPick=null;gearNote='';return visitLedger('gear');}
    if(id==='giftend'){gearGift=null;gearNote='';return renderLedger();}
    const at=section==='gearshop'?shopSite:p.at;
    const result=id==='on'?api.equip(choice):id==='off'?api.unequip(choice):id==='buy'?api.buy(shopSite,choice):id==='sell'?api.sell(at,choice):
      id==='mend'?api.mend(at,choice):id==='drop'?api.discard(choice):id==='give'?api.gift(choice,gearGift):null;
    if(!result)return;
    gearNote=result.message;
    if(result.ok){
      save();chime(id==='buy'||id==='give');
      if(['sell','drop','give'].includes(id))gearPick=null;
      if(id==='give'){const to=gearGift;gearGift=null;gearNote='';notify(result.message);peerId=to;settingsMessage=result.message;renderHud();return openLedger('peer');}
    }
    return again();
  }
  if(cmd==='nobles')return visitLedger('nobles');
  if(cmd==='titles'){titleNote='';return visitLedger('titles');}
  if(cmd==='titlesite'&&sites[id])return showSite(id,true);
  if(cmd==='title'){
    const result=id==='duchy'?game.titles.duchy(choice):id==='kingdom'?game.titles.kingdom(choice):id==='forge'?game.titles.forge(choice):{ok:false,message:''};
    if(result.ok){save();chime();}
    titleNote=result.message;notify(result.message);renderHud();renderLedger();return;
  }
  if(cmd==='claim'){const r=game.ambitions.claim(id);settingsMessage='';notify(r.message);if(r.ok){chime(true);save();}renderHud();renderLedger();return;}
  if(cmd==='goto'&&['military','realm'].includes(id)){if(id==='military')militaryPage='scouts';ledgerTrail=[];return openLedger(id);}
  if(cmd==='journal'){journalPage=id;renderLedger();$('#ledger').scrollTop=0;$('.journal-tabs .selected')?.focus({preventScroll:true});return;}
  if(cmd==='codex')return visitLedger('codex');
  if(cmd==='happening')return visitLedger('happening');
  if(cmd==='landmark'&&LANDMARKS[id])return visitLedger('landmark',()=>{landmarkId=id;sceneLine='';});
  if(cmd==='outpost'&&OUTPOST_SLOTS[id])return visitLedger('outpost',()=>{outpostId=id;settingsMessage='';});
  if(cmd==='walk'){
    const spot=id==='landmark'?LANDMARKS[choice]:OUTPOST_SLOTS[choice];
    if(!spot)return;
    if(s.sea.aboard){notify('请先在港口下船，再率队前往。');return;}
    $('#ledger').close();walkTo(spot.x,spot.z);atlas?.locate();notify('队伍离开驿道，朝'+(id==='landmark'&&!s.landmarks[choice]?spot.veil:spot.name)+'行进。');return;
  }
  if(cmd==='landact'||cmd==='hapact'||cmd==='postact'){
    const result=cmd==='landact'?game.landmarks.act(id,choice):cmd==='hapact'?game.happenings.act(id):game.outposts.act(id,choice);
    if(result.ok){learn();save();chime(cmd!=='postact');sceneLine=result.line||'';}
    settingsMessage=cmd==='postact'?result.message:'';
    if(!result.ok||cmd==='postact')notify(result.message);
    renderHud();renderLedger();$('#ledger').scrollTop=0;return;
  }
  if(cmd==='feud'){
    const result=game.houses.back(id,choice);
    if(result.ok){save();chime();}
    notify(result.message);renderHud();renderLedger();return;
  }
  if(cmd==='talkchain')return speak(id,'chain-'+choice,button);
  if(cmd==='voyage'&&['chart','fleet','traffic'].includes(id))return visitLedger('harbor',()=>{harborPage=id;});
  if(cmd==='peer'&&peerOf(s,id))return visitLedger('peer',()=>{peerId=id;});
  if(cmd==='dynasty'&&id)return visitLedger('dynasty',()=>{dynastyKey=id;});
  if(cmd==='peertalk')return speak('peer-'+id,undefined,button);
  if(cmd==='reign'){if(!id){reignFocus=null;settingsMessage='';return visitLedger('reign');}reignTab=id;settingsMessage='';renderLedger();$('#ledger').scrollTop=0;return;}
  if(cmd==='rl'||cmd==='scheme'){
    const [a,b,c]=(choice||'').split('|'),api=game.realm;
    const run={focus:()=>api.focus(choice),perk:()=>api.perk(choice),legacy:()=>api.legacy(choice),activity:()=>api.activity(choice),educate:()=>api.educate(a,b),
      marry:()=>api.marry(choice),match:()=>api.match(a,b),abandon:()=>api.abandon(),hook:()=>api.hook(a,b),expose:()=>api.expose(choice),
      declare:()=>api.declare(a,b,c),peace:()=>api.peace(a,b),build:()=>api.build(a,b),grant:()=>api.grant(a,b),revoke:()=>api.revoke(choice)};
    const result=cmd==='scheme'?api.scheme(choice,id):run[id]?.();
    if(!result)return;
    settingsMessage=result.message;if(result.ok){save();chime();}
    notify(result.message);renderHud();renderSite(true);renderLedger();return;
  }
  if(cmd==='peeract'||cmd==='appoint'){
    const result=cmd==='peeract'?game.nobility.interact(id,choice):game.nobility.appoint(id,choice||null);
    settingsMessage=result.message;if(result.ok){learn();save();chime();}
    renderHud();renderSite(true);renderLedger();return;
  }
  if(cmd==='talk')return speak(id,choice?(['main','post'].includes(choice)?choice:'story-'+choice):undefined,button);
  if(cmd==='person')return findPerson(id,button);
  if(cmd==='site')return showSite(id,true);
  if(cmd==='npc')return inspectNpc(id);
  if(cmd==='return')return $('#ledger').close();
  if(cmd==='locate'){$('#ledger').close();atlas?.locate();}
  if(cmd==='npcmap'){const n=s.npcs.find(n=>n.id===(id||npcId));$('#ledger').close();atlas?.setFollow(false);atlas?.center(n.x,n.z);}
  if(cmd==='meet')return speak(npcId,undefined,button);
  if(cmd==='victory')openLedger('victory');
  if(cmd==='court')visitLedger('court');
  if(cmd==='courtact'){
    const decision=court.act(id);
    if(decision.ok){learn();save();chime(true);}
    settingsMessage=decision.message;renderHud();renderLedger();
  }
  if(cmd==='sound')toggleSound();
  if(cmd==='labels')toggleLabels();
  if(cmd==='overview'){$('#ledger').close();atlas?.reset();}
  if(cmd==='save'){settingsMessage=save(true)?'当前进度已保存。':saveConflict?'这份存档已在其他页面更新，请返回主菜单重新读取。':'保存失败。浏览器可用空间或存储权限不足。';renderLedger();}
  if(cmd==='restart'&&!course){
    if(confirmRestart){
      try{writeCampaign(route.slot,lastSaved,createGame().save());}catch(error){settingsMessage=error.message;return renderLedger();}
      restarting=true;location.reload();return;
    }
    confirmRestart=true;renderLedger();
  }
});
function dismissLedger(){
  if(section==='fleet'&&s.sea.encounter){respond(game.sea.evade());}
  if(section==='contact'&&s.encounter){respond(game.evade());}
  $('#ledger').close();
}
$('#close-ledger').onclick=dismissLedger;
$('#ledger').addEventListener('cancel',event=>{event.preventDefault();dismissLedger();});
$('#ledger').addEventListener('close',()=>{if(!$('#ledger').open){section=null;ledgerTrail=[];activeNav('map');}});
$('#ledger').onclick=e=>{if(e.target!==$('#ledger'))return;const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismissLedger();};
$('#nav').onclick=e=>{const b=e.target.closest('button');if(b){if(b.dataset.section==='military')militaryPage='scouts';ledgerTrail=[];openLedger(b.dataset.section);}};
$('#march-strip').onclick=()=>{if(s.sea.aboard){harborPage='fleet';openLedger('harbor');}else{militaryPage='army';openLedger('military');}};
$('#close-view').onclick=()=>showViewControls(false);
$('#view-north').onclick=()=>atlas?.north();
$('#academy-entry').onclick=openHandbook;
$('#mission').onclick=()=>course?lessonPath():openLedger(s.won?'victory':'quest');
$('#lord').onclick=()=>openLedger('lord');$('#sound').onclick=toggleSound;$('#settings').onclick=()=>openLedger('settings');
function togglePause(){if(s.speed){pauseSpeed=s.speed;s.speed=0;}else s.speed=pauseSpeed;renderHud();save();}
$('#pause').onclick=togglePause;
$('#speed').onclick=()=>{pauseSpeed=(s.speed||pauseSpeed)%3+1;s.speed=pauseSpeed;renderHud();save();};
$('#map-tools').onclick=e=>{
  const b=e.target.closest('button');if(!b||!atlas)return;
  if(b.dataset.map==='plus')atlas.zoomBy(1.23);
  if(b.dataset.map==='minus')atlas.zoomBy(1/1.23);
  if(b.dataset.map==='locate'){atlas.locate();learn({type:'locate'});renderHud();}
  if(b.dataset.map==='orbit')showViewControls($('#view-controls').hidden);
  if(b.dataset.map==='layers')toggleLabels();
  if(b.dataset.map==='realms')showRealms($('#realm-legend').hidden);
  if(b.dataset.map==='map'){harborPage='chart';ledgerTrail=[];openLedger('harbor');}
};
const movement=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
window.addEventListener('keydown',e=>{
  if(inBattle||conversation.visible||$('#ledger').open||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input'))return;
  if(movement.has(e.code)){e.preventDefault();held.add(e.code);return;}
  if(e.repeat)return;
  if(e.code==='Space'&&(!e.target.closest('button')||e.target.id==='pause')){e.preventDefault();togglePause();}
  if(e.code==='KeyQ'||e.code==='KeyR')atlas?.rotate(e.code==='KeyQ'?-15:15);
  if(e.code==='Escape'){
    e.preventDefault();
    if(selected||!$('#view-controls').hidden){closeSite();showViewControls(false);}
    else openLedger('settings');
  }
  if(e.code==='KeyE'){if(s.sea.aboard){harborPage='chart';openLedger('harbor');}else if(p.at)showSite(p.at);}
});
window.addEventListener('keyup',e=>held.delete(e.code));
window.addEventListener('blur',()=>held.clear());
let restarting=false;
window.addEventListener('hashchange',()=>{
  if(!restarting)leaveScreen(location.hash.slice(1));
});
window.addEventListener('pagehide',()=>{if(!restarting)save();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){held.clear();if(!restarting)save();}});
export function openCampaign(file){
  if(course){
    let saved;
    try{saved=readSlot(keyName);}
    catch{storageAvailable=false;loadWarning='浏览器的持久存储暂不可用，请在当前标签页内继续。';}
    try{
      game=saved==null?newLesson(course.id):createGame(saved);
      if(!lessonStateValid(game.state,course.id))throw Error('课程进度无效');
    }catch(error){
      game=newLesson(course.id);
      // Practice from another release can never be read again, so the fresh lesson may take its place.
      if(error.name==='SaveVersionMismatch')loadWarning='本课'+error.message.replace(/。$/,'')+'，已重新开始本课。';
      else{protectOldSave=true;loadWarning='旧课程进度无法读取，已保留原档。可在设置中另存当前进度。';}
    }
    book[course.id]=game.state.tutorial;
    try{writeSlot(lastLessonKey,course.id);}catch{/* Course play also works in memory. */}
  }else{
    game=file.game;lastSaved=file.raw;
    storageAvailable=!Object.hasOwn(history.state?.crownSlots||{},keyName);
  }
  s=game.state;p=s.player;court=createCourt(game);
  // Opening the page with ?debug exposes the running campaign to the browser console for accelerated playtests.
  if(new URLSearchParams(location.search).has('debug'))window.__crown={game,get state(){return s},court,renderHud,renderLedger,openLedger,save};pauseSpeed=s.speed||1;
  playerRoster(s);s.houseColors=applyFactionColors(s.houseColors);
  conversation=createDialogueWindow(game,()=>three,conversations);
  seenMarks=new Set(Object.keys(s.landmarks));shownHappening=null;shownRank=s.fame?.rank??null;
  initializeHud();renderHud();
  if(course&&!protectOldSave)save();
  start();
}

async function loadThree(){
  const urls=['https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js','https://unpkg.com/three@0.160.1/build/three.module.js'];
  for(const url of urls){
    let timer;
    try{return await Promise.race([import(url),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('CDN timeout')),14000);})]);}
    catch(error){console.warn('Three.js 加载失败',url,error.message);}
    finally{clearTimeout(timer);}
  }
  throw new Error('无法连接 Three.js CDN，请检查网络后重试。');
}
async function start(){
  try{
    three=await loadThree();
    atlas=createAtlas(three,game,showSite,inspectNpc,walkTo);atlas.draw(0);
    $('#loading').hidden=true;
  }catch(error){
    console.error(error);
    $('#loading').innerHTML='<div class="loading-box"><strong>地图暂时无法展开</strong><span>'+safe(error.message)+'</span><button id="retry">重新载入</button><button id="loading-menu">返回主菜单</button></div>';
    $('#retry').onclick=()=>location.reload();$('#loading-menu').onclick=()=>leaveScreen('');return;
  }
  if(loadWarning)notify(loadWarning);
  else if(course)notify('新手教程 · '+course.title+'。点击左下角的练习卡可以指路。');
  let last=performance.now(),uiTime=0,saveTime=0,oldDestination=p.destination,oldVoyage=s.sea.destination,oldPursuit=s.sea.pursuit;
  function frame(now){
    requestAnimationFrame(frame);
    const dt=Math.min((now-last)/1000,.15);last=now;
    if(document.hidden||inBattle||conversation.visible||$('#ledger').open)return;
    if(!$('#ledger').open){
      const dx=Number(held.has('KeyD')||held.has('ArrowRight'))-Number(held.has('KeyA')||held.has('ArrowLeft'));
      const dz=Number(held.has('KeyS')||held.has('ArrowDown'))-Number(held.has('KeyW')||held.has('ArrowUp'));
      if(dx||dz){
        const heading=atlas.facing(dx,dz);
        if(game.move(heading.x,heading.z,dt))atlas.locate();
      }
      const observed=sites[selected||p.at],market=observed&&s.sites[observed.id];
      const priorOwner=market?.faction,priorLevel=market?.level;
      const previousDay=s.day;
      game.tick(dt);
      const landArrival=oldDestination&&!p.destination&&p.at===oldDestination;
      const portArrival=oldVoyage&&!s.sea.destination&&game.sea.nearPort()===oldVoyage;
      if(course&&(landArrival||portArrival)){
        s.speed=0;learn();save();renderHud();
      }
      if(previousDay!==s.day&&Object.values(s.stories).some(r=>r.ending==='expired'&&r.ended===s.day)){
        const expired=s.logs.filter(e=>e.day===s.day&&e.kind==='contract'&&e.text.includes('逾期失约'));
        notify(expired.map(e=>e.text).join(' '));save();
      }
      if(market&&(market.faction!==priorOwner||market.level!==priorLevel)){
        const title=settlementInfo(observed,market).title;
        notify(market.faction!==priorOwner?observed.name+'已由'+market.faction+'占领。':observed.name+(market.level>priorLevel?'晋升为':'降级为')+title+'。');
        renderSite(true);save();
      }
      // A landmark seen for the first time, or a happening that has just arrived, opens its own page.
      if(!course&&s.fame.rank!==shownRank){const rose=shownRank!==null&&s.fame.rank>shownRank;if(shownRank!==null)notify((rose?'名声传开 · 你如今是「':'名声黯淡 · 你如今只是「')+RANKS[s.fame.rank].name+'」');shownRank=s.fame.rank;if(rose)chime(true);}
      const freshMark=!course&&Object.keys(s.landmarks).find(id=>!seenMarks.has(id));
      const waiting=!course&&s.happenings.pending?.id;
      if(freshMark){seenMarks.add(freshMark);if(!s.encounter){landmarkId=freshMark;sceneLine='';openLedger('landmark');chime(true);save();}}
      else if(waiting&&waiting!==shownHappening&&!s.encounter&&!s.sea.encounter){shownHappening=waiting;openLedger('happening');chime(true);save();}
      if(s.sea.encounter){requestedHarbor=null;fleetId=s.sea.encounter;openLedger('fleet');save();}
      else if(s.encounter){
        npcId=s.encounter.npcId;openLedger('contact');
        save();
      }
      if(landArrival){
        if(requestedHarbor===p.at){requestedHarbor=null;showSite(p.at);}
        notify('队伍已抵达'+sites[p.at].name+'，按 E 或点击聚落即可与当地交互。');chime();renderSite(true);
      }
      if(portArrival){
        if(requestedHarbor===oldVoyage){requestedHarbor=null;showSite(oldVoyage);}
        notify('船队已抵达'+sites[oldVoyage].name+'，按 E 打开港务。');chime();renderSite(true);save();
      }
      if(oldPursuit&&!s.sea.pursuit&&!s.sea.encounter&&s.sea.aboard){
        const fleet=s.sea.fleets.find(f=>f.id===oldPursuit);
        if(fleet?.role==='merchant'&&Math.hypot(p.x-fleet.x,p.z-fleet.z)<=6){
          fleetId=fleet.id;openLedger('fleet');save();
        }
      }
      oldPursuit=s.sea.pursuit;oldVoyage=s.sea.destination;oldDestination=p.destination;
    }
    atlas.draw(dt);
    uiTime+=dt;saveTime+=dt;
    if(uiTime>.25){learn();renderHud();renderSite();uiTime=0;}
    if(saveTime>8){save();saveTime=0;}
  }
  requestAnimationFrame(frame);
}
