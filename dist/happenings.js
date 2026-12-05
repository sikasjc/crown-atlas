// 路途见闻 —— small decisions that find the lord on the march: a figure at the edge of the firelight,
// a letter from a liege, a cart stuck in the mud. One arrives every few days and waits two days for an answer.
import {lacking,effectText,applyEffects} from './effects.js';
import {COURT_HAPPENINGS} from './happenings-court.js';

const CROWN='瓦伦家族',NORTH='灰杉家族',LEAGUE='潮汐商盟',CHURCH='晨钟教团',FREE='鸦旗领';
const wet=s=>['细雨','暴雨','雷电'].includes(s.weather);
const holdsLand=s=>!!s.player.faction&&Object.values(s.sites).some(m=>m.faction===s.player.faction)&&(s.player.faction===FREE||s.won||s.estate);
const sworn=s=>!!s.player.faction&&s.player.faction!==FREE&&!s.won;
const C=(key,label,reply,fx={},cost)=>({key,label,reply,fx,cost});
const liege=s=>({[s.player.faction]:1});
const favor=(s,n)=>Object.fromEntries(Object.keys(liege(s)).map(h=>[h,n]));

export const HAPPENINGS={
  deserter:{title:'营火外的人影',art:'campfire',when:s=>s.player.troops>=6,
    text:'守夜的随从押来一个瘦得只剩骨架的人。他的靴子是军靴，外衣却翻了过来，不让人看见上面的纹章。他不求饶，只盯着锅里的粥。',
    choices:[C('take','给他一碗粥，问他肯不肯跟队走','他喝了三碗才开口：“我会使矛，也会修车轴。”第二天清早，他已经在替队伍喂马了。',{troops:{shaft:1}},{food:2}),
      C('feed','给他两天的口粮，指给他回乡的路','他把干粮揣进怀里，朝你行了一个不知是哪家军队的礼。走出很远，又回头看了一眼营火。',{renown:1},{food:2}),
      C('drive','逃兵就是逃兵。赶走','他没有争辩，退进了黑暗里。夜里少了一只水囊，没有人去追。',{morale:-2})]},
  petition:{title:'拦马的佃户',art:'field',when:holdsLand,
    text:'一个老佃户张开双臂拦在马前，身后跟着他的邻居——两个人谁也不看谁。一道田埂被春水冲歪了，三步宽的地，两家都说是自己的。他们要你现在就下马，用脚量。',
    choices:[C('measure','下马，亲自用步子量出旧田埂','你量了三遍，把一根桦木桩钉在正中。两个人都不满意，都没有再吵——他们亲眼看着领主的靴子踩进了泥里。',{renown:2,morale:-1}),
      C('split','各让一步半。让出来的地，今年的种粮我出','两家各得一袋种粮，田埂修得比从前还直。老佃户说，这是他头一回从领主手里拿到东西，而不是交出去。',{renown:3},{food:6}),
      C('later','叫他们去找庄头，别拦军马','他们让开了路。你走出很远，还听得见身后的争吵，以及一句没压住的话：“都一样。”',{renown:-1})]},
  wolves:{title:'雪夜狼嗥',art:'snow',when:s=>s.season==='冬季'&&!s.player.at,
    text:'后半夜，拴马的地方一阵骚动。雪地里有十几双绿眼睛，停在火光照不到的地方。它们不扑，只是坐着等——等火小下去。',
    choices:[C('meat','扔出两份干肉，把它们引开','狼群叼着肉退进了林子。天亮清点，马一匹没少，只是谁也没睡着。',{morale:-1},{food:4}),
      C('fire','添柴，全队执火把守到天亮','火烧了一整夜，柴禾用掉了三天的份。天亮时雪地上只剩一圈爪印，围着营地，一步也没踏进来。',{morale:-4,renown:1}),
      C('hunt','带弓手摸出去，射头狼','头狼中箭的那一刻，其余的散得比雪还快。随从们剥了狼皮，说要给你做一副手套。',{morale:5,renown:1})]},
  minstrel:{title:'借宿的游吟诗人',art:'campfire',when:s=>s.player.renown>=18,
    text:'一个背着琴的人来借火。他说自己正在编一首关于“无旗骑手”的歌，已经编到第三段，只是结尾还没有着落。他问你：歌里的那个人，最后戴上冠了吗？',
    choices:[C('pay','给他十枚银币，请他把歌唱遍每一家酒馆','他当场唱了前三段，随从们跟着拍膝盖。半个月后，你在一处陌生的村口听见孩子们哼这个调子。',{renown:4},{silver:10}),
      C('truth','告诉他实话：还不知道','他想了想，拨了一个没有收束的和弦。“那我就唱到这里。没有结尾的歌，人们记得更久。”',{renown:2,morale:2}),
      C('quiet','请他今晚别唱，弟兄们要睡','他耸耸肩，把琴重新裹好。夜里你听见他在远处低声试音，很轻，像是怕吵醒谁。',{})]},
  brawl:{title:'营中斗殴',art:'campfire',when:s=>s.player.troops>=14,
    text:'两个随从在分粮时打了起来，一个断了门牙，一个破了眉骨。起因是一句关于对方家乡的玩笑。现在全队的人都站着，等着看你怎么处置。',
    choices:[C('flog','各打十鞭，当众执行','鞭子落下去的时候没人出声。当晚营地安静得出奇，第二天行军的队列也格外整齐。',{morale:-3,renown:1}),
      C('duty','罚他们俩合用一口锅、一顶帐，为期十天','头三天他们不说话。第五天，有人看见断了门牙的那个在替另一个换眉骨上的药。',{morale:4}),
      C('wine','谁也不罚。今晚我请全队喝酒','酒是好酒。两个人碰了碗，全队哄笑。只是往后再有人动手，大家都会先看看你带没带酒钱。',{morale:6},{silver:12})]},
  mudcart:{title:'泥里的粮车',art:'storm',when:s=>wet(s)&&!s.player.at,
    text:'雨下了半天。路边陷着一辆粮车，轮轴没进泥里。赶车的是个半大孩子，他的骡子已经跪下了。车上盖着的油布底下，是别人家一冬的口粮。',
    choices:[C('push','全队下马，把车抬出来','二十双手，半个时辰。孩子从车上搬下一袋麦硬塞给你的随从，说是他爹交代的：“受了人的力，要还人的粮。”',{food:5,renown:2,morale:-2}),
      C('escort','抬出车，再派两个人送他到下一处村口','两个随从第二天追上了队伍，带回一句话和一篮熟鸡蛋。那句话是：“我们村记得鸦旗。”',{renown:3,morale:-3}),
      C('ride','雨太大，赶路要紧','你们从车旁骑了过去。孩子没有喊。马蹄溅起的泥落在了油布上。',{morale:-2,renown:-1})]},
  pilgrims:{title:'朝圣的队伍',art:'abbey',when:s=>!s.player.at,
    text:'一队朝圣者坐在路碑旁歇脚，老的拄杖，小的还要人抱。领头的修士说，前面的林子里有人见过赤枪的探马，他们不敢再往前走，又不甘心折回去。',
    choices:[C('escort','绕半日的路，护送他们过林子','过了林子，修士在每个随从的额头上按了一下拇指。这不值一枚银币，可那一晚全队睡得出奇地安稳。',{favor:{[CHURCH]:6},morale:3,renown:1},{food:3}),
      C('give','分给他们干粮，告诉他们哪条路安全','他们收下了粮，改走河边的小路。修士问了你的名字，说要写进修院的名册——“来处”那一栏。',{favor:{[CHURCH]:3}},{food:4}),
      C('pass','各走各的路','你们从路碑前走过。那个被人抱着的孩子朝你的马挥了挥手。',{})]},
  smuggler:{title:'盐袋里的布',art:'road',when:s=>s.player.silver>=20,
    text:'一个赶驴的盐贩凑到你的马镫旁，压低了声音：他的盐袋底下压着十匹没盖商盟印的细布，只要市价的一半，但得现在就交易，而且“你没见过我”。',
    choices:[C('buy','买下。布就是布','十匹细布换了手。盐贩数钱的时候一直朝路两头张望，数完便牵着驴钻进了林子。',{cloth:10,favor:{[LEAGUE]:-2}},{silver:20}),
      C('report','记下他的长相，到下一处关卡报给商盟','护路军的尉官记下了你的话，又记下了你的名字。“举报私货的骑士，一年也见不到一个。”',{favor:{[LEAGUE]:6},renown:1}),
      C('wave','摆摆手，让他走','他很识趣，转身就走。驴背上的盐袋一颠一颠，露出底下一角蓝布。',{})]},
  veteran:{title:'认得剑的老兵',art:'road',when:s=>s.day>=5,
    text:'路边磨刀的老人忽然站了起来，盯着你腰间的剑鞘。“瓦伦家的鞘口，包银的。我见过一模一样的一个——在芦泽渡口，戴它的人让我们先过河。”他少了三根手指的右手，行了一个很标准的军礼。',
    choices:[C('listen','下马，听他把那一天讲完','他讲了很久。讲到你父亲把最后一匹马让给伤兵时，他停下来磨了一会儿刀。你的随从们围成一圈，没有一个人插话。',{morale:6,renown:1,lore:['walter','bordwar']}),
      C('coin','留下几枚银币，谢过他的军礼','他把银币推了回来，只留下一枚。“这一枚我收，算是替渡口的石堆添块石头的钱。”',{renown:2,lore:['walter']},{silver:6}),
      C('nod','在马上还他一礼，继续赶路','老人一直站着，直到队伍的最后一匹马走过去。',{morale:2})]},
  tribute:{title:'主君的来信',art:'hall',when:sworn,
    text:s=>'信使递上一封盖着'+s.player.faction+'印记的信。措辞很客气，意思很直白：边境不宁，凡宣誓之人皆应“酌情襄助军资”。信末附了一个数目：二十五银币。信使说，他可以等你写完回信再走。',
    choices:[C('pay','如数奉上','信使把钱袋掂了掂，当面写了收条。“我会禀报：鸦旗的骑手，付得比有封地的人还痛快。”',s=>({favor:favor(s,8)}),{silver:25}),
      C('grain','回信说银币周转不开，以十份粮草相抵','信使皱着眉把粮袋搬上了马。“粮也行。只是账房记粮的字，总比记银的小一号。”',s=>({favor:favor(s,4)}),{food:10}),
      C('refuse','回信：誓言里写的是剑，不是钱袋','信使把你的回信读了两遍，小心地折好。“这句话，我会一字不差地带回去。”',s=>({favor:favor(s,-6),renown:2}))]},
  audience:{title:'鸦冠厅的请愿',art:'hall',when:s=>s.won,
    text:'加冕以后，每个清晨都有人在鸦冠厅外等候。今天排在最前面的是三个人：一个要减关税的布商，一个要讨还军饷的独臂老兵，一个什么也不要、只想亲眼看看国王的孩子。伊索尔德说，今天只来得及见一个。',
    choices:[C('soldier','先见老兵，欠饷由我私囊垫付','老兵接过钱袋，用仅剩的那只手数了两遍。“不多不少。陛下，欠了九年的，是一个数；肯还的，是一个人。”',{renown:4,favor:{[CROWN]:3}},{silver:18}),
      C('merchant','先见布商，关税的事该有个说法','你答应把关税减去一成。三天之内，这个消息沿着商道传到了每一座港口。',{favor:{[LEAGUE]:7}}),
      C('child','见那个孩子','孩子盯着王冠看了很久，最后说：“左边少了一颗钉子。”满厅的人都笑了。你让人把他抱到近前，叫他看了个够。',{renown:3,morale:3})]},
  letter:{title:'一封家书',art:'hall',when:s=>!!s.court?.spouse,
    text:s=>s.court.spouse+'托人捎来一封信，没有谈政事，只写了三件小事：窗台上的花开了；你留下的那件旧斗篷，袖口补好了；还有，“路上若是下雨，别总想着赶路。”',
    choices:[C('reply','当晚就着营火写一封长信','你写了两页。写到第二页时火快灭了，守夜的随从悄悄替你添了一把柴。',{morale:6}),
      C('gift','回信之外，再买一份礼物托人带回去','你挑了一匹最好的细布。信使说，他会告诉夫人，这是领主亲自摸过料子才定下的。',{morale:8,renown:1},{silver:15}),
      C('keep','把信贴身收好，日后再回','信在你怀里揣了很多天，折痕渐渐磨得发白。',{morale:2})]},
  campfire:{title:'营火边的故事',art:'campfire',when:s=>s.player.troops>=6&&!s.player.at,
    text:'今晚风不大，火生得很旺。年纪最大的那个随从清了清嗓子——每逢这样的夜晚，他总要讲一个故事。他问你想听哪一个。',
    choices:[C('realm','讲讲鸦境是怎么来的','“最早只有一面旗，插在三条路交汇的石丘上。旗下不许拔剑……”他讲到一半，年轻的几个已经听得忘了翻烤饼。',{morale:4,lore:['realm']}),
      C('roads','讲讲驿道上的老规矩','“举着空手才能问路；遇见孤身的，送他到下一块路碑……”他一条一条数下来，一共九条，没有一条写在纸上。',{morale:4,lore:['roads']}),
      C('sleep','今晚早些歇息，明日赶路','他点点头，把故事咽了回去。火堆旁有人小声叹了口气。',{morale:1})]},
  fever:{title:'村口的白布条',art:'field',when:s=>s.day>=8,
    text:'路过的小村在村口系了一条白布——这是有人染了热病的记号，提醒过路人绕行。一个妇人隔着篱笆朝你们喊：村里缺干净的布，裹伤口、滤水都要用，他们愿意拿粮来换。',
    choices:[C('cloth','送他们五匹布，不要粮','布从篱笆上递了过去。妇人没有道谢的力气，只是把最小的那个孩子举起来，让他看看你们的旗。',{renown:4,favor:{[CHURCH]:2}},{cloth:5}),
      C('trade','按她说的，以布换粮','五匹布换回了八份粮。粮袋放在路中间，等她退回篱笆后面，你们才上前去取。',{food:8},{cloth:5}),
      C('detour','绕行','队伍从田埂上绕了过去。那条白布在风里飘了很久，才从视线里消失。',{})]},
  mule:{title:'迷路的骡子',art:'road',when:s=>!s.player.at,
    text:'一头驮着两只空筐的小骡站在路当中，缰绳拖在地上，鞍垫上烙着商队的记号。它看见你的马，凑过来闻了闻，然后理直气壮地跟在了队伍后面。',
    choices:[C('return','留意沿途的商队，把它还回去','三天后你们遇上了一支商队。领队的女人看见它就骂了起来，骂完又抱着它的脖子不撒手，硬塞给你的随从一袋行粮。',{food:4,favor:{[LEAGUE]:4}}),
      C('keep','队伍正缺一头驮粮的牲口','小骡对新差事毫无怨言，只是每逢岔路口，总要朝东边多看两眼。',{food:6,favor:{[LEAGUE]:-2}}),
      C('loose','解下缰绳，由它自己找路','它在原地站了一会儿，朝来时的方向小跑着去了。',{})]},
  comet:{title:'夜空里的扫帚星',art:'snow',when:s=>s.day>=10,
    text:'后半夜，守夜人把全营都叫了起来。北边的天上拖着一道白色的长尾，比任何一颗星都亮。有人说这是换王的兆头，有人说是瘟疫，有人已经跪下了。所有人都在等你开口。',
    choices:[C('omen','“先王走的那年没有星。这一颗，是给后来的人看的。”','没有人知道这话是真是假，可是人们愿意相信。第二天，这句话已经传得比队伍走得还快。',{renown:3,morale:4}),
      C('plain','“是星星。看完了就睡，明天还要赶路。”','有几个人笑了，气氛松了下来。跪着的人不好意思地站起来，拍了拍膝盖上的土。',{morale:3}),
      C('pray','请随队识字的人领着大家念一段晨祷','祷词念得磕磕绊绊，可是没有人笑。念完以后，那颗星好像也没那么吓人了。',{morale:2,favor:{[CHURCH]:3}})]},
  suitors:{title:'两封招揽的信',art:'hall',when:s=>!s.player.faction&&s.player.renown>=15,
    text:'同一天里，两个不同方向来的信使先后追上了你。一封盖着鸦冠城的章，说王廷“乐见瓦伦血脉归于旗下”；另一封用北境的粗纸，只有一行：“灰杉家不问来历，只看谁的马先到。”两位信使隔着营火，互相打量。',
    choices:[C('crown','请鸦冠城的信使带话：容我考虑','信使满意地走了。北境的那一位把你的话记在了手背上，也走了。',{favor:{[CROWN]:5,[NORTH]:-2}}),
      C('north','请北境的信使带话：我的马不慢','北境人笑了一声，翻身上马。鸦冠城的信使走之前，把你的营地仔细看了一遍。',{favor:{[NORTH]:5,[CROWN]:-2}}),
      C('both','两封都收下，两位都留饭，谁也不答复','两个信使吃的是同一锅粥。临走时他们得出了同一个结论：这个人不好招揽，所以值得招揽。',{renown:2},{food:2})]}
};
// Events of court and family, war, harbour and holdings share the same pool.
Object.assign(HAPPENINGS,COURT_HAPPENINGS);
const ids=Object.keys(HAPPENINGS);
function hash(n){let h=2166136261^n;h=Math.imul(h^(h>>>13),16777619);h=Math.imul(h^(h>>>11),2246822519);return (h^(h>>>15))>>>0;}

