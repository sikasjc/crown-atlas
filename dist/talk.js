// What people say beyond their errands: the words of a first meeting, questions that can be asked only once,
// and the rumours that change with the state of the realm.
import {RESIDENTS} from './residents.js';
import {CHARACTERS,PLACES} from './nobles.js';
import {LANDMARKS} from './landmarks.js';
import {OUTPOST_SLOTS,OUTPOST_KINDS} from './outposts.js';
import {CHAINS} from './chains.js';
import {effectText,lacking} from './effects.js';

const CROWN='瓦伦家族',NORTH='灰杉家族',LEAGUE='潮汐商盟',CHURCH='晨钟教团';
const T=(key,label,line,extra={})=>({key,label,line,once:true,...extra});

// Said once, the first time the lord stands before each resident; afterwards they greet him as someone they know.
const FIRST={
  isolde:'埃德里克·瓦伦。你长得像你父亲，站得却比他直。',
  perrin:'生面孔，马却是好马。王城驿站，管事佩林——往后你的信若是丢了，骂我就行。',
  brida:'你是海伦娜夫人的儿子吧？眉毛像。进来，别踩门槛，药渣刚倒在那儿。',
  marta:'带剑的生人。先说好，粮仓不赊账，秤不让价，管事的姓名是玛尔塔。',
  oswin:'又一个从南边来的。报上名字——瓦伦？嗯。这个姓在这道关前，分量时轻时重。',
  sela:'骑马来的？那你多半不懂船。没关系，我叫塞拉，这港里懂船的事都归我管。',
  runa:'脚步声不是堡里的人。……瓦伦家的走路都这样，先落脚跟。我是掌印的鲁娜。',
  toma:'磨坊不招待兵爷——哦，你把剑解下来了。那就进来吧，我是托马。',
  agnes:'请在名册上写下姓名与来处。……埃德里克·瓦伦，来处：路上。我没见过人这样填，可这也不算错。',
  ivar:'你身上没有鱼腥味，是内陆来的。守灯的伊瓦尔。站上风口，我耳朵不好。',
  elsa:'看你下马的样子，就知道你没坐过船。领航的埃尔莎。别急，海又不会跑。'
};
// Later greetings. A function reads the season, the weather and what the lord has become.
const AGAIN={
  isolde:[s=>s.won?'陛下。椅子还是那一把，只是如今轮到你坐着听坏消息了。':'又有三份文书等着盖印。你来得正好，陪我把最难的那份看完。','长桌上的地图我又挪了一回。每挪一次，诸领的位置都好像离鸦冠城远了一点。'],
  perrin:[s=>['细雨','暴雨','雷电'].includes(s.weather)?'这种天还赶路？把斗篷搭在炉边，烤干了再说话。':'你的马我叫人刷过了。它比上回瘦，路上别总让它替你省粮。','今天进城的信有十一封，出城的只有四封。城里的人，话都憋在肚子里。'],
  brida:[s=>s.season==='冬季'?'冬天的药要现熬。你坐着等，顺手替我看着炉子。':'晒药棚今天翻了三回。日头好的时候，连苦味都淡一些。','村里问起你的人不少。我说，那位骑手只是路过。他们不信。'],
  marta:[s=>s.season==='秋季'?'收成的日子，说话得快。有事直说，我一只耳朵听你，一只耳朵听秤。':'今天的秤我校过了，木楔还在原处。说吧，这回要称什么？','你上回走后，有佃户问我，那位带敕令的还来不来。我说，秤在，人就会来。'],
  oswin:['炉子刚添了柴。南边有什么消息，一边烤手一边说。',s=>s.sites.westgate.faction!==NORTH?'关上换了旗，值房的炉子倒还是我在烧。说吧，新主人有什么吩咐。':'今天过关的车比昨天少两辆。少的那两辆去了哪儿，我正想找人问。'],
  sela:['来得巧，刚下水一条。你站远些，头一回吃水的船脾气都大。',s=>s.sea?.claimed?'你的船我看过了，船底该刮了。别跟我讲你忙，藤壶可不管你忙不忙。':'滑道空了半边。等新木料到了，这里又该吵得听不见人说话。'],
  runa:['烛台放远些。你上回带进来的风，把第三卷的封绳吹松了。','北境的墨冻得慢，写出来的字却不容易褪。你想查哪一年的事？'],
  toma:[s=>s.season==='冬季'?'河面结了薄冰，水轮转得慢。面要等，人别急。':'听，轮子今天的声音是顺的。坐，等这一斗磨完。','我女儿又在墙上添了几笔。她说河边多了一匹马——画的大概是你的。'],
  agnes:['今天的名册又添了两行。念给我听听，你这一路都经过了哪些地方。','回廊里说话要轻。倒不是怕吵着谁，是怕把刚晾上的墨吹花了。'],
  ivar:[s=>['细雨','暴雨','雷电'].includes(s.weather)?'这种天，灯要早点半个时辰。你来帮我提一桶油上去，路上说话。':'海面平得像刚擦过的铜盘。这种日子，守灯的人反倒心慌。','昨夜进港三条，出港一条。出去的那条，灯挂得比规矩低，我多看了它一会儿。'],
  elsa:['潮还没满，船都在等。你也等等，顺便告诉我陆上的事。','沙洲又挪了半个船身。我刚在图上改完，墨还没干，别拿袖子蹭。']
};
const TOPICS={
  isolde:[T('regency','摄政这一年，最难的是什么？','是签名。每一道征粮令底下都要签我的名字。先王在世时，人们恨的是“王令”；如今他们恨的是一个有名有姓的女人。',{lore:'interregnum'}),
    T('seals','两枚盟印，为什么一定要亲手去取？','因为印不认库房，只认手。管秤的人肯把印交给你，是因为看见你把粮放上了秤；守门的人肯交，是因为你从他门前走过。先祖们定这个规矩，是为了让戴冠的人先认得路。',{lore:'seals',when:s=>s.stage>=2}),
    T('rosamund','王太后似乎不愿见我。','她不是不愿见你，是不愿见任何一个姓瓦伦、又不是她儿子的人。别怪她。她嫁过来那年十七岁，从此两边的人都只当她是一份盟约。'),
    T('sworn','我已经向别家宣了誓。','我听说了。……誓言是你的，敕令也仍然是你的。王廷用人，向来不问他晚上回哪一家的营帐。只是到了推举那天，你得想清楚自己站在哪一排。',{when:s=>!!s.player.faction&&s.player.faction!==CROWN&&s.player.faction!=='鸦旗领'&&!s.won})],
  perrin:[T('chestnut','那匹小驿马叫什么名字？','没名字。起了名字，卖的时候就舍不得了。……好吧，它叫栗子。别告诉马夫，他们会笑我。'),
    T('letters','听说驿站的人什么都知道。','管驿站的不拆信，只数信。数久了，就知道哪一家最近写得勤，哪一家忽然不写了。忽然不写的那一家，才是要出事的。',{lore:'realm'})],
  brida:[T('salve','有没有治行军脚伤的药？','有。这一罐拿去，不要钱。早晚各抹一回，抹完别马上穿靴。你的随从若问是谁给的，就说是白桦村欠海伦娜夫人的。',{fx:{morale:5}}),
    T('mother','您认得我母亲？','村里谁不认得。你父亲的剑鞘送回来那天，是我陪她坐到天亮的。她一滴眼泪也没掉，只问了一句：“渡口的石堆，有多高？”')],
  marta:[T('bread','这是今年的新麦？','头一炉。拿三块去，让你的人尝尝。吃了金穗的饼，往后在别处吃到掺沙子的，就知道该找谁说理。',{fx:{food:3}}),
    T('knight','加雷斯爵士是怎样的领主？','打仗不要命，算账不识数。佃户们不怕他，也不骗他——骗一个连秤都看不懂的人，胜之不武。',{lore:'harvestoath',when:s=>s.stage>=1})],
  oswin:[T('wars','这座关见过最大的阵仗是什么？','三回。头一回我还是个传令的孩子，第三回我已经是关防官。三回打下来，关还在原地，关税还是那个数，只有墓地往坡上多挪了两排。',{lore:'bordwar'}),
    T('home','你不想调回北境的家吗？','家？我在这间值房里住了十九年，炉子边那块地砖是我自己踩凹的。公爵若把我调回去，我连在哪张床上睡觉都得重新学。')],
  sela:[T('council','船主议会是怎么回事？','三家船主，一张长桌，一只沙漏。沙漏漏完之前谁说得多，谁就是总督。潮汐家已经赢了两回——他们家的人从小就练不换气说话。',{lore:'league'}),
    T('hull','造一条船要多久？','木料干三年，龙骨铺三个月，剩下的看工钱到不到位。所以你问我多久？工钱说了算。')],
  runa:[T('weight','王冠重吗？','不重，比一顶铁盔轻。先王说它重，是因为戴上以后，就不能再低头看路了。',{lore:'seals'}),
    T('duke','公爵是个怎样的人？','他把王冠锁在我的印玺室里，却从不自己来看。我想，他是怕看久了，会忍不住戴上试一试。',{lore:'greyfir'})],
  toma:[T('flour','磨一袋面要多少钱？','收一成麦当磨钱。你不是来磨面的，问这个做什么？……拿去，这一小袋算我送的，路上烙饼吃。',{fx:{food:2}}),
    T('daughter','你女儿的画，画完了吗？','画不完。她每天添一点：先是河，后来是轮子，前天添了一个站在桥上的人。我问她是谁，她说，是还没来的人。')],
  agnes:[T('names','念几个路上听来的名字给她听。','……慢一些。赫达，科尔，提姆。好，我记下了。你念名字的时候没有犹豫，说明你是真的听人说过，而不是随口编的。',{fx:{renown:1},lore:'dawnbell'}),
    T('ink','修院的墨是用什么做的？','橡树瘿，铁屑，再加一点酒。写上去是灰的，过一夜才变黑。所以抄经的人都有耐心——我们写下的字，要到第二天才算数。')],
  ivar:[T('fear','守灯的人最怕什么？','不怕风，不怕雾，怕的是有一天灯好好地亮着，却没有一条船来看。',{}),
    T('oil','一夜半桶鲸油，谁出钱？','伯爵出一半，过路的船出一半，不够的我拿自己的饷补。别告诉伯爵，他知道了会把他那一半也省掉。')],
  elsa:[T('chart','为什么你不肯用旧海图？','旧图画的是祖母走的路。海底下的沙每年都挪，图上的线却不会动。我宁可信今天早晨那只鸥站在哪儿。',{lore:'pilots'}),
    T('first','你第一次领航是什么时候？','十四岁。祖母发着烧，把舵柄塞进我手里，说：“别看我，看水。”那条船平安进了湾。她第二天就把自己的海图给了我。')]
};
// A second question for the peers whose word carries furthest.
const PEER_TOPICS={
  rosamund:T('crownroom','您见过王冠最后一面吗？','见过。出殡那天，兄长把它捧走了，说是代为保管。我看着它出的城门——一顶冠，走得比送葬的队伍还快。',{lore:'greyfir'}),
  eileen:T('travels','公主为何总在路上？','母后说，公主出门是为了让诸领记得王室的脸。我倒觉得，是为了让王室记得诸领的脸。在鸦冠厅里坐久了，会以为鸦境就是那一间屋子。',{lore:'eileen'}),
  brand:T('wars','先王的三场仗，是怎么赢的？','第一场赢在粮，第二场赢在雨，第三场谁也没赢。年轻人都想听冲锋的故事，可我只会讲粮车是怎么走到的。',{lore:'bordwar'}),
  sigurd:T('keep','若我取走王冠，北境会如何？','会照常下雪。……你以为我守着它是因为想要？我守着它，是因为南边那些人需要一个可以怪罪的人。等你戴上，这份差事就归你了。',{lore:'greyfir'}),
  ingrid:T('ravens','北境的乌鸦，都告诉了您什么？','告诉我你在金穗的秤前站了多久，在西风关的炉边烤了几回手。别紧张。我留意的不是你去了哪儿，而是你在哪儿肯多停一会儿。'),
  torstein:T('toll','关税为何总是争端？','因为它是唯一一笔两边都看得见的钱。粮食吃了就没了，关税却记在册上，年年摆在那里，像一根谁也不肯先松手的绳子。',{lore:'bordwar'}),
  bernard:T('king','商盟需要一位国王吗？','商盟需要的是一个地址——出了事，知道该把账单寄给谁。至于那个地址上坐的是国王还是摄政，我们只关心他付不付账。',{lore:'league'}),
  ludovica:T('rival','您想当总督吗？','亲爱的，南湾的人从不说“想”。我们只说：潮总会转的。',{lore:'league'}),
  mathilda:T('sister','您和摄政官是姐妹？','同一个母亲，同一张书桌。她学会了算账，我学会了数钟。如今她替活人签字，我替死人记名——说到底，我们干的还是同一种活。',{lore:'hernsisters'}),
  benedict:T('bell','最早的那口晨钟在哪里？','沉在东边的泽地里。运钟的牛车陷了下去，修士们守了三天，最后只带回了钟舌。如今钟楼里那口是后铸的，钟舌却还是原来那一枚。',{lore:'sunkbell'}),
  helena:T('walter','父亲留下过什么话吗？','他出征那天早晨，说晚饭想吃炖豆子。就这一句。后来很多年，我一闻见炖豆子的味道，就得出去站一会儿。',{lore:'walter'}),
  roderick:T('stones','舅舅去过苍石高原吗？','年轻时去过一回。顶上有九块立石，风一吹，呜呜地响。牧人说它们是九个不肯下跪的头人。我在那里站了一刻钟，膝盖一直发软。',{lore:'stones'}),
  gareth:T('oak','岔路口那棵老橡树，有什么来历？','从前路边的私刑，都在那棵树上办。先王废了这规矩，可没人敢去摘树上的木牌。我路过时，也只是把头盔往下拉一拉。',{lore:'hangoak'}),
  olaf:T('beacon','北道上的烽燧，为什么没人守了？','守它要钱，而它防的是我的主君。公爵和先王成了姻亲以后，谁还肯为一座用不上的烽燧发饷？',{lore:'beacon'}),
  kaspar:null
};
const KING_VIEWS={
  [CROWN]:'先王脾气不好，记性却好。他记得每个骑士的马叫什么名字。如今鸦冠厅里没有人再问起我的马了。',
  [NORTH]:'他是个硬骨头。北境人敬重硬骨头，哪怕那根骨头卡过我们的喉咙。',
  [LEAGUE]:'先王欠着商盟两笔款子，都按期还了。在我们这里，这就是最高的悼词。',
  [CHURCH]:'他每年冬天给修院送一车柴，从不留名。可是全鸦境只有王室的柴，是劈成一样长短的。',
  none:'我没有见过他。可我走过的每条路上，都有人在拿他和后来的人比较。'
};
const hash=(...parts)=>{let h=2166136261;for(const ch of parts.join('|')){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};

export function restoreTalk(s){
  const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x),saved=plain(s.talk)?s.talk:{},t={met:{},heard:{}};
  const day=n=>Number.isSafeInteger(n)&&n>=1&&n<=s.day;
  for(const key of ['met','heard'])for(const [id,when] of Object.entries(plain(saved[key])?saved[key]:{}))if(typeof id==='string'&&id.length<60&&day(when))t[key][id]=when;
  s.talk=t;
  return t;
}
const book=s=>s.talk||restoreTalk(s);
export const hasMet=(s,id)=>!!book(s).met[id];
export function markMet(s,id){if(!s.tutorial&&!book(s).met[id])book(s).met[id]=s.day;}
export const metCount=s=>Object.keys(book(s).met).length;

