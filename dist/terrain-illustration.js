import { extent, coastDepth, lakeDepth, riverX, riverWidth, ridgeAt, forestAt, roadPoint, canyonRim, plateauAt, plateaus, REEFS } from './terrain-geography.js';

export function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function makeCanvas(w,h) {
  const canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  return canvas;
}

const scale = 8;
const width = extent.east-extent.west, depth = extent.south-extent.north;
const clamp = t => Math.max(0, Math.min(1,t));

function noiseGrid(random) {
  const values = Float32Array.from({length:128*128},random);
  return (x,z) => {
    const ix=Math.floor(x), iz=Math.floor(z);
    let a=x-ix, b=z-iz;
    a=a*a*(3-2*a); b=b*b*(3-2*b);
    const first=((iz&127)*128), second=(((iz+1)&127)*128);
    const left=ix&127, right=(ix+1)&127;
    return (1-b)*((1-a)*values[first+left]+a*values[first+right]) + b*((1-a)*values[second+left]+a*values[second+right]);
  };
}

function landscapeWash(ctx, rand) {
  // Low-frequency pigment is rasterized separately so coastline details and pen strokes stay sharp.
  const step=3, raster=makeCanvas(width*step,depth*step), rc=raster.getContext('2d');
  const img=rc.createImageData(raster.width,raster.height), noise=noiseGrid(rand);
  for(let j=0;j<raster.height;j++) {
    const z=extent.north+j/step;
    for(let i=0;i<raster.width;i++) {
      const x=extent.west+i/step, shore=coastDepth(x,z), lake=lakeDepth(x,z), coast=Math.min(shore,lake);
      const n1=noise(x*.089,z*.089), n2=noise(x*.33+13,z*.33), n3=noise(x*1.5,z*1.5);
      const n=n1*.52+n2*.32+n3*.16, pigment=(n-.52)*38 + (rand()-.5)*5;
      let r,g,b;
      if(coast<0) {
        const deep=clamp(-coast/13), shallow=Math.exp(coast/.91);
        r=144-37*deep+52*shallow+pigment*.8; g=178-13*deep+24*shallow+pigment*.63; b=168-10*deep+13*shallow+pigment*.48;
        // Three fine coastal soundings follow the shoreline.
        const d=-coast;
        for(const [distance,tone,line] of [[.26,.09,38],[.84,.08,24],[1.65,.077,17],[2.8,.069,10]]) {
          const value=clamp(1-Math.abs(d-distance)/(tone+.06)); r-=value*line; g-=value*line*.7; b-=value*line*.62;
        }
      } else {
        const woods=forestAt(x,z), ridge=ridgeAt(x,z), rim=canyonRim(x,z);
        const moisture=clamp((n1-.27)*1.52+woods*.82), edge=Math.exp(-coast/1.3);
        r=226 - moisture*64 - ridge*25 + edge*8 + pigment;
        g=213 - moisture*31 - ridge*23 + edge*3 + pigment*.83;
        b=161 - moisture*37 - ridge*17 + edge*14 + pigment*.66;
        const ink=clamp(1-coast/.4); r-=ink*51+rim*24; g-=ink*46+rim*25; b-=ink*37+rim*20;
        const mesa=plateauAt(x,z);
        if(mesa) {
          const western=x<0, lit=(plateauAt(x-.48,z-.67)?.elevation || 0)-mesa.elevation;
          const rock=clamp(Math.abs(lit)*1.9);
          const stripes=(.5+.5*Math.cos(mesa.elevation*9+n2*2.2))**6;
          const shade=lit*26-rock*stripes*19;
          r+=mesa.level*(western?-16:12)+shade;g+=mesa.level*(western?-3:-11)+shade*.84;b+=mesa.level*(western?9:-17)+shade*.65;
        }
      }
      const k=(j*raster.width+i)*4;
      img.data[k]=r; img.data[k+1]=g; img.data[k+2]=b; img.data[k+3]=255;
    }
  }
  rc.putImageData(img,0,0);
  ctx.drawImage(raster,extent.west,extent.north,width,depth);
}

