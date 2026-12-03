import { HULLS } from './naval-rules.js';

const FRIEND={paint:'#365d59',stripe:'#dbb260',flag:'#44796b',cloth:'#f2e2b4'};
const FOE={paint:'#743f39',stripe:'#ddb067',flag:'#af5749',cloth:'#e9c99c'};
const TRADER={paint:'#716541',stripe:'#d5ac66',flag:'#be924a',cloth:'#f0dbac'};
const paintSlots=new Map([FRIEND,FOE,TRADER].flatMap(p=>Object.entries(p).map(([slot,tint])=>[tint,slot])));

// Independent triangles allow wood strakes and sail panels to retain their own ink colours in one draw call.
function batch(T){
  const xyz=[],rgb=[],colors=new Map(),paintRanges={};
  const color=id=>{if(!colors.has(id))colors.set(id,new T.Color(id));return colors.get(id);};
  function tri(a,b,c,tint){
    const slot=paintSlots.get(tint);
    if(slot){
      const ranges=paintRanges[slot]??=[],offset=rgb.length;
      if(ranges.at(-1)===offset)ranges[ranges.length-1]=offset+9;
      else ranges.push(offset,offset+9);
    }
    const col=color(tint);for(const v of [a,b,c]){xyz.push(...v);rgb.push(col.r,col.g,col.b);}
  }
  function quad(a,b,c,d,tint){tri(a,b,c,tint);tri(a,c,d,tint);}
  function beam(a,b,r,tint,rb=r,sides=5){
    const p=new T.Vector3(...a),q=new T.Vector3(...b),axis=q.clone().sub(p).normalize();
    const ref=Math.abs(axis.y)<.86?new T.Vector3(0,1,0):new T.Vector3(1,0,0);
    const u=new T.Vector3().crossVectors(axis,ref).normalize(),v=new T.Vector3().crossVectors(axis,u);
    const ring=(center,r,i)=>center.clone().addScaledVector(u,Math.cos(i*2*Math.PI/sides)*r).addScaledVector(v,Math.sin(i*2*Math.PI/sides)*r).toArray();
    for(let i=0;i<sides;i++)quad(ring(p,r,i),ring(q,rb,i),ring(q,rb,i+1),ring(p,r,i+1),tint);
  }
  function box(x,y,z,w,h,d,tint){
    const a=[x-w/2,y-h/2,z-d/2],b=[x+w/2,y-h/2,z-d/2],c=[x+w/2,y-h/2,z+d/2],e=[x-w/2,y-h/2,z+d/2];
    const hi=p=>[p[0],p[1]+h,p[2]];
    quad(a,b,hi(b),hi(a),tint);quad(b,c,hi(c),hi(b),tint);quad(c,e,hi(e),hi(c),tint);quad(e,a,hi(a),hi(e),tint);quad(hi(a),hi(b),hi(c),hi(e),tint);quad(a,e,c,b,tint);
  }
  function mesh(){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
    g.userData.paintRanges=paintRanges;
    return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.91,metalness:.035}));
  }
  return {tri,quad,beam,box,mesh};
}
const lerp=(a,b,t)=>a+(b-a)*t;
function squareSail(T,w,h,palette,emblem){
  const b=batch(T),nx=12,ny=8;
  function panel(u,v){
    const edge=2*u-1,sag=1-edge*edge;
    return [edge*w*.5*(.9+.1*v),-v*h+(v*v)*.11*sag,.06+.24*sag*Math.sin(Math.PI*v)+.15*v*sag];
  }
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
    const border=i===0||i===nx-1;
    const shield=emblem&&((i>=5&&i<=6&&j>=1&&j<=6)||(j===3&&i>=3&&i<=8));
    const ink=shield?palette.flag:border?palette.stripe:(i+j)%5===0?'#ead8af':palette.cloth;
    b.quad(panel(i/nx,j/ny),panel((i+1)/nx,j/ny),panel((i+1)/nx,(j+1)/ny),panel(i/nx,(j+1)/ny),ink);
  }
  for(let i=0;i<=nx;i+=3)for(let j=0;j<ny;j++)b.beam(panel(i/nx,j/ny),panel(i/nx,(j+1)/ny),.007,'#9d8b68',.007,3);
  b.beam([-w*.57,.04,0],[w*.57,.04,0],.045,'#614a35',.032);
  return b.mesh();
}
function lateen(T,len,height,palette) {
  const b=batch(T);
  const a=[-.04,.06,-len*.49],top=[0,height,len*.37],c=[.04,.08,len*.49];
  const p=(u,v)=>[.04+.17*Math.sin(Math.PI*u)*Math.sin(Math.PI*v),lerp(a[1],lerp(top[1],c[1],u),v),lerp(a[2],lerp(top[2],c[2],u),v)];
  for(let i=0;i<6;i++)for(let j=0;j<6;j++)
    b.quad(p(i/6,j/6),p((i+1)/6,j/6),p((i+1)/6,(j+1)/6),p(i/6,(j+1)/6),i===0||j===5?palette.stripe:(i===3?palette.flag:palette.cloth));
  b.beam(a,top,.041,'#65472f',.026);
  return b.mesh();
}
function pennon(T,palette,size){
  const b=batch(T),w=.8*size,h=.25*size;
  b.quad([0,0,0],[w*.45,-.06,0],[w*.44,-h,.04],[0,-h,.02],palette.flag);
  b.tri([w*.45,-.06,0],[w,-.03,.12],[w*.44,-h,.04],palette.stripe);
  return b.mesh();
}
export function createShip(T,kind='cog',side='ally',theme){
  if(!Object.hasOwn(HULLS,kind))kind='cog';
  const palette=side===false||['enemy','hostile','pirate','away'].includes(side)?FOE:['merchant','neutral','trade'].includes(side)?TRADER:FRIEND;
  const galley=kind==='galley',heavy=kind==='carrack',L=galley?2.43:heavy?2.38:1.9,B=galley?.53:heavy?.83:.69,H=galley?.45:heavy?.72:.59;
  const root=new T.Group(),b=batch(T),sails=[],oars=[],flags=[],rig='#6b5843',timber='#795235',lightWood='#b18b55';
  root.name=HULLS[kind].label;
  const sections=[[-1,.12,.19],[-.84,.71,.075],[-.54,.96,.012],[-.14,1,0],[.27,.95,.014],[.58,.75,.055],[.82,.43,.14],[1,.025,.32]];
  const levels=[[.04,-.34],[.42,-.22],[.76,.02],[.94,.29],[1,.67],[.99,.83],[1,1]];
  const stripes=['#4a392c','#664833','#795136','#9c7047',palette.paint,palette.stripe];
  function vertex(i,layer,side){
    const [z,w,rise]=sections[i],[width,height]=levels[layer];
    return [side*w*B*width,H*height+rise*(.4+.6*layer/6),z*L];
  }
  for(let n=0;n<sections.length-1;n++){
    for(let j=0;j<levels.length-1;j++)for(const sign of [-1,1])b.quad(vertex(n,j,sign),vertex(n+1,j,sign),vertex(n+1,j+1,sign),vertex(n,j+1,sign),stripes[j]);
    const a=vertex(n,6,-1),c=vertex(n,6,1),d=vertex(n+1,6,-1),e=vertex(n+1,6,1);
    b.quad(a,c,e,d,n%2?'#a78450':'#ba9860');
    for(const f of [-.5,0,.5])b.beam([a[0]*f,a[1]+.005,a[2]],[d[0]*f,d[1]+.005,d[2]],.011,'#785b39',.011,3);
  }
  for(const i of [0,sections.length-1])for(let j=0;j<6;j++)b.quad(vertex(i,j,-1),vertex(i,j,1),vertex(i,j+1,1),vertex(i,j+1,-1),stripes[j]);
  b.beam([0,.04,L*.83],[0,H+.35,L*1.04],.055,timber);
  b.beam([0,H+.18,L*.76],[0,H+(galley?.33:.54),L*(galley?1.31:1.21)],.053,timber,.028);
  const after=galley?.21:heavy?.52:.34;
  b.box(0,H+after*.5+.03,-L*.57,B*1.33,after,L*.55,timber);
  b.box(0,H+after+.06,-L*.57,B*1.45,.08,L*.58,lightWood);
  for(const sign of [-1,1]){
    for(let j=0;j<4;j++){
      const z=-L*.82+j*L*.156;
      b.box(sign*B*.70,H+after+.21,z,.045,.31,.055,timber);
      if(!galley&&j<3)b.box(sign*B*.671,H+after*.56,z+.13,.018,after*.44,.10,'#392e23');
    }
    b.beam([sign*B*.70,H+after+.36,-L*.84],[sign*B*.70,H+after+.36,-L*.33],.035,palette.stripe);
  }
  if(heavy){
    b.box(0,H+.17,L*.53,B*1.08,.29,L*.35,timber);b.box(0,H+.36,L*.53,B*1.2,.075,L*.38,lightWood);
    for(const sign of [-1,1])for(let z=-2;z<=2;z++)b.box(sign*B*.94,H*.54,z*.38,.04,.13,.15,'#342f26');
  }
  if(kind==='cog'){
    for(let j=0;j<4;j++){const z=-.25+j*.34;b.box((j%2?1:-1)*.23,H+.13,z,.3,.24,.29,j%2?'#8a693c':'#a88044');}
  }
  function mast(z,height,width,sort,emblem=false){
    b.beam([0,H,z],[0,height,z],.06,timber,.029,7);
    for(const sign of [-1,1]){
      b.beam([sign*B*.83,H+.06,z-.33],[0,height-.20,z],.016,rig,.012,3);
      b.beam([sign*B*.87,H+.06,z+.35],[0,height-.20,z],.016,rig,.012,3);
      for(let j=1;j<6;j++){const f=j/8;const x=sign*B*.84*(1-f),y=lerp(H+.06,height-.20,f);
        b.beam([x,y,z-.33*(1-f)],[x,y,z+.35*(1-f)],.010,rig,.010,3);}
    }
    b.beam([0,height-.15,z],[0,H+.25,z>0?L*.96:-L*.9],.016,rig,.012,3);
    let sail;
    if(sort==='square'){sail=squareSail(T,width,(height-H)*.55,palette,emblem);sail.position.set(0,height-.32,z+.055);}
    else{sail=lateen(T,width,(height-H)*.66,palette);sail.position.set(.05,H+.32,z);sail.rotation.y=.29;}
    const base=sail.rotation.y;root.add(sail);sails.push({mesh:sail,base});
    const flag=pennon(T,palette,heavy?1.2:.95);flag.position.set(0,height,z);root.add(flag);flags.push(flag);
  }
  if(galley){mast(.16,2.45,2.65,'lateen');mast(-1.14,1.88,1.6,'lateen');}
  else if(heavy){mast(.69,3.48,1.89,'square',false);mast(-.46,3.89,2.24,'square',true);mast(-1.52,2.65,1.39,'lateen');}
  else mast(.05,3.1,2.13,'square',true);
  if(galley)for(const sign of [-1,1]){
    const row=batch(T);
    for(let j=0;j<8;j++){
      const z=-1.08+j*.30;
      row.beam([0,0,z],[sign*.88,-.25,z-.42],.025,lightWood,.024,4);
      row.quad([sign*.72,-.19,z-.31],[sign*.79,-.21,z-.27],[sign*1.04,-.31,z-.48],[sign*.98,-.30,z-.55],'#c29c60');
      b.box(sign*.18,H+.08,z,.44,.06,.10,timber);
    }
    const part=row.mesh();part.position.set(sign*B,H+.04,0);root.add(part);oars.push({part,sign});
  }
  const core=b.mesh();root.add(core);
  root.userData.rig={sails,oars,flags};root.userData.originalPaint=palette;
  setShipTheme(T,root,theme);
  return root;
}
// Pennons and sails share batched meshes with the rigging. Repaint only their recorded colour ranges.
export function setShipTheme(T,ship,theme){
  if(ship.userData.livery===theme?.primary)return false;
  const palette=theme?{paint:theme.dark,stripe:theme.metal,flag:theme.primary,cloth:theme.light}:ship.userData.originalPaint;
  const colors=Object.fromEntries(Object.entries(palette).map(([slot,value])=>[slot,new T.Color(value)]));
  for(const part of ship.children){
    const g=part.geometry,attr=g.getAttribute('color');
    for(const [slot,ranges] of Object.entries(g.userData.paintRanges)){
      const c=colors[slot];
      for(let j=0;j<ranges.length;j+=2){
        for(let i=ranges[j];i<ranges[j+1];i+=3){attr.array[i]=c.r;attr.array[i+1]=c.g;attr.array[i+2]=c.b;}
      }
      attr.needsUpdate=true;
    }
  }
  ship.userData.livery=theme?.primary;
  return true;
}
export function animateShip(ship,time,speed=0,wind=0){
  const rig=ship.userData.rig;if(!rig)return;
  rig.sails.forEach(({mesh,base},i)=>{mesh.rotation.y=base+.13*Math.sin(wind)+.032*Math.sin(time*2.05+i);mesh.rotation.x=.024*Math.sin(time*1.5+i);});
  rig.flags.forEach((f,i)=>{f.rotation.y=.4+wind*.19+Math.sin(time*4.3+i)*.24;f.rotation.z=Math.sin(time*3.1+i)*.075;});
  rig.oars.forEach(({part,sign})=>{const power=Math.min(1,Math.abs(speed)/1.7);part.rotation.z=sign*power*.17*Math.cos(time*3.7);part.rotation.y=sign*power*.19*Math.sin(time*3.7);});
}
