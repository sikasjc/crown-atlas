// 势力范围 —— a political wash laid over the campaign map. Every stretch of land within reach of a
// settlement or outpost takes the colours of the house that holds it; borders are inked darker.
import {extent,coastDepth,lakeDepth} from './terrain-geography.js';
import {heightAt} from './terrain.js';
import {SITES} from './simulation.js';
import {OUTPOST_SLOTS} from './outposts.js';
import {factionThemes,independentTheme} from './faction-themes.js';
import {DUCHIES,DUCHY_OF} from './titles.js';

const STEP=.5,W=Math.round((extent.east-extent.west)/STEP),Hh=Math.round((extent.south-extent.north)/STEP);
const REACH={capital:46,fort:38,port:36,pass:34,abbey:34,manor:34,village:34,outpost:17};
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
// Land cells never change, so the mask is worked out once.
let land=null;
function landMask(){
  if(land)return land;
  land=new Uint8Array(W*Hh);
  for(let j=0;j<Hh;j++)for(let i=0;i<W;i++){
    const x=extent.west+(i+.5)*STEP,z=extent.north+(j+.5)*STEP;
    land[j*W+i]=coastDepth(x,z)>.4&&lakeDepth(x,z)>.3?1:0;
  }
  return land;
}
export function realmAnchors(state){
  const anchors=SITES.map(site=>({x:site.x,z:site.z,faction:state.sites[site.id].faction,reach:REACH[site.type]||34}));
  for(const [id,o] of Object.entries(state.outposts||{}))if(o.built&&OUTPOST_SLOTS[id])anchors.push({x:OUTPOST_SLOTS[id].x,z:OUTPOST_SLOTS[id].z,faction:o.faction,reach:REACH.outpost});
  return anchors;
}
// Which house's writ runs at a point of the map, or null in the unclaimed wilds and on the water.
export function realmAt(state,x,z,anchors=realmAnchors(state)){
  if(coastDepth(x,z)<=.4||lakeDepth(x,z)<=.3)return null;
  let best=1,owner=null;
  for(const a of anchors){const d=Math.hypot(a.x-x,a.z-z)/a.reach;if(d<best){best=d;owner=a.faction;}}
  return owner;
}

export function createRealmOverlay(T,scene){
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=Hh;
  const ctx=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearFilter;texture.generateMipmaps=false;
  const geometry=new T.PlaneGeometry(extent.east-extent.west,extent.south-extent.north,150,Math.round((extent.south-extent.north)/2));
  geometry.rotateX(-Math.PI/2);
  geometry.translate((extent.east+extent.west)/2,0,(extent.south+extent.north)/2);
  const at=geometry.attributes.position;
  for(let i=0;i<at.count;i++)at.setY(i,Math.max(0,heightAt(at.getX(i),at.getZ(i)))+.42);
  at.needsUpdate=true;
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));
  mesh.renderOrder=2;mesh.visible=false;
  scene.add(mesh);
  let key='',mode='realm';
  // In the de jure view the land is washed by duchy, and the borders between kingdoms are inked heavier.
  const shade=(c,k)=>c.map(v=>Math.round(v*k));
  function paint(state){
    const dejure=mode==='dejure';
    const anchors=dejure?SITES.filter(site=>DUCHY_OF[site.id]).map(site=>({x:site.x,z:site.z,faction:DUCHY_OF[site.id],reach:(REACH[site.type]||34)+6})):realmAnchors(state);
    const factions=[...new Set(anchors.map(a=>a.faction))],mask=landMask(),crown=factions.map(f=>dejure?DUCHIES[f].kingdom:f);
    const owner=new Int8Array(W*Hh).fill(-1);
    for(let j=0;j<Hh;j++)for(let i=0;i<W;i++){
      if(!mask[j*W+i])continue;
      const x=extent.west+(i+.5)*STEP,z=extent.north+(j+.5)*STEP;
      let best=1,pick=-1;
      for(let k=0;k<anchors.length;k++){const a=anchors[k],d=Math.hypot(a.x-x,a.z-z)/a.reach;if(d<best){best=d;pick=k;}}
      if(pick>=0)owner[j*W+i]=factions.indexOf(anchors[pick].faction);
    }
    const image=ctx.createImageData(W,Hh),px=image.data;
    const fill=factions.map(f=>dejure?rgb(DUCHIES[f].color):rgb((factionThemes[f]||independentTheme).primary)),ink=factions.map((f,i)=>dejure?shade(fill[i],.55):rgb((factionThemes[f]||independentTheme).dark));
    for(let j=0;j<Hh;j++)for(let i=0;i<W;i++){
      const o=owner[j*W+i];if(o<0)continue;
      // How close this cell lies to another realm, the wilds or the shore.
      let edge=9;
      for(let r=1;r<=4&&edge===9;r++)for(const [dx,dz] of [[r,0],[-r,0],[0,r],[0,-r],[r,r],[-r,-r],[r,-r],[-r,r]]){
        const u=i+dx,v=j+dz;
        if(u<0||v<0||u>=W||v>=Hh||owner[v*W+u]!==o){edge=r;if(dejure&&r>1&&u>=0&&v>=0&&u<W&&v<Hh&&owner[v*W+u]>=0&&crown[owner[v*W+u]]===crown[o])edge=5;break;}
      }
      const p=(j*W+i)*4,border=edge<=2,c=border?ink[o]:fill[o];
      px[p]=c[0];px[p+1]=c[1];px[p+2]=c[2];
      px[p+3]=border?225:edge<=4?150:(i+j)%6<1?128:104;
    }
    ctx.putImageData(image,0,0);
    texture.needsUpdate=true;
  }
  return {
    get visible(){return mesh.visible;},
    show(on,next){mesh.visible=!!on;if(next)mode=next;if(!on)return;key='';},
    update(state){
      if(!mesh.visible)return;
      const now=mode+'|'+SITES.map(site=>state.sites[site.id].faction).join()+'|'+Object.entries(state.outposts||{}).map(([id,o])=>id+o.faction+o.built).join()+'|'+
        Object.values(factionThemes).map(t=>t.primary).join();
      if(now===key)return;
      key=now;paint(state);
    }
  };
}
