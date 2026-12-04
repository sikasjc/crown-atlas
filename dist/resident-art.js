import {residentFace} from './resident-face.js';
import {sculpture} from './miniature.js';

const leather='#583e30',brass='#d5ae65',linen='#ded0ae',iron='#73818a',ink='#302d2b';
export function createResidentModel(T,person,portrait=false){
  const b=sculpture(T),h=sculpture(T),arm=sculpture(T),cloth=person.coat,skin=person.skin,hair=person.hair,look=person.look;
  const shade=c=>new T.Color(c).multiplyScalar(.62).getStyle(),dark=shade(cloth),skinShade=shade(skin);
  const start=new T.Vector3(),end=new T.Vector3(),rot=new T.Euler(),quat=new T.Quaternion(),up=new T.Vector3(0,1,0);
  function rod(builder,c,a,z,r1,r2=r1){
    start.set(...a);end.set(...z).sub(start);const length=end.length();
    if(!length)return;
    rot.setFromQuaternion(quat.setFromUnitVectors(up,end.normalize()));
    builder.tube(c,[a[0]+end.x*length/2,a[1]+end.y*length/2,a[2]+end.z*length/2],r1,r2,length,[rot.x,rot.y,rot.z]);
  }
  const lady=look==='lady',lord=look==='lord',knight=look==='knight',cleric=look==='cleric',youth=look==='youth';
  const long=['regent','herbalist','keeper','scribe','steward','lord','lady','cleric'].includes(look);
  const trim=person.trim||brass,mail='#7c858a';
  for(const side of [-1,1]){
    b.tube(dark,[side*.13,.45,0],.088,.113,.72,[0,0,-side*.035]);
    b.oval(leather,[side*.14,.086,.075],[.11,.086,.196]);
    b.tube(leather,[side*.139,.26,.006],.095,.109,.30);
  }
  b.tube(cloth,[0,long?.68:.80,0],long?(lady?.43:.35):.285,.23,long?.97:.53,[0,.14,0],12);
  if(lady)b.tube(dark,[0,.22,0],.445,.43,.06,undefined,12);
  b.oval(cloth,[0,1.224,.002],[.334,.383,.198]);b.tube(dark,[0,1.020,0],.254,.274,.12);
  b.tube(leather,[0,1.021,0],.269,.274,.065);
  b.box(brass,[0,1.023,.250],[.085,.072,.033]);b.box(leather,[0,1.024,.268],[.052,.039,.014]);
  b.tube(skin,[0,1.528,0],.123,.112,.25);
  b.oval(linen,[0,1.439,.006],[.185,.095,.145]);
  const cloak=['regent','warden','herbalist','keeper','scribe','courier','watchman','lord','lady'].includes(look);
  if(cloak){
    b.face([[-.31,1.43,-.06],[-.22,1.48,-.14],[.21,1.48,-.14],[.33,1.42,-.06],[.37,lady||lord?.2:.65,-.25],[-.34,lady||lord?.22:.69,-.26]],dark);
    for(const side of [-1,1]){
      b.face([[side*.05,1.475,.16],[side*.24,1.50,.07],[side*.345,1.403,.04],[side*.31,1.016,.18],[side*.18,1.207,.197]],cloth);
      rod(b,brass,[side*.07,1.44,.175],[side*.22,1.268,.19],.012);
    }
    b.oval(brass,[.099,1.40,.195],[.044,.046,.019]);b.oval(dark,[.10,1.4,.211],[.022,.024,.009]);
    // Peers wear a fur collar over the mantle; a lord also carries his chain of office.
    if(lord||lady){
      for(let i=0;i<9;i++){const a=(i/8-.5)*2.5;b.oval('#ece2cb',[Math.sin(a)*.27,1.47-Math.abs(Math.sin(a))*.03,Math.cos(a)*.13+.01],[.085,.062,.075]);}
      if(lord)for(let i=0;i<9;i++){const t=i/8,x=(t-.5)*.30,y=1.41-.16*Math.sin(t*Math.PI);b.oval(trim,[x,y,.205-.012*Math.abs(t-.5)],[.022,.018,.012]);}
      if(lady){rod(b,brass,[.0,1.0,.255],[.035,.42,.36],.011);b.oval(brass,[.035,.41,.36],[.026,.026,.026]);}
    }
  }else if(knight){
    // A surcoat in house colours over a mail shirt.
    b.face([[-.205,1.345,.172],[.205,1.345,.172],[.262,.66,.215],[-.262,.66,.215]],cloth);
    b.face([[-.052,1.346,.176],[.052,1.346,.176],[.066,.661,.219],[-.066,.661,.219]],trim);
    for(const side of [-1,1])b.oval(iron,[side*.30,1.432,.018],[.16,.08,.17]);
    b.tube(mail,[0,.62,0],.30,.29,.12,[0,.14,0],12);
  }else if(cleric){
    // A plain habit with a stole hanging from the shoulders and the hood folded back.
    for(const side of [-1,1])b.box(trim,[side*.072,1.02,.208],[.055,.66,.018],[0,0,side*.03]);
    b.oval(dark,[0,1.45,-.15],[.21,.12,.11]);
    rod(b,'#e8dfc8',[-.24,1.02,.26],[.24,1.02,.26],.018);
  }else if(youth){
    b.face([[-.184,1.337,.17],[.188,1.336,.17],[.24,.78,.20],[-.232,.78,.20]],new T.Color(cloth).lerp(new T.Color('#efe0bd'),.3).getStyle());
    b.box(trim,[0,1.29,.18],[.26,.035,.012]);
  }else{
    b.face([[-.184,1.337,.17],[.188,1.336,.17],[.24,.78,.20],[-.232,.78,.20]],look==='miller'?'#c3b79c':'#836146');
    for(const side of [-1,1])rod(b,leather,[side*.179,1.335,.185],[side*.24,1.46,.05],.023);
    b.box(dark,[0,1.02,.21],[.25,.15,.016]);
  }
  const raised=['regent','scribe','keeper','herbalist','warden','watchman'].includes(look);
  for(const side of [-1,1]){
    const shoulder=[side*.288,1.365,0],elbow=[side*.37,1.11,.066],hand=side<0?[-.22,raised?1.18:1.06,.268]:[.245,1.048,.23];
    // The right arm keeps its own pivot at the shoulder so a resident can raise a hand in greeting.
    const limb=side>0?arm:b,sleeve=knight?mail:cloth;
    b.oval(sleeve,shoulder,[.126,.139,.134]);rod(limb,sleeve,shoulder,elbow,.115,.096);
    limb.oval(sleeve,elbow,[.10,.10,.10]);
    rod(limb,sleeve,elbow,hand,.105,.079);limb.oval(knight?leather:lady?cloth:linen,hand,[.080,.078,.077]);
    limb.oval(skin,[hand[0],hand[1]+.015,hand[2]+.046],[.063,.077,.069],[-.3,0,side*.28]);
  }
  if(lord||knight){
    // A sword rides at the left hip.
    rod(b,leather,[-.215,.99,.135],[-.30,.40,.235],.034,.028);
    b.box(iron,[-.212,1.005,.132],[.17,.03,.045],[0,0,-.14]);rod(b,leather,[-.21,1.02,.13],[-.205,1.12,.12],.022);
    b.oval(brass,[-.204,1.135,.118],[.032,.032,.032]);
  }
  if(knight){
    const kite=[[-.17,1.24,.37],[.13,1.26,.37],[.12,.98,.39],[-.02,.70,.41],[-.17,.97,.39]].map(([x,y,z])=>[x-.21,y,z]);
    b.face(kite,cloth);b.face(kite.map(([x,y,z])=>[x,y,z-.025]),dark);
    b.box(trim,[-.235,1.0,.402],[.04,.5,.012],[0,0,-.04]);b.oval(brass,[-.24,1.08,.405],[.035,.035,.016]);
  }
  if(youth){
    rod(arm,'#9a7349',[.246,.96,.25],[.272,1.42,.26],.02);arm.box('#7a5a3e',[.25,1.06,.25],[.13,.026,.03]);
  }
  if(['regent','scribe','keeper','cleric'].includes(look)){
    b.box('#623e31',[-.15,1.17,.291],[.22,.285,.066],[-.3,.18,.13]);
    b.box('#d7bf8c',[-.15,1.174,.321],[.20,.261,.041],[-.3,.18,.13]);
    b.box(dark,[-.15,1.182,.348],[.22,.272,.019],[-.3,.18,.13]);
    b.box(brass,[-.13,1.189,.362],[.07,.075,.017],[-.3,.18,.68]);
  }else if(look==='herbalist'){
    for(let i=0;i<7;i++){
      const x=-.22+(i-3)*.027,y=1.40+Math.cos(i*2)*.052;
      rod(b,'#688251',[-.22,1.16,.32],[x,y,.34],.011);
      b.oval(i%2?'#8e94ad':'#b1aa81',[x,y,.34],[.028,.048,.026],[0,0,(i-3)*.15]);
    }
  }else if(look==='warden'){
    for(const side of [-1,1])b.oval(iron,[side*.30,1.432,.018],[.16,.08,.17]);
    rod(b,leather,[.23,.93,.25],[.23,1.16,.26],.042);b.box(brass,[.23,.925,.25],[.23,.038,.057]);
    b.oval(brass,[.23,1.17,.26],[.055,.052,.052]);
  }else if(look==='courier'||look==='pilot'){
    rod(b,leather,[-.24,1.46,.095],[.235,.977,.195],.041);
    b.box('#96704a',[.22,.948,.155],[.239,.196,.13],[.05,0,.12]);
    b.oval(brass,[.22,.963,.227],[.025,.025,.009]);
  }else if(look==='shipwright'){
    rod(arm,'#9a7349',[.234,.908,.272],[.261,1.252,.27],.029);
    arm.box('#66513e',[.263,1.26,.267],[.211,.084,.09],[0,.12,.08]);
  }
  for(const side of [-1,1]){
    h.oval(skin,[side*.211,-.013,.001],[.043,.075,.041]);
    h.oval(skinShade,[side*.223,-.012,.028],[.021,.042,.013]);
  }
  h.oval(hair,[0,.122,-.040],[.228,.186,.211]);h.oval(hair,[0,.024,-.125],[.219,.225,.134]);
  const female=person.gender==='f'||lady,longHair=lady||(youth&&female);
  const veil=look==='herbalist'||look==='scribe'||(cleric&&female);
  if(veil){
    h.oval(look==='scribe'?'#c1b9a3':'#a1a386',[0,.145,-.05],[.254,.194,.224]);
    for(const side of [-1,1])h.oval(look==='scribe'?'#bdb7a1':'#a4a58a',[side*.202,-.036,-.06],[.070,.265,.154],[0,0,side*.08]);
    h.tube(linen,[0,.138,.001],.224,.208,.059,[-.14,0,0],12);
  }else if(look==='warden'){
    h.oval(iron,[0,.144,-.018],[.243,.20,.216]);h.tube('#a4a69d',[0,.127,0],.243,.240,.065,[-.07,0,0],12);
    for(const side of [-1,1])h.box(iron,[side*.20,-.018,.052],[.053,.226,.072],[.14,0,side*.12]);
    h.box('#a4a69d',[0,.066,.224],[.035,.132,.033],[-.12,0,0]);
  }else if(lord||knight||cleric||(youth&&!female)){
    // Bare heads under their crowns, with a fringe at the brow.
    h.oval(hair,[0,.178,.118],[.17,.058,.085],[-.25,0,0]);
  }else if(longHair||['regent','keeper'].includes(look)){
    for(const side of [-1,1]){
      for(let i=0;i<5;i++)h.oval(hair,[side*(.185+.012*Math.sin(2*i)),.08-i*.053,-.052-i*.007],[.06,.058,.083],[0,0,side*.18]);
    }
    h.oval(hair,[0,.045,-.226],[.136,.143,.105]);
    if(longHair)h.oval(hair,[0,-.15,-.16],[.19,.25,.10]);
    if(!longHair)h.tube(brass,[0,.145,-.01],.224,.223,.048,[-.08,0,0],14);
    if(look==='regent'){
      for(let i=-3;i<=3;i++){
        const a=i*.38;h.spike(brass,[.215*Math.sin(a),.192,.203*Math.cos(a)-.007],.027,i===0?.095:.064,undefined,4);
      }
      h.oval('#5c464f',[0,.154,.211],[.027,.027,.012]);
    }
  }else{
    const cap=look==='watchman'||look==='pilot'?dark:look==='miller'?'#ac9d79':cloth;
    h.oval(cap,[.035,.190,-.018],[.252,.131,.231],[.08,.14,-.22]);
    h.tube(dark,[0,.138,.003],.231,.233,.058,[-.14,0,-.04],12);
    if(look==='courier'){h.oval('#d2b278',[-.172,.27,-.04],[.040,.12,.018],[.28,0,-.45]);h.oval(brass,[-.183,.179,.073],[.023,.024,.014]);}
  }
  const gold='#d9b45e';
  if(person.crown==='crown'){
    h.tube(gold,[0,.16,-.01],.236,.232,.07,[-.08,0,0],14);
    for(let i=-3;i<=3;i++){const a=i*.42;h.spike(gold,[.222*Math.sin(a),.235,.21*Math.cos(a)-.012],.032,i%2?.09:.13,undefined,4);}
    h.oval('#a3343a',[0,.165,.232],[.032,.032,.015]);for(const x of [-.12,.12])h.oval('#3f6a8a',[x,.165,.2],[.022,.022,.012]);
  }else if(person.crown==='coronet'){
    h.tube(gold,[0,.155,-.01],.233,.23,.052,[-.08,0,0],14);
    for(let i=-2;i<=2;i++){const a=i*.6;h.spike(gold,[.222*Math.sin(a),.2,.21*Math.cos(a)-.012],.02,.05,undefined,4);h.oval('#f1ead6',[.222*Math.sin(a),.232,.21*Math.cos(a)-.012],[.022,.022,.022]);}
  }else if(person.crown==='circlet'){
    h.tube(gold,[0,.148,-.006],.231,.229,.03,[-.1,0,0],14);h.oval('#5f7fa8',[0,.15,.228],[.024,.024,.012]);
  }else if(person.crown==='mitre'){
    for(const z of [.10,-.11])h.face([[-.17,.24,z],[.17,.24,z],[.14,.45,z*.6],[0,.62,z*.15],[-.14,.45,z*.6]],z>0?'#f1e9d4':'#d9cfb6');
    h.box(gold,[0,.42,.084],[.035,.33,.012],[-.2,0,0]);h.box(gold,[0,.26,.102],[.33,.035,.012]);
  }
  if(person.beard){
    h.oval(hair,[0,-.172,.105],[.158,.128,.118]);h.oval(hair,[0,-.215,.13],[.10,.08,.085]);
    for(const side of [-1,1])h.oval(hair,[side*.052,-.088,.198],[.064,.02,.03],[0,0,side*-.22]);
  }
  const material=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
  // Children are built at four fifths of the height, with a slightly larger head.
  const stature=youth?.8:1,bodyShape=b.finish();bodyShape.scale(stature,stature,stature);
  const body=new T.Mesh(bodyShape,material),head=new T.Group(),root=new T.Group();
  head.add(new T.Mesh(h.finish(),material),residentFace(T,person,portrait));
  const sleeve=arm.finish();sleeve.translate(-.288,-1.365,0);sleeve.scale(stature,stature,stature);
  const reach=new T.Mesh(sleeve,material);reach.position.set(.288*stature,1.365*stature,0);
  head.position.y=1.737*stature;head.scale.setScalar(youth?.9:1);
  body.add(reach);root.add(body,head);Object.assign(root.userData,{head,arm:reach,headY:1.737*stature});return root;
}