// The opening words for this visit. Residents and peers greet a stranger once and an acquaintance afterwards.
export function greetingFor(s,id,person,{peer=false,regard=0,stranger=false}={}){
  const met=!stranger;
  if(!peer){
    if(!met)return FIRST[id]?FIRST[id]+person.opening:person.opening;
    const lines=AGAIN[id];
    if(!lines)return person.opening;
    const line=lines[hash(id,s.day)%lines.length];
    return typeof line==='function'?line(s):line;
  }
  if(!met)return person.opening;
  const c=CHARACTERS[id],sire=s.won?'陛下。':'';
  if(c&&!c.edu&&!c.traits?.some(t=>!['好奇','顽皮','端庄'].includes(t)))return '你又来了！这回带故事了吗？上回那个还没讲完。';
  if(regard>=60)return sire+'是你。把门带上，坐近些——有些话，我只跟信得过的人说。';
  if(regard>=30)return sire+(['细雨','暴雨','雷电'].includes(s.weather)?'这样的天气还肯登门，可见不是客套。坐，炉边暖和。':'又见面了。上回你说的事，我后来想了很久。');
  if(regard>=10)return sire+'我记得你。说吧，这回是路过，还是有事？';
  if(regard>-10)return sire+'又是你。长话短说，我今天的客人不止一位。';
  return '门口的人说你又来了。我本想让他回话，说我不在。';
}

