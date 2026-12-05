// Schemes: the lord may sway a noble, dig up a secret to hold over him, or have him killed. Nobles who hate the
// lord plot back. A secret, once held, is a hook: it can be spent to make its victim do what he otherwise would not.
import {R,roll,clamp,YEAR,SEASON,hasPerk} from './realm-state.js';
import {person,alive,adult,opinionOf,honor,councilHolder,skillOf,realmOf,courtList,inCourt,guests,passAway,protectedPerson,COURT_LIMIT,spouseId} from './nobility.js';
import {changeFavor,makeAlliance,standing} from './diplomacy.js';
import {wound,rulerDies,strain,traitStrain} from './dynasty.js';

export const SCHEMES={
  sway:{name:'拉拢',icon:'banner',text:'暗中示好，让对方对你的好感慢慢上升。成功后好感 +25。',risk:'败露：对方好感 −10。'},
  fabricate:{name:'罗织把柄',icon:'feather',text:'查探对方的隐秘，握住他的把柄。成功后获得把柄，可以逼他就范。',risk:'败露：对方好感 −20，威望 −3。'},
  murder:{name:'暗杀',icon:'swords',text:'买通刺客取对方性命。成功后对方身亡。',risk:'败露：对方好感 −60，其势力好感 −25，威望 −8。'}
};
const ok=(message,extra={})=>({ok:true,message,...extra});
const no=message=>({ok:false,message});
const name=(s,id)=>person(s,id)?.name||'此人';

export function schemePower(s){
  const spy=councilHolder(s,'spymaster');
  return skillOf(s,'player','int')+(spy?Math.floor(skillOf(s,spy,'int')/2):0)+(hasPerk(s,'eyes')?3:0);
}
export function schemeResist(s,id){
  const o=opinionOf(s,id).value;
  return skillOf(s,id,'int')+Math.max(0,Math.round(o/15))+(inCourt(s,id)?-2:0);
}
// Chance per completed scheme, before luck.
export function successChance(s,kind,id){
  const edge=schemePower(s)-schemeResist(s,id);
  if(kind==='sway')return 1;
  if(kind==='fabricate')return clamp(.6+edge*.03+(hasPerk(s,'forger')?.1:0),.15,.95);
  return clamp(.3+edge*.03+(hasPerk(s,'assassin')?.15:0),.05,.85);
}
const dailyProgress=(s,kind,id)=>{
  const base=kind==='sway'?6:kind==='fabricate'?4:3;
  return Math.max(1,Math.round(base+(schemePower(s)-schemeResist(s,id))*.4*(kind==='fabricate'&&hasPerk(s,'forger')?1.5:1)));
};
const discoverChance=(s,kind)=>({sway:.01,fabricate:.02,murder:.035}[kind])*(hasPerk(s,'shadows')?.6:1);

