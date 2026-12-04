import { factionThemes, themePalettes } from './faction-themes.js';

// The landmarks are little illuminated-map illustrations: the directional wash is baked into
// each face so the ink, heraldry and masonry stay readable throughout a change of weather.
const tau = Math.PI * 2;
const palette = {
  stone: '#e0cb9f', pale: '#f1dfb3', trim: '#b69b73', base: '#ab9673',
  slate: '#415766', slateLight: '#526d79', ridge: '#849098',
  clay: '#a8583b', orange: '#bd7650', plaster: '#ead9b0',
  wood: '#74513a', beam: '#5f4937', ink: '#403c34', dark: '#393939',
  gold: '#d8ad56', red: '#8d3543', green: '#667652', leaf: '#82905a',
};
const P = palette;
const mixPoint = (a, b, t) => a.map((v,i) => v + (b[i]-v)*t);

class Painter {
  constructor(THREE, paints={}) {
    this.T = THREE;
    this.paints = paints;
    this.faces = [];
    this.colors = [];
    this.strokes = [];
    this.inks = [];
    this.swatches = new Map();
    this.pose = {x:0,y:0,z:0,r:0,s:1};
    // Moving details are noted while painting and attached after the still parts are baked.
    this.flags = [];this.sails = [];this.chimneys = [];
  }
  point([x,y,z]) {
    const p = this.pose, c = Math.cos(p.r), s = Math.sin(p.r);
    return [p.x+(x*c+z*s)*p.s,p.y+y*p.s,p.z+(z*c-x*s)*p.s];
  }
  at(x,y,z,rotation,scale,draw) {
    const old = this.pose;
    const pos = this.point([x,y,z]);
    this.pose = {x:pos[0],y:pos[1],z:pos[2],r:old.r+rotation,s:old.s*scale};
    draw();
    this.pose = old;
  }
  color(value) {
    if (!this.swatches.has(value)) this.swatches.set(value,new this.T.Color(this.paints[value] || value));
    return this.swatches.get(value);
  }
  face(points,color,shade) {
    const v = points.map(p=>this.point(p)), c = this.color(color);
    if (shade === undefined) {
      const a = v[0], b = v[1], d = v[2];
      const u = b.map((x,i)=>x-a[i]), w = d.map((x,i)=>x-a[i]);
      const normal = [u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
      const length = Math.hypot(...normal) || 1;
      shade = .74 + .29*(-normal[0]*.66+normal[1]*.68+normal[2]*.31)/length;
    }
    for (let i=1;i<v.length-1;i++) {
      this.faces.push(...v[0],...v[i],...v[i+1]);
      for (let k=0;k<3;k++) this.colors.push(c.r*shade,c.g*shade,c.b*shade);
    }
  }
  line(a,b,color=P.ink) {
    const c = this.color(color);
    this.strokes.push(...this.point(a),...this.point(b));
    this.inks.push(c.r,c.g,c.b,c.r,c.g,c.b);
  }
  loop(points,color) {
    points.forEach((v,i)=>this.line(v,points[(i+1)%points.length],color));
  }
  box(x,y,z,w,h,d,color,outline=false) {
    const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,t=y+h;
    const l=[[a,y,c],[b,y,c],[b,y,e],[a,y,e]], u=l.map(p=>[p[0],t,p[2]]);
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      this.face([l[i],u[i],u[j],l[j]],color);
      if(outline) this.line(l[i],u[i]);
    }
    this.face([...u].reverse(),color);
    if(outline) this.loop(u);
  }
  drum(x,y,z,bottom,top,h,sides,color,{angle=.12,ring=false,cap=true}={}) {
    const l=[],u=[];
    for(let i=0;i<sides;i++) {
      const a=angle+tau*i/sides,c=Math.cos(a),s=Math.sin(a);
      l.push([x+bottom*c,y,z+bottom*s]);
      u.push([x+top*c,y+h,z+top*s]);
    }
    for(let i=0;i<sides;i++) {
      const j=(i+1)%sides;
      if(top) this.face([l[i],u[i],u[j],l[j]],color);
      else this.face([l[i],u[i],l[j]],color);
    }
    if(cap && top) this.face([...u].reverse(),color);
    if(ring) this.loop(l,P.beam);
  }
  // Faceted ovals give horses, hedges and helmet plumes the same pen-and-wash silhouette.
  oval(x,y,z,rx,ry,rz,color,n=8) {
    const bands=[-.99,-.58,.14,.72,.99].map(h=>Array.from({length:n},(_,i)=>{
      const width=Math.sqrt(1-h*h),a=tau*i/n;
      return [x+rx*width*Math.cos(a),y+ry*h,z+rz*width*Math.sin(a)];
    }));
    for(let k=0;k<bands.length-1;k++) for(let i=0;i<n;i++){
      const j=(i+1)%n;
      this.face([bands[k][i],bands[k+1][i],bands[k+1][j],bands[k][j]],color);
    }
  }
  finish(name) {
    const T=this.T, group=new T.Group();
    group.name=name;
    const geometry=(vertices,colors)=>{
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      g.computeBoundingSphere();
      return g;
    };
    if(this.faces.length) group.add(new T.Mesh(geometry(this.faces,this.colors),
      new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})));
    if(this.strokes.length) group.add(new T.LineSegments(geometry(this.strokes,this.inks),
      new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.61,depthWrite:false})));
    return group;
  }
}

export function shadow(THREE,group,rx,rz,shift=.1) {
  // A feathered contact shadow also works when the host disables shadow maps.
  const coords=[],alpha=[],idx=[],n=24;
  for (const [radius,opacity] of [[0,.27],[.62,.21],[1,0]]) {
    for(let i=0;i<n;i++) {
      const a=i*tau/n;
      coords.push(Math.cos(a)*rx*radius+shift,.055,Math.sin(a)*rz*radius+shift);
      alpha.push(.17,.115,.065,opacity);
    }
  }
  for(let k=0;k<2;k++) for(let i=0;i<n;i++){
    const a=k*n+i,b=k*n+(i+1)%n;
    idx.push(a,b+n,b,a,a+n,b+n);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(alpha,4));
  g.setIndex(idx);
  const mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide}));
  mesh.renderOrder=1;
  group.add(mesh);
}

