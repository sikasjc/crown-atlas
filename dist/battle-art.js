import {sculpture} from './miniature.js';
import { factionThemes, independentTheme } from './faction-themes.js';
import { createSettlement } from './models.js';

const clamp=(v,low,high)=>Math.min(high,Math.max(low,v));
const palette={iron:'#819095',lightIron:'#c6c6ae',darkIron:'#414e50',leather:'#5d4538',wood:'#70563a',gold:'#d7b570',skin:'#c79f7d'};
function livery(faction,friendly=false){
  const theme=factionThemes[faction]||(friendly?independentTheme:null);
  return theme?{cloth:theme.primary,shade:theme.dark,trim:theme.metal,friendly}:
    {cloth:'#58646b',shade:'#3b4349',trim:'#d4c394',friendly};
}

export function floorHeight(x,z){
  return .17*Math.sin(.16*x+z*.09)+.12*Math.cos(.18*z-x*.11)+.08*Math.sin(.35*x-.21*z);
}

function randomSource(seed){
  return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
}

export function infantryGeometry(T,type,team,troop){
  const b=sculpture(T),arm=sculpture(T),boot=sculpture(T);
  const {cloth,trim,shade}=team,fresh=troop.tier===1,elite=troop.tier>=3;
  b.tube(cloth,[0,.97,0],.29,.22,.65);
  b.tube(palette.leather,[0,.83,0],.29,.27,.085);
  b.box(trim,[0,.83,.26],[.095,.07,.055]);
  b.tube(shade,[0,.68,0],.33,.285,.2);
  b.oval(palette.skin,[0,1.43,.012],[.19,.235,.19]);
  if(type==='archer'){
    b.oval(shade,[0,1.51,-.047],[.216,.24,.206]);b.oval(palette.skin,[0,1.44,.113],[.15,.155,.113]);
    b.oval(palette.leather,[0,1.47,.216],[.12,.028,.025]);
    b.tube(palette.leather,[-.16,1.11,-.20],.12,.14,.55,[-.36,0,-.17]);
    for(let k=0;k<3;k++)b.tube(trim,[-.25+k*.052,1.44,-.28],.017,.014,.49,[-.31,0,-.15]);
    b.box(palette.leather,[.01,1.07,.236],[.075,.62,.037],[0,0,-.62]);
  }else if(fresh){
    b.oval(shade,[0,1.56,-.02],[.20,.125,.20]);
    b.tube(palette.leather,[0,1.51,0],.205,.205,.052);
    b.tube(palette.wood,[-.28,.99,.26],.26,.265,.06,[Math.PI/2,0,0],10);
    b.oval(palette.iron,[-.28,.99,.305],[.075,.075,.04]);
  }else{
    b.tube(palette.darkIron,[0,1.34,-.018],.219,.19,.24);
    b.oval(palette.iron,[0,1.55,0],[.225,.19,.22]);
    b.tube(palette.lightIron,[0,1.50,0],.232,.235,.065);
    b.spike(palette.iron,[0,1.72,-.01],.155,.17);
    b.box(palette.lightIron,[0,1.418,.202],[.052,.158,.06]);
    for(const side of [-1,1])b.oval(palette.iron,[side*.205,1.235,0],[.142,.109,.173]);
    const x=-.263;
    const shield=(width,y,h,depth,color)=>b.face([[x-width,y+h*.45,depth],[x+width,y+h*.45,depth],[x+width*.88,y-h*.19,depth],[x,y-h*.53,depth],[x-width*.88,y-h*.19,depth]],color);
    shield(.277,.996,.87,.295,palette.darkIron);shield(.244,1.00,.78,.305,cloth);
    b.box(trim,[x,1.02,.319],[.06,.59,.018]);b.box(trim,[x,1.12,.321],[.35,.055,.018]);b.oval(palette.gold,[x,1.082,.337],[.062,.066,.027]);
  }
  if(elite){
    b.face([[-.20,1.30,-.15],[.20,1.30,-.15],[.30,.55,-.31],[-.29,.58,-.31]],shade);
    for(const side of [-1,1])b.oval(trim,[side*.23,1.23,.01],[.145,.072,.175]);
    if(type!=='archer')b.spike(trim,[0,1.83,-.04],.078,.29,[.24,0,0]);
  }
  b.oval(cloth,[-.26,1.06,.035],[.12,.2,.11]);b.oval(palette.skin,[-.263,.915,.153],[.079,.09,.083]);
  arm.oval(cloth,[0,-.08,0],[.11,.195,.10]);arm.oval(palette.skin,[0,-.25,.09],[.084,.098,.075]);
  if(type==='spear'){
    const extension=troop.troopId==='pikeguard'?.70:0;
    arm.tube(palette.wood,[.015,.42+extension/2,.128],.038,.033,2.12+extension,[-.07,0,.03]);
    arm.spike(palette.lightIron,[.005,1.65+extension,.04],.096,.43,[-.07,0,.03],4);
    arm.face([[.015,1.37,.06],[.40,1.26,.02],[.035,1.15,.075]],cloth);
  }else if(troop.troopId==='crossbow'){
    arm.box(palette.wood,[0,-.15,.27],[.07,.09,.85]);
    arm.box(palette.darkIron,[0,-.13,.49],[.80,.055,.092]);
    for(const side of [-1,1])arm.box('#dbcba4',[side*.19,-.11,.38],[.46,.015,.015],[0,-side*.5,0]);
    arm.tube(palette.lightIron,[0,-.088,.42],.017,.017,.56,[Math.PI/2,0,0]);
  }else if(type==='archer'){
    const length=fresh?.94:troop.troopId==='longbow'?1.65:1.18;
    const points=[];
    for(let k=0;k<=6;k++){const t=k/6;points.push([.02,(t-.5)*length,.01+.30*Math.sin(Math.PI*t)]);}
    for(let i=0;i<6;i++){
      const a=points[i],c=points[i+1],dy=c[1]-a[1],dz=c[2]-a[2];
      arm.tube(palette.wood,[.02,(a[1]+c[1])/2,(a[2]+c[2])/2],.036,.03,Math.hypot(dy,dz),[Math.atan2(dz,dy),0,0]);
    }
    arm.tube('#e5d6a7',[.025,0,.02],.013,.013,length);
    arm.tube(palette.wood,[.024,-.12,.26],.025,.025,.78,[Math.PI/2,0,0]);
    arm.spike(palette.iron,[.024,-.12,.71],.054,.17,[Math.PI/2,0,0]);
  }else{
    arm.box(palette.leather,[.015,-.17,.133],[.075,.30,.063]);
    arm.box(trim,[.019,-.022,.139],[.30,.055,.081]);
    arm.box(palette.lightIron,[.018,.32,.14],[.096,.68,.073]);arm.spike(palette.lightIron,[.018,.73,.14],.07,.17,undefined,4);
  }
  boot.oval('#454844',[0,.27,0],[.113,.27,.124]);boot.box(palette.leather,[0,.107,.037],[.20,.20,.28]);
  return {body:b.finish(),arm:arm.finish(),leg:boot.finish(),armOrigin:[.288,1.20,.037],legX:.138};
}
function knightGeometry(T,team,hero,troop={}){
  const b=sculpture(T),weapon=sculpture(T),boot=sculpture(T),{cloth,shade,trim}=team;
  const coat=hero?'#ae8051':team.friendly?'#71513c':'#8f8070';
  b.oval(coat,[0,.94,0],[.335,.435,.73]);b.oval(coat,[0,1.27,.46],[.238,.44,.29],[-.27,0,0]);
  b.oval(coat,[0,1.57,.67],[.19,.24,.28],[-.38,0,0]);b.oval(coat,[0,1.49,.89],[.15,.146,.21]);
  b.oval('#493d32',[0,1.34,.35],[.11,.44,.12],[-.27,0,0]);b.oval('#493d32',[0,.84,-.66],[.12,.39,.14],[.27,0,0]);
  for(const k of [-1,1]){
    const x=k*.207;
    for(const z of [-.46,.42]){b.tube(coat,[x,.46,z],.085,.105,.65);b.box('#403930',[x,.112,z+.01],[.16,.17,.18]);}
    b.spike(coat,[k*.13,1.85,.61],.07,.22);
    b.oval('#353731',[k*.163,1.62,.806],[.026,.038,.038]);
    b.face([[k*.311,1.18,.34],[k*.34,1.20,-.45],[k*.34,.78,-.50],[k*.31,.75,.26]],cloth);
    b.box(trim,[k*.34,.825,-.07],[.022,.06,.61]);
  }
  if(troop.tier>=3){
    for(const side of [-1,1]){
      b.face([[side*.32,1.23,.43],[side*.35,1.24,-.53],[side*.37,.63,-.55],[side*.37,.72,.37]],shade);
      b.box(trim,[side*.37,.76,-.08],[.025,.052,.82]);
    }
    b.oval(palette.iron,[0,1.67,.77],[.17,.14,.18]);
    if(troop.troopId==='banneret')b.oval(trim,[0,2.64,-.17],[.09,.25,.17],[.55,0,0]);
  }
  b.box(palette.leather,[0,1.27,-.05],[.5,.20,.5]);
  b.oval(palette.iron,[0,1.72,-.073],[.267,.38,.21]);
  b.oval(cloth,[0,1.76,-.204],[.295,.35,.16]);
  if(troop.tier===1){
    b.oval(palette.skin,[0,2.18,-.055],[.185,.21,.18]);
    b.oval(shade,[0,2.29,-.08],[.198,.133,.20]);
    b.tube(palette.leather,[0,2.25,-.06],.193,.188,.052);
  }else{
    b.tube(palette.darkIron,[0,2.14,-.056],.188,.177,.31);
    b.oval(palette.lightIron,[0,2.29,-.056],[.198,.173,.199]);
    b.box('#394448',[0,2.19,.137],[.26,.048,.042]);b.oval(trim,[0,2.23,.141],[.036,.14,.034]);
    b.oval(cloth,[0,2.48,-.11],[.084,.17,.155],[.49,0,0]);
  }
  for(const side of [-1,1]){
    b.oval(palette.darkIron,[side*.264,1.29,-.03],[.11,.255,.15]);b.oval(palette.leather,[side*.316,1.08,.037],[.105,.12,.15]);
    b.oval(palette.iron,[side*.25,1.87,-.01],[.14,.12,.15]);
  }
  b.oval(cloth,[-.3,1.62,.10],[.175,.232,.09]);b.box(trim,[-.301,1.62,.192],[.048,.35,.021]);
  const lanceLength=hero?2.75:troop.troopId==='lancer'?3.0:troop.tier===1?2.15:2.5;
  weapon.tube(palette.wood,[0,.34,.13],.042,.031,lanceLength,[-.16,0,0]);
  weapon.spike(palette.lightIron,[0,.46+lanceLength*.5,-.1],.083,.32,[-.16,0,0],4);
  weapon.face([[0,1.48,-.04],[hero?-.78:-.44,1.34,-.11],[hero?-.60:-.22,1.19,-.11],[0,1.15,.02]],cloth);
  weapon.face([[0,1.47,-.048],[hero?-.77:-.41,1.34,-.119],[-.04,1.40,-.038]],trim);
  return {body:b.finish(),arm:weapon.finish(),leg:boot.finish(),armOrigin:[.31,1.70,.07],legX:0};
}
function terrainTexture(T,config,rand){
  const cv=document.createElement('canvas');cv.width=cv.height=1536;const ctx=cv.getContext('2d'),size=cv.width,world=160;
  const winter=config.season==='冬季',marsh=config.terrain==='沼泽',arid=['山地','峡谷','山脉'].includes(config.terrain);
  const ground=winter?'#c9cebb':marsh?'#9ca891':arid?'#b8ad86':config.season==='秋季'?'#c2b37b':'#aab584';
  ctx.fillStyle=ground;ctx.fillRect(0,0,size,size);
  ctx.translate(size/2,size/2);ctx.scale(size/world,size/world);
  const tones=winter?['#e4e5d8','#aebdb3','#d8d8c0']:['#7f9773','#b3aa72','#d5c691','#91a680'];
  for(let i=0;i<910;i++){
    const x=(rand()-.5)*world,z=(rand()-.5)*world,r=1+rand()*8;
    ctx.globalAlpha=.20+rand()*.24;
    const g=ctx.createRadialGradient(x,z,0,x,z,r);g.addColorStop(0,tones[i%tones.length]);g.addColorStop(1,'transparent');
    ctx.fillStyle=g;ctx.fillRect(x-r,z-r,r*2,r*2);
  }
  ctx.globalAlpha=1;
  const track=x=>.27*x+2.9*Math.sin(x*.121)-2.5;
  for(let i=0;i<31000;i++){
    const x=(rand()-.5)*world,z=(rand()-.5)*world;
    if(Math.abs(z-track(x))<1.8)continue;
    const y=rand()*.28+.04;
    ctx.strokeStyle=rand()>.35?'rgba(81,96,61,.27)':'rgba(237,223,165,.49)';
    ctx.lineWidth=.053+rand()*.07;ctx.beginPath();ctx.moveTo(x-y*.6,z-y*.5);ctx.lineTo(x,z);ctx.lineTo(x+y*.45,z-y*.83);ctx.stroke();
  }
  for(const [offset,width,ink] of [[0,3.1,'#a8a077'],[0,2.65,winter?'#c1baa0':'#c7b58a'],[-.76,.14,'#ac9a70'],[.75,.14,'#ac9a70']]){
    ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.beginPath();
    for(let x=-80;x<=80;x+=.5){const z=track(x)+offset;x===-80?ctx.moveTo(x,z):ctx.lineTo(x,z);}ctx.stroke();
  }
  for(let i=0;i<3300;i++){
    const x=(rand()-.5)*world,offset=(rand()-.5)*3.6,z=track(x)+offset;
    ctx.fillStyle=Math.abs(offset)>1.1?'rgba(106,114,73,.30)':'rgba(221,205,162,.63)';
    ctx.beginPath();ctx.ellipse(x,z,.025+rand()*.14,.02+rand()*.09,0,0,Math.PI*2);ctx.fill();
  }
  // Crop rows, turf and damp hollows are painted outside the formations' staging ground.
  for(let i=0;i<19;i++){
    const x=(i%2?1:-1)*(26+rand()*22),z=-25+rand()*53,w=2+rand()*4,h=2+rand()*3;
    ctx.save();ctx.translate(x,z);ctx.rotate(.17+rand()*.18);
    ctx.fillStyle=winter?'#b8b4a0':['#a79c6b','#b6a46a','#9d9d66'][i%3];ctx.fillRect(-w/2,-h/2,w,h);
    ctx.strokeStyle='#81795477';ctx.lineWidth=.065;
    for(let a=-w/2+.12;a<w/2;a+=.34){ctx.beginPath();ctx.moveTo(a,-h/2+.06);ctx.lineTo(a,h/2-.05);ctx.stroke();}ctx.restore();
  }
  if(marsh||config.terrain==='河流'){
    for(const side of [-1,1]){
      ctx.save();ctx.translate(30*side,3*side);ctx.scale(1,2.1);
      ctx.fillStyle='#879e88';ctx.beginPath();ctx.ellipse(0,0,4.5,5,-.24,0,Math.PI*2);ctx.fill();ctx.fillStyle='#87a6a0';ctx.beginPath();ctx.ellipse(0,0,3.8,4.3,-.24,0,Math.PI*2);ctx.fill();ctx.restore();
    }
  }
  const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function addTerrain(T,scene,config){
  const rand=randomSource(config.siteId==='frostwatch'?8714:config.scene==='field'?26718:7345);
  scene.background=new T.Color('#b5bfa7');scene.fog=new T.Fog('#c7c6a9',102,162);
  scene.add(new T.HemisphereLight('#fff5d8','#aaa48c',1.36));
  const sun=new T.DirectionalLight('#ffe3b4',1.75);sun.position.set(-28,43,18);scene.add(sun);
  const geo=new T.PlaneGeometry(160,160,120,120);geo.rotateX(-Math.PI/2);
  const pos=geo.getAttribute('position');
  for(let i=0;i<pos.count;i++)pos.setY(i,floorHeight(pos.getX(i),pos.getZ(i)));
  geo.computeVertexNormals();const texture=terrainTexture(T,config,rand);
  const ground=new T.Mesh(geo,new T.MeshBasicMaterial({map:texture}));scene.add(ground);
  const landscape=sculpture(T);
  const forest=config.terrain==='森林',winter=config.season==='冬季';
  for(let i=0;i<(forest?390:205);i++){
    const x=(rand()-.5)*116,z=(rand()-.5)*100;
    if(Math.abs(x)<27 && Math.abs(z)<26)continue;
    if(config.scene!=='field' && Math.abs(x)<10 && z<-21)continue;
    if((Math.sin(.15*x+z*.13)+Math.cos(z*.2))<-.27)continue;
    const h=1.6+rand()*3.35,y=floorHeight(x,z);
    landscape.tube('#71604a',[x,y+h*.23,z],h*.046,h*.03,h*.46);
    const shades=winter?['#b6c6b7','#91a99a','#749283']:['#687c55','#506e50','#82905f'];
    for(let k=0;k<3;k++)landscape.spike(shades[(i+k)%3],[x,y+h*(.42+k*.19),z],h*(.30-k*.065),h*(.71-k*.13),[0,rand()*3,0],7);
  }
  for(let i=0;i<22;i++){
    const side=i%2?1:-1,x=side*(19.0+rand()*6.1),z=side*(10+rand()*7),h=1.3+rand()*1.8,y=floorHeight(x,z);
    landscape.tube('#69563f',[x,y+h*.21,z],.11,.08,h*.43);
    if(i%4){
      for(let k=0;k<3;k++)landscape.spike(winter?'#a2b1a0':['#4d6552','#688158','#859263'][k],[x,y+h*(.45+k*.17),z],h*(.30-k*.063),h*(.65-k*.10),[0,rand()*3,0],7);
    }else{
      landscape.oval(winter?'#c0c8a7':'#83905c',[x,y+h*.71,z],[h*.32,h*.36,h*.30]);
      landscape.oval(winter?'#abb8a2':'#6b8053',[x+h*.16,y+h*.56,z],[h*.23,h*.25,h*.25]);
    }
  }
  for(let i=0;i<2100;i++){
    const x=(rand()-.5)*74,z=(rand()-.5)*49;
    if(Math.abs(z-(.27*x+2.9*Math.sin(x*.121)-2.5))<1.72)continue;
    const h=(.08+rand()*.23)*(Math.abs(x)>17?1.4:1);
    for(let j=0;j<3;j++){
      const bx=x+(rand()-.5)*.27,bz=z+(rand()-.5)*.22,y=floorHeight(bx,bz)+.025;
      landscape.face([[bx-.06,y,bz],[bx+(rand()-.4)*.18,y+h*(.63+rand()*.57),bz-.03],[bx+.05,y,bz+.04]],winter?'#acb3a0':j===0?'#75865c':'#9a9c66');
    }
  }
  for(let i=0;i<140;i++){
    const x=(rand()-.5)*90,z=(rand()-.5)*80;
    if(Math.abs(x)<18&&Math.abs(z)<16&&rand()>.07)continue;
    const size=.12+rand()*(Math.abs(x)>29?1.1:.34);
    landscape.oval('#8c8c77',[x,floorHeight(x,z)+size*.16,z],[size,size*.54,size*.71],[.12,rand()*5,.2]);
  }
  for(const side of [-1,1]){
    const z=side*18.8;
    for(let i=0;i<4;i++){
      const x=(i-1.6)*2.8-side*18.9,y=floorHeight(x,z);
      const canvas=side>0?'#cfc09a':'#b4b9a7',dark=side>0?'#927e5a':'#818979';
      landscape.face([[x-1.05,y,z-.89],[x,y+1.57,z-.89],[x,y+1.57,z+.89],[x-1.05,y,z+.89]],canvas);
      landscape.face([[x,y+1.57,z-.89],[x+1.05,y,z-.89],[x+1.05,y,z+.89],[x,y+1.57,z+.89]],dark);
      landscape.face([[x-1.05,y,z+.89],[x,y+1.57,z+.89],[x+1.05,y,z+.89]],canvas);
      landscape.face([[x-.37,y,z+.905],[x,y+1.21,z+.905],[x+.37,y,z+.905]],'#625f50');
      landscape.tube('#7c6541',[x,y+.90,z-.89],.055,.055,1.8);
    }
  }
  // Low fences run along the fields, leaving every approach to the fighting ground open.
  for(let i=0;i<19;i++){
    const x=-27+i*.38,z=-24+i*2.36,h=floorHeight(x,z);
    landscape.tube('#74634b',[x,h+.47,z],.115,.09,1.06);
    if(i<18)landscape.box('#8e7856',[x+.19,h+.56,z+1.18],[.105,.14,2.42],[0,.16,0]);
  }
  if(config.scene!=='field'){
    const landmark=createSettlement(T,config.settlement||{type:config.siteId==='frostwatch'?'fort':'pass',name:config.title});
    landmark.scale.setScalar(1.65);landmark.position.set(0,0,-29);scene.add(landmark);
  }
  const scenery=new T.Mesh(landscape.finish(),new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}));
  scene.add(scenery);return {ground,texture};
}
function pennon(T,type,team){
  const cv=document.createElement('canvas');cv.width=80;cv.height=88;
  const c=cv.getContext('2d');c.lineJoin='round';
  c.fillStyle='#463e31';c.beginPath();c.moveTo(13,8);c.lineTo(68,8);c.lineTo(65,57);c.lineTo(39,81);c.lineTo(15,59);c.closePath();c.fill();
  c.fillStyle=team.cloth;c.strokeStyle=team.trim;c.lineWidth=2.8;c.beginPath();c.moveTo(16,12);c.lineTo(64,12);c.lineTo(61,55);c.lineTo(39,75);c.lineTo(19,57);c.closePath();c.fill();c.stroke();
  c.strokeStyle='#fae5ac';c.fillStyle='#fae5ac';c.lineWidth=3.1;c.lineCap='round';c.beginPath();
  if(type==='spear'){for(const x of [32,44]){c.moveTo(x-4,57);c.lineTo(x+2,28);c.lineTo(x+4,23);c.lineTo(x+5,31);c.lineTo(x+1,32);}}
  else if(type==='archer'){c.moveTo(30,25);c.quadraticCurveTo(56,42,30,59);c.lineTo(34,41);c.closePath();c.moveTo(24,42);c.lineTo(51,42);c.lineTo(45,38);c.moveTo(51,42);c.lineTo(45,46);}
  else if(type==='knight'){c.moveTo(26,56);c.lineTo(30,37);c.lineTo(37,29);c.lineTo(39,22);c.lineTo(44,28);c.lineTo(48,27);c.lineTo(53,40);c.lineTo(48,44);c.lineTo(41,40);c.lineTo(36,56);c.closePath();}
  else{c.moveTo(28,30);c.quadraticCurveTo(40,28,40,24);c.quadraticCurveTo(43,29,53,30);c.lineTo(51,44);c.quadraticCurveTo(48,52,40,57);c.quadraticCurveTo(29,50,29,43);c.closePath();c.moveTo(40,28);c.lineTo(40,54);}
  c.stroke();const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
  const flag=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));flag.scale.set(1.33,1.47,1);return flag;
}
export function makeBattleScene(T,scene,config,game){
  const {ground}=addTerrain(T,scene,config);
  const teams={ally:livery(config.allyFaction,true),enemy:livery(config.enemyFaction)};
  const matte=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
  const templates=[],standards=[];
  const stamp=new T.Object3D(),limb=new T.Object3D(),matrix=new T.Matrix4(),tint=new T.Color();
  const stats=game.soldiers;
  function batch(geometry,count){
    const mesh=new T.InstancedMesh(geometry,matte,count);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;scene.add(mesh);
    return mesh;
  }
  for(const group of game.groups){
    const {friendly,type,units}=group,team=friendly?teams.ally:teams.enemy;
    const flag=pennon(T,type,team);scene.add(flag);
    standards.push({group,flag});
    // Equipment varies inside a commanded formation, which still carries a single standard.
    const kits=new Map();
    for(const unit of units){
      const key=unit.troopId||type;
      if(!kits.has(key))kits.set(key,[]);
      kits.get(key).push(unit);
    }
    for(const members of kits.values()){
      const gl=type==='knight'?knightGeometry(T,team,false,members[0]):infantryGeometry(T,type,team,members[0]);
      templates.push({members,body:batch(gl.body,members.length),arm:batch(gl.arm,members.length),
        legs:type==='knight'?null:batch(gl.leg,members.length*2),geometry:gl});
      if(type==='knight')gl.leg.dispose();
    }
  }
  const heroGeo=knightGeometry(T,teams.ally,true),horse=new T.Group();
  const horseBody=new T.Mesh(heroGeo.body,matte);horse.add(horseBody);heroGeo.leg.dispose();
  const lance=new T.Mesh(heroGeo.arm,matte);lance.position.set(...heroGeo.armOrigin);horse.add(lance);
  const sword=new T.Mesh(new T.BoxGeometry(.10,.08,1.17),new T.MeshLambertMaterial({color:'#e0deba'}));
  const blade=new T.Group();blade.position.set(-.27,1.79,.02);sword.position.z=.60;blade.add(sword);horse.add(blade);scene.add(horse);
  const groundDisk=new T.CircleGeometry(1,18);groundDisk.rotateX(-Math.PI/2);
  const shadows=new T.InstancedMesh(groundDisk,new T.MeshBasicMaterial({color:'#34402d',opacity:.23,transparent:true,depthWrite:false}),stats.length+1);
  shadows.frustumCulled=false;scene.add(shadows);
  const ringGeometry=new T.RingGeometry(.81,.95,22);ringGeometry.rotateX(-Math.PI/2);
  const rings=new T.InstancedMesh(ringGeometry,new T.MeshBasicMaterial({color:'#f1d78a',opacity:.86,transparent:true,depthWrite:false}),stats.length+1);
  rings.frustumCulled=false;scene.add(rings);
  const arrowGeometry=new T.ConeGeometry(.06,.86,4);arrowGeometry.rotateX(Math.PI/2);
  const arrows=new T.InstancedMesh(arrowGeometry,new T.MeshBasicMaterial({color:'#453d2f'}),stats.length*2+1);
  arrows.frustumCulled=false;scene.add(arrows);
  const target=new T.Mesh(new T.RingGeometry(.96,1.08,36),new T.MeshBasicMaterial({color:'#f7df92',side:T.DoubleSide}));
  target.rotation.x=-Math.PI/2;target.visible=false;scene.add(target);
  const targetCore=new T.Mesh(new T.RingGeometry(.43,.55,4),target.material);target.add(targetCore);
  const slash=new T.Mesh(new T.RingGeometry(.86,2.8,25,1,0,Math.PI*1.34),
    new T.MeshBasicMaterial({color:'#f9e3a0',side:T.DoubleSide,transparent:true,depthWrite:false}));
  slash.rotation.x=-Math.PI/2;const sweep=new T.Group();sweep.add(slash);scene.add(sweep);

  function groundMark(mesh,index,x,z,yaw,sx,sz,lift){
    stamp.position.set(x,floorHeight(x,z)+lift,z);stamp.rotation.set(0,yaw,0);stamp.scale.set(sx,1,sz);
    stamp.updateMatrix();mesh.setMatrixAt(index,stamp.matrix);
  }
  function animatedPart(mesh,index,model,origin,rotationX,rotationY=0){
    limb.position.set(...origin);limb.rotation.set(rotationX,rotationY,0);limb.updateMatrix();
    mesh.setMatrixAt(index,matrix.multiplyMatrices(model,limb.matrix));
  }
  function draw(time,selected){
    const h=game.hero;
    const y=floorHeight(h.x,h.z);
    horse.position.set(h.x,y+(Math.abs(h.moving)>.1?Math.sin(time*16)*.05:0),h.z);
    horse.rotation.set(h.burst>0?-.10:0,h.heading,h.flash>.05?.08:0);horse.scale.setScalar(1.15);
    blade.rotation.y=h.swing>0?1.68-(h.swing/.31)*3.32:.75;lance.rotation.x=h.burst>0?.75:.12;
    sweep.position.set(h.x,y+.83,h.z);sweep.rotation.y=h.heading+h.swing*4.8;
    slash.material.opacity=clamp(h.swing*1.2,0,.44);sweep.visible=h.swing>.01;
    let shadowIndex=0,ringIndex=0;
    groundMark(shadows,shadowIndex++,h.x+.16,h.z+.09,h.heading,.65,1.12,.058);
    groundMark(rings,ringIndex++,h.x,h.z,h.heading,.89,1.13,.088);
    for(const t of templates){
      for(let i=0;i<t.members.length;i++){
        const unit=t.members[i],mounted=unit.type==='knight',down=unit.hp<=0;
        const bodyScale=unit.withdrawn?0:mounted?1.12:1.19;
        const baseY=floorHeight(unit.x,unit.z);
        const bob=down?0:Math.sin(unit.walk||0)*(mounted?.055:.035);
        stamp.position.set(unit.x,baseY+bob+(down?.14:0),unit.z);
        stamp.rotation.set(down?1.4:0,unit.heading,down?-.21:unit.flash>.09?-.11:0);
        stamp.scale.setScalar(bodyScale);stamp.updateMatrix();
        t.body.setMatrixAt(i,stamp.matrix);
        tint.set(down?'#88887b':unit.routed?'#c8c4ac':unit.flash>.08?'#ffe1a8':'#ffffff');t.body.setColorAt(i,tint);
        const swing=unit.swing||0;
        animatedPart(t.arm,i,stamp.matrix,t.geometry.armOrigin,down?1.05:(mounted?.24:.08)+(swing?1.35-swing*6:0),mounted?-.15:0);
        if(t.legs){
          const motion=Math.sin(unit.walk||0)*.24;
          animatedPart(t.legs,2*i,stamp.matrix,[-t.geometry.legX,.04,0],down?0:motion);
          animatedPart(t.legs,2*i+1,stamp.matrix,[t.geometry.legX,.04,0],down?0:-motion);
        }
        if(!unit.withdrawn)groundMark(shadows,shadowIndex++,unit.x+.11,unit.z+.07,unit.heading,down?.44:mounted?.50:.38,down?.57:mounted?.88:.41,.05);
        if(!down&&!unit.routed){
          if(unit.friendly && (selected===unit.type || selected==='all'))groundMark(rings,ringIndex++,unit.x,unit.z,unit.heading,mounted?.51:.39,mounted?.85:.40,.081);
        }
      }
      t.body.instanceMatrix.needsUpdate=t.arm.instanceMatrix.needsUpdate=true;t.body.instanceColor.needsUpdate=true;
      if(t.legs)t.legs.instanceMatrix.needsUpdate=true;
    }
    for(const {group,flag} of standards){
      let alive=0,sumX=0,sumZ=0;
      for(const u of group.units)if(u.hp>0&&!u.routed){alive++;sumX+=u.x;sumZ+=u.z;}
      flag.visible=alive>0;
      if(alive){
        const x=sumX/alive,z=sumZ/alive;
        flag.position.set(x,floorHeight(x,z)+(group.type==='knight'?3.77:3.02),z);
        flag.material.opacity=!group.friendly||selected==='all'||group.type===selected?1:.65;
      }
    }
    shadows.count=shadowIndex;rings.count=ringIndex;shadows.instanceMatrix.needsUpdate=rings.instanceMatrix.needsUpdate=true;
    const shots=game.projectiles||[];arrows.count=Math.min(shots.length,arrows.instanceMatrix.count);
    for(let i=0;i<arrows.count;i++){
      const a=shots[i];stamp.position.set(a.x,floorHeight(a.x,a.z)+a.height,a.z);stamp.rotation.set(0,a.heading,0);stamp.scale.set(1,1,1);
      stamp.updateMatrix();arrows.setMatrixAt(i,stamp.matrix);
    }
    arrows.instanceMatrix.needsUpdate=true;
  }
  return {ground,draw,mark(point){target.visible=!!point;if(point)target.position.set(point.x,floorHeight(point.x,point.z)+.083,point.z);}};
}
