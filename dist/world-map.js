// 诸国舆图 —— the whole known world on one sheet: ground, water, roads, holdings, outposts, landmarks and the ships at sea.
// The ground is traced once from the same geography the atlas renders, so the sheet and the 3D map always agree.
import { extent, biomeAt, coastDepth, riverX } from './terrain-geography.js';
import { SITES, ROADS } from './simulation.js';
import { PORTS, REEFS, fleetFaction } from './maritime.js';
import { LANDMARKS } from './landmarks.js';
import { OUTPOST_SLOTS } from './outposts.js';
import { factionThemes, independentTheme } from './faction-themes.js';

const escape = value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const MAP_W=760;
const K=MAP_W/(extent.east-extent.west), MAP_H=Math.round((extent.south-extent.north)*K);
const X=x=>+((x-extent.west)*K).toFixed(1), Y=z=>+((z-extent.north)*K).toFixed(1);

// Ground colours, grouped so neighbouring biomes of one kind read as one region on the sheet.
export const GROUND=[
  ['shoal','近岸浅海','#7f9f97'],['sea','深海','#5f8079'],['lake','湖泊与河流','#7ea6a6'],
  ['grass','草原','#e3d6ae'],['hill','丘陵','#d6c697'],['forest','森林','#a9b685'],['marsh','沼泽','#b4b48c'],
  ['shore','湖畔','#cfd6a8'],['upland','高原','#cdb68a'],['highland','山地','#b9a07c'],['peak','山脉','#8f7b66'],
  ['snow','雪原','#f0ede2'],['salt','盐滩','#ece3c8']
];
const KIND={'草原':'grass','地峡':'grass','峡谷':'hill','丘陵':'hill','森林':'forest','沼泽':'marsh','湖畔':'shore','高原':'upland',
  '山地':'highland','山脉':'peak','雪原':'snow','盐滩':'salt','湖泊':'lake','河流':'lake'};
const colour=Object.fromEntries(GROUND.map(([k,,c])=>[k,c]));

let sheet;
function ground() {
  if (sheet) return sheet;
  const step=2, runs=Object.fromEntries(GROUND.map(([k])=>[k,[]])), peaks=[], trees=[];
  for (let z=extent.north;z<extent.south;z+=step) {
    let kind=null,from=0;
    const flush=x=>{if(kind)runs[kind].push('M'+X(from)+' '+Y(z)+'H'+X(x)+'V'+Y(z+step)+'H'+X(from)+'Z');};
    for (let x=extent.west;x<=extent.east;x+=step) {
      const cx=x+step/2,cz=z+step/2,b=biomeAt(cx,cz);
      const k=x>=extent.east?null:b==='海域'?(coastDepth(cx,cz)>-2.6?'shoal':'sea'):KIND[b]||'grass';
      if (k!==kind) {flush(x);kind=k;from=x;}
      // Sparse glyphs give the ranges and woods a hand-drawn texture without drowning the labels.
      if (b==='山脉' && (x/step+z/step)%4===0 && (z/step)%3===0) peaks.push([cx,cz]);
      if (b==='森林' && (x/step)%3===0 && (z/step)%3===1) trees.push([cx,cz]);
    }
  }
  const river=[];
  for (let z=-62;z<=96;z+=2) river.push(X(riverX(z))+','+Y(z));
  sheet={
    land:GROUND.filter(([k])=>runs[k].length).map(([k])=>'<path d="'+runs[k].join('')+'" fill="'+colour[k]+'" shape-rendering="crispEdges"/>').join(''),
    peaks:'<path d="'+peaks.map(([x,z])=>'M'+(X(x)-3.2)+' '+(Y(z)+2.2)+'l3.2-5 3.2 5').join('')+'" fill="none" stroke="#6c5a48" stroke-width=".9" stroke-linejoin="round"/>',
    trees:'<g fill="#7f9364">'+trees.map(([x,z])=>'<circle cx="'+X(x)+'" cy="'+Y(z)+'" r="1.5"/>').join('')+'</g>',
    river:'<polyline points="'+river.join(' ')+'" fill="none" stroke="#7ea6a6" stroke-width="1.6" stroke-linecap="round"/>'
  };
  return sheet;
}