function chartLines(ctx,rand) {
  // Trace the actual shoreline and nested hill contours rather than placing decorative rings.
  const noise=noiseGrid(rand),n=263,m=205,step=1.14;
  const xAt=i=>extent.west+i*step,zAt=j=>extent.north+j*step;
  const shores=new Float32Array(n*m),relief=new Float32Array(n*m);
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const x=xAt(i),z=zAt(j),idx=j*n+i;
    shores[idx]=Math.min(coastDepth(x,z),lakeDepth(x,z));
    relief[idx]=ridgeAt(x,z)*2.24+(plateauAt(x,z)?.elevation || 0)*.47+noise(x*.045,z*.045)*.81+noise(x*.12,z*.12)*.18;
  }
  function contour(field,level,color,pen,onLand) {
    ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=pen;
    for(let j=0;j<m-1;j++)for(let i=0;i<n-1;i++){
      const idx=j*n+i;
      if(onLand && shores[idx]<2)continue;
      const values=[field[idx],field[idx+1],field[idx+n+1],field[idx+n]];
      if(values.every(v=>v>=level)||values.every(v=>v<=level))continue;
      const corners=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]],hits=[];
      for(let k=0;k<4;k++){
        const next=(k+1)%4,a=values[k],b=values[next];
        if((a<level)===(b<level))continue;
        const t=(level-a)/(b-a),u=corners[k],v=corners[next];
        hits.push([xAt(u[0]+(v[0]-u[0])*t),zAt(u[1]+(v[1]-u[1])*t)]);
      }
      for(let k=0;k+1<hits.length;k+=2){ctx.moveTo(...hits[k]);ctx.lineTo(...hits[k+1]);}
    }
    ctx.stroke();
  }
  for(const [level,pen,tone] of [[-.12,.12,.66],[-.94,.10,.50],[-1.94,.076,.34],[-3.25,.057,.23]]){
    contour(shores,level,'rgba(66,101,90,'+tone+')',pen,false);
  }
  for(const level of [.54,.62,.73,.81,1.04,1.27,1.55,1.84,2.15])contour(relief,level,'rgba(112,104,67,.28)',.069,true);
}

function seaSwell(ctx,rand) {
  ctx.lineJoin='round';ctx.lineCap='round';
  for(let i=0;i<1150;i++){
    const x=extent.west+rand()*width,z=extent.north+rand()*depth;
    if(coastDepth(x,z)>-2.4 || rand()>.63)continue;
    const count=2+Math.floor(rand()*3),w=.48+rand()*.63;
    for(let k=0;k<count;k++){
      const u=x+k*w*1.48,v=z+Math.sin(k*.8)*.11;
      ctx.beginPath();ctx.moveTo(u-w*.56,v+.13);ctx.quadraticCurveTo(u-w*.12,v+.21,u+w*.04,v-.20);
      ctx.quadraticCurveTo(u+w*.18,v+.08,u+w*.75,v+.12);ctx.strokeStyle='rgba(65,108,103,.50)';ctx.lineWidth=.086;ctx.stroke();
      if(k%2===0){
        ctx.beginPath();ctx.moveTo(u-w*.47,v+.26);ctx.quadraticCurveTo(u+w*.13,v+.07,u+w*.59,v+.25);
        ctx.strokeStyle='rgba(233,227,185,.72)';ctx.lineWidth=.070;ctx.stroke();
      }
    }
  }
}

function stipple(ctx,rand) {
  ctx.lineCap='round';
  for(let i=0;i<31000;i++) {
    const x=extent.west+rand()*width,z=extent.north+rand()*depth,s=rand();
    const inWater = Math.min(coastDepth(x,z),lakeDepth(x,z))<-.6;
    if(inWater) {
      if(s>.31) continue;
      ctx.strokeStyle=s>.14?'rgba(243,237,200,.54)':'rgba(61,101,98,.24)';
      ctx.lineWidth=.035+rand()*.056;
      const l=.22+rand()*.85;
      ctx.beginPath();ctx.moveTo(x-l,z);ctx.quadraticCurveTo(x,z-.18*rand(),x+l,z);ctx.stroke();
      if(s<.064) {ctx.beginPath();ctx.moveTo(x-.15,z+.24);ctx.lineTo(x+l*.8,z+.24);ctx.stroke();}
    } else {
      ctx.fillStyle=s>.5?'rgba(250,233,196,.32)':'rgba(113,111,66,.14)';
      ctx.beginPath();ctx.ellipse(x,z,.08+rand()*.44,.045+rand()*.16,rand()*.45,0,Math.PI*2);ctx.fill();
      if(s>.955) {
        ctx.strokeStyle='rgba(96,111,65,.38)';ctx.lineWidth=.067;ctx.beginPath();
        ctx.moveTo(x-.22,z-.23);ctx.lineTo(x,z);ctx.lineTo(x+.12,z-.37);
        ctx.moveTo(x+.19,z);ctx.lineTo(x+.42,z-.21);ctx.stroke();
      }
    }
  }
}

