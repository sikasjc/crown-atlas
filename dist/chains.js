// 纪事任务链 —— longer errands told across several meetings. A chain is offered by one person, moves
// from speaker to speaker (or to a battlefield or a landmark), and closes on a choice the realm remembers.
import {RESIDENTS} from './residents.js';
import {CHARACTERS} from './nobles.js';
import {alive,whereIs} from './nobility.js';
import {lacking,effectText,applyEffects} from './effects.js';
import {renownNeed} from './renown.js';

const CROWN='瓦伦家族',NORTH='灰杉家族',LEAGUE='潮汐商盟',CHURCH='晨钟教团';

export const CHAINS={
  cloak:{title:'先王的斗篷',tag:'宫廷秘闻',icon:'crown',giver:'isolde',summary:'替摄政官查明先王在霜峭堡的最后一夜',
    unlock:s=>s.stage>=1?'':'先向摄政官领受征粮敕令',
    opening:'元帅说，先王从北边只带回了一件斗篷。它如今锁在小礼拜堂，安塞姆每晚替它点一支烛。我摄政一年，没有一个人肯当面告诉我，那一夜霜峭堡里究竟发生了什么。你是外人，也是瓦伦家的人。替我去问。',
    question:'您在怀疑什么？',answer:'我什么都不怀疑，所以才要问。王太后说是风寒，北境说是旧伤，库房的账上却记着那个月买了三回药。三种说法里，只有账本没有理由骗我。',
    accept:'我替您去问。',accepted:'先去小礼拜堂。安塞姆不爱说话，可他从不对拿着烛台的人撒谎。',
    steps:[
      {at:'anselm',alt:'perrin',goal:'在鸦冠城向宫廷司铎安塞姆问起先王的斗篷',
        line:'斗篷在这里。你可以摸，别抖它。左肩有一块补丁，针脚粗得很，不是宫里的手艺——那是北境人缝马鞍用的蜡线。先王被抬回来时已经说不出话，手却攥着这块补丁不放。',
        altLine:'安塞姆司铎已经不在了。斗篷的事他跟我提过一回：左肩有块补丁，用的是北境人缝马鞍的蜡线。先王被抬回来时，手攥着那块补丁不放。',
        choices:[
          {key:'candle',label:'替先王点一支烛，再问是谁缝的。',cost:{silver:3},fx:{favor:{[CHURCH]:2}},reply:'烛钱我替你记在功德簿上。缝它的人，鲁娜或许认得。霜峭堡印玺室里的东西经过谁的手，她都记在卷边上。'},
          {key:'ask',label:'这块补丁是谁缝的？',reply:'我不知道。鲁娜或许认得。霜峭堡印玺室里的东西经过谁的手，她都记在卷边上。'}]},
      {at:'runa',goal:'北上霜峭堡，向王印保管人鲁娜打听补丁的来历',
        line:'蜡线是我的。那天先王从猎场回来，斗篷叫野猪的獠牙挑开了。他不肯让公爵的裁缝碰，说“我的东西，不能在灰杉家的灯下缝”。是我缝的。他那时还能骑马，还嫌我针脚丑。病是三天以后才起的。第三天夜里他要了纸笔，写了半页，叫我用王印封好，交给王太后。里面写了什么，掌印的人不该知道。',
        choices:[
          {key:'hunt',label:'那场秋猎，还有谁在？',fx:{lore:['hunt']},reply:'四名骑士，一个公爵家的猎户。猎屋就在北道旁的林子里，如今塌了半边。你若路过，梁上那副鹿角别取——那是他最后一回亲手挂上去的。信的事，你得去问王太后。'},
          {key:'go',label:'我去问王太后。',reply:'去吧。她若问起是谁说的，就说是缝补丁的人。她记得我的针脚。'}]},
      {at:'rosamund',alt:'isolde',goal:'回鸦冠城，向王太后罗莎蒙德问起那半页纸',
        line:'那半页纸我烧了。别这样看我。上面只有一句话：“冠给走得到霜峭堡的人，不给生在鸦冠厅的人。”我有一个十一岁的儿子。你要我把这句话念给满厅的诸侯听吗？',
        altLine:'王太后临终前把一只烧剩的信角交给了我，叫我等一个从霜峭堡回来的人。上面还认得出一句：“冠给走得到霜峭堡的人，不给生在鸦冠厅的人。”她烧了它，是为了罗兰。现在这句话在你手里了。',
        choices:[
          {key:'keep',label:'这句话到我这里为止。',flag:'keep',fx:{bond:{rosamund:20},renown:1},reply:'……你比你伯父会体谅人。等罗兰长大，我会告诉他，是谁替他留了一条路。'},
          {key:'tell',label:'摄政官托我来问，我得如实回话。',flag:'tell',fx:{bond:{rosamund:-15},renown:3},reply:'那就去说吧。我只求你说的时候，别让孩子站在门边。'},
          {key:'north',label:'这句话，公爵也该听见。',flag:'north',fx:{bond:{rosamund:-10},favor:{[NORTH]:8},renown:2},reply:'你要把它带回北边去？我兄长会把这句话裱起来，挂在他的狗窝上头。随你。'}]},
      {at:'isolde',goal:'向摄政官伊索尔德回报',
        line:(s,f)=>f.keep?'你回来了。……你的脸色告诉我，你问到了，也决定不说。':f.north?'北境的信鸽比你先到。公爵已经知道了那句话——是你告诉他的。现在该轮到我听了。':'你回来了。坐，从斗篷说起。',
        choices:[
          {key:'silent',label:'先王死于旧伤与风寒。别的，没有了。',when:f=>f.keep,end:'守口如瓶',fx:{silver:30,renown:2,favor:{[CROWN]:4},lore:['interregnum']},reply:'“没有了。”——好。有些账，不记比记错要好。库房拨三十银币给你，名目我写“问安”。'},
          {key:'report',label:'把半页纸上的那句话原样告诉她。',when:f=>!f.keep,end:'如实回报',fx:{silver:40,renown:4,bond:{isolde:12},favor:{[CROWN]:3},lore:['lastwords','interregnum']},reply:'“给走得到霜峭堡的人。”……他到死都不放心生在厅里的人，连自己的儿子也算在内。这句话我不会念给诸侯听。可是你，埃德里克，你正在往霜峭堡走。'},
          {key:'confide',label:'其实还有一句话。我答应过王太后不说，可您该知道。',when:f=>f.keep,end:'两头为难',fx:{silver:40,renown:1,bond:{isolde:15,rosamund:-25},lore:['lastwords','interregnum']},reply:'……你刚才差一点就骗过我了。她若知道你说了，不会原谅你。我不会让她知道。'}]}
    ],
    epilogue:{守口如瓶:'斗篷还锁在小礼拜堂。每回路过，我都想起你那句“没有了”。',如实回报:'那句话我抄在了一张没有编号的纸上，锁进了石匣。等你戴冠那天，我再把它烧掉。',两头为难:'王太后昨天问我，你是不是个守信的人。我说，是。'}},

  harvest:{title:'麦熟时的誓',tag:'领地纠纷',icon:'wheat',giver:'marta',summary:'在金穗的骑士与佃户之间，替收割季找一条出路',
    unlock:s=>s.stage>=2?renownNeed(s,22,'，骑士与佃户才肯听一个外人说话'):'先把赈济粮草交到玛尔塔手中',
    opening:'加雷斯爵士要在收割季抽二十个壮丁去守路口，一人一天两个铜子。麦子不等人。二十个人一走，东边那三垄就得烂在地里。我跟他说过，他说“骑士的誓言不归管秤的人管”。你带着敕令，他总得听你把话说完。',
    question:'他为什么非抽人不可？',answer:'去年麦熟的时候，赤枪的人抢走了两车。他一个人追出去十里，回来时马瘸了。从那以后，谁劝他都没用。',
    accept:'我去跟他谈。',accepted:'主屋在坡上。他若是在磨剑，你就等他磨完。',
    steps:[
      {at:'gareth',alt:'marta',goal:'在金穗庄园与领主加雷斯爵士商量抽丁的事',
        line:'玛尔塔叫你来的。她算得清每一垄麦子，却算不清一车粮在路上值几条命。二十个人，一个也不能少——除非有人替我把路口守住。',
        altLine:'加雷斯爵士不在了，路口却还得有人守。新来的庄头照着他的旧令抽丁。二十个人，除非有人替庄园把路口守住。',
        choices:[
          {key:'guard',label:'我的人替你守这个收割季。',flag:'guard',cost:{food:8,troops:12},fx:{bond:{gareth:12}},reply:'……你肯把自己的人押在别人的麦子上。好。我不谢你，我记着。'},
          {key:'pay',label:'我出钱，你到外头雇人守路。',flag:'pay',cost:{silver:45},fx:{bond:{gareth:6}},reply:'四十五枚，够雇十个像样的。行，壮丁留在地里。这笔钱我给你打一张条子，虽然我猜你不会来讨。'},
          {key:'levy',label:'誓言就是誓言。壮丁该去。',flag:'levy',fx:{bond:{gareth:15}},reply:'总算有个带兵的人说句公道话。你去告诉玛尔塔，这是我们两个人的意思。'}]},
      {at:'marta',goal:'把结果告诉谷仓管事玛尔塔',
        line:(s,f)=>f.levy?'你替他说话。……我明白，带兵的人总向着带兵的人。那三垄，我自己带着女人和孩子去割。':'人没抽走？那三垄保住了。你等着，我叫各家凑一份谢礼，不许推。',
        choices:[
          {key:'thanks',label:'那我就收下。',when:f=>!f.levy,end:'两全其美',fx:{food:16,renown:3,favor:{[CROWN]:6},lore:['harvestoath']},reply:'十六份新麦，袋口我亲手扎的。往后金穗的路口，会有人替你留一盏灯。'},
          {key:'decline',label:'谢礼分给出不起壮丁的那几户。',when:f=>!f.levy,end:'分文不取',fx:{renown:6,favor:{[CROWN]:8},lore:['harvestoath']},reply:'……我管了半辈子秤，头一回遇见把秤盘往回推的人。这件事，我会说给每一个来领粮的人听。'},
          {key:'reap',label:'我的随从下地，帮你们割完这三垄。',when:f=>f.levy,end:'解甲割麦',fx:{morale:-4,renown:3,favor:{[CROWN]:4},lore:['harvestoath']},reply:'拿剑的手割麦，一垄要多费半天。可是——割完了。告诉你的人，今晚的饼管够。'},
          {key:'leave',label:'这是骑士的领地，我不便再多说。',when:f=>f.levy,end:'袖手旁观',fx:{favor:{[CROWN]:-4},renown:-1},reply:'嗯。门在那边。'}]}
    ],
    epilogue:{两全其美:'东边那三垄今年打了四十袋。加雷斯爵士嘴上不说，路过粮秤时多站了一会儿。',分文不取:'你推回来的那份谢礼，变成了三户人家过冬的口粮。他们的孩子管你叫“推秤的骑士”。',解甲割麦:'你的随从割过的那一垄，茬口高高低低的。我没让人重割，留着给孩子们看。',袖手旁观:'那三垄烂了一垄半。账我照实记了。'}},

  falselight:{title:'第七次灯光',tag:'海上疑案',icon:'port',giver:'ivar',summary:'北灯港的夜里多出一道不该有的光',
    unlock:s=>renownNeed(s,16,'，守灯人才肯把疑心说给你听'),
    opening:'那孩子说他数了六次光。北灯一夜只打五次长光，三十年没变过。第六次是谁点的？上个月起雾那夜，也有一条船跟着不该有的光往北走，至今没有回港。',
    question:'会不会是孩子数错了？',answer:'海上的孩子，数光比数自己的手指还准。数错的船，活不到让孩子长大。',
    accept:'我替你查这道光。',accepted:'先去灯塔平台问伯爵的女儿。那孩子整夜数浪，眼睛比我的好。',
    steps:[
      {at:'brunhild',alt:'ivar',goal:'在北灯港向领主之女布伦希尔德打听第六次光',
        line:'第六次光我也看见了。在白鸥屿的方向，比我们的灯低，颜色偏黄，烧的是松脂，不是鲸油。父亲说我眼花。你去南湾问埃尔莎——她祖母的海图上，白鸥屿背面画着一座旧灯座。',
        altLine:'我又守了三夜。光在白鸥屿的方向，比我的灯低，偏黄，烧的是松脂。南湾的埃尔莎有她祖母的旧海图，白鸥屿背面或许画着什么。',
        choices:[{key:'go',label:'我去南湾港找埃尔莎。',reply:'替我问她一句：旧图上的字，是不是用红墨水写的。祖母们只在要命的地方用红墨水。'}]},
      {at:'elsa',goal:'前往南湾港，请领航员埃尔莎查祖母的旧海图',
        line:'祖母的图上是有。旁边还写着两个红字：“引礁”。那不是给船指路的灯，是把船往三齿礁上引的。黑鳍的人捡破船，比抢好船省力。——图可以借你，记得还我。',
        choices:[{key:'chart',label:'借走旧海图，回北灯港。',fx:{lore:['pilots']},reply:'卷起来，别折。沙洲的位置别信，那是四十年前的。灯座的位置可以信，石头不会挪窝。'}]},
      {at:'ivar',goal:'带着旧海图回北灯港，告诉守灯人伊瓦尔',
        line:'引礁灯……难怪。我守了三十年灯，倒叫人在我眼皮底下又点了一盏。你说，这事该怎么了结？',
        choices:[
          {key:'warn',label:'把海图抄给三港的领航员，谁也别再上当。',end:'昭告三港',fx:{renown:3,favor:{[LEAGUE]:6,[NORTH]:4},lore:['falselight']},reply:'好。我今晚就抄，一港一份。往后雾天里我多敲一遍钟，钟声黑鳍学不去。'},
          {key:'sell',label:'把消息卖给奥拉夫伯爵，让他出钱清剿。',end:'待价而沽',fx:{silver:55,renown:-1,favor:{[NORTH]:2},lore:['falselight']},reply:'伯爵会付钱的，他一向肯为省钱的事花钱。只是在他凑齐船之前，那盏灯还要再亮几夜。'},
          {key:'raze',label:'我有船。我亲自去把那座灯座拆了。',end:'亲手拆灯',need:s=>s.sea?.ships?.length?'':'需要先在港口置办自己的船',fx:{renown:5,favor:{[LEAGUE]:4,[NORTH]:4},lore:['falselight']},reply:'拆下来的石头，带一块给我。我要把它砌进灯塔的台阶，让每个上塔的人都踩一脚。'}]}
    ],
    epilogue:{昭告三港:'昨晚又有孩子来报数。五次，一次不多。',待价而沽:'伯爵的船上个月才出港。那盏黄灯多亮的那几夜，我一夜没合眼。',亲手拆灯:'你带回来的那块石头砌在第三级台阶上。我每天上塔都踩它一脚。'}},

  register:{title:'回廊名册',tag:'寻人长途',icon:'book',giver:'agnes',summary:'替晨钟修院问清名册上三个空着的“去向”',
    unlock:()=>'',
    opening:'名册上有三个名字，后面的“去向”一栏空了半年。修院不能替人找亲属，只能替人记着。你走的路比我的笔远。替我问三处地方，问到什么，原样告诉我。',
    question:'为什么非填上不可？',answer:'写错的字可以刮掉，空着的格子刮不掉。每天抄到那一页，我的笔都要在上头停一会儿。',
    accept:'把三个名字告诉我。',accepted:'老妇人赫达，说要去白桦村换药。木匠科尔，跟船工去了潮汐港。少年提姆，往西风关找他当兵的哥哥。',
    steps:[
      {at:'brida',goal:'到白桦村，向草药师布芮达打听老妇人赫达',
        line:'赫达？记得。她来换过止咳的药，说要留着力气走到金穗去看孙子。药我多包了一份。——她没有走到。葬在村西第三棵白桦底下，碑是我刻的，只刻了名字。',
        choices:[{key:'note',label:'记下：赫达，葬于白桦村西。',reply:'你若回修院，替我带句话：她走的时候不咳了。'}]},
      {at:'sela',goal:'到潮汐港，向船坞领班塞拉打听木匠科尔',
        line:'木匠科尔？去年跟船去了北灯港修灯座，写信回来说那边缺人手，不回了。信在我这儿。他问修院门口那棵梨树结果了没有。你要，就把信拿去。',
        choices:[{key:'note',label:'收下信：科尔，在北灯港安了家。',reply:'告诉修女，他手艺好，饿不着。就是字写得像刨花。'}]},
      {at:'oswin',goal:'到西风关，向关防官奥斯温打听少年提姆',
        line:'那孩子在我这儿。别这么看我，是他自己翻的关墙，说要找当兵的哥哥。他哥哥在名册上——阵亡的那一页。我没告诉他，只叫他先去喂马。',
        choices:[
          {key:'home',label:'该告诉他。我送他回修院。',flag:'home',fx:{renown:2},reply:'……你来说，比我说合适。我这张脸，只会让坏消息听起来更坏。马厩在后头。'},
          {key:'stay',label:'让他留在关上喂马吧，等他再大一些。',flag:'stay',fx:{favor:{[NORTH]:3}},reply:'行。关上不缺一口饭。等他能拉开弓那天，我亲自告诉他。'},
          {key:'page',label:'让他跟着我的队伍，当个马童。',flag:'page',fx:{troops:{levy:1}},reply:'跟着你，起码能学会怎么不死在头一仗里。提姆！过来，见见你的新主人。'}]},
      {at:'agnes',goal:'回晨钟修院，把三个去向告诉安格妮丝',
        line:(s,f)=>'赫达，白桦村西。科尔，北灯港。提姆……'+(f.home?'在门外？让他进来。回廊尽头有张空床。':f.page?'在你的马队里。那我在“去向”里写：随鸦旗而行。':'在西风关喂马。那我写：尚在途中。'),
        choices:[
          {key:'stones',label:'再捐十五银币，给赫达换一块刻全了字的碑。',end:'名册填满',cost:{silver:15},fx:{renown:4,favor:{[CHURCH]:9},lore:['register','dawnbell']},reply:'三个格子都填上了。今晚抄到那一页，我的笔不用再停。碑的事，我请游学的卢西安写碑文。'},
          {key:'report',label:'该问的都问到了。',end:'如实相告',fx:{silver:20,renown:2,favor:{[CHURCH]:5},lore:['register','dawnbell']},reply:'修院没有赏金，只有一份谢仪，是司库西奥多批的，你别嫌少。三个格子都填上了。'}]}
    ],
    epilogue:{名册填满:'赫达的新碑立起来了。卢西安写了四个字：“不咳而终”。布芮达看了，说就该这么写。',如实相告:'名册翻到了新的一页。头一行我空着没写，等你下回带名字来。'}},

  banner:{title:'断旗',tag:'驿道烽烟',icon:'swords',giver:'oswin',summary:'击败赤枪游骑，再决定四十支枪的去处',
    unlock:s=>s.stage>=3||s.stories?.riders?.ending==='bounty'?renownNeed(s,25,'，关防官才敢把四十支枪的事托给你'):'先与奥斯温商定西风关旧约，或替他肃清驿道',
    opening:'捡回来的断旗上，赤枪底下还压着一层旧绣——灰杉的杉枝。卡斯帕的人，有一半是三年前公爵裁掉的边军。他们没饷，没地，只剩枪。再把他们打散一次，我有赏。可你若能问出他们想要什么，也许往后就不必年年打了。',
    question:'你认识他们？',answer:'认识一半。有几个是我亲手教会站岗的。所以这道悬赏，我不肯交给只认钱的人。',
    accept:'我去会会他们。',accepted:'打赢了，留几个活口。我要问话，不要人头。',
    steps:[
      {battle:'redlance',goal:'在野战中亲自带队击败赤枪游骑'},
      {at:'oswin',goal:'回西风关，与奥斯温一同处置俘虏',
        line:'俘虏里有个老伍长，认得我。他说，只要有一块能过冬的地，四十个人肯放下枪。地我没有。公爵有，商盟有。你——将来也许会有。',
        choices:[
          {key:'enlist',label:'愿意跟我的，现在就站过来。',end:'收编旧部',fx:{troops:{swordsman:3},renown:1,favor:{[NORTH]:-3},lore:['redlance','brokenbanner']},reply:'三个。都是使剑盾的老手。公爵听了不会高兴——被他裁掉的人，站到了瓦伦家的旗下。'},
          {key:'ransom',label:'按人头向卡斯帕讨赎金。',end:'人头换银',fx:{silver:50,renown:-1,lore:['redlance']},reply:'五十银币，卡斯帕付得眼都不眨。他会从下一辆粮车上讨回来。'},
          {key:'plead',label:'我出一笔安家钱，再替他们向公爵求一块地。',end:'铸剑为犁',cost:{silver:25},fx:{renown:5,favor:{[NORTH]:6},lore:['redlance','brokenbanner']},reply:'你肯出钱，我就肯写信。公爵若是不批，这封信至少会让他好几夜睡不踏实。老伍长说，他先带十个人去北灯港的盐场试试。'}]}
    ],
    epilogue:{收编旧部:'你带走的那三个人，托过路的商队捎了一袋盐给我。没有字条，我认得那种打结的手法。',人头换银:'卡斯帕的人上个月又截了一辆车。车夫说，领头的还问起你。',铸剑为犁:'公爵批了。盐场边上一块碱地，种不出麦子，可是晒得出盐。老伍长托人带话：枪埋了，埋得不深。'},
    onClose(s,ending){if(ending==='铸剑为犁'){const foe=s.npcs.find(n=>n.id==='redlance');if(foe)foe.strength=Math.max(6,foe.strength-4);}}},

  sisters:{title:'姐妹的信',tag:'密信往返',icon:'scroll',giver:'isolde',summary:'替摄政官把一封不走驿站的信送到晨钟修院',
    unlock:s=>s.stage>=2?renownNeed(s,28,'，摄政官才会把家信交到你手上'):'先取得麦穗盟印',
    opening:'这封信不走驿站。收信人是我姐姐，晨钟大院长。我们七年没有当面说过话，信倒是每季一封。别问里面写了什么。',
    question:'为什么七年不见？',answer:'七年前我签过一道征粮令。那年冬天，修院埋了十一个人。她没有骂我，只是从此不再叫我的小名。',
    accept:'我会亲手交到。',accepted:'火漆是我自己按的。她认得。',
    steps:[
      {at:'mathilda',alt:'agnes',goal:'把密信带到晨钟修院，亲手交给大院长玛蒂尔达',
        line:'放在桌上。……火漆是她自己按的，拇指总是偏左。你一路带着它走了几天，就没想过里面写了什么？',
        altLine:'大院长已经安息了。她嘱咐过，若鸦冠城再有信来，由我代收，读给钟楼听。——你一路带着它，就没想过里面写了什么？',
        choices:[
          {key:'sealed',label:'信不是写给我的。',flag:'sealed',fx:{bond:{mathilda:10}},reply:'她问我，摄政的人能不能也求一次宽恕。你带一句话回去：钟不问敲它的人是谁。'},
          {key:'peek',label:'我看过了。火漆是我重按的。',flag:'peek',fx:{bond:{mathilda:-8},lore:['hernsisters']},reply:'至少你肯认。那你也该知道，她求的不是我的宽恕，是那十一个人的。回去告诉她：信收到了，是两个人读的。'}]},
      {at:'isolde',goal:'把回话带给摄政官伊索尔德',
        line:(s,f)=>f.sealed?'她回话了？一个字一个字说，别替她润色。':'你的手在抖。她说了什么？',
        choices:[
          {key:'bell',label:'“钟不问敲它的人是谁。”',when:f=>f.sealed,end:'原话带到',fx:{renown:3,bond:{isolde:15},favor:{[CHURCH]:6,[CROWN]:4},lore:['hernsisters']},reply:'……她七年没有这样跟我说话了。开春以后，我想去修院走一趟。到时候，你替我牵马。'},
          {key:'confess',label:'她说，信是两个人读的。另一个是我。',when:f=>f.peek,end:'坦白拆信',fx:{renown:1,bond:{isolde:-6},favor:{[CHURCH]:3}},reply:'你拆了我的信。……又当着我的面认了。出去吧。过几天，我大概会想明白该不该谢你。'},
          {key:'lie',label:'她说，信收到了。',when:f=>f.peek,end:'隐瞒拆信',fx:{bond:{isolde:8},favor:{[CHURCH]:-4}},reply:'只有这一句？……也好。七年了，她肯收，就算是回话了。'}]}
    ],
    epilogue:{原话带到:'我把那句话写在了历书的扉页上。每天翻开，先看见它。',坦白拆信:'下一封信我仍旧托你送。你既然读过一封，就不差第二封——只是这一回，我不封口了。',隐瞒拆信:'姐姐这一季的信里问我：“你的信使，眼睛为什么不看人？”'}},

  father:{title:'瓦尔特的剑',tag:'家族旧事',icon:'shield',giver:'helena',summary:'替母亲去看一眼父亲倒下的渡口石堆',
    unlock:()=>'',
    opening:'你父亲的剑没有回来。送回来的只有剑鞘，还有一句话：他倒在芦泽渡口北边的石堆旁。我去不了那么远。你若路过，替我看一眼，石堆还在不在。',
    question:'父亲那一仗是为了什么？',answer:'为了一队粮车。史官只记了一行字：“王弟断后，粮队得渡。”那年冬天，鸦冠城没有饿死人。我至今不知道，该不该为这一行字骄傲。',
    accept:'我去看。',accepted:'渡口在芦泽村的西北，艾尔河拐弯的地方。石堆不高，佃户们垒的。',
    steps:[
      {landmark:'cairn',goal:'找到芦泽村西北、艾尔河畔的渡口石堆'},
      {at:'helena',alt:'brida',goal:'回白桦村，把石堆的样子告诉母亲海伦娜',
        line:'石堆还在？……上面有新添的石头？那就是还有人记得他。你手里拿的是什么？',
        altLine:'海伦娜夫人走之前，天天问起你去没去渡口。她葬在村西，离赫达不远。你手里那截剑格，是他的吧？',
        choices:[
          {key:'give',label:'石缝里的半截剑格。该由您收着。',end:'剑归故里',fx:{renown:2,morale:4,bond:{helena:20},lore:['walter']},reply:'是他的。护手上这道缺口，是教你骑马那年磕的。……放在我这儿吧。等你有了孩子，再来取。'},
          {key:'carry',label:'半截剑格。我想把它系在自己的鞍上。',end:'随鞍而行',fx:{renown:3,morale:8,bond:{helena:8},lore:['walter']},reply:'带着吧。他会愿意再上一回战场的。只是答应我——你要比他多回来一次。'}]}
    ],
    epilogue:{剑归故里:'剑格我用你小时候的襁褓布包着，收在箱底。夜里风大，我就拿出来看一眼。',随鞍而行:'昨晚我梦见马蹄声，醒来才想起，那截剑格在你鞍上。走稳些。'}},

  winter:{title:'国王的第一个冬天',tag:'加冕之后',icon:'crown',giver:'isolde',summary:'库房只够做一件事：发冬衣，还是清粮债',
    unlock:s=>s.won?'':'加冕之后',
    opening:'加冕那天的蜡烛还没烧完，克莱门特已经把账本放在了我桌上。库房只够做一样事：给城墙上的人发冬衣，或者把欠金穗的粮价还清。陛下，这是你的第一道难题，我不能再替你答了。',
    question:'以前这种事是怎么办的？',answer:'以前我拖着。摄政的人可以拖，因为大家都在等一位国王。现在国王来了。',
    accept:'把账本拿来。',accepted:'克莱门特在库房。他会站着跟你说话——别让他坐，他一坐下就开始讨价还价。',
    steps:[
      {at:'clement',alt:'perrin',goal:'在鸦冠城库房听王室总管克莱门特报账',
        line:'陛下。数字我只念一遍：冬衣要一百二十银币，粮价欠着八十，库里有九十。差的那一截，要么从陛下的私囊里出，要么从某个人的指望里出。',
        altLine:'总管的位子空着，账本暂时由驿站代管。数字是这样：冬衣一百二十，粮价欠八十，库里九十。差的那截，得陛下自己拿主意。',
        choices:[
          {key:'coats',label:'先发冬衣。差的三十，我出。',flag:'coats',cost:{silver:30},reply:'城墙上的人今晚就能领到。金穗那边，我去写一封很难写的信。'},
          {key:'grain',label:'先清粮债。冬衣等开春的税。',flag:'grain',reply:'金穗的账今天就能平。城墙上的人……我叫人把旧毯子先翻出来。'},
          {key:'both',label:'两样都办。差的一百一，从我的私囊出。',flag:'both',cost:{silver:110},reply:'……陛下，我管了三十年账，头一回有人主动把窟窿揽到自己身上。我这就去办。办完以前，请别改主意。'}]},
      {at:'isolde',goal:'回鸦冠厅，听伊索尔德说说城里的反应',
        line:(s,f)=>f.both?'城墙上的人穿着新衣站岗，金穗的车夫拿着结清的条子回去。今天早晨，有人在鸦冠厅的台阶上放了一篮鸡蛋，没有留名字。':f.coats?'城墙上的人穿上了新衣。金穗的信使在门口等了一上午，拿到的是一张延期的条子。他没有吵，只是把条子折了三折。':'金穗的账平了。昨夜城墙上冻伤了两个人，布兰德元帅今早来过，站了很久，一句话没说。',
        choices:[
          {key:'done',label:'这就是我的回答。',end:'第一道政令',fx:{renown:6,favor:{[CROWN]:8},bond:{isolde:10},lore:['firstwinter']},when:f=>f.both,reply:'那么，往后的难题，我只管把账本递给你。陛下——这是我头一回叫得这么顺口。'},
          {key:'coatsdone',label:'墙上的人不能冻着。金穗的债，开春第一笔税就还。',end:'先暖城墙',fx:{renown:3,favor:{[CROWN]:3},bond:{brand:12,gareth:-6},lore:['firstwinter']},when:f=>f.coats,reply:'我会把这句话原样写进给金穗的信里。他们信不信，要看开春。'},
          {key:'graindone',label:'欠的债要先还。墙上的事，我亲自去向元帅交代。',end:'先清粮债',fx:{renown:3,favor:{[CROWN]:3},bond:{gareth:12,brand:-6},lore:['firstwinter']},when:f=>f.grain,reply:'去吧。他不会要你道歉，他只是想看看，国王肯不肯自己走上城墙。'}]}
    ],
    epilogue:{第一道政令:'台阶上的鸡蛋，我叫厨房煮了，分给了守门的人。没留名字的礼，就该这样吃。',先暖城墙:'开春的税到了。头一笔银币，我已经装车送往金穗。',先清粮债:'元帅叫人把旧毯子缝成了里衬。他说，这也算冬衣。'}}
};
const order=Object.keys(CHAINS);
const residentKey=id=>Object.hasOwn(RESIDENTS,id);
// A peer who has died or left gives way to the resident named as the alternate.
function speaker(s,step){
  if(!step?.at)return null;
  if(residentKey(step.at))return {id:step.at,alt:false};
  if(alive(s,step.at)&&whereIs(s,step.at)?.site)return {id:step.at,alt:false};
  return {id:step.alt,alt:true};
}
const giverOf=(s,id)=>speaker(s,{at:CHAINS[id].giver,alt:CHAINS[id].giverAlt||'brida'}).id;
export const speakerSite=(s,id)=>RESIDENTS[id]?.site||whereIs(s,id)?.site||null;
export const speakerName=id=>RESIDENTS[id]?.name||CHARACTERS[id]?.name||'';
CHAINS.father.giverAlt='brida';

