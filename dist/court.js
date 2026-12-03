import { enlistTroops } from './troop-tree.js';
import { SITES } from './simulation.js';
import { recruitmentReason } from './army.js';
import { changeFavor, makeAlliance } from './diplomacy.js';

const candidates = [
  { house:'灰杉家族', name:'阿黛拉·灰杉', title:'北境领主之女', dowry:16 },
  { house:'潮汐商盟', name:'伊莎贝尔·潮汐', title:'港务总督之女', dowry:32 }
];
const siteName=id=>SITES.find(site=>site.id===id)?.name||'';
const allies=(state,house)=>house===state.player.faction||!!state.relations[house];

export function createCourt(game){
  const s=game.state;
  const previous=s.court;
  s.court={
    spouse:candidates.some(c=>c.name===previous?.spouse)?previous.spouse:null,
    lastCouncil:Number.isSafeInteger(previous?.lastCouncil)?previous.lastCouncil:-1
  };
  const court=s.court;
  const season=()=>Math.floor((s.day-1)/7);
  const atCourt=()=>s.player.at && allies(s,s.sites[s.player.at].faction);
  function vassals(){
    return SITES.filter(site=>allies(s,s.sites[site.id].faction));
  }
  function levy(){
    return Object.entries(s.sites).filter(([,market])=>market.faction===s.player.faction)
      .map(([id,market])=>[id,Math.max(0,Math.min(2,market.garrison-6))]).filter(([,n])=>n>0);
  }
  function decision(id){
    const homeReason=atCourt()?'':'请先抵达本家或盟友的领地';
    const councilReason=homeReason||(season()===court.lastCouncil?'本季已经颁布政令':'');
    if(id==='levy'){
      const quotas=levy(),count=quotas.reduce((n,[,v])=>n+v,0);
      return {id,title:'征召领地守军',detail:'从本家驻地调集 '+count+' 名士兵，支付 24 银币',reason:recruitmentReason(s)||councilReason||(s.player.silver<24?'需要 24 银币':count===0?'本家驻军兵力不足':''),
        apply(){s.player.silver-=24;enlistTroops(s,'levy',count);for(const [key,n] of quotas)s.sites[key].garrison-=n;court.lastCouncil=season();return '诸领应召发兵，'+count+' 名守军在'+siteName(s.player.at)+'加入队伍。';}};
    }
    if(id==='relief'){
      const farms=vassals().filter(site=>site.product==='谷物');
      return {id,title:'拨粮赈济佃户',detail:'从军粮调拨 12 粮草，分给盟友的村庄与庄园，威望 +5',reason:councilReason||(s.player.food<12?'需要 12 粮草':!farms.length?'暂无盟友农庄':''),
        apply(){s.player.food-=12;s.player.renown+=5;farms.forEach((site,i)=>s.sites[site.id].stock+=Math.floor(12/farms.length)+(i<12%farms.length?1:0));for(const house of new Set(farms.map(f=>s.sites[f.id].faction)))changeFavor(s,house,5);court.lastCouncil=season();return '赈粮已送达'+farms.map(f=>f.name).join('、')+'，家族威望增加 5。';}};
    }
    const c=candidates.find((_,i)=>id==='marry'+i);
    if(!c)return null;
    return {id,title:'与'+c.name+'联姻',detail:c.title+' · 聘礼 60 银币，随嫁 '+c.dowry+' 银币',reason:homeReason||(court.spouse?'家族已有婚约':s.player.renown<15?'需要 15 威望':s.player.silver<60?'需要 60 银币':''),
      apply(){s.player.silver+=c.dowry-60;s.player.renown+=4;makeAlliance(s,c.house);court.spouse=c.name;return c.name+'与你缔结婚约。你可以在姻亲领地安置流民。';}};
  }
  function act(id){
    const d=decision(id);
    if(!d||d.reason)return {ok:false,message:d?.reason||'未知的议事请求。'};
    const message=d.apply();
    s.logs.unshift({id:s.nextLog++,day:s.day,kind:'council',text:message});
    if(s.logs.length>60)s.logs.pop();
    return {ok:true,message};
  }
  return {act,decisions(){return ['levy','relief',...(court.spouse?[]:['marry0','marry1'])].map(id=>{const {apply,...view}=decision(id);return view;});}};
}