function river(ctx,rand) {
  const points=[];
  for(let z=-58;z<90;z+=.32) {
    const x=riverX(z);
    if(coastDepth(x,z)<-.35) break;
    points.push({x,z,w:riverWidth(z)/2});
  }
  function ribbon(mult, fill) {
    ctx.beginPath();
    points.forEach(({x,z,w},i)=>i?ctx.lineTo(x-w*mult,z):ctx.moveTo(x-w*mult,z));
    for(let i=points.length-1;i>=0;i--)ctx.lineTo(points[i].x+points[i].w*mult,points[i].z);
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  }
  ribbon(1.95,'rgba(137,143,91,.26)');ribbon(1.28,'#8a9279');ribbon(1.12,'#d4d5a9');
  ribbon(.94,'#82a9a0');
  ctx.lineWidth=.075;ctx.strokeStyle='rgba(237,231,186,.85)';
  for(let i=0;i<points.length-9;i+=6+Math.floor(rand()*7)) {
    const p=points[i],q=points[i+3],r=points[i+6],d=p.w*(rand()-.5);
    ctx.beginPath();ctx.moveTo(p.x+d,p.z);ctx.quadraticCurveTo(q.x+d,q.z,r.x+d,r.z);ctx.stroke();
  }
  // The lake spills into the eastern bay.
  ctx.lineCap='round';ctx.beginPath();ctx.moveTo(55,6);ctx.bezierCurveTo(59,8,57,10,61,12);
  ctx.bezierCurveTo(66,15,64,16,67,17);ctx.strokeStyle='#97a78c';ctx.lineWidth=.77;ctx.stroke();
  ctx.strokeStyle='#9bbab0';ctx.lineWidth=.45;ctx.stroke();
}

function fields(ctx,sites,rand) {
  const palettes=[['#b9a46c','#c9aa60','#998e51','#afa06a'],['#a7a770','#91995e','#b1ae7e','#c2ab62'],['#c2a16e','#c0b67b','#ac965b','#c7af69']];
  for(const s of sites) {
    const farms=s.type==='manor'?5:s.type==='village'?4:2;
    for(let i=0;i<farms;i++) {
      const bearing=(i/farms)*Math.PI*2+.3+rand()*.67,distance=6.7+rand()*3.7;
      const x=s.x+Math.cos(bearing)*distance,z=s.z+Math.sin(bearing)*distance;
      const angle=rand()*.9-.45+(i%2)*.48,rows=2+Math.floor(rand()*3),cols=2+Math.floor(rand()*2);
      const w=1.42+rand()*1.10,h=.92+rand()*.47, palette=palettes[(i+Math.floor(rand()*3))%3];
      for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
        const u=(col-cols*.5)*(w+.19),v=(row-rows*.5)*(h+.15);
        const posX=x+u*Math.cos(angle)-v*Math.sin(angle),posZ=z+u*Math.sin(angle)+v*Math.cos(angle);
        if(coastDepth(posX,posZ)<1.3 || lakeDepth(posX,posZ)<1.0 || Math.abs(posX-riverX(posZ))<1.7)continue;
        if([[-1,-1],[-1,1],[1,-1],[1,1]].some(([a,b])=>plateauAt(posX+a*w*.65,posZ+b*h*.65)?.level>.025))continue;
        ctx.save();ctx.translate(posX,posZ);ctx.rotate(angle);ctx.globalAlpha=.79;
        ctx.fillStyle=palette[Math.floor(rand()*palette.length)];
        ctx.beginPath();ctx.moveTo(-w*.48,-h*.50);ctx.lineTo(w*.51,-h*.45);ctx.lineTo(w*.47,h*.47);ctx.lineTo(-w*.52,h*.53);ctx.closePath();ctx.fill();
        ctx.strokeStyle='rgba(100,96,54,.65)';ctx.lineWidth=.066;ctx.stroke();ctx.clip();
        ctx.strokeStyle=row%2?'rgba(236,215,150,.85)':'rgba(118,108,62,.72)';ctx.lineWidth=.064;
        for(let furrow=-w;furrow<w;furrow+=.26){
          ctx.beginPath();ctx.moveTo(furrow,-h);ctx.lineTo(furrow+.39,h);ctx.stroke();
        }
        ctx.restore();
      }
    }
  }
}

