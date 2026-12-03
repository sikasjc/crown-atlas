import { factionThemes, independentTheme } from './faction-themes.js';
import { infantryGeometry } from './battle-art.js';
import { WALL_HEIGHT, LADDER_X, KEEP_Z } from './siege-rules.js';

export function buildSiegeScene(T,scene,config,game){
  const s=game.state,team=f=>{const h=factionThemes[f]||independentTheme;return {cloth:h.primary,shade:h.dark,trim:h.metal};};
  const ally=team(config.allyFaction),enemy=team(config.enemyFaction),def=s.defending?ally:enemy,atk=s.defending?enemy:ally;
  const stone=['#a39d89','#8d9486','#969b8e','#aaad99','#aaa591','#adab96'],wood='#75523b',iron='#535954',roof=def.shade;
  let seed=1187;function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
  const material=new T.MeshLambertMaterial({flatShading:true});
  const shapes={box:new T.BoxGeometry(),cyl:new T.CylinderGeometry(1,1,1,10),roof:new T.ConeGeometry(1,1,10),
    cone:new T.ConeGeometry(1,1,6),rock:new T.IcosahedronGeometry(1,0)};
  const sets={},stamp=new T.Object3D(),color=new T.Color();
  function place(shape,x,y,z,sx,sy,sz,shade,turn=0,tilt=0,roll=0){
    stamp.position.set(x,y,z);stamp.rotation.set(tilt,turn,roll);stamp.scale.set(sx,sy,sz);stamp.updateMatrix();
    (sets[shape]??=[]).push([stamp.matrix.clone(),shade]);
  }
  const box=(...v)=>place('box',...v),cyl=(...v)=>place('cyl',...v),cone=(...v)=>place('roof',...v);
  const ground=new T.Mesh(new T.PlaneGeometry(190,148),new T.MeshLambertMaterial({color:config.season==='冬季'?'#d4d3bb':'#9da478'}));
  ground.rotation.x=-Math.PI/2;ground.position.y=-.11;ground.receiveShadow=true;scene.add(ground);
  box(0,-.05,8,6.8,.13,56,'#b5a079');box(0,-.015,-7,33,.12,15,'#a6a18d');
  for(let i=0;i<130;i++){const x=(rand()-.5)*15,z=-13+rand()*46;
    if(Math.abs(x)>3&&z>1)continue;
    box(x,.035,z,.17+rand()*.52,.033,.12+rand()*.32,z<0?'#919282':'#a08e6c',rand()*2);}
  for(let i=0;i<150;i++){const x=(rand()-.5)*95,z=(rand()-.5)*66;
    if(Math.abs(x)<20&&z>-19&&z<22)continue;
    const h=.6+rand()*2.8;
    if(rand()<.70){cyl(x,h*.4,z,.15,h*.8,.15,wood);place('cone',x,h*.9,z,h*.45,h*1.5,h*.45,['#5a775c','#637d60','#718564'][i%3]);}
    else place('rock',x,h*.13,z,h*.6,h*.42,h*.52,'#858d79',rand()*3);}
  for(let i=0;i<21;i++){const x=-72+i*7.3,z=-35-rand()*13,h=4+rand()*8;
    place('rock',x,-.5,z,7+rand()*7,h,8,['#969e87','#82917d','#899580'][i%3],rand()*4);}
  function wall(x1,x2,z,height=WALL_HEIGHT){
    const span=x2-x1;box((x1+x2)/2,height/2-.04,z,span,height,1.55,'#7c8178');
    const rowHeight=.70;
    for(let j=0;j<Math.floor(height/rowHeight);j++){
      let x=x1;
      while(x<x2-.03){
        const width=Math.min(x2-x,1.45+rand()*.80-(j%2&&x===x1?.70:0));
        box(x+width/2,j*rowHeight+rowHeight*.48,z+.83,width-.038,rowHeight-.042,.18,stone[Math.floor(rand()*stone.length)]);
        x+=width;
      }
    }
    box((x1+x2)/2,height-.12,z,span+.18,.27,1.99,'#c4bba0');
    for(let x=x1+.45;x<x2-.12;x+=1.31)box(x,height+.40,z+.52,.76,.91,.78,'#b2af98');
  }
  function banner(x,y,z,h=2.2,shade=def.cloth){
    box(x,y,z,.73,h,.08,shade);box(x,y+.10,z+.05,.07,h*.68,.026,def.trim);box(x,y+.24,z+.054,.42,.09,.025,def.trim);
    box(x,y+h*.50,z,.89,.11,.13,wood);
  }
  function tower(x,z,r,h,spire=false){
    cyl(x,h*.49,z,r,h,r,stone[1]);
    for(let y=.5;y<h;y+=1.48)cyl(x,y,z,r+.04,.13,r+.04,stone[4]);
    cyl(x,h-.45,z,r+.17,.42,r+.17,stone[2]);cyl(x,h-.09,z,r+.35,.37,r+.35,stone[5]);
    for(let k=0;k<10;k++){
      const a=k*Math.PI/5;box(x+Math.sin(a)*r,h+.32,z+Math.cos(a)*r,r*.68,.78,.49,stone[(k+2)%6],a);
      if(k%2===0)box(x+Math.sin(a)*(r+.01),h*.60,z+Math.cos(a)*(r+.01),.16,1.05,.09,'#474e46',a);
    }
    if(spire){cone(x,h+1.35,z,r*1.28,2.95,r*1.28,roof);cyl(x,h+3.12,z,.048,1.09,.048,wood);box(x+.42,h+3.34,z,.81,.32,.04,def.cloth);}
  }
  wall(-20,-2.25,0);wall(2.25,20,0);
  tower(-19.5,0,2.25,6.3);tower(19.5,0,2.25,6.3);
  tower(-3.35,-.45,1.55,7.0,true);tower(3.35,-.45,1.55,7.0,true);
  box(0,5.48,-.16,4.8,1.42,1.9,stone[3]);
  for(let i=-2;i<=2;i++)box(i,6.49,.40,.57,.70,.69,stone[4]);
  for(let k=0;k<9;k++){
    const a=Math.PI*k/8;box(2.15*Math.cos(a),3.53+1.48*Math.sin(a),.78,.81,.59,.60,stone[(k+2)%6],0,0,a-Math.PI/2);
  }
  banner(-.02,5.80,.87,1.08);banner(-14,3.22,1.00,2.1);banner(13.6,3.22,1,2.1);
  // The rear enclosure and elevated keep remain visible through the gate and over the curtain wall.
  for(const side of [-1,1]){
    box(side*19,2,-7.5,1.3,4,14.9,stone[1]);
    for(let z=-14;z<0;z+=1.55)box(side*19,4.35,z,1.36,.78,.79,stone[5]);
    tower(side*18.8,-14.6,1.8,5.1,true);
  }
  wall(-18.8,18.8,-14.7,3.6);
  box(.5,3.35,-13.8,7.6,6.7,3.9,stone[3]);box(.5,7.10,-13.8,7.9,1.04,4.08,stone[2]);
  for(let x=-2.9;x<=4;x+=1.2)box(x,7.92,-11.88,.73,.77,.65,stone[5]);
  for(let i=0;i<3;i++)box(-1.8+i*2.1,4.55,-11.79,.46,1.13,.12,'#555d53');
  tower(-4,-13.2,1.37,7.55,true);tower(4.8,-13.3,1.37,7.55,true);
  banner(.3,3.0,-11.76,2.75);cyl(0,1.74,KEEP_Z,.075,3.5,.075,wood);
  // Barracks and stores sit against the side curtains, leaving the assault lanes and the inner banner in view.
  for(const [x,z,turn] of [[-13,-10,.10],[12,-9,-.14],[-15,-5,-.09],[10,-13,.08]]){
    box(x,.87,z,2.6,1.7,1.9,'#c8b589',turn);
    box(x,1.48,z+.91,2.64,.13,.12,wood,turn);
    for(const side of [-1,1]){
      box(x+side*.64,2.02,z,1.58,.19,2.35,'#7d6652',turn,0,-side*.43);
      box(x+side*1.13,.9,z+.93,.15,1.78,.16,wood,turn);
    }
    box(x,.57,z+.98,.66,1.12,.13,'#5b5240',turn);
  }
  for(const [x,z] of [[-7.5,13.5],[8.5,15.3]]){
    box(x,.63,z,2.75,1.22,2.11,'#a99570');
    for(const side of [-1,1])box(x+side*.68,1.54,z,1.72,.15,2.52,'#c8b588',0,0,-side*.48);
    box(x,.48,z+1.10,.72,.94,.07,'#71634c');
    for(let j=0;j<3;j++)box(x-.8+j*.65,.24,z-1.68,.55,.49,.62,wood);
    cyl(x+2.10,1.25,z,.049,2.5,.049,wood);box(x+2.49,2.27,z,.78,.38,.06,atk.cloth);
  }
  for(const x of [-5.4,5.4]){
    cyl(x,.75,1.65,.12,1.5,.12,'#534b3c');cyl(x,1.46,1.65,.30,.29,.30,iron);
    place('cone',x,1.80,1.65,.23,.68,.23,'#d99540');
    place('cone',x,1.79,1.71,.12,.46,.12,'#f7ca5f');
  }
  const staticShadow=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
  for(const [name,items] of Object.entries(sets)){
    const mesh=new T.InstancedMesh(shapes[name],material,items.length);
    items.forEach(([matrix,shade],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(shade));});
    mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
  }
  const dynMaterials=new Map();
  function piece(parent,shape,x,y,z,sx,sy,sz,shade,rx=0,ry=0,rz=0){
    if(!dynMaterials.has(shade))dynMaterials.set(shade,new T.MeshLambertMaterial({color:shade,flatShading:true}));
    const m=new T.Mesh(shapes[shape],dynMaterials.get(shade));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);
    m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
  }
  const flag=piece(scene,'box',.70,2.90,KEEP_Z,1.40,.76,.06,def.cloth);
  const doors=[];
  for(const side of [-1,1]){
    const leaf=new T.Group();leaf.position.set(side*2.17,0,.44);scene.add(leaf);doors.push(leaf);
    const center=-side*1.08;
    piece(leaf,'box',center,2.25,0,2.17,4.50,.34,wood);
    for(let i=0;i<6;i++)piece(leaf,'box',-side*(.18+.36*i),2.24,.195,.315,4.46,.08,i%2?'#855f42':'#796047');
    for(const y of [.8,2.6,3.94])piece(leaf,'box',center,y,.27,2.10,.155,.10,iron);
    piece(leaf,'box',center,2.04,.27,.14,4.05,.12,iron,0,0,side*.40);
  }
  const ram=new T.Group();scene.add(ram);
  for(const x of [-1,1]){
    piece(ram,'box',x,.66,0,.18,.31,3.22,wood);
    for(const z of [-1.05,1.05]){
      piece(ram,'cyl',x*1.10,.44,z,.44,.22,.44,'#443d31',0,0,Math.PI/2);
      piece(ram,'box',x*.77,1.34,z,.18,1.65,.18,wood,0,0,x*.29);
    }
    piece(ram,'box',x*.60,2.25,0,1.42,.20,3.40,'#79533c',0,0,-x*.34);
  }
  const log=piece(ram,'cyl',0,1.05,-.44,.23,4.12,.23,'#8d684b',Math.PI/2);
  const head=piece(ram,'cone',0,1.05,-2.62,.33,.64,.33,iron,-Math.PI/2);
  const ladder=new T.Group();scene.add(ladder);
  for(const x of [-.60,.60])piece(ladder,'box',x,2.98,0,.13,6.10,.15,wood);
  for(let i=0;i<12;i++)piece(ladder,'box',0,.16+i*.51,0,1.26,.104,.13,'#ba9866');
  const kits=new Map();
  for(const u of game.men){
    const k=(u.friendly?'f':'e')+(u.troopId||u.type);
    if(!kits.has(k))kits.set(k,[]);
    kits.get(k).push(u);
  }
  const groups=[];
  function actors(geometry,n){const m=new T.InstancedMesh(geometry,staticShadow,n);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.castShadow=true;scene.add(m);return m;}
  for(const list of kits.values()){
    const u=list[0],g=infantryGeometry(T,u.type,u.friendly?ally:enemy,u);
    groups.push({list,data:g,body:actors(g.body,list.length),arm:actors(g.arm,list.length),legs:actors(g.leg,list.length*2)});
  }
  const child=new T.Object3D(),composed=new T.Matrix4();
  const arrowGeo=new T.ConeGeometry(.035,.75,4);arrowGeo.rotateX(Math.PI/2);
  const flight=new T.InstancedMesh(arrowGeo,dynMaterials.get(wood),12);flight.frustumCulled=false;scene.add(flight);
  function render(gameTime){
    const drive=s.engines.ram,lift=s.engines.ladder;
    ram.visible=drive.count>0;ram.position.set(0,0,13.2-drive.travel*10.9);
    const jolt=drive.travel===1&&s.attackOrder==='ram'?.42*Math.sin(gameTime*7):0;
    log.position.z=-.44+jolt;head.position.z=-2.62+jolt;
    ladder.visible=lift.count>0;
    ladder.position.set(LADDER_X,.1,12.2-lift.travel*9.22);
    ladder.rotation.x=-(1.36-lift.travel*1.02);
    doors[0].rotation.y=s.gateBroken?1.40:0;doors[1].rotation.y=s.gateBroken?-1.40:0;
    if(s.keepTaken)flag.material.color.set(atk.cloth);
    for(const group of groups){
      let n=0;
      for(const u of group.list){
        if(u.hp<=0)continue;
        const t=gameTime*5+u.index,act=s.phase==='battle';
        stamp.position.set(u.x,u.y+(act?.022*Math.abs(Math.sin(t)):0),u.z);stamp.rotation.set(0,u.heading,0);stamp.scale.setScalar(.91);stamp.updateMatrix();
        group.body.setMatrixAt(n,stamp.matrix);
        child.scale.setScalar(1);child.position.set(...group.data.armOrigin);
        child.rotation.set(act?-.21+.43*Math.sin(t):-.15,0,0);child.updateMatrix();composed.multiplyMatrices(stamp.matrix,child.matrix);group.arm.setMatrixAt(n,composed);
        for(let leg=0;leg<2;leg++){
          child.position.set((leg?-1:1)*group.data.legX,0,0);child.rotation.set(act?.15*Math.sin(t+leg*Math.PI):0,0,0);
          child.updateMatrix();group.legs.setMatrixAt(n*2+leg,composed.multiplyMatrices(stamp.matrix,child.matrix));
        }n++;
      }
      group.body.count=n;group.arm.count=n;group.legs.count=n*2;
      for(const m of [group.body,group.arm,group.legs])m.instanceMatrix.needsUpdate=true;
    }
    let arrows=0;
    const side=game.defenders.filter(u=>u.hp>0),outside=game.attackers.filter(u=>u.hp>0);
    if(s.phase==='battle'&&s.engaged&&side.length&&outside.length){
      for(let i=0;i<7;i++){
        const cycle=gameTime*.67+i*.71,t=cycle%1;
        if(t>.61)continue;
        const p=t/.61,source=side[(i*5+Math.floor(cycle))%side.length],target=outside[(i*7+Math.floor(cycle))%outside.length];
        const dx=target.x-source.x,dz=target.z-source.z,dy=target.y-source.y;
        stamp.position.set(source.x+p*dx,source.y+1.16+dy*p+3.8*Math.sin(p*Math.PI),source.z+p*dz);
        stamp.rotation.set(-Math.atan2(dy+Math.cos(p*Math.PI)*11.9,Math.hypot(dx,dz)),Math.atan2(dx,dz),0,'YXZ');stamp.scale.setScalar(1);stamp.updateMatrix();flight.setMatrixAt(arrows++,stamp.matrix);
      }
    }
    flight.count=arrows;flight.instanceMatrix.needsUpdate=true;
  }
  return {ground,render};
}
