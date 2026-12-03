import { factionThemes, independentTheme } from './faction-themes.js';
import { createShip, animateShip } from './naval-art.js';

const waveVertex = `
varying vec2 sea;
void main(){vec4 world=modelMatrix*vec4(position,1.);sea=world.xz;gl_Position=projectionMatrix*viewMatrix*world;}`;
const waveFragment = `
varying vec2 sea;
uniform float tide;
uniform float storm;
float hash(vec2 p){return fract(sin(dot(p,vec2(71.29,17.71)))*42837.2);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
void main(){
  vec2 p=sea;float t=tide;
  float depth=noise(p*.054+vec2(.3,.2))*.7+noise(p*.17)*.3;
  vec3 base=mix(vec3(.078,.24,.255),vec3(.24,.45,.43),depth);
  float swell=sin(p.y*1.21+p.x*.37+3.2*noise(p*.115)+t*.64);
  float ripple=sin(p.y*4.8-p.x*.82+4.6*noise(p*.41)+t*1.55);
  base+=.019*swell+.009*ripple;
  float glint=smoothstep(.885,.992,swell*.74+ripple*.26)*smoothstep(.48,.9,noise(vec2(p.x*.52,p.y*.84)-t*.07));
  float lines=smoothstep(.978,.997,sin(p.y*2.5+p.x*.38+4.*noise(p*.18)+t*.7));
  float lace=sin(p.y*9.5+p.x*1.7+5.0*noise(p*.89)+t*1.45);
  float dashes=smoothstep(.92,.995,lace)*smoothstep(.57,.86,noise(p*vec2(1.6,4.4)-t*.22));
  base+=vec3(.21,.23,.17)*(glint+.19*lines)+vec3(.065,.073,.057)*dashes;
  base=mix(base,base*vec3(.76,.82,.9),storm);
  gl_FragColor=vec4(base,1.);
}`;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function ring(T,color,radius){
  const mesh=new T.Mesh(new T.RingGeometry(radius-.035,radius+.035,64),new T.MeshBasicMaterial({color,transparent:true,opacity:.83,depthWrite:false,side:T.DoubleSide}));
  mesh.rotation.x=-Math.PI/2;mesh.position.y=.055;return mesh;
}
function makeWake(T) {
  const length=15,geometry=new T.BufferGeometry(),positions=new Float32Array(length*2*3),alphas=new Float32Array(length*2);
  const indices=[];
  for(let i=0;i<length;i++){
    alphas[2*i]=alphas[2*i+1]=.43*(1-i/(length-1))**1.4;
    if(i)indices.push((i-1)*2,i*2,(i-1)*2+1,(i-1)*2+1,i*2,i*2+1);
  }
  geometry.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
  geometry.setAttribute('foam',new T.BufferAttribute(alphas,1));geometry.setIndex(indices);
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'attribute float foam;varying float f;void main(){f=foam;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float f;void main(){gl_FragColor=vec4(.76,.84,.70,f);}'});
  const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;const samples=[];
  let last=-1;
  function update(s,time){
    const x=s.x-Math.sin(s.heading)*1.65,z=s.z-Math.cos(s.heading)*1.65;
    if(!samples.length||time-last>=.16){samples.unshift({x,z,heading:s.heading});if(samples.length>length)samples.pop();last=time;}
    mesh.visible=Math.abs(s.speed)>.16&&s.hp>0;
    for(let i=0;i<length;i++){
      const point=i===0?{x,z,heading:s.heading}:samples[Math.min(i,samples.length-1)];
      const w=(.13+.04*i)*clamp(Math.abs(s.speed),.35,1.35);
      const dx=Math.cos(point.heading)*w,dz=-Math.sin(point.heading)*w;
      positions.set([point.x-dx,.059,point.z-dz,point.x+dx,.059,point.z+dz],6*i);
    }
    geometry.attributes.position.needsUpdate=true;
  }
  return {mesh,update};
}
function shoals(T,scene){
  let seed=31419;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const rock=new T.DodecahedronGeometry(1,0),stone=new T.MeshStandardMaterial({color:0x907d64,roughness:1,flatShading:true});
  const turf=new T.MeshStandardMaterial({color:0x7b8062,roughness:1,flatShading:true});
  const tree=new T.ConeGeometry(.6,1.9,6),pine=new T.MeshStandardMaterial({color:0x425d4f,roughness:1});
  for(const [cx,cz,k] of [[-29,-13,1.3],[28,16,1],[-19,-23,.95],[18,-24,.68],[-31,14,.6],[16,27,1.1]]){
    for(let i=0;i<10;i++){
      const x=cx+(rand()-.5)*7*k,z=cz+(rand()-.5)*4*k,size=(.8+rand()*1.5)*k;
      const m=new T.Mesh(rock,stone);m.position.set(x,-.34,z);m.scale.set(size*1.5,size,size*.8);m.rotation.y=rand()*6;scene.add(m);
      if(i%3===0){const cover=new T.Mesh(rock,turf);cover.position.set(x,size*.55,z);cover.scale.set(size*.86,size*.34,size*.59);scene.add(cover);
        const fir=new T.Mesh(tree,pine);fir.position.set(x,size*.76+.65,z);fir.scale.setScalar(.7+rand()*.4);scene.add(fir);}
    }
  }
}
export function createNavalScene(T,game,config){
  const scene=new T.Scene();scene.background=new T.Color('#6b8e89');
  const weather=String(config.weather?.id??config.weather?.name??config.weather??'');
  const wet=/rain|storm|thunder|heavy|雨|雷/i.test(weather),storm=/storm|thunder|heavy|暴雨|雷/i.test(weather);
  const sun=new T.DirectionalLight(storm?0xdde4ee:0xffe4ae,storm?1.65:2.05);sun.position.set(-15,25,8);
  scene.add(new T.HemisphereLight(0xfff1cd,0x72888a,1.7),sun);
  const water=new T.Mesh(new T.PlaneGeometry(320,320),new T.ShaderMaterial({uniforms:{tide:{value:0},storm:{value:storm?1:0}},vertexShader:waveVertex,fragmentShader:waveFragment}));
  water.rotation.x=-Math.PI/2;scene.add(water);shoals(T,scene);
  const allyTheme=factionThemes[config.allyFaction]||independentTheme;
  const parts=new Map(),slots=new Map(),pellets=new Map();
  const marker=ring(T,0xf0cf7c,2.31),target=ring(T,0xe48868,2.1),flagMark=ring(T,0xe7dbb2,1.04);
  for(const m of [marker,target,flagMark]){m.visible=false;scene.add(m);}
  for(const s of game.ships){
    const ship=createShip(T,s.kind,s.friendly?'ally':'enemy',s.friendly?allyTheme:undefined),wake=makeWake(T);
    const contact=new T.Mesh(new T.PlaneGeometry(3.9,6.7),new T.ShaderMaterial({
      transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 v;void main(){float d=dot(v,v);float rim=1.-smoothstep(.32,1.,d);gl_FragColor=vec4(.035,.12,.105,.38*rim);}'
    }));contact.rotation.x=-Math.PI/2;contact.renderOrder=-1;
    scene.add(wake.mesh,contact,ship);parts.set(s,{ship,wake,contact,submerge:0});
    const group=new T.Group(),bgMat=new T.MeshBasicMaterial({color:0x353b31}),fillMat=new T.MeshBasicMaterial({color:s.friendly?allyTheme.light:0xd89a7d});
    const bg=new T.Mesh(new T.PlaneGeometry(1.56,.125),bgMat),fill=new T.Mesh(new T.PlaneGeometry(1.5,.073),fillMat);fill.position.z=.012;group.add(bg,fill);scene.add(group);slots.set(s,{group,fill});
  }
  const shotGeo=new T.SphereGeometry(.12,6,4),shotMat=new T.MeshBasicMaterial({color:0xffdf9a});
  const rainCount=wet?190:0;
  const rainPos=new Float32Array(rainCount*6),rainGeo=new T.BufferGeometry();
  rainGeo.setAttribute('position',new T.BufferAttribute(rainPos,3));
  const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xbad2ce,transparent:true,opacity:.42}));rain.frustumCulled=false;if(wet)scene.add(rain);
  function draw(time,dt,camera){
    water.material.uniforms.tide.value=time;
    for(const [s,v] of parts){
      if(s.hp<=0)v.submerge=Math.min(2.5,v.submerge+dt);
      const phase=time*1.4+s.index*1.7+(s.friendly?0:1.9),sub=v.submerge;
      v.ship.visible=sub<2.49;v.ship.position.set(s.x,Math.sin(phase)*.062-sub*1.55,s.z);
      v.contact.visible=v.ship.visible;v.contact.position.set(s.x+.13,.018,s.z+.08);v.contact.rotation.z=s.heading;
      v.ship.rotation.set(.024*Math.sin(phase*.77)+sub*.17,s.heading,Math.cos(phase)*.027+sub*.28,'YXZ');
      animateShip(v.ship,time+s.index*.19,s.speed,game.wind-s.heading);v.wake.update(s,time);
      const {group,fill}=slots.get(s);
      group.visible=s.hp>0&&(s.hp<s.startHp-.1||s===game.flagship||s.id===game.focusId);
      group.position.set(s.x,s.kind==='carrack'?4.22:s.kind==='cog'?3.43:2.75,s.z);
      group.quaternion.copy(camera.quaternion);fill.scale.x=s.hp/s.maxHp;fill.position.x=-.75*(1-fill.scale.x);
    }
    function place(mesh,spot){mesh.visible=Boolean(spot);if(spot){mesh.position.x=spot.x;mesh.position.z=spot.z;}}
    place(marker,game.flagship);place(target,game.enemies.find(s=>s.hp>0&&s.id===game.focusId));place(flagMark,game.signal==='rally'&&game.flagPoint);
    const current=new Set();
    for(const p of game.projectiles){
      current.add(p.id);let dot=pellets.get(p.id);if(!dot){dot=new T.Mesh(shotGeo,shotMat);pellets.set(p.id,dot);scene.add(dot);}
      const f=p.time/p.duration;dot.position.set(p.from.x+(p.to.x-p.from.x)*f,1.14+Math.sin(f*Math.PI)*2.3,p.from.z+(p.to.z-p.from.z)*f);
    }
    for(const [id,obj] of pellets)if(!current.has(id)){scene.remove(obj);pellets.delete(id);}
    if(wet){
      for(let i=0;i<rainCount;i++){
        const y=11-((time*8+i*.631)%11),x=((i*17.235)%56)-28+y*.13,z=((i*7.67)%42)-21;
        rainPos.set([x,y,z,x-.09,y-.62,z+.04],i*6);
      }
      rainGeo.attributes.position.needsUpdate=true;
    }
    if(storm){const cycle=time%11;sun.intensity=cycle>8.2&&cycle<8.34?3.9:1.65;}
  }
  function dispose(){
    const gs=new Set([shotGeo,rainGeo]),ms=new Set([shotMat,rain.material]);
    scene.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of [].concat(o.material))ms.add(m);});
    for(const g of gs)g.dispose();for(const m of ms)m.dispose();
  }
  return {scene,water,draw,dispose};
}
