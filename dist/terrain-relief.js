import { coastDepth, lakeDepth, heightAt, ridges, woods, riverX, riverWidth, forestAt, plateauAt } from './terrain-geography.js';
import { seeded } from './terrain-illustration.js';
import { addOutcrops } from './terrain-outcrops.js';

const tau=Math.PI*2;
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const clamp=t=>Math.max(0,Math.min(1,t));
const lerp=(a,b,t)=>a+(b-a)*t;

function addMountains(THREE,group,sites,nearRoad,castShadow) {
  const rand=seeded(9911),placement=seeded(273819),verts=[],colors=[],lines=[],inks=[],peaks=[];
  const inkColor=new THREE.Color('#675f50'),fineColor=new THREE.Color('#918b75');
  const snowLight=new THREE.Color('#f5ecd1'),snowShade=new THREE.Color('#a5b1a5');
  const light=new THREE.Color('#d4c49b'),dark=new THREE.Color('#708071');
  const stone=new THREE.Color();
  function stroke(a,b,color) {
    // A small upward offset keeps the pen marks visible on their own rock faces.
    lines.push(a[0],a[1]+.023,a[2],b[0],b[1]+.023,b[2]);
    inks.push(color.r,color.g,color.b,color.r,color.g,color.b);
  }
  function face(a,b,c,color) {
    verts.push(...a,...b,...c);
    for(let i=0;i<3;i++) colors.push(color.r,color.g,color.b);
  }
  function peak(x,z,r,h,orientation) {
    // An uneven spine with two separate rock faces gives the range its broken skyline.
    const y=heightAt(x,z),angle=orientation+(rand()-.5)*1.1,c=Math.cos(angle),s=Math.sin(angle);
    const length=r*(1.28+rand()*.49),breadth=r*(.70+rand()*.35),spine=[];
    const summit=.35+rand()*.34, shoulder=summit>.5?.24:.78,phase=rand()*tau;
    const shelves=[[],[]],sections=8;
    castShadow(x+r*.23,z+r*.17,length*1.08,breadth*1.32,'rgba(76,80,61,.25)');
    const point=(u,v,height)=>[x+u*c-v*s,y+height,z+u*s+v*c];
    for(let k=0;k<=sections;k++) {
      const t=k/sections,tip=Math.sin(t*Math.PI);
      const profile=Math.max(1-Math.abs(t-summit)*2.8,.73-Math.abs(t-shoulder)*2.65,0);
      const elevation=h*(.025+tip*(.26+.75*profile+rand()*.18));
      const u=(t*2-1)*length,v=(Math.sin(t*5.1+phase)*.23+(rand()-.5)*.20)*breadth;
      const ridge=point(u,v,elevation);
      spine.push(ridge);
      for(let side=0;side<2;side++) {
        const sign=side?1:-1,w=(.13+tip*.9)*breadth*(.73+rand()*.44);
        const footU=u+(rand()-.5)*breadth*.44, shoulderU=u+(rand()-.5)*breadth*.37;
        const mid=.26+rand()*.15, snow=Math.min(.91,.56+rand()*.26);
        shelves[side].push([point(footU,v+sign*w,-.11),point(shoulderU,v+sign*w*(.44+rand()*.24),elevation*mid),
          point(u+(rand()-.5)*breadth*.20,v+sign*w*(.09+rand()*.26),elevation*snow),ridge]);
      }
    }
    for(let k=0;k<sections;k++) {
      stroke(spine[k],spine[k+1],inkColor);
      for(let side=0;side<2;side++){
        for(let level=0;level<3;level++){
          const a=shelves[side][k][level],b=shelves[side][k+1][level],d=shelves[side][k][level+1],e=shelves[side][k+1][level+1];
          const snow=(level===2||(z<-92&&level===1)) && (spine[k][1]+spine[k+1][1])*.5-y>(z>15?6.8:z<-92?2.6:4.5);
          const lee=clamp((side?.66:.16)+(spine[k][1]-spine[k+1][1])/h*.40+rand()*.32);
          stone.copy(snow?snowLight:light).lerp(snow?snowShade:dark,lee);
          if(level===0)stone.lerp(new THREE.Color('#a6a47e'),.17);
          face(a,b,d,stone);
          stone.multiplyScalar(.86+rand()*.20);face(b,e,d,stone);
          if(level===1||snow)stroke(d,e,snow?fineColor:inkColor);
          if(k%2===0)stroke(a,d,inkColor);
          for(let j=1;j<=(side?9:5);j++){
            const f=(j+rand()*.4)/(side?10:6), diagonal=mix(b,d,f);
            const bottom=mix(a,b,1-f), top=mix(d,e,1-f);
            // Each pen mark stays inside one triangle so fine lines remain on the rock.
            stroke(mix(bottom,diagonal,.13+rand()*.27),mix(bottom,diagonal,.64+rand()*.3),snow?fineColor:inkColor);
            stroke(mix(diagonal,top,.07+rand()*.27),mix(diagonal,top,.69+rand()*.24),fineColor);
          }
        }
      }
    }
  }
  for(const [cx,cz,angle,rx,rz,strength] of ridges){
    const c=Math.cos(angle),s=Math.sin(angle);
    const count=Math.round(rx*1.65);
    for(let i=0;i<count;i++){
      const u=placement()*2-1,v=(placement()*2-1)*Math.sqrt(1-u*u);
      const x=cx+rx*u*c-rz*v*s,z=cz+rx*u*s+rz*v*c;
      const heart=clamp(1-u*u-v*v), r=(2.4+3.7*heart)*(.67+placement()*.8)*strength;
      const h=r*(.95+.69*heart)*(.96+placement()*.48);
      if(coastDepth(x,z)<r*.47 || nearRoad(x,z,1.45+r*.44) || sites.some(site=>Math.hypot(x-site.x,z-site.z)<5.6+r*.71)) continue;
      if(peaks.some(p=>Math.hypot(x-p.x,z-p.z)<(r+p.r)*.34))continue;
      peaks.push({x,z,r});peak(x,z,r,h,angle);
    }
  }
  function geometry(position,vertexColors) {
    const geom=new THREE.BufferGeometry();
    geom.setAttribute('position',new THREE.Float32BufferAttribute(position,3));geom.setAttribute('color',new THREE.Float32BufferAttribute(vertexColors,3));
    return geom;
  }
  group.add(new THREE.Mesh(geometry(verts,colors),new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));
  group.add(new THREE.LineSegments(geometry(lines,inks),new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.67})));
  return peaks;
}