const glyph={
  capital:'<path d="M-6 4V-3l2 1.6L0-5l4 2.6L6-3v7z"/>',
  fort:'<path d="M0-5.2 5.2 0 0 5.2-5.2 0z"/>',
  pass:'<path d="M-5 4 0-5l5 9z"/>',
  port:'<circle r="4.4"/><path d="M0-2.6V2.8M-2.4 1q2.4 2.6 4.8 0" fill="none" stroke-width="1.1"/>',
  abbey:'<path d="M-1.6-5.4h3.2v3.6h3.6v3.2h-3.6v4.2h-3.2V1.4h-3.6v-3.2h3.6z"/>',
  manor:'<rect x="-4" y="-4" width="8" height="8"/>',
  village:'<circle r="3.4"/>'
};
export const SITE_KINDS=[['capital','王都'],['fort','要塞'],['pass','关隘'],['port','港口'],['abbey','修院'],['manor','庄园'],['village','村镇']];
const realmLabels=[['鸦 境 诸 领',-8,-62],['苍 岭 王 国',-196,-22],['琥 珀 王 国',-46,184]];
const seaLabels=[['东 境 海',120,8],['西 风 海',-92,64],['琥 珀 海 峡',-20,106],['北 海',-70,-148],['南 海',-40,224]];

export function worldMap(game,{interactive=true}={}) {
  const s=game.state,{sea,player}=s,g=ground();
  const theme=f=>factionThemes[f]||independentTheme;
  const by=Object.fromEntries(SITES.map(site=>[site.id,site]));
  const roads='<g stroke="#8d6f4b" stroke-width="1.1" stroke-dasharray="3 2" fill="none" opacity=".75">'+ROADS.map(([a,b])=>
    '<line x1="'+X(by[a].x)+'" y1="'+Y(by[a].z)+'" x2="'+X(by[b].x)+'" y2="'+Y(by[b].z)+'"/>').join('')+'</g>';
  const lanes='<g stroke="#e9efd9" stroke-width=".9" stroke-dasharray="1 3" fill="none" opacity=".6">'+PORTS.map(port=>
    '<line x1="'+X(port.x)+'" y1="'+Y(port.z)+'" x2="'+X(port.berth.x)+'" y2="'+Y(port.berth.z)+'"/>').join('')+'</g>';
  const reefs=REEFS.map(r=>'<ellipse cx="'+X(r.x)+'" cy="'+Y(r.z)+'" rx="'+Math.max(1.6,r.rx*K).toFixed(1)+'" ry="'+Math.max(1.3,r.rz*K).toFixed(1)+'" fill="'+(r.kind==='island'?'#d3c49e':'none')+'" stroke="'+(r.kind==='island'?'#6d7c66':'#d6e0cc')+'" stroke-dasharray="'+(r.kind==='reef'?'1.5 1.5':'none')+'"><title>'+escape(r.name)+'</title></ellipse>').join('');
  const outposts=Object.entries(OUTPOST_SLOTS).map(([id,slot])=>{
    const o=s.outposts?.[id],built=o?.built;
    const label=slot.name+(built?' · '+(o.faction||'无主')+'的'+(slot.kind==='fort'?'堡垒':'新村'):' · 可开拓的空地');
    return '<g transform="translate('+X(slot.x)+' '+Y(slot.z)+')"><title>'+escape(label)+'</title>'+(built?
      '<rect x="-2.6" y="-2.6" width="5.2" height="5.2" transform="rotate(45)" fill="'+theme(o.faction).primary+'" stroke="#3a3326" stroke-width=".8"/>':
      '<circle r="2.4" fill="none" stroke="#6f6249" stroke-width=".9" stroke-dasharray="1.4 1.2"/>')+'</g>';
  }).join('');
  const marks=Object.entries(LANDMARKS).map(([id,mark])=>{
    const found=!!s.landmarks?.[id];
    return '<g transform="translate('+X(mark.x)+' '+Y(mark.z)+')"><title>'+escape(found?mark.name:mark.veil+'（未探明）')+'</title><path d="M0-3.6 1 -1 3.6-.9 1.5.7 2.3 3.4 0 1.8-2.3 3.4-1.5.7-3.6-.9-1-1z" fill="'+(found?'#b4873a':'#fff8e5')+'" stroke="#6e5530" stroke-width=".7"/></g>';
  }).join('');
  const sites=SITES.map(site=>{
    const m=s.sites[site.id],t=theme(m.faction),big=site.type==='capital'||site.type==='port';
    const label=site.name+' · '+(m.faction||'无主')+' · '+(SITE_KINDS.find(k=>k[0]===site.type)?.[1]||'村镇');
    return '<g class="map-site'+(big?' major':'')+'" transform="translate('+X(site.x)+' '+Y(site.z)+')"'+(interactive?' data-command="site:'+site.id+'" role="button" tabindex="0" aria-label="'+escape('查看'+site.name)+'"':'')+'><title>'+escape(label)+'</title>'+
      '<g fill="'+t.primary+'" stroke="'+t.metal+'" stroke-width="1.2">'+glyph[site.type]+'</g>'+
      '<text y="'+(big?-8:-6.5)+'" text-anchor="middle" class="map-label">'+escape(site.name)+'</text></g>';
  }).join('');
  const ships=sea.fleets.filter(f=>f.ships.some(ship=>ship.hp>0)).map(f=>'<path transform="translate('+X(f.x)+' '+Y(f.z)+') rotate('+(180-f.heading*180/Math.PI).toFixed(0)+')" d="m0-4.6 3.4 7.4-6.8 0z" fill="'+(factionThemes[fleetFaction(f)]?.primary||'#9d4c3a')+'" stroke="#263b38" stroke-width=".9"><title>'+escape(f.name)+'</title></path>').join('');
  const own='<g transform="translate('+X(player.x)+' '+Y(player.z)+')"><title>你的'+(sea.aboard?'船队':'队伍')+'</title><circle r="8" fill="none" stroke="#f8d778" stroke-width="2"/><circle r="8" fill="none" stroke="#3b2f1c" stroke-width=".7"/><circle r="2.8" fill="'+theme(player.faction).primary+'" stroke="#fff4d6" stroke-width=".8"/></g>';
  const words=seaLabels.map(([t,x,z])=>'<text x="'+X(x)+'" y="'+Y(z)+'" text-anchor="middle" class="map-sea">'+t+'</text>').join('')+
    realmLabels.map(([t,x,z])=>'<text x="'+X(x)+'" y="'+Y(z)+'" text-anchor="middle" class="map-realm">'+t+'</text>').join('');
  const rose='<g transform="translate('+(MAP_W-30)+' 34)" stroke="#f1e6c8" fill="none"><circle r="11" opacity=".5"/><path d="M0 12V-12m-3.5 7 3.5-7 3.5 7"/><text y="-15" text-anchor="middle" stroke="none" fill="#f6eedb" font-size="9">N</text></g>';
  return '<svg class="world-map" viewBox="0 0 '+MAP_W+' '+MAP_H+'" role="img" aria-label="诸国舆图：地形、道路、'+SITES.length+' 处领地、'+PORTS.length+' 座港口与海上船队">'+
    '<defs><filter id="mapSoft" x="0" y="0" width="1" height="1"><feGaussianBlur stdDeviation="1.1"/></filter></defs>'+
    '<rect width="'+MAP_W+'" height="'+MAP_H+'" fill="'+colour.sea+'"/><g filter="url(#mapSoft)">'+g.land+'</g>'+g.river+g.trees+g.peaks+words+lanes+roads+reefs+outposts+marks+sites+ships+own+rose+'</svg>';
}

