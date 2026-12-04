import { heightAt } from './terrain.js';

// Small living details above the chart: flocks that wheel over the marches and gulls that keep to the coast.
export function createMapLife(T,scene,harbours){
  const ink=new T.MeshBasicMaterial({color:0x3d3a33,side:T.DoubleSide}),pale=new T.MeshBasicMaterial({color:0xf3eedd,side:T.DoubleSide});
  const shade=new T.MeshBasicMaterial({color:0x4b4a36,transparent:true,opacity:.16,depthWrite:false});
  const wingShape=new T.BufferGeometry();
  wingShape.setAttribute('position',new T.Float32BufferAttribute([0,0,.16, 0,0,-.2, .72,0,-.1],3));
  const spot=new T.CircleGeometry(.3,8);spot.rotateX(-Math.PI/2);
  const birds=[];
  function bird(material,flock,slot,size){
    const body=new T.Group(),wings=[1,-1].map(side=>{
      const wing=new T.Mesh(wingShape,material);wing.scale.x=side;body.add(wing);return wing;
    });
    const shadow=new T.Mesh(spot,shade);
    body.scale.setScalar(size);shadow.scale.setScalar(size);
    scene.add(body,shadow);
    birds.push({body,wings,shadow,flock,slot});
  }
  const flocks=[
    {x:-20,z:-6,rx:46,rz:30,rate:.05,height:11,turn:0},
    {x:28,z:22,rx:38,rz:26,rate:-.043,height:12.5,turn:2.4},
    ...harbours.map((port,i)=>({x:port.x+(port.berth.x-port.x)*.35,z:port.z+(port.berth.z-port.z)*.35,rx:5.5,rz:4.2,rate:.21+i*.03,height:6,turn:i*2.1,gull:true}))
  ];
  flocks.forEach(flock=>{
    const count=flock.gull?3:6;
    for(let i=0;i<count;i++)bird(flock.gull?pale:ink,flock,i,flock.gull?1.15:1.05);
  });
  function update(time,weather){
    const storm=weather==='暴雨'||weather==='雷电';
    for(const {body,wings,shadow,flock,slot} of birds){
      // Inland flocks shelter from storms. Gulls stay out over the harbour.
      body.visible=shadow.visible=flock.gull||!storm;
      if(!body.visible)continue;
      const row=Math.ceil(slot/2),side=slot%2?1:-1;
      const a=time*flock.rate+flock.turn-(flock.gull?slot*2.1:row*.035),wobble=1+.12*Math.sin(a*3.1+flock.turn);
      const x=flock.x+Math.cos(a)*flock.rx*wobble,z=flock.z+Math.sin(a*(flock.gull?1.3:1))*flock.rz;
      const ahead=a+Math.sign(flock.rate)*.02,wobbleAhead=1+.12*Math.sin(ahead*3.1+flock.turn);
      const dx=flock.x+Math.cos(ahead)*flock.rx*wobbleAhead-x,dz=flock.z+Math.sin(ahead*(flock.gull?1.3:1))*flock.rz-z;
      const span=Math.hypot(dx,dz)||1,offset=flock.gull?0:side*row*.95;
      const px=x+dz/span*offset,pz=z-dx/span*offset,ground=Math.max(heightAt(px,pz),0);
      body.position.set(px,ground+flock.height+Math.sin(time*.7+slot)*.4,pz);
      body.rotation.y=Math.atan2(dx,dz);
      const beat=flock.gull?Math.sin(time*5+slot*1.7)*.5*Math.max(0,Math.sin(time*.6+slot)):Math.sin(time*8.5+slot*1.3)*.62;
      wings[0].rotation.z=beat;wings[1].rotation.z=-beat;
      shadow.position.set(px+1.2,ground+.2,pz+1.6);
    }
  }
  return {update};
}
