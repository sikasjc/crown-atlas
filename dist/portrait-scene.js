import {createResidentModel} from './resident-art.js';
import {sculpture} from './miniature.js';

function backdrop(T,person){
  const b=sculpture(T),port=['shipwright','pilot','watchman'].includes(person.look),wood='#66513d',stone='#817b67';
  b.box(port?'#899993':'#5f6359',[0,1.55,-1.58],[7,4,.12]);
  if(port){
    b.box('#657e80',[0,.79,-1.49],[7,.8,.1]);
    for(let i=0;i<7;i++)b.box('#a8b6a7',[-2.1+i*.77,.96+(i%3)*.06,-1.41],[.36,.012,.018]);
    b.tube(wood,[-.93,1.52,-1.02],.052,.037,2.6);
    b.face([[-.92,2.64,-1.04],[-.86,1.27,-1.04],[.05,1.40,-1.04]],'#cfbea0');
    b.box(wood,[0,.68,-.78],[5,.12,.13]);
    for(const x of [-1.5,-.75,.75,1.5])b.tube(wood,[x,.58,-.83],.067,.081,.72);
  }else{
    const village=['herbalist','miller','steward','courier'].includes(person.look);
    b.box(village?'#86836b':'#797764',[0,1.45,-1.43],[6.7,3.25,.15]);
    if(village){
      for(const x of [-1.46,.95])b.box(wood,[x,1.42,-1.29],[.13,3.1,.13]);
      b.box(wood,[0,2.45,-1.27],[4,.13,.14]);
      b.box(wood,[1.36,1.95,-1.29],[.10,1.3,.11],[0,0,-.66]);
    }else{
      for(let i=0;i<7;i++)for(let j=0;j<8;j++)b.box(['#918771','#8a816e','#857d6b'][(i+j*2)%3],
        [-2.7+j*.73+(i%2)*.34,.53+i*.34,-1.34],[.716,.326,.09]);
    }
    const wx=-.65;
    b.box('#4e5249',[wx,1.9,-1.24],[.89,1.18,.12]);b.oval('#4e5249',[wx,2.48,-1.25],[.445,.45,.085]);
    b.box('#b2bab0',[wx,1.92,-1.15],[.68,.99,.08]);b.oval('#b2bab0',[wx,2.405,-1.15],[.34,.36,.04]);
    b.face([[wx-.33,1.70,-1.102],[wx-.33,1.96,-1.102],[wx-.13,2.05,-1.102],[wx+.12,1.92,-1.102],[wx+.33,2.00,-1.102],[wx+.33,1.70,-1.102]],'#819083');
    b.box('#7b7160',[wx,2.05,-1.07],[.04,1.38,.06]);b.box('#7b7160',[wx,2.08,-1.07],[.71,.041,.06]);
    b.box(stone,[wx,1.4,-1.14],[.97,.085,.20]);
    if(village){
      for(let i=0;i<3;i++){
        const x=.62+i*.23;b.tube('#775c45',[x,1.09,-.70],.065,.079,.19);
        for(let j=0;j<4;j++)b.oval(j%2?'#768351':'#8e915e',[x+(j-1.5)*.031,1.29+(j%2)*.03,-.7],[.031,.098,.035],[0,0,(j-1.5)*.28]);
      }
      b.box(wood,[.94,.97,-.73],[1.25,.067,.4]);
    }else{
      b.box(person.coat,[.77,1.89,-1.14],[.54,1.26,.044]);
      b.face([[.50,1.26,-1.11],[1.04,1.26,-1.11],[.77,1.04,-1.11]],person.coat);
      b.box('#b8a066',[.77,2.55,-1.10],[.78,.045,.06]);
      for(const x of [.55,.99])b.box('#b8a066',[x,1.91,-1.102],[.013,1.21,.018]);
      b.box('#b8a066',[.77,1.88,-1.098],[.15,.15,.018],[0,0,.785]);
    }
  }
  const mesh=new T.Mesh(b.finish(),new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}));
  return mesh;
}

export function createPortraitScene(T,holder){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.8));
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.setClearColor('#7c806d');
  const canvas=renderer.domElement;canvas.setAttribute('aria-hidden','true');holder.append(canvas);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.05,30);
  scene.add(new T.HemisphereLight('#fff0ce','#8b7467',1.6));
  const key=new T.DirectionalLight('#ffe2b3',2.6);key.position.set(-2.6,3.7,3);scene.add(key);
  const rim=new T.DirectionalLight('#bbcbc8',1.15);rim.position.set(2.4,2,-1);scene.add(rim);
  let model=null,decor=null,lastId=null,frame=0,visible=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function dispose(object){
    if(!object)return;scene.remove(object);
    const materials=new Set();object.traverse(n=>{n.geometry?.dispose();if(n.material)materials.add(n.material);});
    for(const m of materials){m.map?.dispose();m.dispose();}
  }
  function size(){
    if(!visible)return;
    const width=holder.clientWidth,height=holder.clientHeight;if(!width||!height)return;
    const wide=width/height>1.38,span=wide?1.15:1.76;
    // Children stand lower, so the camera follows the head rather than a fixed height.
    const lift=(model?.userData.headY??1.737)-1.737,target=wide?new T.Vector3(-.25,1.54+lift,0):new T.Vector3(0,1.43+lift,0);
    camera.position.set(target.x+.74,target.y+.22,3.9);camera.lookAt(target);
    camera.top=span/2;camera.bottom=-span/2;camera.right=span*width/height/2;camera.left=-camera.right;camera.updateProjectionMatrix();
    renderer.setSize(width,height,false);renderer.render(scene,camera);
  }
  const observer=new ResizeObserver(size);observer.observe(holder);
  function draw(t){
    if(!visible)return;
    if(model&&!document.hidden){model.userData.head.rotation.y=-.12+.045*Math.sin(t*.00068);model.userData.head.rotation.z=.012*Math.sin(t*.00085);renderer.render(scene,camera);}
    frame=requestAnimationFrame(draw);
  }
  return {
    show(id,person){
      if(id!==lastId){
        dispose(model);dispose(decor);model=createResidentModel(T,person,true);decor=backdrop(T,person);
        model.rotation.y=-.065;scene.add(decor,model);lastId=id;
      }
      visible=true;size();cancelAnimationFrame(frame);
      if(!reduced.matches)frame=requestAnimationFrame(draw);
    },
    hide(){visible=false;cancelAnimationFrame(frame);}
  };
}
