// Small models for the things that stand away from the roads: old stones, ruins, springs,
// and the stakes and scaffolds of a stronghold that is not yet built.
import {sculpture} from './miniature.js';

const stone='#8f8b7c',stoneDark='#6f6c60',moss='#6f7a52',wood='#5c4430',woodPale='#8a6b47',ash='#3a3632',bronze='#6f8f76',cloth='#8c3b34',linen='#ded0ae',leaf='#566b3f';
const builders={
  cairn(b){
    for(const [x,y,z,r] of [[0,.22,0,.55],[.42,.18,.2,.4],[-.4,.17,.25,.38],[.1,.17,-.42,.4],[-.3,.16,-.3,.34],[.05,.6,.05,.4],[-.2,.52,.1,.3],[.22,.5,-.12,.28],[0,.9,0,.26],[.05,1.14,.02,.17]])
      b.oval(y>.8?'#a09c8c':stone,[x,y,z],[r,r*.62,r*.9],[0,x*3,0]);
    b.box('#7a5a3a',[.34,.52,.3],[.05,.42,.03],[0,0,.5]);b.box('#8f8a80',[.47,.66,.3],[.18,.04,.04],[0,0,.5]);
  },
  stones(b){
    for(let i=0;i<9;i++){
      const a=i/9*Math.PI*2,h=i===2?2.5:i===6||i===7?.9:1.4+.5*Math.sin(i*2.3),r=1.75;
      b.box(i%2?stone:stoneDark,[Math.cos(a)*r,h/2,Math.sin(a)*r],[.42,h,.3],[.06*Math.sin(i),-a,.07*Math.cos(i*1.7)]);
    }
    b.tube(ash,[0,.04,0],.36,.3,.07,undefined,8);
  },
  ruin(b){
    b.box(stone,[-.9,.75,0],[.25,1.5,1.9]);b.box(stone,[0,.55,-.95],[1.8,1.1,.25]);b.box(stoneDark,[.9,.3,0],[.25,.6,1.3]);
    b.box(stoneDark,[-.2,.22,.95],[1.1,.44,.22]);b.box(wood,[-.1,1.28,-.3],[1.7,.1,.12],[0,.25,-.22]);b.box(wood,[.1,.2,.2],[1.2,.09,.11],[0,-.5,.05]);
    b.spike('#d8cfb8',[-.55,1.52,-.2],.05,.34,[0,0,.5]);b.spike('#d8cfb8',[-.35,1.5,-.24],.05,.34,[0,0,-.5]);
    b.oval(moss,[.8,.62,.2],[.22,.1,.3]);
  },
  bell(b){
    b.tube('#5d6b55',[0,.03,0],1.7,1.7,.05,undefined,14);b.tube('#70806a',[.5,.05,.4],.6,.6,.04,undefined,10);
    b.oval(bronze,[0,.1,0],[.78,.62,.78]);b.tube('#587560',[0,.5,0],.34,.2,.22,undefined,10);b.tube('#4c6653',[0,.66,0],.09,.09,.16);
    for(const [x,z] of [[1.1,.5],[-1,.8],[-.9,-.9],[.9,-1]])for(let k=0;k<3;k++)b.box('#6b7f4c',[x+k*.08,.4,z+k*.05],[.03,.8,.03],[0,0,(k-1)*.1]);
  },
  marker(b){
    b.box(stoneDark,[0,.08,0],[.75,.16,.6]);b.box(stone,[0,.82,0],[.52,1.36,.3]);b.box('#a09c8c',[0,1.56,0],[.56,.14,.34]);
    b.box('#4f6575',[0,1,-.16],[.3,.36,.02]);b.box('#813f48',[0,1,.16],[.3,.36,.02]);
  },
  beacon(b){
    b.tube(stone,[0,.8,0],.8,.62,1.6,undefined,8);b.tube(stoneDark,[0,1.66,0],.7,.7,.14,undefined,8);
    b.tube('#4a4744',[0,1.95,0],.24,.34,.44,undefined,6);b.box(wood,[.95,.35,.3],[.6,.7,.7]);b.box('#6a4a36',[.95,.78,.3],[.7,.16,.8],[0,0,.12]);
    for(let i=0;i<4;i++)b.tube(woodPale,[-.9+i*.02,.12+i*.11,.5],.07,.07,.7,[Math.PI/2,0,0],6);
  },
  spring(b){
    b.tube('#5f7f88',[0,.04,0],.75,.75,.06,undefined,12);
    for(let i=0;i<7;i++){const a=i/7*Math.PI*2;b.oval(i%2?stone:stoneDark,[Math.cos(a)*.85,.14,Math.sin(a)*.85],[.3,.2,.26],[0,a,0]);}
    b.tube(wood,[1.3,.9,-.5],.09,.06,1.8,[0,0,-.08],6);
    for(const [x,y,z,r] of [[1.3,2.0,-.5,.65],[.9,1.75,-.3,.42],[1.65,1.8,-.75,.45]])b.oval(leaf,[x,y,z],[r,r*.8,r]);
    for(const [x,y,c] of [[.95,1.35,linen],[1.1,1.42,cloth],[.8,1.5,'#c9b78f']])b.box(c,[x,y,-.2],[.04,.3,.02],[0,0,.2]);
  },
  oak(b){
    b.tube(wood,[0,1.1,0],.3,.2,2.2,[0,0,.05],7);b.tube(wood,[.75,1.75,0],.1,.07,1.5,[0,0,-1.35],6);b.tube(wood,[-.5,2.1,.2],.09,.06,1,[.3,0,1],6);
    for(const [x,y,z,r] of [[0,2.9,0,1.1],[-.8,2.5,.3,.7],[.7,2.6,-.4,.75],[.2,3.4,.2,.7]])b.oval('#4d5f3a',[x,y,z],[r,r*.72,r]);
    b.box('#b9a67c',[1.05,1.3,0],[.02,.72,.02]);b.box('#6a4a36',[.3,.9,.3],[.34,.24,.03],[0,.3,.1]);
  },
  camp(b){
    for(const [x,z] of [[0,0],[1.3,.5],[-1.1,.8],[.4,-1.2]]){
      b.tube(ash,[x,.03,z],.38,.38,.05,undefined,8);
      for(let i=0;i<6;i++){const a=i/6*Math.PI*2;b.oval(i%2?'#4c4843':stoneDark,[x+Math.cos(a)*.42,.08,z+Math.sin(a)*.42],[.13,.09,.12]);}
    }
    b.tube(wood,[-.5,.16,-.6],.05,.04,2.2,[0,.6,1.45],6);b.box(cloth,[.35,.2,-1.15],[.34,.03,.22],[0,.6,.1]);
  },
  obelisk(b){
    b.box(stoneDark,[0,.08,0],[.7,.16,.7]);b.box('#a39d88',[0,.75,0],[.46,1.2,.3]);b.spike('#a39d88',[0,1.5,0],.3,.3,[0,Math.PI/4,0],4);
    for(let i=0;i<6;i++)b.box('#5f5a4e',[0,.35+i*.14,.155],[.3,.025,.01]);
    b.tube(stone,[.75,.12,.3],.22,.26,.24,undefined,8);
  },
  // Surveyor's stakes mark a site where a stronghold may be raised.
  stakes(b){
    for(const [x,z] of [[-.9,-.7],[.9,-.7],[.9,.7],[-.9,.7]]){b.tube(woodPale,[x,.35,z],.05,.04,.7,undefined,5);b.box(linen,[x+.1,.62,z],[.2,.12,.02]);}
    b.box('#b9a67c',[0,.55,-.7],[1.8,.015,.015]);b.box('#b9a67c',[0,.55,.7],[1.8,.015,.015]);b.box('#b9a67c',[-.9,.55,0],[.015,.015,1.4]);b.box('#b9a67c',[.9,.55,0],[.015,.015,1.4]);
  },
  // A half-raised work: timber frame, a pile of stone and a crane arm.
  works(b){
    builders.stakes(b);
    for(const [x,z] of [[-.5,-.4],[.5,-.4],[.5,.4],[-.5,.4]])b.tube(wood,[x,.75,z],.06,.06,1.5,undefined,6);
    b.box(wood,[0,1.5,-.4],[1.1,.07,.07]);b.box(wood,[0,1.5,.4],[1.1,.07,.07]);b.box(wood,[-.5,1.5,0],[.07,.07,.9]);b.box(wood,[.5,1.5,0],[.07,.07,.9]);
    b.box(wood,[0,.9,-.4],[1.25,.06,.06],[0,0,.75]);b.tube(wood,[.9,1.5,.2],.05,.04,1.6,[0,0,-.7],6);
    for(const [x,y,z] of [[-1.3,.15,.3],[-1.05,.14,.55],[-1.2,.38,.42]])b.oval(stone,[x,y,z],[.26,.17,.22]);
  }
};
export function createWildModel(T,kind){
  const b=sculpture(T);
  (builders[kind]||builders.cairn)(b);
  return new T.Mesh(b.finish(),new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}));
}