export function restoreChains(s){
  const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x),saved=plain(s.chains)?s.chains:{},book={};
  const day=n=>Number.isSafeInteger(n)&&n>=1&&n<=s.day;
  for(const [id,r] of Object.entries(saved)){
    const chain=Object.hasOwn(CHAINS,id)&&CHAINS[id];
    if(!chain||!plain(r)||!day(r.since)||!Number.isSafeInteger(r.step)||r.step<0||r.step>chain.steps.length)continue;
    const entry={step:r.step,since:r.since,flags:{}};
    for(const [flag,on] of Object.entries(plain(r.flags)?r.flags:{}))if(on===true)entry.flags[flag]=true;
    if(day(r.closed)&&typeof r.ending==='string'&&Object.hasOwn(chain.epilogue,r.ending)){
      entry.closed=r.closed;entry.ending=r.ending;entry.receipt=typeof r.receipt==='string'?r.receipt:'';entry.step=chain.steps.length;
    }else if(entry.step>=chain.steps.length)continue;
    book[id]=entry;
  }
  s.chains=book;
  return book;
}
const book=s=>s.chains||restoreChains(s);
export const chainOpen=(s,id)=>{const r=book(s)[id];return !!r&&!r.closed;};
export const activeChains=s=>order.filter(id=>chainOpen(s,id));

