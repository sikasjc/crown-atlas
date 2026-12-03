// Residents stay with their settlement when its banner changes. Their testimony belongs to the person.
function resident(site,name,role,place,look,coat,skin,hair,opening,question,answer){
  return {site,name,role,place,look,coat,skin,hair,opening,question,answer};
}
export const RESIDENTS={
  isolde:resident('ravenhold','伊索尔德','摄政官','鸦冠厅 · 长桌前','regent','#813f48','#c99171','#a5a093',
    '请坐。先王在世时，这把椅子是给带坏消息的人留的。那些人往往站了一路。','墙上为什么空着一块盾牌？','那是西风关的位置。盟书一日没有续签，我就一日不能把那面盾挂回去。'),
  perrin:resident('ravenhold','佩林','驿站管事','王城驿站 · 马厩旁','courier','#ac663e','#c08c68','#53372a',
    '把马拴在里面吧，外头那根桩子松了。你若要走白桦村的路，走之前来找我。','那根木桩是怎么松的？','昨天小驿马见我拿了药匣，以为又能出门。它拖着半截桩子跑到城门口，最后还是我把它背回来的。'),
  brida:resident('ashford','布芮达','草药师','白桦村 · 晒药棚','herbalist','#647a4b','#b97f5f','#655047',
    '这把椅子还能坐。篮里带红绳的那一捆别碰，我还得照着上头的字分给各家。','门楣上那些刻痕是什么？','以前每治好一个，就添一道。后来有人整夜在门外数。我把刻刀收了，省得做母亲的胡思乱想。'),
  marta:resident('goldfield','玛尔塔','谷仓管事','金穗庄园 · 粮秤边','steward','#9e6b37','#b87853','#4b332d',
    '踩在木板上说话，地上那些谷子是留种的。看见秤盘下面的小木楔了吗？谁也别替我拔。','为什么给粮秤垫木楔？','秤脚短了一截。没了木楔，少的是领主账上半个数，多走一趟山路的却是领粮的人。'),
  oswin:resident('westgate','奥斯温','关防官','西风关 · 值房','warden','#49677b','#b78468','#6d5546',
    '炉边还能挤下一个人。过关的、查账的、讨说法的，我都见。你是哪一种？','门边为什么挂两串钥匙？','较亮的那串是库房的，生锈的是旧关门的。关门早换了，我还留着它，免得忘了欠谁一次放行。'),
  sela:resident('saltport','塞拉','船坞领班','潮汐港 · 下水滑道','shipwright','#36766d','#9d694e','#352b28',
    '小心脚下的麻绳。这条船明天就能下水，我手下的人却还有一季工钱没拿全。','新船为什么没有名字？','船工们说，等领到第一笔工钱，请识字的人把他们孩子的名字全写上去。我给他们留了整块艉板。'),
  runa:resident('frostwatch','鲁娜','王印保管人','霜峭堡 · 印玺室','keeper','#705275','#c3977c','#77736b',
    '把烛台放远些。北境的旧羊皮见不得火，卷边上有好几代人留下的手印。','王冠真的一直在这里？','小时候父亲叫我蒙着眼摸过它。左侧少了一枚铆钉。便是熄了灯，我也认得出来。'),
  toma:resident('reedmoor','托马','磨坊主','芦泽村 · 水磨房','miller','#7f7450','#c28b65','#675040',
    '轮子可以停，人总得吃饭。把靴子在门口蹭一蹭，我刚扫完面粉。','磨坊的墙上画的是谁？','我女儿画的是河。她说水轮不停，河就一直往前走。轮轴断的那个晚上，她守了这幅画一夜。'),
  agnes:resident('dawnabbey','安格妮丝','抄经修女','晨钟修院 · 回廊','scribe','#666b85','#ca967c','#625047',
    '一路上听见什么名字，可以念给我听。修院收容的客人太多，有人正在找亲属。','你手边那本册子记什么？','谁从哪扇门进来，谁往哪条路上走。经书抄错一字能刮掉重写，这本册子可得仔细。'),
  ivar:resident('northhaven','伊瓦尔','守灯人','北灯港 · 灯塔下','watchman','#536a79','#bf9072','#9b9380',
    '昨晚的灯没灭。今早有条船靠岸，船上的孩子特意跑来告诉我，他在海上数了六次光。','雾天怎样辨认进港的船？','听桨。商船靠岸前先收外桨，水师要等号子。要是四周忽然一点声也没有，我就敲钟。'),
  elsa:resident('southbay','埃尔莎','领航员','南湾港 · 系缆石','pilot','#436b63','#99694f','#44322d',
    '看见浮标上那只鸥了吗？水还浅，它才敢站着。要进湾的话，再等半个潮头。','这条航路在海图上有吗？','旧海图画的是我祖母走的路。去年冬天沙洲往东挪了一船宽，祖母要是还在，会第一个改过来。')
};
export function residentsAt(site){return Object.keys(RESIDENTS).filter(id=>RESIDENTS[id].site===site);}
export const postalClerk=site=>site==='ravenhold'?'perrin':residentsAt(site)[0];
export const MAIN_SPEAKERS=['isolde','marta','oswin','oswin','runa','runa','isolde'];

const travelers={
  mara:['玛拉','骡队领队','shipwright','#9a5d41','别踩着那头小骡的缰绳。它比我还爱记仇。'],
  lyon:['里昂','布商','courier','#575b88','我把布按码折好了。买不买都成，把手擦干再摸。'],
  owen:['奥文','巡骑队长','warden','#954d4a','路上遇见的每辆车我都数过。你从哪一边来？'],
  birgit:['比尔吉特','北境军官','warden','#516d91','别惊动后队，他们刚替伤马换好了马蹄铁。'],
  ilda:['伊尔妲','教团使者','scribe','#9b743f','话可以捎，信得盖印。你有什么想问的？'],
  bram:['布拉姆','收粮人','miller','#827044','你要是听见车里沙沙响，那是今年的新麦。'],
  tideguard:['阿尔诺','护路军尉','watchman','#497d71','先把刀留在鞘里。商道上，举着空手才能问路。'],
  abbeyguard:['缇娅','修院守望长','keeper','#977440','队尾那匹马背的是毯子。赶路的人，有时比守夜的人更需要它。']
};
export function traveler(npc){
  const t=travelers[npc.id];
  if(!t)return null;
  return {name:t[0],role:t[1],look:t[2],coat:t[3],skin:'#b88464',hair:'#534437',opening:t[4],place:npc.name+' · 行军途中'};
}