export function restoreHappenings(s){
  const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x),saved=plain(s.happenings)?s.happenings:{};
  const day=n=>Number.isSafeInteger(n)&&n>=1&&n<=s.day,h={seen:{},pending:null,next:Number.isSafeInteger(saved.next)&&saved.next>=1?saved.next:3,last:null};
  for(const [id,when] of Object.entries(plain(saved.seen)?saved.seen:{}))if(Object.hasOwn(HAPPENINGS,id)&&day(when))h.seen[id]=when;
  if(plain(saved.pending)&&Object.hasOwn(HAPPENINGS,saved.pending.id)&&day(saved.pending.day))h.pending={id:saved.pending.id,day:saved.pending.day};
  if(plain(saved.last)&&Object.hasOwn(HAPPENINGS,saved.last.id)&&typeof saved.last.line==='string'&&typeof saved.last.note==='string')h.last={id:saved.last.id,line:saved.last.line,note:saved.last.note,label:String(saved.last.label||'')};
  s.happenings=h;
  return h;
}
const book=s=>s.happenings||restoreHappenings(s);
// Runs at each dawn. An unanswered happening lapses after two days without any cost.
export function dawnHappening(s,record){
  if(s.tutorial)return;
  const h=book(s);
  if(h.pending&&s.day>h.pending.day+2){
    record(s,'「'+HAPPENINGS[h.pending.id].title+'」无人理会，事情自行过去了。','travel');
    h.seen[h.pending.id]=s.day;h.pending=null;h.next=s.day+3;
  }
  if(h.pending||s.day<h.next||s.sea?.aboard)return;
  // A lord with an empty purse or larder is not offered events that only ask him to spend.
  const poor=s.player.silver<15&&s.player.food<10;
  const spendOnly=id=>HAPPENINGS[id].choices.filter(c=>typeof c.cost==='object'&&(c.cost.silver||c.cost.food)).length>=2;
  const open=ids.filter(id=>!h.seen[id]&&HAPPENINGS[id].when(s)&&!(poor&&spendOnly(id)));
  if(!open.length){h.next=s.day+4;return;}
  h.pending={id:open[hash(s.day*31+Object.keys(h.seen).length)%open.length],day:s.day};h.last=null;
}
const resolve=(value,s)=>typeof value==='function'?value(s):value;
export function happeningView(s){
  const h=book(s);
  if(h.pending){
    const e=HAPPENINGS[h.pending.id];
    return {id:h.pending.id,title:e.title,art:e.art,text:resolve(e.text,s),left:Math.max(0,h.pending.day+2-s.day),
      choices:e.choices.map(c=>({key:c.key,label:c.label,note:effectText(resolve(c.fx,s),c.cost)||'无得失',reason:lacking(s,c.cost)}))};
  }
  if(h.last){const e=HAPPENINGS[h.last.id];return {id:h.last.id,title:e.title,art:e.art,text:resolve(e.text,s),outcome:h.last.line,chosen:h.last.label,note:h.last.note,choices:[]};}
  return null;
}
export const happeningPending=s=>book(s).pending?.id||null;
export function happeningAct(s,key,record){
  const h=book(s),e=h.pending&&HAPPENINGS[h.pending.id],choice=e?.choices.find(c=>c.key===key);
  if(!choice)return {ok:false,message:'这件事已经过去了。'};
  const reason=lacking(s,choice.cost);
  if(reason)return {ok:false,message:reason};
  const receipt=applyEffects(s,resolve(choice.fx,s),choice.cost);
  const message='「'+e.title+'」· '+choice.label.replace(/[。：“”]/g,'')+'。'+(receipt?receipt+'。':'');
  h.seen[h.pending.id]=s.day;h.last={id:h.pending.id,line:choice.reply,note:receipt,label:choice.label};h.pending=null;
  h.next=s.day+3+hash(s.day)%3;
  record(s,message,'travel');
  return {ok:true,message,line:choice.reply};
}