// A pointed arch is drawn in the local front plane; rotating it puts a window on any facade.
function arch(p,x,y,z,w,h,color,trim=false){
  const points=[[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h*.68,z],[x+w*.29,y+h*.88,z],[x,y+h,z],[x-w*.29,y+h*.88,z],[x-w/2,y+h*.68,z]];
  p.face(points,color,.9);
  if(trim) p.loop(points,P.trim);
}
function banner(p,x,y,z,size,cloth=P.red) {
  p.drum(x,y,z,.048*size,.04*size,1.6*size,6,P.gold);
  p.oval(x,y+1.62*size,z,.09*size,.12*size,.09*size,P.gold,6);
  p.flags.push({at:p.point([x,y+1.48*size,z]),turn:p.pose.r-.12,size:size*p.pose.s,cloth:p.color(cloth),trim:p.color(P.gold)});
}
function gable(p,w,d,wallHeight,pitch,color) {
  const e=.16,a=-w/2-e,b=w/2+e,n=-d/2-e,s=d/2+e,t=wallHeight+pitch;
  const left=[[a,wallHeight,s],[0,t,s],[0,t,n],[a,wallHeight,n]];
  const right=[[b,wallHeight,n],[0,t,n],[0,t,s],[b,wallHeight,s]];
  // The gable ends belong to the plaster wall; the overhanging roof has its own dark lip.
  for(const z of [-d/2,d/2]) p.face([[-w/2,wallHeight-.075,z],[w/2,wallHeight-.075,z],[0,t-.11,z]],P.plaster,z>0?.93:.77);
  for(const roof of [left,right]){
    p.face(roof,color);
    p.line(roof[0],roof[3],P.beam);
    for(const t of [.35,.68]){
      p.line(mixPoint(roof[0],roof[1],t),mixPoint(roof[3],roof[2],t),color===P.slate?P.slateLight:P.trim);
    }
  }
  p.line([0,t,n],[0,t,s],P.ridge);
  p.line([a,wallHeight,s],[0,t,s],P.beam);p.line([0,t,s],[b,wallHeight,s],P.beam);
}
function cottage(p,x,z,angle,scale,color=P.clay,long=false) {
  p.at(x,0,z,angle,scale,()=>{
    const w=1.4,d=long?2.6:1.8,h=1.15;
    p.box(0,0,0,w+.1,.25,d+.1,P.base);
    p.box(0,.23,0,w,h-.23,d,P.plaster);
    gable(p,w,d,h,.83,color);
    p.box(-.4,h+.20,-.40,.19,.69,.22,P.trim,true);
    p.box(-.4,h+.87,-.40,.25,.06,.28,P.beam);
    if(long||scale>.85)p.chimneys.push({at:p.point([-.4,h+.95,-.40]),size:scale*p.pose.s});
    for(const xx of [-.64,0,.64]) p.box(xx,.22,d/2+.015,.09,.95,.04,P.wood);
    p.box(.34,.21,d/2+.038,.32,.65,.025,P.wood);
    p.box(-.32,.55,d/2+.039,.23,.33,.03,P.dark);
    p.line([-.59,.34,d/2+.05],[-.07,1.07,d/2+.05],P.wood);
    p.line([-.62,1.20,d/2+.05],[0,1.86,d/2+.05],P.wood);
    p.line([.62,1.20,d/2+.05],[0,1.86,d/2+.05],P.wood);
    p.box(-w/2-.012,.78,0,.03,.10,d,P.wood);
    for(const zz of [-d*.27,d*.26]) p.box(-w/2-.02,.48,zz,.03,.38,.24,P.dark);
  });
}
function tower(p,x,z,r,h,{roof=true,flag=false,roofColor=P.slate,angle=.14}={}) {
  const sides=10;
  p.drum(x,0,z,r*1.18,r*1.13,.36,sides,P.base,{angle,ring:true});
  p.drum(x,.34,z,r*1.13,r,.45,sides,P.trim,{angle});
  p.drum(x,.76,z,r,r*.96,h-.76,sides,P.stone,{angle});
  p.drum(x,h-.42,z,r*.97,r*1.10,.27,sides,P.trim,{angle,ring:true});
  p.drum(x,h-.16,z,r*1.1,r*1.10,.25,sides,P.pale,{angle});
  for(const a of [-1.12,-.36,.43,1.14,2.03]){
    p.at(x,0,z,a,1,()=>{
      const zz=r*.97;
      arch(p,0,h*.58,zz,.27*r,.76*r,P.dark,true);
      if(h>4) arch(p,0,h*.29,zz+.015,.17*r,.53*r,P.dark);
    });
  }
  if(roof){
    const over=r*1.29, rise=r*2.32;
    p.drum(x,h+.09,z,over,r*.91,.34,sides,roofColor,{angle,ring:true});
    p.drum(x,h+.42,z,r*.92,0,rise-.33,sides,roofColor,{angle,ring:true});
    for(let i=0;i<sides;i+=2){
      const a=angle+tau*i/sides;
      p.line([x+r*.92*Math.cos(a),h+.42,z+r*.92*Math.sin(a)],[x,h+rise+.09,z],P.slateLight);
    }
    if(flag) banner(p,x,h+rise+.08,z,Math.min(1.3,r));
    else p.drum(x,h+rise+.07,z,.046,0,.24,5,P.gold);
  } else {
    for(let i=0;i<sides;i+=1){
      const a=angle+tau*(i+.5)/sides;
      p.at(x+Math.cos(a)*r,h+.08,z+Math.sin(a)*r,-a,1,()=>p.box(0,0,0,r*.25,r*.38,r*.38,P.stone));
    }
    if(flag) banner(p,x,h+.10,z,r*1.45);
  }
}
function curtain(p,a,b,h=1.9) {
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
  p.at((a[0]+b[0])/2,0,(a[1]+b[1])/2,-Math.atan2(dz,dx),1,()=>{
    p.box(0,.06,0,l,h,.50,P.stone);
    p.box(0,h-.16,0,l,.22,.64,P.trim);
    const n=Math.max(2,Math.round(l/.72));
    for(let i=0;i<n;i++) p.box(((i+.5)/n-.5)*l,h+.04,0,l/n*.57,.41,.52,P.pale);
    for(let i=1;i<n;i+=2) arch(p,(i/n-.5)*l,h*.46,.255,.12,.42,P.ink);
    p.line([-l/2,.4,.258],[l/2,.4,.258],P.trim);
  });
}
function gateway(p,x,z,width,h){
  p.at(x,0,z,0,1,()=>{
    // The passage goes through the wall, with masonry above the pointed opening.
    const r=width/2, shoulder=h*.52, crown=h*.87;
    p.face([[-r,shoulder,.33],[0,crown,.33],[0,h,.33],[-r,h,.33]],P.trim);
    p.face([[0,crown,.33],[r,shoulder,.33],[r,h,.33],[0,h,.33]],P.pale);
    p.box(0,h-.14,0,width,.30,.72,P.stone);
    for(const xx of [-r*.85,-r*.30,r*.30,r*.85]) p.box(xx,h+.16,0,.27,.34,.58,P.stone);
    p.line([-r,shoulder,.35],[0,crown,.35],P.beam);p.line([0,crown,.35],[r,shoulder,.35],P.beam);
    p.face([[-r,0,.52],[r,0,.52],[r,0,1.55],[-r,0,1.55]],P.trim,.94);
  });
}
function courtyard(p,rx,rz) {
  const n=15;
  const floor=Array.from({length:n},(_,i)=>{
    const a=tau*i/n, uneven=1+.045*Math.sin(5*a);
    return [Math.cos(a)*rx*uneven,.08,Math.sin(a)*rz*uneven];
  });
  p.face(floor,P.base,.93);
  const inner=floor.map(([x,y,z])=>[x*.94,y+.012,z*.94]);
  p.face(inner,'#ccb584',1);
}
function greatHall(p,x,z,w,d,h,pitch,color=P.slate){
  p.at(x,0,z,0,1,()=>{
    p.box(0,0,0,w+.32,.46,d+.3,P.base);
    p.box(0,.44,0,w,h-.44,d,P.stone,true);
    p.box(0,h-.40,0,w+.19,.27,d+.19,P.pale);
    gable(p,w,d,h,pitch,color);
    for(const xx of [-w*.31,0,w*.31]) {
      arch(p,xx,h*.56,d/2+.022,w*.14,h*.29,P.dark,true);
      if(h>3) p.line([xx,h*.56,d/2+.05],[xx,h*.77,d/2+.05],P.gold);
    }
    for(const zz of [-d*.29,0,d*.29]){
      p.at(-w/2-.024,0,zz,-Math.PI/2,1,()=>arch(p,0,h*.58,0,.40,.92,P.dark,true));
    }
    arch(p,0,.05,d/2+.025,.78,1.4,P.beam,true);
  });
}
function capital(p) {
  courtyard(p,7.5,5.95);
  const left=[-4.8,2.0], backLeft=[-4,-3.4], backRight=[3.5,-3.3], right=[4.8,1.75];
  curtain(p,left,backLeft,2.19);curtain(p,backLeft,backRight,2.25);curtain(p,backRight,right,2.1);
  curtain(p,left,[-1.40,3.65],2.03);curtain(p,[1.18,3.65],right,2.06);
  greatHall(p,.05,-1.18,3.9,3.85,5.32,2.2);
  tower(p,-1.45,-1.91,1.04,7.66,{flag:true});
  tower(p,1.84,-1.67,.86,6.15,{flag:true});
  tower(p,-3.88,-3.28,.88,4.22,{roofColor:P.slateLight});
  tower(p,3.48,-3.25,.93,4.5);
  tower(p,-4.76,2,.84,3.26);
  tower(p,4.72,1.77,.91,3.75,{roofColor:P.slateLight});
  greatHall(p,-2.21,.30,1.62,2.63,2.55,1.0,P.clay);
  cottage(p,2.96,.64,-.14,.98,P.orange,true);
  tower(p,-1.25,3.54,.66,2.74);
  tower(p,1.16,3.55,.66,2.74);
  gateway(p,-.05,3.58,1.65,2.44);
  cottage(p,-4.8,3.72,-.54,.79);cottage(p,-3.5,4.52,-.36,.83,P.orange);
  cottage(p,3.30,4.08,.51,.72,P.clay);cottage(p,5.58,2.88,.22,.80,P.orange);
  banner(p,0,2.8,3.6,.68);
}
function fence(p,x,z,length,angle){
  p.at(x,0,z,angle,1,()=>{
    const count=Math.ceil(length/.65);
    for(let i=0;i<=count;i++) p.box(-length/2+length*i/count,.03,0,.10,.58,.11,P.wood);
    p.box(0,.16,0,length,.08,.07,P.trim);
    p.box(0,.39,0,length,.08,.08,P.wood);
  });
}
function hay(p,x,z,scale=1) {
  p.drum(x,.04,z,.62*scale,.74*scale,.50*scale,9,'#bf984e');
  p.drum(x,.54*scale,z,.74*scale,.12*scale,.74*scale,9,'#d4b36d');
  p.drum(x,1.17*scale,z,.05,.035,.21*scale,5,P.wood);
}
function village(p,alternate){
  courtyard(p,4.4,2.9);
  const layout=alternate?[[-2.4,-.65,-.20,1.09],[.18,-1.0,.20,1.17],[2.21,.51,.61,.91],[-.98,1.14,-.60,.85]]:
    [[-2.25,-.2,-.43,1.14],[.0,-1.10,.05,1.21],[2.2,-.27,.51,1.05],[-.72,1.3,-.50,.85]];
  layout.forEach(([x,z,a,s],i)=>cottage(p,x,z,a,s,[P.clay,P.orange,P.slateLight,P.clay][i]));
  hay(p,2.65,1.61,.72);hay(p,3.34,1.03,.48);
  fence(p,-2.95,1.46,1.9,-.57);
  fence(p,1.37,2.28,1.75,-.12);
  p.drum(.60,0,.70,.49,.49,.42,9,P.base,{ring:true});
  p.drum(.60,.42,.70,.36,.36,.07,9,P.ink);
}
function mill(p,x,z){
  p.at(x,0,z,-.08,1,()=>{
    p.drum(0,0,0,.98,.77,2.78,8,P.plaster,{ring:true});
    p.drum(0,2.68,0,1.0,.03,1.32,8,P.clay,{ring:true});
    arch(p,0,.08,.87,.51,1.02,P.wood,true);
    p.oval(0,2.60,.96,.17,.17,.14,P.beam);
    p.sails.push({at:p.point([0,2.60,.93]),turn:p.pose.r,size:p.pose.s});
  });
}
function millSails(T,paints){
  const p=new Painter(T,paints);
  for(let i=0;i<4;i++){
    const a=Math.PI/5+Math.PI*i/2, c=Math.cos(a),s=Math.sin(a);
    const pt=(r,w)=>[c*r-s*w,s*r+c*w,.015*w];
    p.face([pt(.46,.01),pt(1.91,.01),pt(1.91,.37),pt(.46,.21)],'#eed6a5');
    for(const r of [.48,.88,1.31,1.74]) p.line(pt(r,.0),pt(r,.27),P.wood);
    p.line(pt(.03,0),pt(2.01,0),P.beam);
    p.line(pt(.46,.21),pt(1.91,.37),P.wood);
  }
  return p.finish('');
}
// Flags, mill sails and hearth smoke give a settlement its own weather.
function enliven(T,group,p){
  const moves=[];
  for(const {at,turn,size,cloth,trim} of p.flags){
    const mesh=flag(T,cloth,trim,size*.92),lag=at[0]*1.7+at[2];
    mesh.position.set(...at);mesh.rotation.y=turn-Math.PI/2;group.add(mesh);
    moves.push((time,wind)=>mesh.userData.wave(time+lag,.42+.5*wind));
  }
  for(const {at,turn,size} of p.sails){
    const hub=new T.Group(),rotor=millSails(T,p.paints);
    hub.position.set(...at);hub.rotation.y=turn;hub.scale.setScalar(size);hub.add(rotor);group.add(hub);
    moves.push((time,wind)=>{rotor.rotation.z=-time*(.5+.9*wind);});
  }
  if(p.chimneys.length){
    const shape=new T.SphereGeometry(1,6,4),ash=new T.MeshBasicMaterial({color:0xe9e2d0,transparent:true,opacity:.6,depthWrite:false});
    p.chimneys.slice(0,4).forEach(({at,size},n)=>{
      for(let i=0;i<4;i++){
        const puff=new T.Mesh(shape,ash);
        puff.scale.setScalar(0);group.add(puff);
        moves.push((time,wind)=>{
          const k=(time*.19+i/4+n*.37)%1,r=size*(.10+.30*k)*Math.min(1,k*7)*Math.min(1,(1-k)*2.6);
          puff.scale.setScalar(r);
          puff.position.set(at[0]+k*k*(1.1+2.6*wind)+Math.sin(time*.8+i*2.1)*.07,at[1]+k*(1.9-.8*wind)*size,at[2]+k*.3);
        });
      }
    });
  }
  group.userData.animate=(time,wind=0)=>{for(const move of moves)move(time,wind);};
  group.userData.animate(0,0);
}
function manor(p){
  courtyard(p,4.95,3.35);
  greatHall(p,-1.15,-.34,2.47,2.51,1.97,1.24,P.clay);
  mill(p,2.16,-.70);
  cottage(p,-3.32,.94,-.4,.73,P.orange);
  for(let row=0;row<4;row++) {
    const z=1.12+row*.38;
    p.face([[.83,.11,z],[3.36,.11,z-.13],[3.40,.11,z+.10],[.91,.11,z+.22]],row%2?'#a99558':'#bfaa66',.90);
  }
  fence(p,2.0,2.67,3.0,.09);hay(p,-1.27,2.21,.8);
}
function pass(p){
  courtyard(p,5.05,2.5);
  curtain(p,[-4.62,-.95],[-1.54,.34],1.78);
  curtain(p,[1.54,.34],[4.40,-1.20],2.09);
  tower(p,-1.58,.27,.92,3.13,{roof:false,flag:true});
  tower(p,1.58,.27,.92,3.36,{roof:false});
  gateway(p,0,.34,1.85,2.74);
  tower(p,-4.37,-.89,.61,2.15,{roof:false});
  tower(p,4.25,-1.08,.64,2.30);
}
function fort(p){
  courtyard(p,4.59,3.02);
  for(const [a,b] of [
    [[-2.9,1.20],[-2.50,-1.58]],[[-2.50,-1.58],[2.32,-1.72]],[[2.32,-1.72],[2.96,1.05]],
    [[-2.90,1.20],[-.72,1.72]],[[.72,1.72],[2.96,1.05]]]) curtain(p,a,b,1.69);
  greatHall(p,-.18,-.65,2.32,2.49,3.37,1.32,P.slate);
  tower(p,-2.99,1.12,.76,2.8,{roof:false});
  tower(p,2.93,1.02,.79,2.96,{roof:false,flag:true});
  tower(p,1.92,-1.73,.71,3.42);
  gateway(p,0,1.72,1.5,2.0);
}
function lighthouse(p,x,z,tall) {
  p.at(x,0,z,0,tall?1:.72,()=>{
    p.drum(0,0,0,1.03,.89,.62,8,P.base,{ring:true});
    p.drum(0,.60,0,.86,.71,2.05,8,P.pale);
    p.drum(0,2.64,0,.72,.65,.69,8,P.clay,{ring:true});
    p.drum(0,3.32,0,.65,.56,1.27,8,P.pale);
    p.drum(0,4.56,0,.65,.87,.26,8,P.trim,{ring:true});
    p.drum(0,4.82,0,.76,.72,.15,8,P.slate);
    for(let i=0;i<6;i++) {
      const a=i*tau/6;p.drum(Math.cos(a)*.54,4.96,Math.sin(a)*.54,.053,.045,.83,5,P.beam);
    }
    p.oval(0,5.27,0,.32,.44,.32,'#f7c56a');
    p.drum(0,5.76,0,.85,.08,.74,8,P.slate,{ring:true});
    p.drum(0,6.45,0,.065,0,.38,6,P.gold);
    arch(p,0,.22,.84,.34,.81,P.dark);
  });
}
function harborCrane(p,x,z,size) {
  p.at(x,.34,z,-.08,size,()=>{
    p.box(0,0,0,.74,.32,.64,P.base,true);
    p.box(0,.28,0,.26,2.23,.26,P.wood,true);
    const side=[[-.40,2.38],[1.52,3.22],[1.57,3.03],[-.39,2.12]];
    for(const d of [-.09,.09])p.face(side.map(([sx,sy])=>[sx,sy,d]),P.wood);
    p.face([[-.40,2.38,-.09],[-.40,2.38,.09],[1.52,3.22,.09],[1.52,3.22,-.09]],P.trim);
    p.line([.12,1.16,.09],[1.19,2.93,.09],P.beam);
    p.line([1.49,3.13,0],[1.49,.95,0],P.beam);
    p.box(1.49,.58,0,.44,.38,.35,P.trim,true);
    p.drum(-.3,1.85,0,.14,.14,.32,6,P.dark);
  });
}
function port(p,site) {
  // The quays run out along the line from the town to its berth, whichever way the coast faces.
  p.at(0,0,0,site.facing||0,1,()=>quays(p,site.style==='beacon',site.style==='grand',site.reach||5));
}
function quays(p,north,south,berth) {
  p.at(-1.22,0,0,0,1,()=>courtyard(p,3.35,2.75));
  cottage(p,-2.2,-1.22,-.09,north?1.02:1.24,north?P.slate:P.clay,true);
  if(south) greatHall(p,-1.72,1.2,2.42,1.48,1.68,.83,P.slate);
  else cottage(p,-2.43,1.36,.13,.87,P.slate);
  lighthouse(p,.50,-1.16,north);
  const end=berth-(north?1.05:south?1.58:1.12);
  // The perpendicular quays frame a clear berth on the east side of each port.
  for(const z of [-1.77,1.68]) {
    const reach=z<0?end-.6:end;
    p.box(reach/2-.25,.16,z,reach+.5,.16,.88,P.wood,true);
    for(let x=.0;x<reach;x+=.32)p.line([x,.327,z-.43],[x,.327,z+.43],P.beam);
    for(let x=.22;x<=reach;x+=1.13)for(const dz of [-.38,.38])p.drum(x,-.16,z+dz,.08,.073,.64,7,P.wood);
    p.box(reach-.12,.12,z,.44,.20,1.12,P.trim);
  }
  harborCrane(p,south?1.86:.92,1.65,south?1.06:.84);
  if(south) harborCrane(p,2.65,-1.74,.76);
  for(const [x,z] of [[-.72,1.96],[-.23,1.68],[-.19,2.19],[.52,1.88]]) {
    p.box(x,.33,z,.42,.42,.41,P.trim,true);
    p.line([x-.2,.34,z+.22],[x+.2,.74,z+.22],P.wood);
  }
  if(!north&&!south) {
    for(const [x,z,s] of [[-1.20,.03,.56],[-.36,.41,.43],[-.62,-.25,.46]])
      p.drum(x,.17,z,s,0,s*.88,7,'#f0dfb1');
  }
}
function abbey(p) {
  courtyard(p,4.36,2.87);
  greatHall(p,0,-.14,2.10,4.14,2.66,1.43,P.slate);
  cottage(p,-2.11,-.69,-.08,1.05,P.orange,true);
  p.at(.52,0,1.63,0,1,()=>{
    p.box(0,0,0,1.46,4.24,1.39,P.stone,true);
    p.box(0,3.68,0,1.56,.24,1.54,P.trim);
    arch(p,0,2.91,.71,.62,.70,P.dark,true);
    p.drum(0,4.22,0,1.16,0,2.01,4,P.slate,{angle:Math.PI/4,ring:true});
    p.box(0,6.17,0,.11,.65,.10,P.gold);p.box(0,6.49,0,.42,.09,.10,P.gold);
  });
  for(const x of [-1.14,1.14]) for(const z of [-1.36,-.10,1.01]) p.box(x,0,z,.29,1.74,.35,P.trim);
  fence(p,2.72,1.21,1.84,.40);
}

