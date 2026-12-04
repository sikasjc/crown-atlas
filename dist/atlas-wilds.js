// The map layer for landmarks and outposts: a model and a small label for each, kept in step with the campaign.
import {LANDMARKS} from './landmarks.js';
import {OUTPOST_SLOTS,OUTPOST_KINDS} from './outposts.js';
import {createWildModel} from './wild-art.js';
import {updateSettlementModel,shadow} from './models.js';
import {heightAt} from './terrain.js';
import {factionThemes,independentTheme} from './faction-themes.js';
import {icon} from './art.js';

const SIGHT=24;
export function createWilds(T,scene,layer,onPick){
  const roots=[],marks=new Map(),posts=new Map();
  function label(className,target){
    const tag=document.createElement('button');tag.className='wild-label '+className;tag.hidden=true;
    tag.innerHTML='<i></i><span></span>';tag.onclick=()=>onPick(target,tag);layer.append(tag);
    return tag;
  }
  for(const [id,mark] of Object.entries(LANDMARKS)){
    const root=new T.Group(),model=createWildModel(T,mark.kind);
    root.position.set(mark.x,heightAt(mark.x,mark.z),mark.z);root.rotation.y=(mark.x*.37+mark.z*.11)%Math.PI;
    root.userData.partyId='landmark-'+id;root.add(model);shadow(T,root,1.5,1.1,0);
    scene.add(root);roots.push(root);
    marks.set(id,{root,tag:label('landmark','landmark-'+id),state:''});
  }
  for(const [id,slot] of Object.entries(OUTPOST_SLOTS)){
    const root=new T.Group();
    root.position.set(slot.x,heightAt(slot.x,slot.z),slot.z);root.userData.partyId='outpost-'+id;
    scene.add(root);roots.push(root);
    posts.set(id,{root,tag:label('outpost','outpost-'+id),state:'',town:null});
  }
  function clear(root){
    for(const child of [...root.children]){root.remove(child);child.traverse(part=>{part.geometry?.dispose();part.material?.dispose?.();});}
  }
  function update(state,project){
    const p=state.player,aboard=state.sea.aboard;
    // Lessons keep the map to what they teach.
    const lesson=!!state.tutorial;
    for(const root of roots)root.visible=!lesson;
    if(lesson){for(const e of [...marks.values(),...posts.values()])e.tag.hidden=true;return;}
    for(const [id,entry] of marks){
      const mark=LANDMARKS[id],found=state.landmarks?.[id],seen=!aboard&&Math.hypot(mark.x-p.x,mark.z-p.z)<=SIGHT;
      const key=found?(found.done?'done':'found'):seen?'veiled':'';
      entry.tag.hidden=!key;
      if(key!==entry.state){
        entry.state=key;entry.tag.dataset.state=key;
        entry.tag.querySelector('i').innerHTML=icon(found?'pin':'help',10);
        entry.tag.querySelector('span').textContent=found?mark.name:mark.veil;
        entry.tag.ariaLabel='查看'+(found?mark.name:mark.veil);
      }
      if(key)project(entry.tag,mark.x,entry.root.position.y+3.3,mark.z,-2);
    }
    for(const [id,entry] of posts){
      const slot=OUTPOST_SLOTS[id],o=state.outposts?.[id],kind=OUTPOST_KINDS[slot.kind];
      const theme=o&&(factionThemes[o.faction]||independentTheme);
      const key=o?(o.built?'built':'works')+o.faction+(theme?.primary||''):'free';
      if(key!==entry.state){
        entry.state=key;
        if(o?.built){
          if(!entry.town){clear(entry.root);entry.town=new T.Group();entry.town.scale.setScalar(.6);entry.root.add(entry.town);}
          updateSettlementModel(T,entry.town,{id:'outpost-'+id,name:slot.name,type:kind.model,x:slot.x,z:slot.z},{faction:o.faction,level:1});
        }else{
          clear(entry.root);entry.town=null;
          entry.root.add(createWildModel(T,o?'works':'stakes'));
        }
        const tag=entry.tag;tag.dataset.state=o?(o.built?'built':'works'):'free';
        tag.querySelector('i').innerHTML=icon(o?(slot.kind==='village'?'village':'castle'):'flag',10);
        tag.querySelector('span').textContent=slot.name+(o?(o.built?' · '+kind.name:' · 营建中'):' · 宜筑'+kind.name);
        tag.ariaLabel='查看'+slot.name;
        tag.style.setProperty('--post',theme?theme.dark:'');tag.style.setProperty('--post-edge',theme?theme.metal:'');
      }
      entry.tag.hidden=false;entry.tag.classList.toggle('near',!aboard&&Math.hypot(slot.x-p.x,slot.z-p.z)<=14);
      project(entry.tag,slot.x,entry.root.position.y+(o?.built?3.6:2.4),slot.z,-2);
    }
  }
  return {roots,update};
}