// Where the chain stands: the person to see, the party to beat or the landmark to find.
export function chainGoal(s,id){
  const chain=CHAINS[id],r=book(s)[id];
  if(!r){const who=giverOf(s,id);return {text:'向'+speakerName(who)+'打听',person:who,site:speakerSite(s,who),locked:chain.unlock(s)};}
  if(r.closed)return {text:r.ending,person:giverOf(s,id),site:speakerSite(s,giverOf(s,id))};
  const step=chain.steps[r.step];
  if(step.battle)return {text:step.goal,party:step.battle};
  if(step.landmark)return {text:step.goal,landmark:step.landmark};
  const who=speaker(s,step).id;
  return {text:step.goal,person:who,site:speakerSite(s,who)};
}
// Topics this person can raise: an offer, the current step, a reminder from the giver, or a memory.
export function chainTopics(s,actor){
  if(s.tutorial)return [];
  const list=[];
  for(const id of order){
    const chain=CHAINS[id],r=book(s)[id],giver=giverOf(s,id);
    if(!r){if(giver===actor&&!chain.unlock(s))list.push({id,kind:'offer'});continue;}
    if(r.closed){if(giver===actor)list.push({id,kind:'closed'});continue;}
    const who=speaker(s,chain.steps[r.step])?.id;
    if(who===actor)list.push({id,kind:'step'});
    else if(giver===actor)list.push({id,kind:'waiting'});
  }
  return list;
}
function close(s,id,ending,receipt,record){
  const r=book(s)[id],chain=CHAINS[id];
  r.closed=s.day;r.ending=ending;r.receipt=receipt;r.step=chain.steps.length;
  chain.onClose?.(s,ending);
  record(s,'任务链「'+chain.title+'」了结 · '+ending+'。'+(receipt?receipt+'。':''),'quest');
}
// A landmark the lord has already found does not need to be found again.
function skipFound(s,id){
  const r=book(s)[id],steps=CHAINS[id].steps;
  while(r.step<steps.length-1&&steps[r.step].landmark&&s.landmarks?.[steps[r.step].landmark])r.step++;
}
function advance(s,id,record){
  const r=book(s)[id],chain=CHAINS[id];
  r.step++;skipFound(s,id);
  const next=chainGoal(s,id).text;
  record(s,'「'+chain.title+'」：'+next+'。','quest');
  return next;
}
export function chainScene(s,id,actor,record){
  const chain=CHAINS[id],r=book(s)[id],options=[];
  if(!r){
    options.push({key:'chain-accept',label:chain.accept,note:'任务链 · '+chain.tag+' · 共 '+chain.steps.length+' 步，不限期限',act(){
      book(s)[id]={step:0,since:s.day,flags:{}};skipFound(s,id);
      const next=chainGoal(s,id).text;
      record(s,'接下任务链「'+chain.title+'」：'+next+'。','quest');
      return {ok:true,changed:true,line:chain.accepted,notice:'任务链「'+chain.title+'」已记入任务手记 · '+next};
    }});
    return {title:chain.title,line:chain.opening,options,question:chain.question};
  }
  if(r.closed)return {title:chain.title,line:chain.epilogue[r.ending],options};
  const step=chain.steps[r.step],who=speaker(s,step);
  if(!who||who.id!==actor){
    const goal=chainGoal(s,id);
    return {title:chain.title,line:'这件事还没有了结。'+(goal.party?'赤枪的人还在驿道上，等你带回胜绩。':goal.landmark?'那个地方不在驿道上，得离开大路去找。':'下一步：'+goal.text+'。'),options};
  }
  const line=who.alt&&step.altLine?step.altLine:typeof step.line==='function'?step.line(s,r.flags):step.line;
  const last=r.step===chain.steps.length-1;
  for(const c of step.choices){
    if(c.when&&!c.when(r.flags))continue;
    const reason=lacking(s,c.cost)||c.need?.(s)||'';
    const cost=c.cost?{silver:c.cost.silver,food:c.cost.food,cloth:c.cost.cloth}:{};
    options.push({key:'chain-'+c.key,label:c.label,note:effectText(c.fx,cost)||(last?'了结此事':''),reason,act(){
      const receipt=applyEffects(s,c.fx,cost);
      if(c.flag)r.flags[c.flag]=true;
      let notice=receipt;
      if(last){close(s,id,c.end,receipt,record);notice='任务链「'+chain.title+'」了结 · '+c.end+(receipt?'。'+receipt:'');}
      else notice=(receipt?receipt+'。':'')+'下一步：'+advance(s,id,record);
      return {ok:true,changed:true,line:c.reply,notice};
    }});
  }
  return {title:chain.title,line,options};
}
// A field victory or a discovery moves any chain that was waiting for it.
export function witnessChainBattle(s,battle,result,record){
  if(result.outcome!=='victory'||!result.report?.engaged)return '';
  let note='';
  for(const id of activeChains(s)){
    const step=CHAINS[id].steps[book(s)[id].step];
    if(step.battle&&step.battle===battle.enemyId)note+=' 「'+CHAINS[id].title+'」：'+advance(s,id,record)+'。';
  }
  return note;
}
export function witnessLandmark(s,landmark,record){
  let note='';
  for(const id of activeChains(s)){
    const step=CHAINS[id].steps[book(s)[id].step];
    if(step.landmark===landmark)note+='「'+CHAINS[id].title+'」：'+advance(s,id,record)+'。';
  }
  return note;
}
export const chainOrder=order;