function marketStall(p,x,z,rotation){
  p.at(x,0,z,rotation,1,()=>{
    p.box(0,.13,0,1.35,.57,.78,P.wood,true);
    for(const xx of [-.72,.72])for(const zz of [-.43,.43])p.drum(xx,0,zz,.055,.05,1.4,5,P.wood);
    for(let i=0;i<4;i++){
      const left=-.87+i*.435,right=left+.435,cloth=i%2?P.pale:P.red;
      p.face([[left,1.48,-.56],[right,1.48,-.56],[right,1.24,.57],[left,1.24,.57]],cloth,1.02);
      p.face([[left,1.24,.57],[right,1.24,.57],[right,1.02,.6],[left,1.02,.6]],cloth,.86);
    }
    for(const xx of [-.38,.05,.46])p.oval(xx,.76,.06,.17,.14,.14,P.gold,5);
  });
}
function marketTown(p,city){
  const width=city?5.4:4.5,depth=city?3.75:2.9;
  courtyard(p,width+.65,depth+.65);
  if(city){
    for(const [a,b] of [[[-width,2.35],[-width,-depth]],[[-width,-depth],[width,-depth]],
      [[width,-depth],[width,2.35]],[[-width,2.35],[-1.12,depth]],[[1.12,depth],[width,2.35]]])curtain(p,a,b,1.48);
    for(const [x,z] of [[-width,2.35],[width,2.35],[-width,-depth],[width,-depth]])tower(p,x,z,.57,2.12,{roof:false});
    gateway(p,0,depth,2.05,2.14);
    tower(p,.57,-1.56,.76,4.58,{flag:true});
    cottage(p,-3.80,-2.27,-.18,.95,P.orange);
    cottage(p,3.65,-2.15,.09,1.00,P.clay);
    cottage(p,3.90,1.09,-.39,.98,P.slateLight);
  }
  if(!city){
    cottage(p,3.53,1.16,-.28,.83,P.slateLight);
    cottage(p,1.94,-2.21,-.11,.84,P.clay);
  }
  greatHall(p,-.75,-.90,city?2.72:2.18,2.51,city?3.09:2.27,1.23,P.slate);
  for(const [x,z,angle,scale,tile] of [[-2.99,-.15,-.21,1.03,P.clay],[2.17,-.57,.20,1.1,P.orange],
    [-2.27,1.85,-.32,.90,P.slateLight],[1.23,1.73,.18,.88,P.clay]])cottage(p,x,z,angle,scale,tile);
  marketStall(p,-.3,1.33,-.04);
  if(city)marketStall(p,-3.91,1.45,-.21);
}

