import {residentFace} from './resident-face.js';
import {sculpture} from './miniature.js';

const leather='#583e30',brass='#d5ae65',linen='#ded0ae',iron='#73818a',ink='#302d2b';
export function createResidentModel(T,person,portrait=false){
  const b=sculpture(T),h=sculpture(T),cloth=person.coat,skin=person.skin,hair=person.hair,look=person.look;
  const shade=c=>new T.Color(c).multiplyScalar(.62).getStyle(),dark=shade(cloth),skinShade=shade(skin);
  const start=new T.Vector3(),end=new T.Vector3(),rot=new T.Euler(),quat=new T.Quaternion(),up=new T.Vector3(0,1,0);
  function rod(builder,c,a,z,r1,r2=r1){
    start.set(...a);end.set(...z).sub(start);const length=end.length();
    if(!length)return;
    rot.setFromQuaternion(quat.setFromUnitVectors(up,end.normalize()));
    builder.tube(c,[a[0]+end.x*length/2,a[1]+end.y*length/2,a[2]+end.z*length/2],r1,r2,length,[rot.x,rot.y,rot.z]);
  }
  const long=['regent','herbalist','keeper','scribe','steward'].includes(look);
  for(const side of [-1,1]){
    b.tube(dark,[side*.13,.45,0],.088,.113,.72,[0,0,-side*.035]);
    b.oval(leather,[side*.14,.086,.075],[.11,.086,.196]);
    b.tube(leather,[side*.139,.26,.006],.095,.109,.30);
  }
  b.tube(cloth,[0,long?.68:.80,0],long?.35:.285,.23,long?.97:.53,[0,.14,0],12);
  b.oval(cloth,[0,1.224,.002],[.334,.383,.198]);b.tube(dark,[0,1.020,0],.254,.274,.12);
  b.tube(leather,[0,1.021,0],.269,.274,.065);
  b.box(brass,[0,1.023,.250],[.085,.072,.033]);b.box(leather,[0,1.024,.268],[.052,.039,.014]);
  b.tube(skin,[0,1.528,0],.123,.112,.25);
  b.oval(linen,[0,1.439,.006],[.185,.095,.145]);
  const cloak=['regent','warden','herbalist','keeper','scribe','courier','watchman'].includes(look);
  if(cloak){
    b.face([[-.31,1.43,-.06],[-.22,1.48,-.14],[.21,1.48,-.14],[.33,1.42,-.06],[.37,.65,-.25],[-.34,.69,-.26]],dark);
    for(const side of [-1,1]){
      b.face([[side*.05,1.475,.16],[side*.24,1.50,.07],[side*.345,1.403,.04],[side*.31,1.016,.18],[side*.18,1.207,.197]],cloth);
      rod(b,brass,[side*.07,1.44,.175],[side*.22,1.268,.19],.012);
    }
    b.oval(brass,[.099,1.40,.195],[.044,.046,.019]);b.oval(dark,[.10,1.4,.211],[.022,.024,.009]);
  }else{
    b.face([[-.184,1.337,.17],[.188,1.336,.17],[.24,.78,.20],[-.232,.78,.20]],look==='miller'?'#c3b79c':'#836146');
    for(const side of [-1,1])rod(b,leather,[side*.179,1.335,.185],[side*.24,1.46,.05],.023);
    b.box(dark,[0,1.02,.21],[.25,.15,.016]);
  }
  const raised=['regent','scribe','keeper','herbalist','warden','watchman'].includes(look);
  for(const side of [-1,1]){
    const shoulder=[side*.288,1.365,0],elbow=[side*.37,1.11,.066],hand=side<0?[-.22,raised?1.18:1.06,.268]:[.245,1.048,.23];
    b.oval(cloth,shoulder,[.126,.139,.134]);rod(b,cloth,shoulder,elbow,.115,.096);
    rod(b,cloth,elbow,hand,.105,.079);b.oval(linen,hand,[.080,.078,.077]);
    b.oval(skin,[hand[0],hand[1]+.015,hand[2]+.046],[.063,.077,.069],[-.3,0,side*.28]);
  }
  if(['regent','scribe','keeper'].includes(look)){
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
    rod(b,'#9a7349',[.234,.908,.272],[.261,1.252,.27],.029);
    b.box('#66513e',[.263,1.26,.267],[.211,.084,.09],[0,.12,.08]);
  }
  for(const side of [-1,1]){
    h.oval(skin,[side*.211,-.013,.001],[.043,.075,.041]);
    h.oval(skinShade,[side*.223,-.012,.028],[.021,.042,.013]);
  }
  h.oval(hair,[0,.122,-.040],[.228,.186,.211]);h.oval(hair,[0,.024,-.125],[.219,.225,.134]);
  const veil=look==='herbalist'||look==='scribe';
  if(veil){
    h.oval(look==='scribe'?'#c1b9a3':'#a1a386',[0,.145,-.05],[.254,.194,.224]);
    for(const side of [-1,1])h.oval(look==='scribe'?'#bdb7a1':'#a4a58a',[side*.202,-.036,-.06],[.070,.265,.154],[0,0,side*.08]);
    h.tube(linen,[0,.138,.001],.224,.208,.059,[-.14,0,0],12);
  }else if(look==='warden'){
    h.oval(iron,[0,.144,-.018],[.243,.20,.216]);h.tube('#a4a69d',[0,.127,0],.243,.240,.065,[-.07,0,0],12);
    for(const side of [-1,1])h.box(iron,[side*.20,-.018,.052],[.053,.226,.072],[.14,0,side*.12]);
    h.box('#a4a69d',[0,.066,.224],[.035,.132,.033],[-.12,0,0]);
  }else if(['regent','keeper'].includes(look)){
    for(const side of [-1,1]){
      for(let i=0;i<5;i++)h.oval(hair,[side*(.185+.012*Math.sin(2*i)),.08-i*.053,-.052-i*.007],[.06,.058,.083],[0,0,side*.18]);
    }
    h.oval(hair,[0,.045,-.226],[.136,.143,.105]);
    h.tube(brass,[0,.145,-.01],.224,.223,.048,[-.08,0,0],14);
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
  const material=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
  const body=new T.Mesh(b.finish(),material),head=new T.Group(),root=new T.Group();
  head.add(new T.Mesh(h.finish(),material),residentFace(T,person,portrait));
  head.position.y=1.737;root.add(body,head);root.userData.head=head;return root;
}
