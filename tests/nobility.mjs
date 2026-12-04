import assert from 'node:assert/strict';
import {createGame} from '../dist/simulation.js';
import {createCourt} from '../dist/court.js';
import {standing} from '../dist/diplomacy.js';
import {CHARACTERS,HOUSES,REALMS,REALM_ORDER,CANDIDATES,COUNCIL,SEATS,TRAITS,PLACES} from '../dist/nobles.js';
import * as N from '../dist/nobility.js';
import {characterPage,realmsPage,housePage,councilSection,peerRows} from '../dist/nobility-ui.js';

const CROWN='瓦伦家族',NORTH='灰杉家族',LEAGUE='潮汐商盟',CHURCH='晨钟教团';
const ok=r=>{assert.ok(r.ok,r.message);return r;};
const text=html=>html.replace(/<svg[\s\S]*?<\/svg>/g,'').replace(/<[^>]+>/g,' ');
function readable(s,label){
  const pages=[realmsPage(s),councilSection(s),...Object.keys(HOUSES).map(k=>housePage(s,k)),...N.everyone(s).map(id=>characterPage(s,id)),...Object.keys(s.sites).map(site=>peerRows(s,site,true))];
  for(const page of pages)assert.doesNotMatch(text(page),/undefined|NaN|\[object/,label);
}

// The roll holds together: every relative, house, seat and trait it names exists.
for(const [id,c] of Object.entries(CHARACTERS)){
  for(const k of [c.father,c.mother,c.spouse,...(c.siblings||[])].filter(Boolean))assert.ok(CHARACTERS[k],id+' 的亲属 '+k);
  if(c.house)assert.ok(HOUSES[c.house],id+' 的家族');
  if(c.seat)assert.equal(SEATS[c.seat]?.holder,id,id+' 的封地');
  for(const t of c.traits)assert.ok(TRAITS[t],id+' 的性格 '+t);
  for(const site of [c.site,...(c.itinerary||[])].filter(Boolean))assert.ok(PLACES[site],id+' 的去处 '+site);
  if(c.office)assert.ok(COUNCIL.some(seat=>seat.id===c.office),id+' 的职位');
}
for(const f of REALM_ORDER)assert.ok(CHARACTERS[REALMS[f].ruler],f+' 的统治者');

const game=createGame(),s=game.state;
readable(s,'开局页面');
// Kinship is named from the player's side, and peers name the player from theirs.
assert.deepEqual(['eileen','roland','rosamund','helena','roderick','osric'].map(id=>N.kinLabel(s,id)),['堂妹','堂弟','伯母','母亲','舅父','伯父']);
assert.equal(N.kinLabel(s,'player','eileen'),'堂兄');
// Each realm has a ruler, a law of succession and an heir under that law.
assert.deepEqual([CROWN,NORTH,LEAGUE,CHURCH].map(f=>N.rulerOf(s,f)),['isolde','sigurd','bernard','mathilda']);
assert.deepEqual([CROWN,NORTH,LEAGUE,CHURCH].map(f=>N.heirOf(s,f)),['eileen','erik','ludovica','benedict']);
assert.equal(N.rulerOf(s,'鸦旗领'),null);
assert.equal(N.titleOf(s,'player'),'自由骑手');
const office=N.officeOf(s,'brand');assert.equal(office.faction,CROWN);assert.equal(office.seat,'marshal');
assert.equal(N.officesOf(s,NORTH).chancellor,'torstein');
// Opinion is the sum of its listed reasons.
const regard=N.opinionOf(s,'eileen');
assert.equal(regard.value,regard.lines.reduce((sum,[,v])=>sum+v,0));
assert.ok(regard.lines.some(([reason])=>reason.includes('堂妹')));
assert.ok(N.opinionOf(s,'rosamund').value<0,'王太后不愿王位旁落');
// The most eminent peer present stands beside each settlement on the map.
assert.deepEqual(['ravenhold','westgate','frostwatch','saltport','dawnabbey'].map(site=>N.figureAt(s,site)),['roland','torstein','sigurd','bernard','mathilda']);
assert.ok(N.peersAt(s,'ravenhold').includes('eileen'));

// Meeting a peer at court: conversation, gifts and their seasonal limits.
const meeting=ok(game.dialogue.open('peer-eileen')).view;
assert.ok(meeting.options.some(o=>o.key==='peer-chat'));
assert.ok(meeting.options.some(o=>o.key==='mind'));
const warm=game.nobility.opinion('eileen');
ok(game.dialogue.choose('peer-chat'));
assert.equal(game.nobility.opinion('eileen'),warm+8,'合群的公主闲谈时好感 +8');
game.dialogue.close();
assert.equal(game.nobility.interact('chat','eileen').ok,false,'一季只能叙谈一次');
const purse=s.player.silver;
ok(game.nobility.interact('gift','eileen'));
assert.equal(s.player.silver,purse-N.GIFT_COST);
assert.equal(game.nobility.interact('gift','eileen').ok,false,'一季只能赠礼一次');
assert.match(N.presence(s,'sigurd'),/霜峭堡/);
assert.equal(game.dialogue.open('peer-sigurd').ok,false,'远在北境的公爵无法当面交谈');
// Isolde is both a resident and a peer, so her own conversation offers the courtesies too.
assert.ok(ok(game.dialogue.open('isolde')).view.options.some(o=>o.key==='peer-chat'));
game.dialogue.close();

// A wanderer joins the court and takes a council seat that pays out each season.
assert.equal(game.nobility.appoint('chancellor','eileen').ok,false,'只有宫廷成员可以入选议会');
ok(game.nobility.interact('chat','gaspard'));
ok(game.nobility.interact('invite','gaspard'));
assert.ok(N.courtList(s).includes('gaspard'));
assert.deepEqual(N.whereIs(s,'gaspard'),{party:'player'});
ok(game.nobility.appoint('chancellor','gaspard'));
assert.equal(N.councilHolder(s,'chancellor'),'gaspard');
const favour=[CROWN,NORTH,LEAGUE,CHURCH].map(f=>standing(s,f));
s.day=8;game.nobility.sync();
const sway=Math.ceil(CHARACTERS.gaspard.skills.dip/6);
assert.deepEqual([CROWN,NORTH,LEAGUE,CHURCH].map(f=>standing(s,f)),favour.map(v=>v+sway),'宰相每季增进各势力好感');
// Eileen keeps her own round of visits, while a guest of the court travels with the player.
assert.match(N.presence(s,'eileen'),/晨钟修院/);
ok(game.nobility.interact('chat','gaspard'));
// A marshal drills the army: the field strength grows with his military skill.
const drilled=game.marchStatus().combat;
s.nobility.court.push('severin');ok(game.nobility.appoint('marshal','severin'));
assert.ok(Math.abs(game.marchStatus().combat/drilled-(1+CHARACTERS.severin.skills.mar*.006))<1e-9);

// The family council still offers the four matches; a wedding brings in-laws and, in time, an heir.
const court=createCourt(game);
assert.deepEqual(court.decisions().filter(d=>d.id.startsWith('marry')).map(d=>d.person),CANDIDATES.map(c=>c.id));
s.player.renown=30;
const offer=game.nobility.proposal('camilla');
assert.equal(offer.reason,'');assert.equal(offer.royal,false);
offer.apply();
assert.equal(N.spouseId(s),'camilla');
assert.deepEqual([N.kinLabel(s,'camilla'),N.kinLabel(s,'ludovica')],['妻子','岳母']);
assert.ok(N.courtList(s).includes('camilla'));
assert.equal(court.decisions().some(d=>d.id.startsWith('marry')),false);
for(let day=s.day+1;day<=s.day+28*4&&!s.nobility.children.length;day++){s.day=day;game.nobility.sync();}
const [child]=s.nobility.children;
assert.ok(child,'婚后四年内应当诞下子嗣');
assert.equal(N.playerHeir(s),child.id);
assert.equal(N.heirOf(s,'鸦旗领'),null,'尚未自立，鸦旗领无人继承');
assert.ok(['儿子','女儿'].includes(N.kinLabel(s,child.id)));
assert.equal(N.kinLabel(s,'player',child.id),'父亲');
assert.equal(N.profile(s,child.id).look,'youth');
assert.deepEqual(N.whereIs(s,child.id),{party:'player'});
readable(s,'婚后页面');

// The court survives a reload; damaged entries are dropped one by one.
const reloaded=createGame(game.save());
assert.deepEqual(reloaded.state.nobility.children,s.nobility.children);
assert.equal(N.councilHolder(reloaded.state,'chancellor'),'gaspard');
assert.equal(reloaded.nobility.opinion('eileen'),game.nobility.opinion('eileen'));
const damaged=JSON.parse(game.save());
damaged.nobility.court.push('eileen','nobody');damaged.nobility.council.spymaster='nobody';
damaged.nobility.bonds.roland=999;damaged.nobility.children.push({id:'heir9',name:7});damaged.nobility.dead.player=2;
damaged.nobility.memory.eileen=[['甲','乙']];damaged.nobility.friends='eileen';
const mended=createGame(JSON.stringify(damaged)).state.nobility;
assert.deepEqual(mended.court,['gaspard','severin']);
assert.equal(mended.council.spymaster,undefined);
assert.equal(mended.bonds.roland,undefined);assert.equal(mended.bonds.eileen,s.nobility.bonds.eileen);
assert.equal(mended.children.length,1);assert.deepEqual(mended.dead,s.nobility.dead);assert.equal(mended.dead.player,undefined);assert.deepEqual(mended.friends,[]);
assert.equal(mended.memory.eileen,undefined);
delete damaged.nobility;
const bare=createGame(JSON.stringify(damaged)).state;
assert.deepEqual(bare.nobility.court,[]);assert.equal(N.spouseId(bare),'camilla');

// Deaths pass titles under each realm's law, and the vacated offices are filled.
const heirs=createGame(),h=heirs.state,chronicle=[];
const note=(st,line)=>chronicle.push(line);
assert.ok(N.passAway(h,'sigurd',note));
assert.equal(N.rulerOf(h,NORTH),'erik');assert.equal(N.heirOf(h,NORTH),'adela');
assert.equal(N.figureAt(h,'frostwatch'),'erik');
assert.match(chronicle.at(-1),/埃里克·灰杉继承北境公国/);
assert.ok(N.passAway(h,'bernard',note));
assert.equal(N.rulerOf(h,LEAGUE),'ludovica');
assert.equal(N.officeOf(h,'ludovica'),null,'新总督卸下宰相一职');
assert.ok(N.officesOf(h,LEAGUE).chancellor,'商盟宰相已有人接任');
assert.ok(N.passAway(h,'mathilda',note));
assert.equal(N.rulerOf(h,CHURCH),'benedict');
assert.notEqual(N.officesOf(h,CHURCH).chaplain,'benedict');
assert.ok(N.passAway(h,'torstein',note));
assert.equal(N.holderOf(h,'westgate'),'erik','无嗣封臣的封地收归公爵');
assert.equal(N.passAway(h,'player',note),false);
assert.equal(N.passAway(h,'sigurd',note),false);
const after=createGame(heirs.save()).state;
assert.equal(N.rulerOf(after,NORTH),'erik');assert.equal(N.alive(after,'sigurd'),false);
assert.equal(N.officesOf(after,LEAGUE).chancellor,N.officesOf(h,LEAGUE).chancellor);
readable(h,'继承之后');

// Forty years pass: residents and commanders on the map stay, the old pass on, and every realm stays coherent.
const ages=createGame(),a=ages.state;
for(let year=1;year<=40;year++){a.day=1+year*N.YEAR_DAYS;ages.nobility.sync();}
for(const id of ['isolde','perrin','runa','oswin','sela','agnes','kaspar','owen','birgit','arno','ilda','tia'])assert.ok(N.alive(a,id),id+' 不会在地图之外死去');
assert.ok(Object.keys(a.nobility.dead).length>=5,'年迈的诸侯会陆续辞世');
for(const f of [CROWN,NORTH,LEAGUE,CHURCH]){
  const ruler=N.rulerOf(a,f),seats=Object.values(N.officesOf(a,f)).filter(Boolean);
  assert.ok(ruler===null||N.alive(a,ruler));
  assert.equal(new Set(seats).size,seats.length,f+' 无人身兼两职');
  // Only the regent of the crown keeps the chancellor's seal while she rules.
  assert.ok(seats.every(id=>N.alive(a,id)&&(id!==ruler||(f===CROWN&&id==='isolde'))),f+' 的议会');
}
readable(a,'四十年后');

// After the coronation the crown's ministers join the player's council and the king rules the realm.
const crowned=createGame(),k=crowned.state;
k.won=true;crowned.nobility.sync();
assert.equal(N.rulerOf(k,CROWN),'player');assert.equal(N.titleOf(k,'player'),'鸦境之王');
assert.deepEqual(COUNCIL.map(seat=>N.councilHolder(k,seat.id)),['isolde','brand','clement','perrin','anselm']);
assert.ok(N.marshalBonus(k)>0);
assert.ok(k.logs.some(line=>line.text.includes('选侯')));
readable(k,'加冕之后');
console.log('诸侯、家族、议会、好感、联姻、子嗣、继承与存档恢复均通过。');
