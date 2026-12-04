// Paint the expression on one sculpted surface so eyelids, cheeks and lips share the head's lighting.
export function residentFace(T,person,portrait){
  const aged=person.aged??['regent','keeper','watchman','warden'].includes(person.look);
  const broad=['miller','warden','watchman','shipwright','knight'].includes(person.look);
  const young=person.look==='courier'||person.look==='pilot'||person.look==='youth';
  const canvas=document.createElement('canvas');canvas.width=portrait?768:192;canvas.height=portrait?384:96;
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,top=.258,bottom=-.258;
  c.fillStyle=person.skin;c.fillRect(0,0,w,h);
  const x=a=>(a/(2*Math.PI)+.5)*w,y=v=>(top-v)/(top-bottom)*h;
  function stain(a,v,rx,ry,shade){
    c.save();c.translate(x(a),y(v));c.scale(w*rx/(2*Math.PI),h*ry/(top-bottom));
    const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,shade);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function shape(fill,start,curves){
    c.fillStyle=fill;c.beginPath();c.moveTo(x(start[0]),y(start[1]));
    for(const [ax,ay,bx,by] of curves)c.quadraticCurveTo(x(ax),y(ay),x(bx),y(by));
    c.closePath();c.fill();
  }
  function stroke(color,size,start,curves){
    c.strokeStyle=color;c.lineWidth=w*size;c.lineCap='round';c.beginPath();c.moveTo(x(start[0]),y(start[1]));
    for(const [ax,ay,bx,by] of curves)c.quadraticCurveTo(x(ax),y(ay),x(bx),y(by));c.stroke();
  }
  function dot(a,v,rx,ry,color){
    c.fillStyle=color;c.beginPath();c.ellipse(x(a),y(v),rx*w/(2*Math.PI),ry*h/(top-bottom),0,0,Math.PI*2);c.fill();
  }
  for(const side of [-1,1]){
    const center=side*(broad?.455:.438),eyeY=young?.024:.029;
    stain(side*.62,-.043,.31,.049,'#ad5d4a66');
    stain(center,eyeY+.018,.235,.036,'#674a3c78');
    stain(side*.48,.090,.27,.027,'#f2be8954');
    const shapeStart=[center-side*.181,eyeY-.003];
    shape('#d8c6a9',shapeStart,[[center-side*.02,eyeY+.022,center+side*.171,eyeY+.004],[center+side*.03,eyeY-.023,...shapeStart]]);
    const gaze=center+.027;
    dot(gaze,eyeY+.002,.056,.013,person.look==='regent'||person.look==='herbalist'?'#535747':'#654e39');
    dot(gaze,eyeY+.003,.026,.009,'#2b3028');dot(gaze-.015,eyeY+.008,.010,.0034,'#f9e7c4');
    stroke('#533f34',.003,shapeStart,[[center+side*.016,eyeY+.023,center+side*.175,eyeY+.003]]);
    stroke('#976b52',.0015,[center-side*.145,eyeY-.012],[[center,eyeY-.025,center+side*.13,eyeY-.012]]);
    shape(person.hair,[center-side*.18,.071],[[center-side*.03,.087,center+side*.11,.086],[center+side*.19,.083,center+side*.22,.069],[center+side*.06,.079,center-side*.17,.061]]);
    if(aged){
      stroke('#946c5699',.0015,[center+side*.16,.01],[[center+side*.21,.012,center+side*.26,.017]]);
      stroke('#986d5488',.0014,[center-.11,-.008],[[center,-.021,center+.10,-.016]]);
    }
    if(young)for(let j=0;j<6;j++)dot(side*(.39+j*.042),-.039+.009*Math.sin(j*3.7),.009,.0017,'#8c604c91');
    dot(side*.080,-.050,.039,.0044,'#8c5b46');
    stain(side*.12,-.061,.077,.015,'#ac70555c');
  }
  stain(0,-.105,.22,.026,'#b4776064');
  shape('#ad7864',[-.221,-.108],[[-.08,-.102,-.035,-.100],[0,-.104,.039,-.100],[.11,-.104,.218,-.104],[.02,-.117,-.221,-.108]]);
  stroke('#754c43',.0021,[-.218,-.108],[[-.10,-.113,0,-.108],[.08,-.114,.214,-.104]]);
  stroke('#cf987d',.0022,[-.117,-.119],[[0,-.127,.106,-.118]]);
  if(['warden','miller','watchman'].includes(person.look)){
    for(let i=0;i<150;i++){
      const a=Math.sin(i*41.63)*1.2,v=-.111-.109*(.5+.5*Math.sin(i*17.39));
      if(Math.abs(a)<.27&&v>-.145)continue;
      stroke('#61504468',.0011,[a,v],[[a+.002,v-.003,a+.008,v-.005]]);
    }
  }
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const positions=[],uv=[],index=[];
  const profile=[[-.258,.045,.056,.05],[-.23,.105,.105,.052],[-.175,broad?.174:.149,.151,.032],[-.10,broad?.204:.187,.177,.015],[-.025,.218,.191,.004],[.058,.22,.195,0],[.144,.213,.193,-.014],[.212,.173,.162,-.026],[.258,.09,.092,-.025]];
  const gauss=(v,r)=>Math.exp(-v*v/(r*r));
  const rows=portrait?34:17,cols=portrait?64:32;
  for(let i=0;i<=rows;i++){
    const v=bottom+(top-bottom)*i/rows;
    let j=1;while(j<profile.length-1&&profile[j][0]<v)j++;
    const lo=profile[j-1],hi=profile[j],t=(v-lo[0])/(hi[0]-lo[0]);
    const mix=k=>lo[k]+t*(hi[k]-lo[k]);
    for(let k=0;k<=cols;k++){
      const a=(k/cols-.5)*Math.PI*2,abs=Math.abs(a);
      const relief=.051*gauss(a,.145)*gauss(v-.006,.064)+.072*gauss(a,.18)*gauss(v+.033,.030)
        +.018*gauss(abs-.62,.32)*gauss(v+.041,.055)+.014*gauss(a,.32)*gauss(v+.104,.035)
        +.015*gauss(abs-.43,.23)*gauss(v-.07,.022)-.015*gauss(abs-.43,.22)*gauss(v-.023,.025);
      positions.push(Math.sin(a)*mix(1),v,Math.cos(a)*mix(2)+mix(3)+relief);
      uv.push(k/cols,i/rows);
      if(k<cols&&i<rows){const n=i*(cols+1)+k;index.push(n,n+1,n+cols+1,n+1,n+cols+2,n+cols+1);}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();
  return new T.Mesh(g,new T.MeshLambertMaterial({map:texture}));
}
