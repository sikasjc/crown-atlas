const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const wrap=n=>Math.atan2(Math.sin(n),Math.cos(n));

export function battleCamera(T,renderer,holder,ground,listen,onGround){
  const canvas=renderer.domElement;
  const camera=new T.OrthographicCamera(-20,20,20,-20,.1,260);
  const ray=new T.Raycaster();
  const fingers=new Map();
  let width=1,height=1,zoom=1,yaw=.26,pitch=.78,cx=0,cz=0,follow=false,span=44;
  function place(){
    const aspect=width/height;
    span=clamp(41/Math.min(aspect,1.35),28,66)/zoom;
    camera.left=-span*aspect/2;camera.right=-camera.left;camera.top=span/2;camera.bottom=-camera.top;
    const radius=88,flat=radius*Math.cos(pitch);
    camera.position.set(cx+Math.sin(yaw)*flat,Math.sin(pitch)*radius,cz+Math.cos(yaw)*flat);
    camera.lookAt(cx,0,cz);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  }
  function resize(){
    width=Math.max(1,holder.clientWidth);height=Math.max(1,holder.clientHeight);
    renderer.setSize(width,height,false);place();
  }
  function zoomBy(factor){zoom=clamp(zoom*factor,.68,2.8);place();}
  function pan(dx,dy){
    follow=false;
    const u=-dx*span/height,v=-dy*span/(height*Math.sin(pitch));
    cx=clamp(cx+u*Math.cos(yaw)+v*Math.sin(yaw),-28,28);
    cz=clamp(cz-u*Math.sin(yaw)+v*Math.cos(yaw),-23,23);place();
  }
  function orbit(dx,dy){
    yaw=wrap(yaw+dx);pitch=clamp(pitch+dy,.35,1.46);place();
  }
  function action(key,hero){
    if(key==='left')orbit(-.22,0);if(key==='right')orbit(.22,0);
    if(key==='up')orbit(0,.14);if(key==='down')orbit(0,-.14);
    if(key==='plus')zoomBy(1.22);if(key==='minus')zoomBy(1/1.22);
    if(key==='home'){zoom=1;yaw=.26;pitch=.78;cx=0;cz=0;follow=false;place();}
    if(key==='follow'){follow=!follow;if(follow){cx=hero.x;cz=hero.z;}place();}
  }
  function pointAt(x,y){
    const rect=canvas.getBoundingClientRect();ray.setFromCamera({x:2*(x-rect.left)/width-1,y:1-2*(y-rect.top)/height},camera);
    const hit=ray.intersectObject(ground,false)[0];if(hit)onGround(hit.point);
  }
  function gesture(){
    const [p,q]=fingers.values(),dx=q.x-p.x,dy=q.y-p.y;
    return {distance:Math.hypot(dx,dy),angle:Math.atan2(dy,dx),y:(p.y+q.y)*.5};
  }
  let lastPair=null;
  listen(canvas,'contextmenu',e=>e.preventDefault());
  listen(canvas,'wheel',e=>{e.preventDefault();zoomBy(Math.exp(-clamp(e.deltaY,-150,150)*.0018));},{passive:false});
  listen(canvas,'pointerdown',e=>{
    if(e.button!==0&&e.button!==2&&e.pointerType!=='touch')return;
    canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false,rotating:e.button===2||e.altKey});
    if(fingers.size===2){for(const f of fingers.values())f.moved=true;lastPair=gesture();}
  });
  listen(canvas,'pointermove',e=>{
    const p=fingers.get(e.pointerId);if(!p)return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(Math.hypot(p.x-p.sx,p.y-p.sy)>4)p.moved=true;
    if(fingers.size===2){
      const current=gesture();
      if(lastPair&&lastPair.distance>5&&current.distance>5){
        zoomBy(current.distance/lastPair.distance);
        orbit(-wrap(current.angle-lastPair.angle),-(current.y-lastPair.y)*.0045);
      }
      lastPair=current;return;
    }
    if(!p.moved||fingers.size!==1)return;
    if(p.rotating)orbit(-dx*.008,dy*.006);
    else pan(dx,dy);
  });
  function release(e,click){
    const p=fingers.get(e.pointerId);if(!p)return;
    if(click&&!p.moved&&!p.rotating&&fingers.size===1)pointAt(e.clientX,e.clientY);
    fingers.delete(e.pointerId);lastPair=null;
  }
  listen(canvas,'pointerup',e=>release(e,true));listen(canvas,'pointercancel',e=>release(e,false));
  listen(window,'resize',resize);
  const observer=new ResizeObserver(resize);observer.observe(holder);
  resize();
  return {camera,action,dispose(){observer.disconnect();},update(hero){
    if(follow&&(Math.abs(cx-hero.x)>.02||Math.abs(cz-hero.z)>.02)){cx=hero.x;cz=hero.z;place();}
  },get following(){return follow;},get bearing(){return yaw;}};
}