function cloister(p){
  cottage(p,2.87,-1.04,.03,.91,P.slate,true);
  for(const x of [1.6,2.2,2.8,3.4])p.drum(x,.04,.54,.11,.10,.95,6,P.pale);
  p.box(2.51,.99,.54,2.22,.16,.48,P.trim);
}
function shipyard(p){
  harborCrane(p,.74,3.04,.79);
  p.box(-.76,.12,3.28,3.9,.16,.86,P.wood,true);
  for(const x of [-2.08,-1.64,-1.20,-.76,-.32,.12]){
    const spread=.22+.16*Math.cos((x+.98)*1.4);
    p.line([x,.42,3.28],[x,.82,3.28+spread],P.wood);
    p.line([x,.42,3.28],[x,.82,3.28-spread],P.wood);
  }
  p.box(-.95,.28,3.28,2.95,.17,.16,P.beam);
}
function extensions(p,type,level){
  if(level===1)return;
  const large=level===3;
  switch(type){
    case 'fort':
      tower(p,-2.47,-1.82,.91,large?4.18:3.41,{flag:large});
      cottage(p,-3.45,-.05,-.29,.72,P.slate);
      if(large){
        curtain(p,[-4.28,1.96],[-.98,2.73],1.77);curtain(p,[.98,2.73],[4.12,2.1],1.77);
        tower(p,-4.29,1.88,.69,2.67);tower(p,4.13,1.98,.69,2.61);gateway(p,0,2.73,1.97,2.06);
      }
      break;
    case 'pass':
      cottage(p,-2.67,-1.43,-.12,.89,P.clay,true);
      tower(p,2.10,-2.12,.66,3.81,{flag:true});
      if(large){
        curtain(p,[-3.74,-2.69],[-.95,-2.73],2.20);curtain(p,[.95,-2.73],[2.16,-2.35],2.20);
        tower(p,-3.79,-2.71,.69,3.67,{roof:false});gateway(p,0,-2.72,1.90,2.4);
      }
      break;
    case 'manor':
      cottage(p,-1.70,-2.44,.1,.99,P.orange,true);
      hay(p,1.21,2.41,.75);hay(p,.29,2.56,.66);
      if(large){
        greatHall(p,-3.99,-1.41,1.87,2.51,2.46,.98,P.slate);
        for(const x of [2.54,3.45,4.32])for(const z of [-2.78,-3.52]){
          p.drum(x,0,z,.08,.06,.52,6,P.wood);p.oval(x,.88,z,.4,.59,.46,P.leaf,7);
        }
      }
      break;
    case 'port':
      cottage(p,-1.42,-3.04,Math.PI/2,1.04,P.slate,true);
      if(large){shipyard(p);cottage(p,-3.45,.09,-.15,.99,P.orange,true);}
      break;
    case 'abbey':
      cloister(p);
      if(large){greatHall(p,-2.9,-2.68,1.89,2.02,2.49,1.16,P.orange);tower(p,2.73,-2.31,.55,3.08);}
      break;
    case 'capital':
      marketStall(p,-1.88,4.58,-.1);marketStall(p,1.21,4.63,.23);
      if(large){
        greatHall(p,-5.13,-1.22,1.82,2.67,3.17,1.17,P.slateLight);
        tower(p,5.25,-1.89,.94,5.45,{flag:true});
      }
      break;
  }
}