function peerTopics(s,id){
  const c=CHARACTERS[id];
  if(!c||!c.edu)return [];
  const list=[T('king','你怎么看先王？',c.wanderer?KING_VIEWS.none:KING_VIEWS[c.faction]||KING_VIEWS.none,{lore:'interregnum'})];
  if(PEER_TOPICS[id])list.push(PEER_TOPICS[id]);
  return list;
}
const TRAVELER_TOPICS={
  mara:T('grudge','那头小骡记了谁的仇？','记我的。三年前我把它娘卖了，它到今天还不肯让我从左边上鞍。牲口比人长情——人收了钱，就忘了。'),
  lyon:T('cloth','最好的布出在哪里？','晨钟修院。修女们织布不赶工，一梭一梭都是数着钟点织的。我转手能卖三倍的价，可每回去收货，都觉得自己像个贼。',{lore:'dawnbell'}),
  owen:T('rules','巡骑有什么规矩？','举着空手的，让他问路；孤身赶路的，送到下一块路碑；车里有新麦的，逢人让一把。没有一条写在军令里，可每个新兵头一天就得背会。',{lore:'roads'}),
  birgit:T('north','北境的兵为什么不爱说话？','话会结冰。……说笑的。山里传令靠号角，平日便省着嗓子。到了喊杀的时候，你才知道我们有多大的嗓门。',{lore:'greyfir'}),
  ilda:T('seal','使者最怕遇上什么？','最怕收信的人问：“她写这封信的时候，脸色如何？”信上有的我能念，信上没有的，我不敢猜。'),
  bram:T('harvest','今年的收成怎么样？','碑上九年没添新道道了。今年若是老天肯给脸，金穗南边那块丰年碑，兴许能再刻一道。',{lore:'obelisk'}),
  tideguard:T('road','护路军护的是谁的路？','谁付钱，就是谁的路。可是路上的人不管这个——他们看见我们的旗，只知道今晚能睡个整觉。这一点，账房从来不记。',{lore:'roads'}),
  abbeyguard:T('blanket','队尾那匹马的毯子，是给谁的？','给还没遇上的人。每趟出门我都多带三条，回来时从没剩下过。',{lore:'dawnbell'})
};

