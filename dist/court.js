import { enlistTroops } from './troop-tree.js';
import { SITES } from './simulation.js';
import { recruitmentReason } from './army.js';
import { musterBar } from './renown.js';
import { changeFavor } from './diplomacy.js';
import { CANDIDATES, CHARACTERS } from './nobles.js';
import { marriageOffer } from './nobility.js';

const siteName=id=>SITES.find(site=>site.id===id)?.name||'';
const allies=(state,house)=>house===state.player.faction||!!state.relations[house];

export function createCourt(game){
  const s=game.state;
  const previous=s.court;
  s.court={
    // A spouse may be one of the named brides or a match arranged through the dynasty page (state.realm.suitors).
    spouse:CANDIDATES.some(c=>CHARACTERS[c.id].name===previous?.spouse)||s.realm?.suitors?.some(m=>m.married==='player'&&m.name===previous?.spouse)?previous.spouse:null,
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
      return {id,title:'征召领地守军',detail:'从本家各处驻地共征调 '+count+' 名乡勇 · 耗 24 银币',reason:recruitmentReason(s)||councilReason||(s.player.silver<24?'尚缺 '+(24-s.player.silver)+' 银币（需 24 银币）':count===0?'本家驻军兵力不足，暂不可征调':musterBar(s,count)),
        apply(){s.player.silver-=24;enlistTroops(s,'levy',count);for(const [key,n] of quotas)s.sites[key].garrison-=n;court.lastCouncil=season();return '诸领应召发兵，'+count+' 名乡勇在'+siteName(s.player.at)+'编入麾下。';}};
    }
    if(id==='relief'){
      const farms=vassals().filter(site=>site.product==='谷物');
      return {id,title:'拨粮赈济佃户',detail:'调拨 12 粮草分予盟友农庄 · 威望 +5 · 对应势力好感 +5',reason:councilReason||(s.player.food<12?'尚缺 '+(12-s.player.food)+' 粮草（需 12 粮草）':!farms.length?'暂无本家或盟友农庄可赈济':''),
        apply(){s.player.food-=12;s.player.renown+=5;farms.forEach((site,i)=>s.sites[site.id].stock+=Math.floor(12/farms.length)+(i<12%farms.length?1:0));for(const house of new Set(farms.map(f=>s.sites[f.id].faction)))changeFavor(s,house,5);court.lastCouncil=season();return '赈粮已送达'+farms.map(f=>f.name).join('、')+'，威望 +5，相关势力好感 +5。';}};
    }
    // Marriage terms are shared with proposals made in person, so both routes agree on cost and consent.
    const match=/^marry(\d+)$/.exec(id),c=match&&CANDIDATES[Number(match[1])];
    if(!c)return null;
    const offer=marriageOffer(s,c.id,{reason:homeReason});
    return {id,person:c.id,title:offer.title,detail:offer.detail,reason:offer.reason,apply:offer.apply};
  }
  function act(id){
    const d=decision(id);
    if(!d||d.reason)return {ok:false,message:d?.reason||'未知的议事请求。'};
    const message=d.apply();
    s.logs.unshift({id:s.nextLog++,day:s.day,kind:'council',text:message});
    if(s.logs.length>60)s.logs.pop();
    return {ok:true,message};
  }
  return {act,decisions(){return ['levy','relief',...(court.spouse?[]:CANDIDATES.map((_,i)=>'marry'+i))].map(id=>{const {apply,...view}=decision(id);return view;});}};
}