function standard(p,type,mark,level){
  const heights={village:2.85,capital:3.95,fort:3.18,pass:3.25,port:3.08,abbey:3.15,manor:2.85};
  const besideGate={capital:[-1.18,4.09],fort:[-.91,2.17],pass:[-.85,.88],port:[.73,.94],manor:[-.72,1.39],abbey:[-1.21,2.21]};
  const [x,z]=besideGate[type]||[level===3?-1.25:.02,level===3?3.95:2.09];
  p.at(x,.12,z,-.32,type==='capital'?1.23:1,()=>{
    const h=heights[type]||2.85;
    p.drum(0,0,0,.073,.06,h+.23,7,P.wood);
    p.oval(0,h+.25,0,.095,.13,.095,P.gold,6);
    p.box(.56,h+.025,.015,1.37,.068,.07,P.gold);
    p.face([[.04,h,.03],[1.18,h,.03],[1.17,h-.93,.10],[.64,h-1.27,.15],[.04,h-.94,.07]],P.red,1.03);
    p.line([.04,h-.94,.088],[.64,h-1.27,.164],P.gold);
    p.line([.64,h-1.27,.164],[1.17,h-.93,.116],P.gold);
    // Charges use the same silhouettes as the corresponding map shields.
    const seal=points=>p.face(points.map(([xx,yy])=>[.61+xx,h-.51+yy,.20]),P.gold,1.12);
    if(mark==='pine'){
      for(const [y,r] of [[.04,.19],[-.08,.26],[-.21,.33]])seal([[-r,y],[0,y+.28],[r,y]]);
      seal([[-.05,-.18],[.05,-.18],[.05,-.32],[-.05,-.32]]);
    }else if(mark==='port'){
      seal([[-.047,.30],[.047,.30],[.047,-.19],[-.047,-.19]]);
      seal([[-.20,.095],[.20,.095],[.20,.025],[-.20,.025]]);
      for(const k of [-1,1])seal([[0,-.28],[k*.27,-.13],[k*.30,.003],[k*.19,-.085],[0,-.16]]);
    }else if(mark==='sun'){
      seal(Array.from({length:12},(_,i)=>[.166*Math.cos(i*tau/12),.166*Math.sin(i*tau/12)]));
      for(let i=0;i<8;i++){
        const a=i*tau/8;seal([[.19*Math.cos(a-.18),.19*Math.sin(a-.18)],[.31*Math.cos(a),.31*Math.sin(a)],[.19*Math.cos(a+.18),.19*Math.sin(a+.18)]]);
      }
    }else{
      seal([[-.32,.16],[-.12,.025],[0,.24],[.12,.025],[.32,.16],[.21,-.14],[-.21,-.14]]);
      seal([[-.21,-.17],[.21,-.17],[.19,-.235],[-.19,-.235]]);
    }
  });
}
export function createSettlement(THREE,site,market=site) {
  const theme=factionThemes[market.faction]||{...themePalettes.crimson,mark:'crown'};
  const level=market.level??1;
  const p=new Painter(THREE,{
    [P.slate]:theme.dark,[P.slateLight]:theme.light,[P.clay]:theme.primary,[P.orange]:theme.light,
    [P.ridge]:theme.light,[P.red]:theme.primary,[P.gold]:theme.metal
  });
  switch(site.type) {
    case 'capital': capital(p);break;
    case 'manor': manor(p);break;
    case 'pass': pass(p);break;
    case 'port': port(p,site);break;
    case 'fort': fort(p);break;
    case 'abbey': abbey(p);break;
    default: if(level===1)village(p,site.z>30);else marketTown(p,level===3);
  }
  extensions(p,site.type,level);
  standard(p,site.type,theme.mark,level);
  const group=p.finish(site.name || site.id);
  const w=site.type==='capital'?8.4:level===3?6.4:5.0;
  shadow(THREE,group,w,w*.70,.46);
  enliven(THREE,group,p);
  return group;
}

// Keep the pick target and its transform alive while rebuilding only the local landmark.
export function updateSettlementModel(T,anchor,site,market){
  const view=anchor.userData,theme=factionThemes[market.faction],color=theme?.primary;
  if(view.level===market.level&&view.faction===market.faction&&view.color===color&&anchor.children.length)return false;
  const next=createSettlement(T,site,market),previous=anchor.children[0];
  if(previous){
    anchor.remove(previous);
    previous.traverse(part=>{
      part.geometry?.dispose();
      part.material?.dispose();
    });
  }
  anchor.add(next);
  Object.assign(view,{level:market.level,faction:market.faction,color});
  return true;
}

