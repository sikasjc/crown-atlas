import { extent } from './terrain-geography.js';
// Orthographic picking, keyboard directions and dragging all share this ground-plane basis.
export function horizontalVector(right, down, yaw) {
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  return {x: right * cos + down * sin, z: down * cos - right * sin};
}

const degrees = Math.PI / 180;
const clamp = (n,a,b) => Math.min(b,Math.max(a,n));
const NORTH=extent.north,SOUTH=extent.south,WEST=extent.west,EAST=extent.east;

export function createMapView(camera, renderer, canvas, {pick,tap,hover,onPan}) {
  const container=canvas.parentElement;
  let width=1, height=1, zoom=1, span=80, yaw=0, pitch=52*degrees, x=0, z=0;
  const compass=document.querySelector('#compass');
  const yawSlider=document.querySelector('#map-yaw'), pitchSlider=document.querySelector('#map-pitch');
  const yawReadout=document.querySelector('#yaw-readout'), pitchReadout=document.querySelector('#pitch-readout');
  const scale=document.querySelector('#scale-text');

  function place() {
    const aspect=width/height, absCos=Math.abs(Math.cos(yaw)), absSin=Math.abs(Math.sin(yaw));
    const xExtent=(aspect*absCos+absSin/Math.sin(pitch))/2;
    const zExtent=(aspect*absSin+absCos/Math.sin(pitch))/2;
    const normalSpan=aspect<.78?Math.min(132,73/aspect):clamp(164/aspect,79,93);
    span=Math.min(normalSpan/zoom,(EAST-WEST-4)/2/xExtent,(SOUTH-NORTH-4)/2/zExtent);
    x=clamp(x,WEST+1+xExtent*span,EAST-1-xExtent*span);
    z=clamp(z,NORTH+1+zExtent*span,SOUTH-1-zExtent*span);
    camera.left=-span*aspect/2; camera.right=-camera.left;
    camera.top=span/2; camera.bottom=-camera.top;
    const radius=235*Math.cos(pitch);
    camera.position.set(x+radius*Math.sin(yaw),235*Math.sin(pitch),z+radius*Math.cos(yaw));
    camera.lookAt(x,0,z);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const bearing=Math.round(yaw/degrees);
    yawSlider.value=bearing;
    pitchSlider.value=Math.round(pitch/degrees);
    yawReadout.value=bearing+'°'; pitchReadout.value=pitchSlider.value+'°';
    compass.style.transform='rotate('+bearing+'deg)';
    scale.textContent=Math.round(compass.offsetWidth*.5*span/height*4)+' 里';
  }
  function resize() {
    width=Math.max(1,container.clientWidth);height=Math.max(1,container.clientHeight);
    renderer.setSize(width,height,false);place();
  }
  function orient(nextYaw,nextPitch) {
    yaw=Math.atan2(Math.sin(nextYaw),Math.cos(nextYaw));
    pitch=clamp(nextPitch,26*degrees,82*degrees);
    place();
  }
  yawSlider.addEventListener('input',()=>orient(Number(yawSlider.value)*degrees,pitch));
  pitchSlider.addEventListener('input',()=>orient(yaw,Number(pitchSlider.value)*degrees));
  function delta(px,py,worldPerPixel) {
    return horizontalVector(px*worldPerPixel,py*worldPerPixel/Math.sin(pitch),yaw);
  }
  function zoomBy(factor, ax=width/2, ay=height/2) {
    const before=span;
    zoom=clamp(zoom*factor,.66,3.5);
    place();
    const shift=delta(ax-width/2,ay-height/2,(before-span)/height);
    x+=shift.x;z+=shift.z;place();
  }
  canvas.addEventListener('wheel',event=>{
    event.preventDefault();
    const r=canvas.getBoundingClientRect();
    zoomBy(Math.exp(-clamp(event.deltaY,-120,120)*.0018),event.clientX-r.left,event.clientY-r.top);
  },{passive:false});
  canvas.addEventListener('contextmenu',event=>event.preventDefault());
  const fingers=new Map();
  let drag=null,gesture=null;
  function pair(){
    const [a,b]=fingers.values();
    return {length:Math.hypot(b.x-a.x,b.y-a.y),angle:Math.atan2(b.y-a.y,b.x-a.x),midY:(a.y+b.y)/2};
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0 && e.button!==2 && e.button!==1)return;
    canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false,orbit:e.button!==0||e.shiftKey};
    if(fingers.size===2){gesture=pair();drag.moved=true;hover(null);}
  });
  canvas.addEventListener('pointermove',e=>{
    if(!fingers.has(e.pointerId)){
      if(e.pointerType==='mouse')hover(pick(e));
      return;
    }
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(fingers.size===2&&gesture){
      const now=pair();
      if(now.length>8 && gesture.length>8){
        zoom=clamp(zoom*now.length/gesture.length,.66,3.5);
        orient(yaw+now.angle-gesture.angle,pitch+(now.midY-gesture.midY)*.006);
      }
      gesture=now;return;
    }
    if(!drag||drag.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>4)drag.moved=true;
    if(drag.moved){
      hover(null);
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(drag.orbit)orient(yaw-dx*.0075,pitch+dy*.006);
      else{
        onPan();
        const shift=delta(dx,dy,span/height);
        x-=shift.x;z-=shift.z;place();
      }
    }
    drag.x=e.clientX;drag.y=e.clientY;
  });
  function release(e,cancel) {
    if(!fingers.has(e.pointerId))return;
    if(!cancel && drag && !drag.moved && !drag.orbit && fingers.size===1)tap(e);
    fingers.delete(e.pointerId);gesture=null;
    if(fingers.size===1){
      const [[id,p]]=fingers;
      drag={id,...p,startX:p.x,startY:p.y,moved:true,orbit:false};
    }else drag=null;
  }
  canvas.addEventListener('pointerup',e=>release(e,false));
  canvas.addEventListener('pointercancel',e=>release(e,true));
  canvas.addEventListener('pointerleave',()=>hover(null));
  new ResizeObserver(resize).observe(container);
  resize();
  return {
    zoomBy, get width(){return width;}, get height(){return height;},
    center(cx,cz){x=cx;z=cz;place();},
    facing(right,down){return horizontalVector(right,down,yaw);},
    rotate(deg){orient(yaw+deg*degrees,pitch);},
    north(){orient(0,52*degrees);},
    reset(){x=0;z=0;zoom=1;orient(0,52*degrees);}
  };
}