function paintWetlands(ctx,rand) {
  ctx.lineCap='round';
  for(const [cx,cz,rx,rz] of [[-26,49,9,8],[54,12,6,5]]) {
    for(let i=0;i<150;i++) {
      const a=rand()*2*Math.PI, d=Math.sqrt(rand()), x=cx+Math.cos(a)*rx*d,z=cz+Math.sin(a)*rz*d;
      if(coastDepth(x,z)<.5 || lakeDepth(x,z)<.2)continue;
      ctx.fillStyle='rgba(117,146,121,.23)';ctx.beginPath();ctx.ellipse(x,z,.2+rand()*.73,.08+rand()*.28,-.12,0,Math.PI*2);ctx.fill();
      if(rand()<.51)continue;
      ctx.strokeStyle='rgba(94,106,68,.62)';ctx.lineWidth=.084;ctx.beginPath();
      for(let j=-1;j<=1;j++){ctx.moveTo(x,z);ctx.quadraticCurveTo(x+j*.15,z-.34,x+j*.29,z-.45-rand()*.4);}
      ctx.stroke();
    }
  }
  // Parallel strata and a broken cliff lip distinguish the northern gorge from the floodplain.
  for(const sign of [-1,1])for(let z=-50;z<-27;z+=.41+rand()*.45){
    const x=riverX(z)+sign*(1.45+rand()*.32);
    ctx.strokeStyle='rgba(111,100,74,.52)';ctx.lineWidth=.09;ctx.beginPath();
    ctx.moveTo(x,z);ctx.lineTo(x+sign*(.35+rand()*.49),z-.3);ctx.lineTo(x+sign*(.99+rand()*.24),z-.34);ctx.stroke();
  }
}

export function routesFor(sites,roads) {
  const indexed=new Map(sites.map(s=>[s.id,s]));
  return roads.map(([start,end])=>{
    const a=indexed.get(start),b=indexed.get(end);
    if(!a || !b) return [];
    return Array.from({length:96},(_,i)=>roadPoint(a,b,i/95));
  }).filter(p=>p.length);
}

function paintRoutes(ctx,routes) {
  ctx.lineCap='round';ctx.lineJoin='round';const bridges=[];
  for(const route of routes) {
    ctx.beginPath();route.forEach(({x,z},i)=>i?ctx.lineTo(x,z):ctx.moveTo(x,z));
    for(const [w,c] of [[.86,'rgba(126,99,62,.56)'],[.62,'#e5ca94'],[.29,'#c0a077']]) {
      ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke();
    }
    const side=p=>p.x-riverX(p.z);
    for(let i=1;i<route.length;i++) {
      const p=route[i],q=route[i-1];
      if(p.z<=-58||side(p)*side(q)>=0) continue;
      const t=side(q)/(side(q)-side(p)),x=q.x+(p.x-q.x)*t,z=q.z+(p.z-q.z)*t;
      const angle=Math.atan2(p.z-q.z,p.x-q.x), len=(riverWidth(z)+1.1)/Math.max(.46,Math.abs(Math.cos(angle)));
      bridges.push({x,z,angle,len});
    }
  }
  for(const b of bridges) {
    ctx.save();ctx.translate(b.x,b.z);ctx.rotate(b.angle);
    ctx.fillStyle='#877959';ctx.fillRect(-b.len/2,-.38,b.len,.76);
    ctx.fillStyle='#d1bc89';ctx.fillRect(-b.len/2,-.22,b.len,.44);
    ctx.strokeStyle='#98855f';ctx.lineWidth=.055;
    for(let i=-b.len*.47;i<b.len*.48;i+=.22){ctx.beginPath();ctx.moveTo(i,-.23);ctx.lineTo(i,.23);ctx.stroke();}
    ctx.restore();
  }
}