// Marching parties are jointed miniatures. Each part is painted around its own pivot so that
// legs, necks, cloaks and wheels can move while the baked pen-and-wash shading stays intact.
function part(T,paints,pivot,draw){
  const p=new Painter(T,paints);
  p.pose={x:-pivot[0],y:-pivot[1],z:-pivot[2],r:0,s:1};
  draw(p);
  const node=p.finish('');
  node.position.set(...pivot);node.userData.pivot=pivot;
  return node;
}
function join(parent,...children){
  const origin=parent.userData.pivot;
  for(const child of children){
    if(origin)child.position.set(child.position.x-origin[0],child.position.y-origin[1],child.position.z-origin[2]);
    parent.add(child);
  }
}
// The cloth is a strip whose vertices are rewritten every frame. It streams behind the bearer.
function flag(T,cloth,trim,size){
  const n=7,count=(n+1)*2,positions=new Float32Array(count*3),colors=new Float32Array(count*3),index=[];
  for(let i=0;i<n;i++){const a=i*2;index.push(a,a+2,a+1,a+1,a+2,a+3);}
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  geometry.setIndex(index);
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  mesh.frustumCulled=false;
  const base=new T.Color(cloth).clone(),hoist=new T.Color(trim).clone(),length=1.18*size,height=.44*size;
  mesh.userData.wave=(time,pace)=>{
    const speed=3.6+pace*4.4,reach=1-.14*(1-pace);
    for(let i=0;i<=n;i++){
      const u=i/n,ripple=time*speed-u*5.4,sway=Math.sin(ripple)*u*(.09+.09*pace)*size;
      const droop=u*u*.34*size*(1-.8*pace),z=-u*length*reach,k=i*6;
      positions[k]=sway;positions[k+1]=-droop-.05*height*u;positions[k+2]=z;
      positions[k+3]=sway*1.25;positions[k+4]=-droop-height*(1-.34*u);positions[k+5]=z-.05*size*u;
      const shade=.88+.17*Math.cos(ripple),c=i?base:hoist,light=i?shade:1;
      for(const o of [k,k+3]){colors[o]=c.r*light;colors[o+1]=c.g*light;colors[o+2]=c.b*light;}
    }
    geometry.attributes.position.needsUpdate=true;geometry.attributes.color.needsUpdate=true;
  };
  mesh.userData.wave(0,0);
  return mesh;
}
function horse(T,paints,{coat,mane,cloth,seed=0}){
  const trunk=part(T,paints,[0,1.03,0],p=>{
    p.oval(0,1.03,0,.35,.42,.82,coat,9);
    p.oval(0,1.10,.58,.30,.36,.30,coat);
    p.oval(0,1.08,-.60,.33,.38,.30,coat);
    p.box(0,1.36,-.09,.51,.18,.41,P.beam);
    p.box(0,1.50,-.27,.40,.10,.09,P.wood);
    for(const side of [-1,1]){
      const flap=[[side*.28,1.34,-.47],[side*.34,1.24,.16],[side*.35,.91,.16],[side*.34,.83,-.30]];
      p.face(flap,cloth,.90);
      p.line(flap[2],flap[3],P.gold);p.line(flap[1],flap[2],P.gold);
      p.line([side*.345,1.02,.66],[side*.35,1.20,.16],P.beam);
      p.oval(side*.352,1.06,-.07,.03,.09,.11,P.gold,6);
    }
    p.line([-.345,1.02,.66],[0,.93,.80],P.beam);p.line([.345,1.02,.66],[0,.93,.80],P.beam);
  });
  const neck=part(T,paints,[0,1.20,.44],p=>{
    p.oval(0,1.36,.51,.23,.52,.33,coat);
    p.oval(0,1.72,.72,.20,.27,.34,coat);
    p.oval(0,1.60,.98,.14,.15,.19,coat);
    p.oval(0,1.56,1.10,.10,.09,.08,mane,6);
    p.oval(0,1.53,.42,.14,.42,.13,mane);
    p.oval(0,1.93,.60,.09,.12,.12,mane,6);
    for(const side of [-1,1]){
      const x=side*.14;
      p.face([[x-.07,1.92,.67],[x+.06,1.92,.81],[x+side*.04,2.13,.70]],coat);
      p.oval(x*1.29,1.78,.85,.033,.044,.048,P.ink,6);
      p.line([side*.15,1.60,.93],[side*.21,1.78,.70],P.beam);
      p.line([side*.21,1.78,.70],[side*.20,1.50,.36],P.beam);
    }
    p.line([-.15,1.60,.93],[.15,1.60,.93],P.gold);
  });
  const tail=part(T,paints,[0,1.24,-.76],p=>{
    p.oval(0,.90,-.74,.095,.40,.16,mane);p.oval(0,.60,-.80,.07,.22,.11,mane,6);
  });
  // Each leg is a shoulder or hip, a knee or hock, and a fetlock, so the hoof can fold up as it swings.
  const legs=[];
  for(const side of [-1,1])for(const fore of [false,true]){
    const x=side*.185,z=(fore?.45:-.44)+.05*side,bend=fore?0:-.10,hip=fore?.92:.96,joint=fore?.50:.54;
    const upper=part(T,paints,[x,hip,z],p=>{
      if(fore){
        p.oval(x,.80,z,.088,.19,.105,coat,6);
        p.drum(x,joint,z,.058,.074,.26,6,coat);
        p.oval(x,joint,z+.012,.066,.072,.07,coat,6);
      }else{
        p.oval(x,.86,z-.01,.115,.20,.16,coat,6);
        p.oval(x,.68,z-.06,.078,.17,.10,coat,6);
        p.oval(x,joint,z+bend,.064,.075,.075,coat,6);
      }
    });
    const lower=part(T,paints,[x,joint,z+bend],p=>{
      p.drum(x,.17,z+bend,.046,.055,joint-.17,6,coat);
      p.oval(x,.17,z+bend+.005,.054,.058,.062,coat,6);
    });
    const hoof=part(T,paints,[x,.16,z+bend],p=>{
      p.drum(x,0,z+bend+.03,.082,.058,.13,6,mane);
      p.oval(x,.135,z+bend-.035,.045,.04,.05,mane,5);
    });
    join(lower,hoof);join(upper,lower);
    legs.push({upper,lower,hoof,fore,lag:fore===(side>0)?0:Math.PI});
  }
  join(trunk,neck,tail,...legs.map(leg=>leg.upper));
  const swing=.46,reach=.9;
  function pose(time,pace,phase){
    // A standing horse shifts its weight, lowers its head now and then and flicks its tail.
    const calm=1-pace,graze=Math.pow(.5+.5*Math.sin(time*.37+seed*2.1),10);
    const paw=calm*Math.pow(.5+.5*Math.sin(time*.29+seed*4.3),16)*(.5+.5*Math.sin(time*5.2));
    legs.forEach(({upper,lower,hoof,fore,lag},i)=>{
      // Stance carries the hoof back under the body. In the swing half it lifts, folds and reaches forward.
      const a=phase+lag,lift=Math.pow(Math.max(0,-Math.sin(a)),.8)*pace,stride=-swing*Math.cos(a)*pace;
      if(fore){
        const scrape=i===3?paw:0;
        upper.rotation.x=stride-.30*lift-.42*scrape;
        lower.rotation.x=1.25*lift+.95*scrape;
        hoof.rotation.x=.75*lift+.5*scrape;
      }else{
        const cocked=i===0?calm*.5*(.5+.5*Math.sin(time*.21+seed)):0;
        upper.rotation.x=stride+.52*lift+.16*cocked;
        lower.rotation.x=-.62*lift-.34*cocked;
        hoof.rotation.x=.85*lift+.55*cocked;
      }
      // A planted hoof lies flat on the ground whatever the angle of the leg above it.
      const planted=1-Math.min(1,lift*3);
      hoof.rotation.x-=(upper.rotation.x+lower.rotation.x)*planted;
    });
    // The body sinks as the supporting pair spreads and rises again over the vertical leg.
    trunk.position.y=1.03-reach*(1-Math.cos(swing*Math.cos(phase)))*pace+Math.sin(time*1.7+seed)*.007*calm;
    trunk.rotation.x=Math.sin(phase*2)*.022*pace;
    trunk.rotation.z=Math.sin(phase)*.018*pace;
    neck.rotation.x=Math.sin(phase*2+.7)*.07*pace+calm*(graze*.42+Math.sin(time*.9+seed)*.03);
    neck.rotation.y=calm*Math.sin(time*.53+seed*3)*.10;
    tail.rotation.x=.42*pace+Math.sin(phase*2)*.06*pace;
    tail.rotation.z=Math.sin(time*2.6+seed)*(.10+.12*calm)+Math.sin(phase)*.16*pace;
  }
  return {node:trunk,pose};
}
function mounted(T,paints,style){
  const {cloak,armor,helm='cap',pole=0,pennon=0,shield=false,satchel=false,crest,seed=0}=style;
  const steed=horse(T,paints,{coat:style.coat,mane:style.mane||'#473d35',cloth:cloak,seed});
  const metal=helm==='iron'?'#8f989c':P.slateLight,staff=pole||(pennon?1.12:0);
  const body=part(T,paints,[0,1.45,-.08],p=>{
    p.oval(0,1.81,-.08,.22,.39,.17,armor);
    p.drum(0,1.50,-.08,.215,.19,.10,8,P.beam);
    for(const side of [-1,1]){
      p.oval(side*.26,1.31,-.04,.11,.32,.14,P.wood);
      p.oval(side*.32,1.07,.0,.10,.12,.14,P.beam);
      p.oval(side*.21,1.80,.04,.09,.22,.12,cloak);
      p.oval(side*.20,1.63,.15,.06,.06,.07,'#d1ac82',6);
      p.line([side*.20,1.63,.17],[side*.17,1.58,.55],P.beam);
    }
    p.oval(0,2.18,-.03,.14,.20,.135,'#d1ac82',8);
    if(helm==='hood'){
      p.oval(0,2.22,-.07,.185,.21,.185,cloak);
      p.drum(0,2.36,-.13,.10,.005,.17,6,cloak);
      p.oval(0,2.02,-.03,.21,.09,.18,cloak);
    }else if(helm==='iron'){
      p.drum(0,2.19,-.03,.176,.150,.16,8,metal);
      p.drum(0,2.35,-.03,.150,.005,.11,8,metal);
      p.box(0,2.09,.115,.045,.15,.035,metal);
      for(const side of [-1,1])p.oval(side*.22,2.0,-.06,.11,.07,.13,metal,6);
      if(crest)p.oval(0,2.47,-.10,.045,.11,.19,crest,6);
    }else{
      p.drum(0,2.21,-.03,.171,.130,.12,8,metal);
      p.drum(0,2.33,-.03,.13,.005,.13,8,metal);
      if(helm==='plume'){p.oval(0,2.47,-.11,.06,.13,.17,P.red,6);p.oval(0,2.40,-.24,.05,.10,.11,P.red,6);}
    }
    // Face the passing reader, so the charge remains visible even from an oblique camera.
    if(shield)p.at(-.30,1.68,-.04,-.78,.78,()=>{
      const v=[[-.18,.24,.03],[.18,.24,.03],[.18,-.06,.07],[0,-.28,.08],[-.18,-.06,.07]];
      p.face(v,cloak,1.05);p.loop(v,P.gold);
      p.line([0,-.15,.11],[0,.18,.11],P.gold);
      p.line([-.11,.07,.11],[.11,.07,.11],P.gold);
    });
    if(staff){
      p.drum(.30,1.43,-.03,.048*staff,.04*staff,1.6*staff,6,pole?P.gold:P.wood);
      if(pole)p.oval(.30,1.43+1.62*staff,-.03,.09*pole,.12*pole,.09*pole,P.gold,6);
      else p.drum(.30,1.43+1.6*staff,-.03,.05,.004,.24,6,'#aab1b3');
    }
    if(satchel){
      p.box(.30,1.34,-.22,.18,.24,.28,P.trim,true);
      p.box(.30,1.58,-.22,.20,.035,.30,P.wood);
      p.oval(.30,1.66,-.22,.05,.05,.17,'#e7dcc0',6);
      p.oval(.41,1.47,-.22,.03,.04,.04,P.gold,6);
    }
  });
  const cape=part(T,paints,[0,2.06,-.18],p=>{
    const hem=[[-.18,2.08,-.18],[.18,2.08,-.18],[.27,1.53,-.58],[0,1.40,-.71],[-.27,1.51,-.60]];
    p.face(hem,cloak,1);p.line(hem[2],hem[3],P.gold);p.line(hem[3],hem[4],P.gold);
  });
  join(body,cape);
  const size=pole||pennon,cloth=staff&&flag(T,paints[style.flag||cloak]||style.flag||cloak,paints[P.gold]||P.gold,size);
  if(cloth){cloth.position.set(.30,1.43+1.5*staff-1.45,-.01);body.add(cloth);}
  join(steed.node,body);
  function pose(time,pace,phase){
    steed.pose(time,pace,phase);
    body.rotation.x=.09*pace+Math.sin(phase*2+1.1)*.035*pace;
    body.position.y=.42+Math.abs(Math.cos(phase))*.035*pace;
    body.rotation.y=(1-pace)*Math.sin(time*.45+seed*1.7)*.16;
    cape.rotation.x=pace*(.30+Math.sin(time*7.3+seed)*.09)+Math.sin(time*1.9+seed)*.035;
    cloth?.userData.wave(time+seed,pace);
  }
  return {node:steed.node,pose};
}
function footman(T,paints,{tunic,helm='#8f989c',weapon='spear',shield=false,seed=0}){
  const body=part(T,paints,[0,.56,0],p=>{
    p.drum(0,.50,0,.185,.15,.50,8,tunic);
    p.drum(0,.50,0,.19,.19,.06,8,P.beam);
    p.oval(0,1.0,0,.17,.10,.14,tunic);
    p.oval(0,1.20,.01,.115,.15,.115,'#d1ac82',8);
    if(helm){p.drum(0,1.24,0,.135,.115,.10,8,helm);p.drum(0,1.34,0,.115,.005,.09,8,helm);}
    else{p.oval(0,1.30,-.01,.15,.07,.15,'#8a6f4a');p.drum(0,1.27,0,.21,.20,.025,8,'#8a6f4a');}
    p.oval(.20,.84,.03,.065,.20,.075,tunic,6);
    p.oval(.21,.64,.09,.05,.05,.055,'#d1ac82',6);
    if(weapon==='spear'){
      p.drum(.22,.10,.10,.022,.02,1.72,5,P.wood);
      p.drum(.22,1.82,.10,.045,.004,.22,5,'#aab1b3');
    }else if(weapon==='fork'){
      p.drum(.22,.10,.10,.022,.02,1.45,5,P.wood);
      for(const x of [-.07,0,.07])p.line([.22+x,1.55,.10],[.22+x,1.80,.10],P.ink);
      p.line([.15,1.55,.10],[.29,1.55,.10],P.ink);
    }else{
      p.drum(.22,.06,.10,.024,.02,1.30,5,P.wood);
    }
  });
  const arm=part(T,paints,[-.20,1.0,0],p=>{
    p.oval(-.20,.84,shield?.03:0,.065,.20,.075,tunic,6);
    p.oval(-.21,.64,shield?.09:.01,.05,.05,.055,'#d1ac82',6);
    if(shield)p.at(-.25,.80,.07,-.5,.62,()=>{
      const v=[[-.18,.24,.03],[.18,.24,.03],[.18,-.06,.07],[0,-.28,.08],[-.18,-.06,.07]];
      p.face(v,tunic,1.08);p.loop(v,P.gold);
    });
  });
  join(body,arm);
  const legs=[-1,1].map(side=>{
    const x=side*.085;
    const thigh=part(T,paints,[x,.56,0],p=>{p.drum(x,.30,0,.066,.078,.26,6,P.wood);p.oval(x,.30,.005,.064,.06,.066,P.wood,6);});
    const shin=part(T,paints,[x,.30,0],p=>{
      p.drum(x,.07,0,.056,.062,.23,6,P.wood);
      p.oval(x,.06,.035,.065,.06,.11,P.beam,6);
    });
    join(thigh,shin);
    return {thigh,shin};
  });
  const node=new T.Group();node.add(body,...legs.map(leg=>leg.thigh));
  function pose(time,pace,phase){
    const step=phase*1.68+seed;
    legs.forEach(({thigh,shin},i)=>{
      const a=step+i*Math.PI,lift=Math.max(0,-Math.sin(a))*pace;
      thigh.rotation.x=-.5*Math.cos(a)*pace-.34*lift;
      shin.rotation.x=1.05*lift;
    });
    body.position.y=.56-.5*(1-Math.cos(.5*Math.cos(step)))*pace+Math.sin(time*1.5+seed)*.005;
    body.rotation.z=Math.sin(step)*.04*pace;
    body.rotation.x=.07*pace;
    body.rotation.y=(1-pace)*Math.sin(time*.6+seed*2.3)*.28;
    arm.rotation.x=shield?Math.cos(step)*.10*pace:Math.cos(step)*.55*pace;
  }
  return {node,pose};
}
function wheel(p,x,z,r){
  const n=12,points=Array.from({length:n},(_,i)=>[x,r+.05+Math.sin(tau*i/n)*r,z+Math.cos(tau*i/n)*r]);
  p.loop(points,P.ink);
  p.loop(points.map(v=>[v[0],(v[1]-r-.05)*.80+r+.05,(v[2]-z)*.80+z]),P.wood);
  for(let i=0;i<n;i+=2) p.line([x,r+.05,z],points[i],P.wood);
  p.oval(x,r+.05,z,.09,.11,.11,P.beam,6);
}
function wagon(T,paints,covered){
  const bed=part(T,paints,[0,.59,-.62],p=>{
    p.box(0,.59,-.62,.94,.21,1.79,P.wood,true);
    for(const side of [-1,1]) {
      p.box(side*.42,.58,.63,.07,.10,1.6,P.wood);
      p.box(side*.47,.79,-.61,.09,.27,1.80,P.trim);
    }
    p.box(0,.80,.20,.86,.20,.10,P.trim);
    if(covered){
      // One arched sheet spans both hoops of the covered wagon.
      const arc=Array.from({length:9},(_,i)=>{
        const a=Math.PI*i/8;
        return [Math.cos(a)*.56,1.04+Math.sin(a)*.69];
      });
      for(let i=0;i<8;i++){
        const [ax,ay]=arc[i],[bx,by]=arc[i+1];
        p.face([[ax,ay,.27],[bx,by,.27],[bx,by,-1.35],[ax,ay,-1.35]],i%3?'#d6b67d':'#be985f');
        for(const z of [-1.36,.24]) p.line([ax,ay,z],[bx,by,z],P.wood);
      }
      p.box(-.24,.80,-1.50,.30,.28,.26,'#8a6a48',true);
      p.oval(.22,.92,-1.50,.15,.17,.15,'#9c7b52',6);
      p.oval(.56,1.0,-.2,.05,.09,.05,'#c98d3c',6);
    }else{
      for(const side of [-1,1])for(const z of [-1.4,-.62,.16]){
        p.line([side*.47,.8,z],[side*.47,1.36,z],P.wood);
      }
      for(const side of [-1,1])p.line([side*.47,1.34,-1.4],[side*.47,1.34,.16],P.wood);
      p.oval(0,1.12,-.98,.40,.36,.48,'#c9a650',7);
      p.oval(-.06,1.30,-.90,.25,.20,.30,'#d8ba68',6);
      for(const [x,z,turn] of [[-.20,-.24,0],[.22,-.14,.3],[0,-.44,.1]]){
        p.oval(x,1.0+turn*.3,z,.19,.23,.17,turn?'#cdb890':'#bda77c',6);
        p.oval(x,1.25+turn*.3,z,.06,.05,.06,'#8a6f4a',6);
      }
    }
  });
  const wheels=[];
  for(const side of [-1,1])for(const z of [-1.20,-.02])wheels.push(part(T,paints,[side*.55,.45,z],p=>wheel(p,side*.55,z,.40)));
  const node=new T.Group();node.add(bed,...wheels);
  function pose(time,pace,phase){
    for(const w of wheels)w.rotation.x=phase*.64;
    bed.position.y=.59+Math.sin(phase*3.1)*.016*pace;
    bed.rotation.z=Math.sin(phase*1.7)*.02*pace;
    bed.rotation.x=Math.sin(phase*2.3+1)*.008*pace;
  }
  return {node,pose};
}

