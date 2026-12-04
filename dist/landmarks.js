// 野外地标 —— old stones, ruins and springs away from the roads. Riding close for the first time
// reveals a landmark; each one then offers a single choice that can never be taken again.
import {lacking,effectText,applyEffects} from './effects.js';
import {learnLore} from './lore.js';
import {witnessLandmark} from './chains.js';

const CROWN='瓦伦家族',NORTH='灰杉家族',CHURCH='晨钟教团';
const L=(name,veil,kind,x,z,lore,text,choices)=>({name,veil,kind,x,z,lore,text,choices});
export const LANDMARKS={
  cairn:L('渡口石堆','河湾的石堆','cairn',-12,26,'walter',
    '艾尔河在这里拐了一个弯。岸边有一座齐腰高的石堆，最上面几块石头还没有长青苔。石缝里卡着半截锈透的剑格，护手上有一道旧缺口。随从里年纪最大的那个摘了帽子，没有说话。',
    [{key:'stone',label:'从河滩拣一块石头，添在最上面',fx:{renown:1,morale:4},reply:'石头落下去，声音很轻。河对岸有个放鹅的孩子远远看着，等你们走了，他也会来添一块。'},
     {key:'ride',label:'默立片刻，上马',fx:{morale:2},reply:'你没有动那座石堆。有些东西，添一块或少一块，都不是外人该做的。'}]),
  stones:L('苍石立石阵','高原上的石影','stones',-57,-1,'stones',
    '九块立石围成一圈，最高的那块比骑在马上的人还高。风从石缝间穿过，声音像有人在很远的地方吹一支没有孔的笛子。石圈当中的草被羊啃得很短，一圈灰烬还是温的——牧人刚走。',
    [{key:'oath',label:'按牧人的旧俗，把手按在最矮的那块石头上起誓',fx:{renown:2},reply:'石头很凉。你说了一句只有自己听得见的话。按高原的规矩，九块石头从此都是证人。'},
     {key:'rest',label:'让队伍在背风处歇一个时辰',fx:{morale:6},reply:'马卸了鞍，人靠着石头打盹。醒来时，影子已经从第三块石头挪到了第四块。'}]),
  lodge:L('先王猎屋','林间的断墙','ruin',14,-22,'lodge',
    '屋顶塌了半边，门楣上还认得出一只鸦和一段杉枝。梁上挂着一副鹿角，落了一年的灰。灶台边有一只翻倒的锡杯，杯底刻着一个“奥”字。',
    [{key:'leave',label:'把锡杯扶正，什么也不带走',fx:{renown:2,favor:{[CROWN]:2}},reply:'你把杯子扶正，摆在灶台正中。若有瓦伦家的人再来，会知道有人来过，而且认得这是谁的屋子。'},
     {key:'search',label:'翻找屋里还能用的东西',fx:{silver:18,food:4},reply:'墙洞里塞着一袋发黑的银币和几块风干的鹿肉。随从们分肉时，没有人去碰梁上的鹿角。'}]),
  bell:L('沉钟泽','泽地里的铜光','bell',52,12,'sunkbell',
    '泽地中央露出一道铜绿色的弧，足有一人合抱。是一口钟，口朝下陷在泥里，只剩钟肩还在水面上。上面铸着的字被泥水磨平了一半：“……一日三响，不为……”',
    [{key:'ring',label:'用剑柄敲一下钟肩',fx:{morale:3,favor:{[CHURCH]:3}},reply:'声音闷在泥里，过了很久才从脚底传上来。随从里那个修院出身的小伙子低头念了句什么，然后说：它还在响，只是听的人少了。'},
     {key:'mark',label:'插一根标杆，回头告诉修院',fx:{renown:1,favor:{[CHURCH]:5}},reply:'你削了一根白桦杆，插在最近的干地上。修院找了它四十年，如今总算有人能指给他们看了。'}]),
  marker:L('第三界碑','路旁的旧碑','marker',-20,-30,'marker',
    '一块半人高的界碑。朝北的一面刻着“灰杉”，朝南的一面刻着“瓦伦”，两面的字是同一个石匠凿的。碑脚的草被马啃得很短，南北两边各有一圈拴马磨出的白印。',
    [{key:'south',label:'在朝南的一面歇马',fx:{morale:3,favor:{[CROWN]:2}},reply:'你背靠着“瓦伦”二字坐下。碑石被晒得发烫——在你之前，有很多人这样坐过。'},
     {key:'north',label:'绕到朝北的一面，看看北境人看见的风景',fx:{renown:1,favor:{[NORTH]:2}},reply:'从这一面望出去，是一样的草坡，一样的路。只是风是迎面来的。你忽然明白北境的巡骑为什么总眯着眼。'}]),
  beacon:L('北道烽燧','坡顶的石台','beacon',40,-30,'beacon',
    '一座两人高的石台，顶上的铁篮锈穿了底。台下的小屋里，灶台上端端正正摆着一副火镰，旁边压着一张字条：“总有人用得着。”柴堆码得很齐，最上面一层已经朽了。',
    [{key:'light',label:'换上干柴，把烽燧点起来',cost:{food:2},fx:{renown:3},reply:'火起来了，烟柱在北道上空立了半个时辰。远处有巡骑朝这边勒住了马。往后人们会说，北道的烽燧又有人点了。'},
     {key:'take',label:'收下火镰，把字条原样压回去',fx:{morale:4},reply:'火镰揣进了怀里。你另留了一副自己的在灶台上——字条说得对，总有人用得着。'}]),
  spring:L('晨露泉','林中的水声','spring',47,36,'spring',
    '林间的石缝里涌出一眼泉水，周围的石头被人坐得很光。泉边的树枝上系满了褪色的布条，每一条都是一个上路的人留下的。',
    [{key:'drink',label:'让全队喝水、灌满水囊',fx:{morale:8},reply:'水是甜的。连最爱抱怨的那个随从也没有说话，只是一连喝了三瓢。'},
     {key:'ribbon',label:'照朝圣者的规矩，系一条布条',cost:{cloth:1},fx:{renown:1,favor:{[CHURCH]:4},morale:4},reply:'你撕下一条织布，系在一根够得着的枝上。旁边那条已经褪成了白色，上面的字还认得出：“愿他认得回家的路。”'}]),
  oak:L('绞索橡树','岔路口的老树','oak',14,10,'hangoak',
    '岔路口立着一棵老橡树。最低的那根横枝被磨得发亮，树下有一圈没人肯踩的草。树干上钉着一块朽木牌，字已经看不清，只认得出最后两个：“……示众”。',
    [{key:'board',label:'把木牌摘下来，埋在树根下',fx:{renown:2},reply:'木牌一碰就碎成了几片。你把它们埋了。先王废了路边私刑，却没人来摘这块牌子——现在有了。'},
     {key:'pass',label:'催马快走，不回头',fx:{},reply:'马自己加快了步子。走出半里地，队伍里才又有人开口说话。'}]),
  camp:L('赤枪旧营','草坡上的灰圈','camp',-2,-18,'oldcamp',
    '草坡上有一圈烧黑的石头，围着七八个早已冷透的火塘。灰里翻得出半截马嚼子和几枚北境样式的箭簇。一根倒伏的旗杆上，还缠着一缕洗不掉红色的布。',
    [{key:'dig',label:'让随从把火塘底下翻一遍',fx:{silver:22},reply:'最大的那个火塘底下埋着一只陶罐，里面是用油布裹着的银币——有人没来得及回来取。'},
     {key:'study',label:'查看营地的布置，记下他们扎营的习惯',fx:{renown:2,morale:2},reply:'火塘背风，哨位在高处，马桩离水近。这不是匪帮的营地，是边军的。你记下了，下回在野外碰上，会知道该从哪一侧上去。'}]),
  obelisk:L('丰年碑','田埂上的矮碑','obelisk',20,36,'obelisk',
    '田埂上立着一块矮碑，碑面上横着刻了二十三道，深浅不一。最末一道已经长了地衣。旁边的石臼里放着一把钝了的凿子。',
    [{key:'offer',label:'在碑前留下五份粮，求个好年成',cost:{food:5},fx:{renown:2,favor:{[CROWN]:4}},reply:'粮袋靠着碑脚放好。傍晚收工的佃户会看见它——他们不会去动，只会回村说，今年有骑士替金穗求过收成。'},
     {key:'count',label:'数一数刻痕，然后上路',fx:{morale:2},reply:'二十三道。九年没有添新的了。你把凿子从石臼里拿出来看了看，又放了回去。'}]),
  eaglestone:L('放鹰石','高原上的孤石','stones',-178,-66,'eaglestone',
    '高原上孤零零立着一块一人高的白石，顶上被爪子磨出了一圈凹痕。石脚下散着细小的骨头和几根灰羽。远处有人吹了一声长哨，天上一个黑点开始往下落。',
    [{key:'wait',label:'站着别动，等那只鹰落下来',fx:{renown:2,morale:3},reply:'鹰落在石顶，偏着头看了你很久，然后朝鹰巢城的方向飞走了。按苍岭的说法，被国王的鹰看过一眼的外乡人，可以在高原上走三天不被盘问。'},
     {key:'feather',label:'拾一根灰羽插在盔上',fx:{morale:5},reply:'随从们看见了，各自也拾了一根。下坡的时候，整支队伍像一群刚学会飞的雏鹰。'}]),
  heathcairn:L('石楠冢','沼地里的土丘','cairn',-212,66,'heathcairn',
    '石楠丛里隆起一座长满草的土丘，丘顶压着七块扁石，每块上面刻着一匹马。最新的一块还没有长苔，马的鬃毛刻得格外仔细。',
    [{key:'oats',label:'在冢前撒三份燕麦',cost:{food:3},fx:{renown:2,favor:{'苍岭王国':3}},reply:'燕麦落进石楠里。高沼人相信，公爵家的战马死后还要在沼地上跑七年，路过的人喂一把，它就认得你。'},
     {key:'pass',label:'绕过土丘，不惊动它',fx:{morale:2},reply:'你让队伍从下风处绕了过去。马经过的时候都竖起了耳朵，一匹也没有叫。'}]),
  marchstone:L('界岭旧碑','山口的断碑','marker',-112,-52,'marchstone',
    '半截石碑斜在山口的乱石里，一面刻着鸦，一面刻着鹰，中间一道凿痕把两面分开。凿痕里塞着几枚两国的旧铜钱，都磨得看不清年号。',
    [{key:'coin',label:'照过路人的规矩，塞进一枚银币',cost:{silver:1},fx:{renown:1,morale:4},reply:'银币卡进凿痕里，叮的一声。荆棘关的老兵说，碑里的钱谁也不许取，哪天两国打起来，就用它给头一个死的人买棺材。'},
     {key:'read',label:'拂去苔藓，读碑上的字',fx:{renown:2},reply:'“岭东之水归鸦，岭西之水归鹰。”下面还有一行小字，被人用刀划掉了，只认得出最后两个字：“……为界。”'}]),
  drownedbell:L('双月沉舟','湖湾里的桅尖','bell',-70,150,'drownedboat',
    '湖湾的浅水里斜插着一截桅杆，桅顶挂着一只生了绿锈的小铜铃。水清得能看见底下的船身，舱里码着整整齐齐的染布，颜色一点也没有褪。',
    [{key:'ring',label:'涉水过去，摇一摇那只铃',fx:{morale:5},reply:'铃声很闷，像隔着一层水。对岸染坊里有人直起腰朝这边看了一眼，又低下头去。镇上的人说，铃响一声，湖底的布就又能多留一年。'},
     {key:'cloth',label:'让随从捞一匹布上来',fx:{silver:16,favor:{'琥珀王国':-2}},reply:'布一出水就开始褪色，等拧干的时候已经是普通的白布了。布商照白布的价钱收了它。双月镇的人没有说什么，只是那天没人卖给你们鱼。'}]),
  lampspring:L('灯油泉','山脚的油光','spring',-22,192,'lampspring',
    '金脊山脚的石缝里渗出一汪水，水面浮着一层极薄的油光，太阳底下有七种颜色。泉边摆着一排小陶灯，有的还亮着。',
    [{key:'light',label:'添一盏灯，点上',cost:{silver:2},fx:{renown:2,favor:{'琥珀王国':2}},reply:'灯芯蘸了泉水就能点着，火苗是淡金色的。长明修院的修女每七天来收一次灯，谁点的，她们记在册上。'},
     {key:'drink',label:'让人马在下游饮水歇息',fx:{morale:6},reply:'水有一点松脂味，马却喝得很欢。歇够了上路，队伍里有人说，脚上的泡不疼了。'}]),
  saltwatch:L('朝阳烽台','海岬上的石台','beacon',84,186,'dawnbeacon',
    '海岬尽头有一座没有顶的石台，台心的灰积了半尺厚。东面的石栏被手磨得发亮，上面刻着一道道短痕，五道一捆，密密麻麻排到了栏杆尽头。',
    [{key:'watch',label:'陪守台的老兵看一次日出',fx:{renown:2,morale:4},reply:'太阳从海里出来的时候，老兵在石栏上添了一道。“又一天没点火，”他说，“这是最好的记法。”'},
     {key:'wood',label:'替他把柴垛码高',fx:{renown:1,favor:{'琥珀王国':3}},reply:'随从们从坡下背了三趟柴上来。老兵没有道谢，只是把自己的水囊递了过来——里面装的不是水。'}])
};
export const landmarkIds=Object.keys(LANDMARKS);
export const REVEAL_RANGE=3.4;