const cellW=90,cellH=116,cols=6,rows=4;
function foliageSheet(THREE,season) {
  const canvas=document.createElement('canvas');canvas.width=cellW*cols;canvas.height=cellH*rows;
  const ctx=canvas.getContext('2d'),rand=seeded(912121);
  const autumn=season==='秋季',winter=season==='冬季',summer=season==='夏季';
  for(let i=0;i<cols*rows;i++){
    ctx.save();ctx.translate((i%cols)*cellW+cellW/2,Math.floor(i/cols)*cellH+cellH-4);ctx.lineJoin='round';ctx.lineCap='round';
    const pine=i<18,lean=(rand()-.5)*6;
    const outline=winter?'#647367':'#3e513e', trunk='#66563a';
    const leaf=winter?'#aab8a3':autumn?(pine?'#798357':'#ae8546'):summer?'#738958':(i%3?'#80905d':'#6d8758');
    const shadow=winter?'#7c9084':autumn?(pine?'#53694f':'#82703f'):'#46664d';
    const sun=winter?'#e3e3c9':autumn?(pine?'#a9a777':'#cfab63'):'#b5b784';
    ctx.fillStyle=trunk;ctx.beginPath();ctx.moveTo(-2,0);ctx.lineTo(lean-1,-96);ctx.lineTo(lean+1,-96);ctx.lineTo(2.9,-1);ctx.fill();
    if(pine) {
      const height=92+rand()*15, width=24+rand()*10;
      for(let k=0;k<6;k++){
        const y=-15-k*(height-23)/6, span=width*(1-k*.145),cx=lean*(k/6);
        const topY=k===5?-height:y-26+rand()*2;
        const left=[],right=[];
        for(const [sign,points] of [[-1,left],[1,right]]){
          points.push([cx+sign*2,topY+2]);
          const drops=3;
          for(let b=1;b<=drops;b++){
            const f=b/drops,extent=span*(.86+rand()*.24);
            points.push([cx+sign*extent*f,lerp(topY,y,f)-4-rand()*4]);
            points.push([cx+sign*(extent*f-4),lerp(topY,y,f)-4]);
          }
          points.push([cx+sign*span*.94,y-5],[cx+sign*(span*.81),y-1],[cx+sign*span*.45,y-1+rand()*3]);
        }
        function crown(points,fill,line) {
          ctx.beginPath();points.forEach(([x,z],j)=>j?ctx.lineTo(x,z):ctx.moveTo(x,z));ctx.closePath();ctx.fillStyle=fill;ctx.fill();
          if(line){ctx.lineWidth=1.25;ctx.strokeStyle=outline;ctx.stroke();}
        }
        crown([[cx,topY],...left,[cx,y+3],...right.reverse()],leaf,true);
        crown([[cx,topY+2],[cx+2,topY+10],[cx-2,y-5],[cx,y+2],...right],shadow,false);
        ctx.strokeStyle=sun;ctx.lineWidth=winter?2.5:1.45;ctx.beginPath();
        ctx.moveTo(cx-1,topY+4);ctx.lineTo(cx-span*.38,y-9);ctx.moveTo(cx-2,y-9);ctx.lineTo(cx-span*.64,y-4);ctx.stroke();
      }
    } else {
      const leaves=[];
      for(let j=0;j<9;j++){const a=j*tau/9;leaves.push([Math.cos(a)*17,-51+Math.sin(a)*24,13+rand()*4]);}
      leaves.push([-2,-49,22],[-4,-68,17]);
      for(const [x,y,r] of leaves){
        ctx.beginPath();
        for(let j=0;j<13;j++){
          const a=j*tau/13, k=r*(.85+rand()*.27);
          const xx=x+Math.cos(a)*k,yy=y+Math.sin(a)*k*.89;
          j?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);
        }
        ctx.closePath();ctx.fillStyle=x>9?shadow:leaf;ctx.fill();ctx.strokeStyle=outline;ctx.lineWidth=1.1;ctx.stroke();
        ctx.beginPath();ctx.moveTo(x-r*.65,y-r*.17);ctx.quadraticCurveTo(x-r*.45,y-r*.65,x+r*.04,y-r*.49);ctx.strokeStyle=sun;ctx.lineWidth=1.7;ctx.stroke();
      }
    }
    ctx.restore();
  }
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;
}