export function createParty(THREE,kind,theme,job) {
  const T=THREE,paints=theme?{
    [P.red]:theme.primary,[P.gold]:theme.metal,[P.green]:theme.primary,
    '#557363':theme.primary,'#536975':theme.primary,'#be985f':theme.primary
  }:{};
  const group=new T.Group(),poses=[];
  group.name=kind;
  function add(piece,x=0,z=0,scale=1,lag=0){
    const slot=new T.Group();
    slot.position.set(x,0,z);slot.scale.setScalar(scale);slot.add(piece.node);group.add(slot);
    // Smaller figures take quicker steps to cover the same ground.
    poses.push((time,pace,phase)=>piece.pose(time,pace,phase/scale+lag));
  }
  let reach=[.62,1.27];
  if(kind==='caravan'){
    const harvest=job==='steward';
    add(horse(T,paints,{coat:harvest?'#7b6650':'#9a7451',mane:'#50443b',cloth:P.green,seed:1}),0,1.44,.79);
    add(wagon(T,paints,!harvest));
    const mast=flag(T,paints[P.green]||P.green,paints[P.gold]||P.gold,.62),pole=part(T,paints,[-.48,.82,-1.25],p=>{
      p.drum(-.48,.82,-1.25,.037,.031,1.23,6,P.gold);p.oval(-.48,2.07,-1.25,.07,.09,.07,P.gold,6);
    });
    mast.position.set(0,1.14,.02);pole.add(mast);group.add(pole);
    poses.push((time,pace)=>mast.userData.wave(time,pace));
    add(footman(T,paints,{tunic:harvest?'#8a7a4e':'#7c5a46',helm:null,weapon:harvest?'fork':'staff',seed:2}),.98,.55,.86,1.4);
    reach=[1.05,2.25];
  }else if(kind==='player'){
    add(mounted(T,paints,{coat:'#925c3c',cloak:P.red,armor:'#b99b60',helm:'plume',pole:1.25,shield:true}));
    add(footman(T,paints,{tunic:P.red,shield:true,seed:1}),-.74,-1.02,.80,1.3);
    add(footman(T,paints,{tunic:P.red,shield:true,seed:2}),.72,-1.30,.80,2.7);
    reach=[1.0,1.75];
  }else if(job==='raider'){
    add(mounted(T,paints,{coat:'#3d3633',mane:'#201c1b',cloak:'#7d2f2b',armor:'#5f5b58',helm:'iron',crest:'#b8402f',pennon:.5,flag:'#b8402f',shield:true}));
    add(mounted(T,paints,{coat:'#6e5646',mane:'#2b2523',cloak:'#5b3a33',armor:'#6b635c',helm:'iron',pennon:.42,flag:'#8f3a2c',seed:2}),-.86,-1.42,.86,1.9);
    reach=[1.05,1.9];
  }else if(kind==='envoy'){
    add(mounted(T,paints,{coat:'#c2ab8c',mane:'#6b5a4a',cloak:'#557363',armor:'#a59c86',helm:'hood',pennon:.55,satchel:true}));
    reach=[.62,1.3];
  }else{
    add(mounted(T,paints,{coat:'#605950',cloak:'#536975',armor:'#899393',helm:'iron',crest:'#536975',pole:.88,shield:true}));
    add(footman(T,paints,{tunic:'#536975',shield:true,seed:1}),-.72,-1.05,.80,1.3);
    add(footman(T,paints,{tunic:'#536975',shield:true,seed:2}),.70,-1.36,.80,2.7);
    reach=[1.0,1.75];
  }
  shadow(THREE,group,reach[0],reach[1],0);
  group.userData.animate=(time,pace,phase)=>{for(const pose of poses)pose(time,pace,phase);};
  group.userData.animate(0,0,0);
  return group;
}