export function schemeBar(s,kind,id){
  if(s.tutorial)return '新手教程中不施阴谋';
  if(!SCHEMES[kind])return '没有这种阴谋';
  if(!person(s,id)||id==='player'||!alive(s,id))return '无法对此人施展阴谋';
  if(!adult(s,id))return '对方尚未成年';
  const r=R(s);
  if(r.scheme)return '你已经在对'+name(s,r.scheme.target)+'施展“'+SCHEMES[r.scheme.kind].name+'”';
  if(kind==='fabricate'&&r.hooks[id])return '你已握有对方的把柄';
  if(kind==='murder'){
    if(protectedPerson(s,id))return '此人身边护卫森严，无从下手';
    if(id===spouseId(s))return '不能对自己的配偶下手';
  }
  return '';
}
export function startScheme(s,kind,id,record=()=>{}){
  const bar=schemeBar(s,kind,id);if(bar)return no(bar+'。');
  const r=R(s);r.scheme={kind,target:id,progress:0,start:s.day};r.schemeSerial++;
  let note='';
  if(kind==='murder'){
    const {total,why}=traitStrain(s,{'慈悲':40,'公正':30,'虔诚':20,'坦诚':15});
    if(total)note=strain(s,total,'你违心地密谋取人性命（'+why.join('、')+'）');
  }
  if(kind==='fabricate'){const {total,why}=traitStrain(s,{'公正':15,'坦诚':20});if(total)note=strain(s,total,'罗织罪名有违本心（'+why.join('、')+'）');}
  const msg='你开始对'+name(s,id)+'施展“'+SCHEMES[kind].name+'”。'+(note?note+'。':'');
  record(s,msg,'council');
  return ok(msg);
}
export function abandonScheme(s){
  const r=R(s);if(!r.scheme)return no('当前没有进行中的阴谋。');
  const t=name(s,r.scheme.target);r.scheme=null;
  return ok('你收手了，不再图谋'+t+'。');
}
function finish(s,record){
  const r=R(s),{kind,target}=r.scheme,who=name(s,target),luck=roll('scheme',kind,target,r.schemeSerial);
  r.scheme=null;
  if(!alive(s,target)){record(s,'阴谋的对象已经不在人世，你的布置落了空。','council');return;}
  if(kind==='sway'){honor(s,target,25,'受你笼络');record(s,'你的拉拢起了作用，'+who+'对你的好感 +25。','council');return;}
  if(luck>successChance(s,kind,target)){
    record(s,kind==='murder'?'刺客失手了，好在没有留下线索。':'暗中查访一无所获，'+who+'的底细干干净净。','council');return;
  }
  if(kind==='fabricate'){
    const strong=luck<.25;
    r.hooks[target]={strong,until:s.day+YEAR*(strong?4:2),why:strong?'致命的隐秘':'不光彩的旧事'};
    record(s,'你握住了'+who+'的'+(strong?'重大':'')+'把柄。可以在王朝页“把柄”中使用它。','council');return;
  }
  const realm=realmOf(s,target);
  passAway(s,target,record);
  s.player.renown=Math.max(0,s.player.renown-(realm?2:0));
  record(s,who+'死于“意外”。无人知道是谁下的手。','council');
}
function exposed(s,record){
  const r=R(s),{kind,target}=r.scheme,who=name(s,target),realm=realmOf(s,target)||person(s,target)?.faction;
  r.scheme=null;
  if(kind==='sway'){honor(s,target,-10,'看穿你的殷勤');record(s,who+'看穿了你的刻意示好，好感 −10。','council');return;}
  if(kind==='fabricate'){honor(s,target,-20,'查他的底细');s.player.renown=Math.max(0,s.player.renown-3);record(s,'你派人查探'+who+'的事败露了。对方好感 −20，威望 −3。','council');return;}
  honor(s,target,-60,'企图谋杀');s.player.renown=Math.max(0,s.player.renown-8);
  if(realm)changeFavor(s,realm,-25);
  record(s,'刺杀'+who+'的阴谋败露！对方好感 −60'+(realm?'，'+realm+'好感 −25':'')+'，威望 −8。','council');
}

// —— Hooks ——
export function hookUses(s,id){
  const h=R(s).hooks[id];if(!h||!alive(s,id))return [];
  const realm=realmOf(s,id),uses=[];
  if(realm&&realm!==s.player.faction&&!s.relations?.[realm])uses.push({key:'ally',label:'逼其结盟',note:'凭把柄迫使'+realm+'与你缔结盟约'});
  if(!realm&&!inCourt(s,id))uses.push({key:'court',label:'逼其入廷',note:'迫使对方来你的宫廷效力',reason:guests(s).length>=COURT_LIMIT?'宫廷宾客已满':''});
  uses.push({key:'extort',label:'勒索钱财',note:'银币 +'+(realm?60:30)});
  uses.push({key:'favor',label:'讨个人情',note:'对方好感 +20（不消耗重大把柄）'});
  return uses.map(u=>({...u,strong:h.strong,reason:u.reason||(h.strong&&h.last&&s.day-h.last<YEAR?'重大把柄一年只能用一次':'')}));
}
export function useHook(s,id,key,record=()=>{}){
  const r=R(s),h=r.hooks[id],use=hookUses(s,id).find(u=>u.key===key);
  if(!h||!use)return no('无法这样使用把柄。');
  if(use.reason)return no(use.reason+'。');
  const who=name(s,id),realm=realmOf(s,id);let msg='';
  if(key==='ally'){makeAlliance(s,realm);msg='你把'+who+'的把柄摆在案上。'+realm+'只得与你结盟。';}
  if(key==='court'){s.nobility.court.push(id);msg=who+'不得不收拾行装，来你的宫廷听用。';}
  if(key==='extort'){const n=realm?60:30;s.player.silver+=n;msg=who+'咬着牙送来 '+n+' 银币。';}
  if(key==='favor'){honor(s,id,20,'欠你人情');msg=who+'还了你一个人情（好感 +20）。';}
  if(key!=='favor')honor(s,id,-15,'被你要挟');
  if(h.strong&&key!=='favor')h.last=s.day;else if(!h.strong)delete r.hooks[id];
  record(s,msg,'council');
  return ok(msg);
}