function addForests(THREE,group,sites,nearRoad,peaks,castShadow) {
  const rand=seeded(571501),points=[],uv=[],indices=[],linearColors=[],origins=[];
  function tree(x,z,id,h) {
    const w=h*cellW/cellH*1.14,y=heightAt(x,z),half=w/2,slope=.66, lift=.75;
    const base=points.length/3, u=(id%cols)/cols,v=1-(Math.floor(id/cols)+1)/rows;
    points.push(x-half,y,z,x+half,y,z,x+half,y+h*lift,z-h*slope,x-half,y+h*lift,z-h*slope);
    uv.push(u,v,u+1/cols,v,u+1/cols,v+1/rows,u,v+1/rows);
    indices.push(base,base+1,base+2,base+2,base+3,base);
    const tint=.88+rand()*.14;
    for(let i=0;i<4;i++){linearColors.push(tint,tint,tint);origins.push(x,y,z);}
    castShadow(x+w*.14,z+.1,w*.62,h*.14,'rgba(75,83,48,.16)');
  }
  function open(x,z) {
    if(coastDepth(x,z)<.7 || lakeDepth(x,z)<.3 || Math.abs(x-riverX(z))<1+riverWidth(z)*.55) return false;
    const mesa=plateauAt(x,z);
    if(mesa && (mesa.cliff || mesa.level>.67))return false;
    if(sites.some(s=>Math.hypot(x-s.x,z-s.z)<4.4) || nearRoad(x,z,.71)) return false;
    return !peaks.some(p=>Math.hypot(x-p.x,z-p.z)<p.r*.65);
  }
  for(const [cx,cz,rx,rz] of woods){
    for(let i=0;i<rx*rz*2.85;i++){
      const x=cx+(rand()*2-1)*rx*1.16,z=cz+(rand()*2-1)*rz*1.16,density=forestAt(x,z);
      if(rand()>.13+density*.86 || !open(x,z))continue;
      // North of the great ridge the woods are all conifer.
      const id=cz<-70||rand()<.78?Math.floor(rand()*18):18+Math.floor(rand()*6);
      tree(x,z,id,(id<18?1.41:1.73)+rand()*2.33+density*.65);
    }
  }
  for(let i=0;i<230;i++) {
    const x=-99+rand()*199,z=-75+rand()*147;
    if(open(x,z))tree(x,z,Math.floor(rand()*cols*rows),1.1+rand()*1.5);
  }
  // Lone pines thin out toward the snow; a few oaks stand on the southern shore.
  for(let i=0;i<190;i++) {
    const north=i<150,x=-92+rand()*178,z=north?-140+rand()*66:72+rand()*16;
    if(open(x,z)&&(!north||rand()>(-z-75)/90))tree(x,z,north?Math.floor(rand()*18):18+Math.floor(rand()*6),1+rand()*1.4);
  }
  const geom=new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.Float32BufferAttribute(points,3));geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geom.setAttribute('color',new THREE.Float32BufferAttribute(linearColors,3));geom.setIndex(indices);
  const sheets=new Map([['春季',foliageSheet(THREE,'春季')]]);
  const mat=new THREE.MeshBasicMaterial({map:sheets.get('春季'),side:THREE.DoubleSide,alphaTest:.37,vertexColors:true});
  geom.setAttribute('treeOrigin',new THREE.Float32BufferAttribute(origins,3));
  // Turn the illustrated canopies toward the camera without moving their roots on the map.
  const breeze={value:new THREE.Vector2()};
  mat.onBeforeCompile=shader=>{
    shader.uniforms.atlasBreeze=breeze;
    shader.vertexShader='attribute vec3 treeOrigin;\nuniform vec2 atlasBreeze;\n'+shader.vertexShader.replace('#include <begin_vertex>', `
      vec3 right = vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
      vec3 up = vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
      float crown = (position.y-treeOrigin.y) / 0.75;
      // Gusts travel across the woods, so neighbouring crowns lean a moment apart.
      float gust = sin(atlasBreeze.x*1.3 + treeOrigin.x*.31 + treeOrigin.z*.23) + .45*sin(atlasBreeze.x*2.9 + treeOrigin.x*1.7 - treeOrigin.z*1.3);
      vec3 transformed = treeOrigin + right * (position.x-treeOrigin.x + gust*crown*atlasBreeze.y) + up * crown;
    `);
  };
  group.add(new THREE.Mesh(geom,mat));
  const changeSeason=season=>{
    if(!sheets.has(season))sheets.set(season,foliageSheet(THREE,season));
    mat.map=sheets.get(season);
  };
  changeSeason.sway=(time,wind)=>breeze.value.set(time,.018+.05*wind);
  return changeSeason;
}

export function addRelief(THREE,group,sites,routes,texture) {
  const ctx=texture.image.getContext('2d');
  function castShadow(x,z,rx,rz,shade) {
    ctx.save();ctx.translate(x,z);ctx.scale(rx,rz);
    const shadow=ctx.createRadialGradient(0,0,0,0,0,1);shadow.addColorStop(0,shade);shadow.addColorStop(.6,shade);shadow.addColorStop(1,'rgba(81,82,54,0)');
    ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  const nearRoad=(x,z,r)=>routes.some(route=>route.some(p=>Math.abs(x-p.x)<r && Math.abs(z-p.z)<r && (x-p.x)**2+(z-p.z)**2<r*r));
  addOutcrops(THREE,group,nearRoad,castShadow);
  const peaks=addMountains(THREE,group,sites,nearRoad,castShadow);
  const changeSeason=addForests(THREE,group,sites,nearRoad,peaks,castShadow);
  texture.needsUpdate=true;
  return changeSeason;
}
