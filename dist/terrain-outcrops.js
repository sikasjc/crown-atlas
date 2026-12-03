import { heightAt, plateaus, REEFS } from './terrain-geography.js';
import { seeded } from './terrain-illustration.js';

export function addOutcrops(T,group,nearRoad,castShadow) {
  const rand=seeded(916835), vertices=[],colors=[],lines=[];
  const pigments={
    slate:['#8e9388','#a7a893','#c1baa1','#d5cbb2'],
    red:['#9c775e','#b08d6a','#d1ad7b','#e3c493'],
    marine:['#647975','#81958b','#a8b2a0','#ceccae']
  };
  for (const key of Object.keys(pigments)) pigments[key]=pigments[key].map(c=>new T.Color(c));
  function face(a,b,c,tint,light) {
    vertices.push(...a,...b,...c);
    for(let i=0;i<3;i++)colors.push(tint.r*light,tint.g*light,tint.b*light);
  }
  function stone(x,z,width,depth,h,tones,tower=false) {
    const y=heightAt(x,z),n=tower?6:5,phase=rand(),outline=[];
    for(let i=0;i<n;i++) {
      const a=Math.PI*2*i/n+phase,irregular=.78+rand()*.22;
      outline.push([Math.cos(a)*width*irregular,Math.sin(a)*depth*irregular,rand()*.12]);
    }
    const layers=tower?[[0,1.02],[.14,.87],[.52,.79],[.60,.83],[.94,.60],[1,.53]]:
      [[0,1],[.21,.92],[.45,.66],[.95,.23],[1,.13]];
    const bands=layers.map(([level,r])=>outline.map(([dx,dz,chip])=>[
      x+dx*r+level*width*.18,y+h*(level+level*chip)-.055,z+dz*r-level*depth*.12
    ]));
    for(let k=0;k<bands.length-1;k++)for(let i=0;i<n;i++){
      const j=(i+1)%n,shade=.66+.28*(1-Math.cos(i*Math.PI*2/n+phase-.5))/2;
      const tint=tones[Math.min(2,k%4)],a=bands[k][i],b=bands[k][j],c=bands[k+1][i],d=bands[k+1][j];
      face(a,b,c,tint,shade);face(b,d,c,tint,shade+.04);
      if(k===1 || k===bands.length-2 || tower && k===3) lines.push(...c,...d);
      if(i%2===0 && k>0) lines.push(...a,...c);
    }
    const cap=bands[bands.length-1];
    for(let i=1;i<n-1;i++)face(cap[0],cap[i],cap[i+1],tones[3],.98);
    castShadow(x+width*.25,z+depth*.15,width*1.27,depth*1.35,'rgba(64,75,63,.25)');
  }

  for(const p of plateaus) {
    // Freestanding columns sit on the weathered outside edge, leaving the pass and crops clear.
    for(const [u,v] of [[-.42,-.64],[-.57,.39],[-.48,.47],[.23,-.62],[.34,-.66]]) {
      const x=p.x+u*p.rx*p.cos-v*p.rz*p.sin,z=p.z+u*p.rx*p.sin+v*p.rz*p.cos;
      if(nearRoad(x,z,1.5))continue;
      const size=.76+rand()*.47;
      stone(x,z,size,size*.74,size*(1.35+rand()*1.3),p.x<0?pigments.slate:pigments.red,true);
      stone(x+size*.74,z+.24,size*.45,size*.4,size*.69,p.x<0?pigments.slate:pigments.red);
    }
  }
  for(const bank of REEFS) {
    const island=bank.kind==='island';
    for(let i=0;i<(island?9:6);i++) {
      const a=rand()*Math.PI*2,r=i===0?0:Math.sqrt(rand())*.67;
      const x=bank.x+Math.cos(a)*r*bank.rx,z=bank.z+Math.sin(a)*r*bank.rz;
      const size=i===0 && island?1.55:.35+rand()*.63;
      stone(x,z,size*1.05,size*.68,island?size*(1.18+rand()*.55):size*(.42+rand()*.66),pigments.marine);
    }
  }
  const mesh=new T.BufferGeometry();
  mesh.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  mesh.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const rock=new T.Mesh(mesh,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));
  rock.name='台地石柱与近海礁群';group.add(rock);
  const ink=new T.BufferGeometry();
  ink.setAttribute('position',new T.Float32BufferAttribute(lines,3));
  group.add(new T.LineSegments(ink,new T.LineBasicMaterial({color:'#576158',transparent:true,opacity:.52})));
}