// Hearsay drawn from the campaign as it stands. The same teller repeats himself only when the day does.
const WHISPERS={cairn:'芦泽村西北的河湾边有一座石堆，佃户们每年麦熟都去添石头',stones:'西边苍石高原顶上立着九块怪石，牧人说夏至的日头从石缝里升起来',lodge:'鸦冠城往北的林子里，有一间塌了半边的猎屋，门楣上刻着鸦和杉枝',
  bell:'赤砾台地东边的泽地里露着一道铜光，修士们找那东西找了四十年',marker:'西风关往南的路旁有一块两面刻字的界碑，南北的巡骑都爱在那儿歇马',beacon:'潮汐港北边的坡顶有一座没人守的烽燧，灶台上还留着火镰',
  spring:'修院北面的林子里有一眼甜水泉，树上系满了朝圣人的布条',oak:'鸦冠城东南的岔路口有一棵老橡树，赶夜路的车夫经过都不肯抬头',camp:'鸦冠城北面的草坡上有一圈烧黑的石头，据说是赤枪头一年过冬的营地',obelisk:'金穗庄园南边的田埂上立着一块丰年碑，上头的刻痕九年没添过了'};
export function rumour(s,teller,sites){
  const pool=[],name=id=>sites[id].name;
  const foe=s.npcs.find(n=>n.id==='redlance');
  if(foe){const nearest=Object.keys(sites).sort((a,b)=>Math.hypot(sites[a].x-foe.x,sites[a].z-foe.z)-Math.hypot(sites[b].x-foe.x,sites[b].z-foe.z))[0];
    pool.push('赤枪的人前两天在'+name(nearest)+'一带露过面，看马蹄印，'+(foe.strength>=14?'少说有十四五骑':'不过十来骑')+'。走野路的话，把队伍收紧些。');}
  const farms=Object.keys(sites).sort((a,b)=>s.sites[b].stock-s.sites[a].stock);
  pool.push(name(farms[0])+'的谷仓满得快关不上门了，粮价正贱。'+name(farms.at(-1))+'那边却在数着粒吃——运粮过去，能卖个好价钱。');
  for(const [id,m] of Object.entries(s.sites)){
    if(m.counterclaim)pool.push(m.counterclaim.faction+'正在调兵，说要把'+name(id)+'夺回去。这几天那条路上的车都改了道。');
    else if(m.faction!==sites[id].faction)pool.push(name(id)+'如今挂的是'+m.faction+'的旗。城里的人换了税吏，倒还没换炉灶。');
  }
  for(const [id,o] of Object.entries(s.outposts||{}))pool.push(o.faction+(o.built?'已经在'+OUTPOST_SLOTS[id].name+'筑成了一座':'正在'+OUTPOST_SLOTS[id].name+'赶筑一座')+OUTPOST_KINDS[OUTPOST_SLOTS[id].kind].name+'。'+(o.built?'路过的商队说，墙还带着新石灰的味道。':'木桩都打下去了，再过几天就能升旗。'));
  const unseen=Object.keys(LANDMARKS).filter(id=>!s.landmarks?.[id]);
  if(unseen.length){const id=unseen[hash(teller,s.day,'mark')%unseen.length];pool.push('听人说，'+WHISPERS[id]+'。我没亲眼见过，你若离了大路，不妨去看看。');}
  const freeSlots=Object.keys(OUTPOST_SLOTS).filter(id=>!s.outposts?.[id]);
  if(freeSlots.length){const id=freeSlots[hash(teller,s.day,'slot')%freeSlots.length],slot=OUTPOST_SLOTS[id];pool.push('老辈人都说'+slot.name+'是块筑'+OUTPOST_KINDS[slot.kind].name+'的好地方，'+OUTPOST_KINDS[slot.kind].rule+'嘛。只是至今没有哪一家腾得出手。');}
  if(!s.tutorial)for(const [id,chain] of Object.entries(CHAINS)){
    if(s.chains?.[id]||chain.unlock(s))continue;
    const giver=RESIDENTS[chain.giver]||CHARACTERS[chain.giver],place=PLACES[RESIDENTS[chain.giver]?.site||CHARACTERS[chain.giver]?.site];
    if(giver&&place&&chain.giver!==teller)pool.push(place+'的'+giver.name.split('·')[0]+'近来像是有心事，逢人便多看两眼。你若路过，不妨去问一句。');
  }
  pool.push({春季:'开春了，各家都在修犁。这个时节募兵最难，没人肯撂下自家的地。',夏季:'夏天路干，商队走得勤。只是日头毒，午后歇马的人多，路上反倒清静。',秋季:'麦子熟了。这时候各家的粮车都在路上，护车的人比赶车的还多。',冬季:'天冷了，粮价一天一个样。聪明人这时候不赶路，只囤粮。'}[s.season]);
  return pool[hash(teller,s.day,s.stage)%pool.length];
}

// The extra questions a person will answer. Once-only topics drop out after they have been asked.
export function extraTopics(s,id,kind){
  if(s.tutorial)return [];
  const heard=book(s).heard;
  const source=kind==='resident'?TOPICS[id]||[]:kind==='peer'?peerTopics(s,id):TRAVELER_TOPICS[id]?[TRAVELER_TOPICS[id]]:[];
  return source.filter(t=>t&&!heard[id+'.'+t.key]&&(!t.when||t.when(s))).slice(0,2).map(t=>({key:'once-'+t.key,label:t.label,once:true,
    note:['仅此一次',effectText({...t.fx,lore:t.lore?[t.lore]:[]})].filter(Boolean).join(' · '),reason:lacking(s,t.cost),topic:t}));
}
export function hearTopic(s,id,topic){
  book(s).heard[id+'.'+topic.key]=s.day;
  return {fx:{...topic.fx,lore:topic.lore?[topic.lore]:[]},cost:topic.cost};
}