export function restoreLandmarks(s){
  const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x),saved=plain(s.landmarks)?s.landmarks:{},book={};
  for(const [id,r] of Object.entries(saved)){
    const mark=Object.hasOwn(LANDMARKS,id)&&LANDMARKS[id];
    if(!mark||!plain(r)||!Number.isSafeInteger(r.found)||r.found<1||r.found>s.day)continue;
    book[id]={found:r.found,done:mark.choices.some(c=>c.key===r.done)?r.done:null};
  }
  s.landmarks=book;
  return book;
}
const book=s=>s.landmarks||restoreLandmarks(s);
export const landmarkNear=s=>s.sea?.aboard?null:landmarkIds.find(id=>Math.hypot(LANDMARKS[id].x-s.player.x,LANDMARKS[id].z-s.player.z)<=REVEAL_RANGE)||null;

// Called while the lord marches. Returns the id of a landmark seen for the first time.
export function discoverLandmarks(s,record){
  if(s.tutorial)return null;
  const id=landmarkNear(s);
  if(!id||book(s)[id])return null;
  book(s)[id]={found:s.day,done:null};
  const mark=LANDMARKS[id];
  learnLore(s,mark.lore);
  record(s,'队伍在野外发现了'+mark.name+'。'+witnessLandmark(s,id,record),'travel');
  return id;
}
export function landmarkView(s,id){
  const mark=LANDMARKS[id],r=book(s)[id];
  if(!mark)return null;
  const here=landmarkNear(s)===id;
  const chosen=r?.done&&mark.choices.find(c=>c.key===r.done);
  return {id,found:!!r,here,name:r?mark.name:mark.veil,kind:mark.kind,text:r?mark.text:'斥候远远望见那里有些不寻常的东西。率队走近，才能看个究竟。',day:r?.found,
    outcome:chosen?chosen.reply:'',chosen:chosen?.label||'',
    choices:r&&!r.done?mark.choices.map(c=>({key:c.key,label:c.label,note:effectText(c.fx,c.cost)||'无得失',reason:!here?'须率队停在此处':lacking(s,c.cost)})):[]};
}
export function landmarkAct(s,id,key,record){
  const mark=LANDMARKS[id],r=book(s)[id],choice=mark?.choices.find(c=>c.key===key);
  if(!r||!choice)return {ok:false,message:'这里没有可做的事。'};
  if(r.done)return {ok:false,message:'你已经在这里做过决定。'};
  if(landmarkNear(s)!==id)return {ok:false,message:'须率队停在'+mark.name+'。'};
  const reason=lacking(s,choice.cost);
  if(reason)return {ok:false,message:reason};
  const receipt=applyEffects(s,choice.fx,choice.cost);
  r.done=key;
  const message=mark.name+' · '+choice.label+'。'+(receipt?receipt+'。':'');
  record(s,message,'travel');
  return {ok:true,message,line:choice.reply};
}
export const landmarksFound=s=>Object.keys(book(s)).length;