// —— Plots against the lord ——
function plotDay(s,record){
  const r=R(s);
  const spy=councilHolder(s,'spymaster'),watch=.04+(spy?skillOf(s,spy,'int')*.008:0)+(hasPerk(s,'eyes')?.05:0);
  for(const plot of [...r.plots]){
    if(!alive(s,plot.by)){r.plots=r.plots.filter(x=>x!==plot);continue;}
    plot.progress=Math.min(100,plot.progress+Math.max(1,2+Math.floor(skillOf(s,plot.by,'int')/4)));
    if(!plot.found&&roll('watch',plot.by,s.day)<watch){
      plot.found=true;r.hooks[plot.by]={strong:true,until:s.day+YEAR*3,why:'图谋不轨'};
      record(s,'密探查获：'+name(s,plot.by)+'正在密谋'+(plot.kind==='murder'?'刺杀你':'抓你的把柄')+'（进度 '+plot.progress+'%）。你握住了他的重大把柄，可以使用把柄，或在王朝页“阴谋”中揭穿他。','council');
    }
    if(plot.progress<100)continue;
    r.plots=r.plots.filter(x=>x!==plot);
    if(plot.kind==='fabricate'){
      r.held[plot.by]={strong:false,until:s.day+YEAR*2,why:'你的旧事'};
      const fine=Math.min(40,s.player.silver);s.player.silver-=fine;r.stress=clamp(r.stress+25,0,400);
      record(s,name(s,plot.by)+'抓住了你的把柄，向你勒索 '+fine+' 银币。压力 +25。','council');continue;
    }
    const guard=.45+(plot.found?.25:0)+(spy?.1:0);
    if(roll('blade',plot.by,s.day)<guard){record(s,'夜里有刺客潜入营帐，被卫兵当场格杀。幕后之人是'+name(s,plot.by)+'。','council');honor(s,plot.by,-20,'刺杀败露');continue;}
    if(roll('blade2',plot.by,s.day)<.5){record(s,'刺客的刀擦着你的肋下划过。'+wound(s,'grave'),'council');continue;}
    rulerDies(s,'遇刺',record);return;
  }
  if((s.day-1)%SEASON!==0||r.plots.length>=2)return;
  const foes=[...new Set([...courtList(s)])].concat(Object.keys(r.held));
  for(const id of (s.nobility?Object.keys(s.nobility.memory||{}):[]).concat(foes)){
    if(id==='player'||!alive(s,id)||!adult(s,id)||r.plots.some(p=>p.by===id))continue;
    const o=opinionOf(s,id).value;if(o>-30)continue;
    const chance=(o<=-60?.3:.15)*(hasPerk(s,'dread')?.5:1);
    if(roll('plot',id,s.day)>chance)continue;
    const plot={kind:o<=-50&&!person(s,id).traits.includes('慈悲')?'murder':'fabricate',by:id,progress:0,found:hasPerk(s,'omniscient'),start:s.day};
    r.plots.push(plot);
    if(plot.found){r.hooks[id]={strong:true,until:s.day+YEAR*3,why:'图谋不轨'};record(s,'你的耳目早已察觉：'+name(s,id)+'开始图谋'+(plot.kind==='murder'?'你的性命':'你的把柄')+'。','council');}
    break;
  }
}
export function exposePlot(s,by,record=()=>{}){
  const r=R(s),plot=r.plots.find(p=>p.by===by&&p.found);
  if(!plot)return no('没有可以揭穿的密谋。');
  r.plots=r.plots.filter(p=>p!==plot);
  const realm=realmOf(s,by)||person(s,by)?.faction;
  if(inCourt(s,by))s.nobility.court=s.nobility.court.filter(k=>k!==by);
  s.player.renown+=3;if(realm&&realm!==s.player.faction)changeFavor(s,realm,-5);
  const msg='你当众揭穿了'+name(s,by)+'的密谋'+(inCourt(s,by)?'':'，把他逐出宫廷')+'。威望 +3。';
  record(s,msg,'council');
  return ok(msg);
}

export function schemesDay(s,record){
  if(s.tutorial)return;
  const r=R(s);
  for(const book of [r.hooks,r.held])for(const [id,h] of Object.entries(book))if(h.until<=s.day||!alive(s,id))delete book[id];
  if(r.scheme){
    const {kind,target}=r.scheme;
    if(!alive(s,target)){r.scheme=null;}
    else{
      r.scheme.progress=Math.min(100,r.scheme.progress+dailyProgress(s,kind,target));
      if(roll('expose',kind,target,s.day)<discoverChance(s,kind))exposed(s,record);
      else if(r.scheme.progress>=100)finish(s,record);
    }
  }
  if(!r.ended)plotDay(s,record);
}
export function schemeView(s){
  const r=R(s),sc=r.scheme;
  return {power:schemePower(s),
    active:sc?{...sc,name:SCHEMES[sc.kind].name,targetName:name(s,sc.target),chance:Math.round(successChance(s,sc.kind,sc.target)*100),daily:dailyProgress(s,sc.kind,sc.target)}:null,
    hooks:Object.entries(r.hooks).filter(([id])=>alive(s,id)).map(([id,h])=>({id,name:name(s,id),...h,uses:hookUses(s,id)})),
    held:Object.entries(r.held).filter(([id])=>alive(s,id)).map(([id,h])=>({id,name:name(s,id),...h})),
    plots:r.plots.filter(p=>p.found).map(p=>({...p,name:name(s,p.by)}))};
}