// Each resident keeps a little of their trade beside them on the map.
export function createResidentProp(T,person){
  const b=sculpture(T),look=person.look,wood='#7a5a3e',darkWood='#57402e',rope='#b89a63';
  if(look==='herbalist'){
    for(const x of [-.34,.34])b.tube(wood,[x,.55,0],.03,.03,1.1);
    b.tube(wood,[0,1.06,0],.022,.022,.78,[0,0,Math.PI/2]);
    for(let i=0;i<5;i++){
      const x=-.26+i*.13;
      b.spike(i%2?'#7f9160':'#93a06c',[x,.86,0],.06,.34,[Math.PI,0,0],5);b.oval(i%2?'#9a8fb4':'#c2b06c',[x,.70,0],[.04,.05,.04]);
    }
    b.tube('#9c7a4b',[.02,.14,.42],.19,.24,.28,undefined,10);b.oval('#7f9160',[.02,.30,.42],[.2,.09,.2]);
  }else if(look==='miller'||look==='steward'){
    b.oval('#cdb890',[-.22,.24,0],[.25,.25,.21]);b.oval('#bda77c',[.24,.21,.08],[.23,.22,.20]);
    b.oval('#d4c19a',[.02,.56,.03],[.22,.21,.19]);
    for(const [x,y] of [[-.22,.5],[.24,.44],[.02,.78]])b.oval('#8a6f4a',[x,y,.02],[.07,.05,.07]);
    b.box(wood,[.62,.19,-.1],[.36,.38,.36]);b.box(darkWood,[.62,.39,-.1],[.40,.04,.40]);
    if(look==='steward'){b.tube('#a8905a',[.62,.47,-.1],.13,.15,.10,undefined,8);b.oval('#d8ba68',[.62,.53,-.1],[.12,.05,.12]);}
  }else if(look==='warden'||look==='watchman'){
    for(let i=0;i<3;i++){
      const a=i*2.094;b.tube('#4c4d4a',[Math.cos(a)*.14,.34,Math.sin(a)*.14],.022,.022,.72,[Math.sin(a)*.22,0,-Math.cos(a)*.22],5);
    }
    b.tube('#55554f',[0,.76,0],.16,.25,.2,undefined,8);
    b.oval('#3a2d27',[0,.85,0],[.21,.06,.21]);
    for(const [x,z,c] of [[-.07,.03,'#e9853a'],[.08,-.05,'#f2b24a'],[.01,.09,'#d95f2e']])b.spike(c,[x,.98,z],.07,.26,undefined,5);
  }else if(look==='courier'){
    for(const x of [-.4,.4])b.tube(wood,[x,.42,0],.045,.05,.84);
    b.tube(wood,[0,.76,0],.035,.035,.98,[0,0,Math.PI/2]);
    b.box('#96704a',[.1,.60,.03],[.30,.24,.10]);b.box('#6e5136',[.1,.72,.035],[.32,.07,.12]);
    b.oval('#d5ae65',[.1,.62,.09],[.03,.03,.012]);
    b.tube(darkWood,[-.62,.16,.2],.16,.13,.32,undefined,8);b.oval('#6f8f93',[-.62,.30,.2],[.12,.02,.12]);
  }else if(look==='shipwright'||look==='pilot'){
    b.tube(darkWood,[-.3,.28,0],.19,.19,.56,undefined,10);
    for(const y of [.12,.44])b.tube('#5d6468',[-.3,y,0],.197,.197,.05,undefined,10);
    for(let i=0;i<3;i++)b.tube(rope,[.3,.07+i*.11,.05],.24-i*.02,.24-i*.02,.10,undefined,10);
    b.tube('#4e4b45',[.3,.24,.05],.10,.10,.34,undefined,8);
    if(look==='pilot'){b.tube(wood,[.72,.5,-.1],.03,.03,1.0);b.spike('#c0563c',[.72,1.1,-.1],.10,.22,undefined,6);}
    else b.box('#b08a5a',[.2,.05,.52],[.78,.06,.14],[0,.35,0]);
  }else{
    b.tube(darkWood,[0,.45,0],.05,.07,.9,undefined,6);b.box(darkWood,[0,.03,0],[.34,.06,.34]);
    b.box(wood,[0,.93,.02],[.52,.05,.40],[-.42,0,0]);
    b.box('#e9dcb8',[-.12,.965,.03],[.21,.03,.31],[-.42,0,.05]);b.box('#e3d5ae',[.12,.965,.03],[.21,.03,.31],[-.42,0,-.05]);
    b.box('#813f48',[0,.985,.03],[.02,.02,.33],[-.42,0,0]);
    if(look==='regent')b.tube('#d5ae65',[.24,1.05,-.1],.025,.03,.16,undefined,6);
  }
  return new T.Mesh(b.finish(),new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}));
}

// A peer's standard: a short pole carrying the house colours beside the figure. The flag swings on its own pivot.
export function createNobleStandard(T,colors){
  const b=sculpture(T),f=sculpture(T),[field,charge]=colors,wood='#5c4430';
  b.tube(wood,[0,.95,0],.035,.03,1.9,undefined,6);b.oval('#d5ae65',[0,1.93,0],[.06,.06,.06]);
  b.box(wood,[.27,1.78,0],[.6,.03,.03]);b.box(wood,[0,.03,0],[.3,.06,.3]);
  for(const z of [.012,-.012])f.face([[0,1.77,z],[.56,1.77,z],[.56,1.2,z],[.28,1.06,z],[0,1.2,z]],field);
  f.box(charge,[.28,1.47,0],[.08,.48,.03]);f.box(charge,[.28,1.55,0],[.3,.07,.031]);
  const material=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
  const root=new T.Group(),flag=new T.Mesh(f.finish(),material);
  root.add(new T.Mesh(b.finish(),material),flag);root.userData.flag=flag;
  return root;
}