function highlandFarms(ctx) {
  // Terraces follow the shelf. Each band has its own planted bed and a stone retaining edge.
  for(const p of plateaus) {
    ctx.save();ctx.translate(p.x+p.rx*.16,p.z+p.rz*.23);ctx.rotate(p.turn-.26);
    ctx.lineJoin='round';ctx.lineCap='round';
    const width=p.rx*.35;
    for(let i=0;i<5;i++) {
      const y=i*.39-1.2,w=width-i*.25;
      ctx.beginPath();ctx.moveTo(-w,y);ctx.bezierCurveTo(-w*.28,y-.95,w*.19,y+.69,w,y-.02);
      ctx.quadraticCurveTo(w-.29,y+.36,w-.51,y+.46);
      ctx.bezierCurveTo(w*.19,y+1.04,-w*.28,y-.47,-w+.16,y+.44);ctx.closePath();
      ctx.fillStyle=['#c5bc77','#adae68','#b3b37a','#cbb889','#9ba267'][i];ctx.fill();
      ctx.lineWidth=.08;ctx.strokeStyle='#8b835d';ctx.stroke();
    }
    ctx.restore();
  }
}

function breakers(ctx,rand) {
  for(const bank of REEFS) {
    ctx.save();ctx.translate(bank.x,bank.z);ctx.lineCap='round';
    const island=bank.kind==='island';
    for(let band=0;band<3;band++) {
      const rx=bank.rx*(island?1:.69)+band*.39,rz=bank.rz*(island?1:.69)+band*.27;
      const start=rand()*.36;
      for(let a=start;a<Math.PI*2;a+=.71) {
        ctx.beginPath();ctx.ellipse(0,0,rx,rz,-.04,a,a+.34+rand()*.24);
        ctx.strokeStyle=band%2?'rgba(59,104,99,.65)':'rgba(245,237,197,.91)';
        ctx.lineWidth=band===2?.10:.16;ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function mapLettering(ctx,x,z,label,size,rotation,color) {
  ctx.save();ctx.translate(x,z);ctx.rotate(rotation);ctx.scale(1,1.25);
  ctx.font='italic '+size+'px "Songti SC","Noto Serif CJK SC",serif';ctx.textBaseline='middle';
  const chars=Array.from(label),spacing=size*.6, total=chars.reduce((n,c)=>n+ctx.measureText(c).width,0)+(chars.length-1)*spacing;
  let left=-total/2;ctx.fillStyle=color;
  for(const ch of chars){ctx.fillText(ch,left,0);left+=ctx.measureText(ch).width+spacing;}
  ctx.restore();
}

export function makeLandTexture(THREE,sites,routes) {
  const canvas=makeCanvas(width*scale,depth*scale),ctx=canvas.getContext('2d');
  ctx.scale(scale,scale);ctx.translate(-extent.west,-extent.north);
  const rand=seeded(803901);
  landscapeWash(ctx,rand);chartLines(ctx,rand);stipple(ctx,rand);seaSwell(ctx,rand);river(ctx,rand);paintWetlands(ctx,rand);fields(ctx,sites,rand);highlandFarms(ctx);breakers(ctx,rand);paintRoutes(ctx,routes);
  for(const p of plateaus)mapLettering(ctx,p.x-1,p.z-p.rz*.26,p.name,1.21,p.turn,'rgba(83,73,53,.82)');
  mapLettering(ctx,-66,45,'西 风 海',1.62,-.12,'rgba(65,98,93,.7)');
  mapLettering(ctx,79,6,'翡翠湾',1.4,.11,'rgba(65,98,93,.68)');
  mapLettering(ctx,-29,-22,'灰脊群山',1.27,-.22,'rgba(82,78,54,.72)');
  mapLettering(ctx,-14,20,'艾尔河',1.10,1.05,'rgba(70,99,83,.77)');
  mapLettering(ctx,19,49,'南境丘陵',1.21,.09,'rgba(90,84,62,.66)');
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
  return texture;
}