export function mapLegend() {
  const swatches=GROUND.filter(([k])=>k!=='shoal').map(([,name,c])=>'<span><i style="background:'+c+'"></i>'+name+'</span>').join('');
  const kinds=SITE_KINDS.map(([k,name])=>'<span><svg viewBox="-7 -7 14 14" width="14" height="14"><g fill="#c9b17a" stroke="#5b4a2e" stroke-width="1.2">'+glyph[k]+'</g></svg>'+name+'</span>').join('');
  return '<div class="map-legend"><div>'+swatches+'</div><div>'+kinds+
    '<span><svg viewBox="-7 -7 14 14" width="14" height="14"><rect x="-2.6" y="-2.6" width="5.2" height="5.2" transform="rotate(45)" fill="#c9b17a" stroke="#5b4a2e"/></svg>据点</span>'+
    '<span><svg viewBox="-7 -7 14 14" width="14" height="14"><path d="M0-3.6 1 -1 3.6-.9 1.5.7 2.3 3.4 0 1.8-2.3 3.4-1.5.7-3.6-.9-1-1z" fill="#b4873a" stroke="#6e5530" stroke-width=".7"/></svg>名胜</span>'+
    '<span><svg viewBox="-7 -7 14 14" width="14" height="14"><path d="m0-4.6 3.4 7.4-6.8 0z" fill="#36766d" stroke="#263b38"/></svg>船队</span>'+
    '<span><svg viewBox="-7 -7 14 14" width="14" height="14"><line x1="-6" y1="0" x2="6" y2="0" stroke="#8d6f4b" stroke-width="1.4" stroke-dasharray="3 2"/></svg>驿道</span></div></div>';
}
