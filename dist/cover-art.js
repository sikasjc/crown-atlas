import {seeded} from './terrain-illustration.js';

// A fixed view of Ravenhold can be printed before the 3D world or its clock starts.
export function drawCover(canvas){
  const c=canvas.getContext('2d');if(!c)return;
  const w=1200,h=900,ratio=Math.min(1.5,Math.max(1,window.devicePixelRatio||1));
  canvas.width=w*ratio;canvas.height=h*ratio;c.scale(ratio,ratio);
  const rand=seeded(112403),range=(a,b)=>a+(b-a)*rand(),tau=Math.PI*2;
  c.lineCap='round';c.lineJoin='round';
  function path(points,close=false){
    c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);if(close)c.closePath();
  }
  function poly(points,color,edge,pen=1){path(points,true);c.fillStyle=color;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=pen;c.stroke();}}
  function line(points,color,pen=1){path(points);c.strokeStyle=color;c.lineWidth=pen;c.stroke();}
  function disk(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();}
  function gradient(y,stops,depth){
    const g=c.createLinearGradient(0,y,0,y+depth);
    stops.forEach(([n,color])=>g.addColorStop(n,color));return g;
  }
  function contour(points,jitter,step=10){
    const out=[points[0]];
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],[nx,ny]=points[i],n=Math.max(1,Math.ceil((nx-x)/step));
      for(let j=1;j<n;j++){const t=j/n;out.push([x+(nx-x)*t,y+(ny-y)*t+range(-jitter,jitter)]);}
      out.push(points[i]);
    }
    return out;
  }
  function ridge(points,jitter,base,shade,thread){
    const crest=contour(points,jitter);
    const mass=[...crest,[w,760],[0,760]];poly(mass,base);c.save();path(mass,true);c.clip();
    for(let i=1;i<crest.length-1;i+=2){
      const [x,y]=crest[i],[nx,ny]=crest[i+1],length=range(28,115);
      if(ny>y)poly([[x,y],[nx,ny],[nx-length*.25,y+length],[x-3,y+length*.48]],shade);
      for(let n=0;n<2;n++)line([[x+n*5,y+n*3],[x-6+n*6,y+length*.28],[x-range(6,20)+n*5,y+length*.6]],thread,range(.5,1.3));
    }
    c.restore();line(crest,thread,1);
  }
  function fir(x,y,size,dark,lit){
    c.save();c.translate(x,y);c.scale(size,size);
    const lean=range(-.085,.085),crown=[[0,-1.04]];
    for(let side of [1,-1]){
      const branch=[];
      for(let j=1;j<=10;j++){
        const t=j/11,cy=-1+t*.93,axis=lean*t,wide=(.015+t*.215)*range(.78,1.12);
        branch.push([axis+side*wide,cy+range(.005,.052)],[axis+side*wide*.46,cy-.003]);
      }
      if(side===1)crown.push(...branch,[lean+.018,-.03],[lean+.012,0],[lean-.015,0],[lean-.021,-.085]);
      else crown.push(...branch.reverse());
    }
    poly(crown,dark);
    if(lit)for(let j=2;j<10;j++){const t=j/11,x0=lean*t,y0=-1+t*.93;line([[x0-.014,y0-.045],[x0-(.016+t*.12),y0+.016],[x0-(.019+t*.155),y0+.026]],lit,.008);}
    c.restore();
  }
  function banner(x,y,height){
    line([[x,y],[x,y-height]],'#493f30',1.8);disk(x,y-height,2,'#d9b773');
    const tip=y-height+3;
    poly([[x+1,tip],[x+13,tip-1],[x+25,tip+3],[x+39,tip+1],[x+28,tip+8],[x+33,tip+10],[x+20,tip+12],[x+9,tip+7],[x+1,tip+8]],'#8c4237','#623c33',.7);
    line([[x+3,tip+1],[x+13,tip],[x+23,tip+4]],'#d5a467',1);
  }
  function arch(x,y,wide,tall,tone){
    c.fillStyle=tone;c.beginPath();c.moveTo(x-wide/2,y);c.lineTo(x-wide/2,y-tall*.64);
    c.quadraticCurveTo(x-wide/2,y-tall*.82,x,y-tall);c.quadraticCurveTo(x+wide/2,y-tall*.82,x+wide/2,y-tall*.64);c.lineTo(x+wide/2,y);c.fill();
  }
  function masonry(x,y,wide,tall){
    for(let j=5;j<tall-3;j+=6){
      for(let i=range(0,9);i<wide-2;i+=range(8,21)){
        const n=Math.min(range(4,12),wide-i-1);
        line([[x+i,y+j],[x+i+n,y+j+range(-.5,.5)]],'#6b665345',.8);
        if(rand()<.5)line([[x+i,y+j],[x+i,y+j-3]],'#776e5544',.7);
      }
    }
  }
  function merlons(x,y,wide){
    for(let i=0;i+5<=wide;i+=8){
      poly([[x+i,y],[x+i,y-5],[x+i+4.5,y-5],[x+i+4.5,y]],'#d8c39a','#625f50',.7);
    }
  }
  function tower(x,y,wide,tall,roof,flag=false){
    const top=y-tall,left=x-wide/2,right=x+wide/2;
    poly([[left,top],[x+wide*.22,top-2],[right,top+2],[right,y],[left,y+2]],'#c5b68e','#605c4b',1.4);
    poly([[x+wide*.16,top],[right,top+2],[right,y],[x+wide*.16,y]],'#8e9079');
    masonry(left+2,top+2,wide-4,tall-4);
    for(let r=0;r<tall/34;r++)for(const u of [-.19,.025]){
      const yy=top+18+r*28;if(yy>y-5)continue;arch(x+wide*u,yy,Math.max(2.3,wide*.085),Math.max(5,wide*.18),'#52594d');
    }
    for(const yy of [top+3,top+7,y-12])line([[left-1,yy],[x+wide*.2,yy-1.2],[right+1,yy+1]],'#756e55',1.4);
    if(roof){
      const peak=[x+wide*.02,top-roof];
      poly([[left-4,top+1],peak,[x+wide*.12,top-2]],'#ad7453','#5b5042',1);
      poly([peak,[right+4,top+2],[x+wide*.12,top-2]],'#75584c','#514e43',1);
      for(let i=1;i<=5;i++)line([[peak[0],peak[1]+2],[left+i*wide/6,top]],'#534c3c66',.75);
      if(flag)banner(peak[0],peak[1],24);
    }else{merlons(left-1,top,wide+2);if(flag)banner(x,top-4,24);}
  }
  function cottage(x,y,size){
    c.save();c.translate(x,y);c.scale(size,size);
    poly([[-10,-10],[8,-13],[14,-9],[14,0],[-10,1]],'#c3ad81','#6f6751',.7);
    poly([[8,-13],[14,-9],[14,0],[8,1]],'#8f8c70');
    poly([[-13,-10],[-6,-20],[10,-22],[5,-12]],rand()>.5?'#a56449':'#977055','#675747',.8);
    poly([[5,-12],[10,-22],[16,-10]],'#715c4d');
    line([[-6,-19],[9,-21]],'#d59c6c',1);arch(-2,0,3,6,'#5a5c4b');c.restore();
  }
  function wall(x,y,length,rise){
    const top=y-rise,skew=-length*.055;
    poly([[x,top],[x+length,top+skew],[x+length,y+skew],[x,y]],'#b5ae89','#626551',1.2);
    c.save();c.transform(1,-.055,0,1,x,top);masonry(0,0,length,rise);merlons(0,0,length);
    line([[0,3],[length,3]],'#e0c99b',1.5);
    for(let i=9;i<length-5;i+=18)arch(i,14,2.8,6,'#626857');c.restore();
  }
  c.fillStyle=gradient(0,[[0,'#657f80'],[.28,'#a7afa0'],[.51,'#e0cca2'],[.68,'#edc895'],[1,'#9ba39a']],h);c.fillRect(0,0,w,h);
  const glow=c.createRadialGradient(662,306,20,662,306,380);
  glow.addColorStop(0,'#ffe1a69e');glow.addColorStop(1,'#ffdc9900');c.fillStyle=glow;c.fillRect(230,0,850,720);
  for(let i=0;i<74;i++){
    const x=range(-180,1220),y=range(30,410),span=range(32,234);
    c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+span*.3,y+4,x+span*.63,y-range(1,9),x+span,y-range(0,5));
    c.strokeStyle=i%3?'#f2dfb941':'#697e7929';c.lineWidth=range(.6,2.6);c.stroke();
  }
  const sunX=650,sunY=300,sunR=82;
  for(const r of [sunR+7,sunR+12]){
    c.beginPath();c.arc(sunX,sunY,r,0,tau);c.strokeStyle='#ecce92ae';c.lineWidth=1.2;c.stroke();
  }
  disk(sunX,sunY,sunR,'#f7d89b');
  c.save();c.beginPath();c.arc(sunX,sunY,sunR-.5,0,tau);c.clip();
  for(let j=-sunR;j<sunR;j+=5)line([[sunX-sunR,sunY+j],[sunX+sunR,sunY+j]],'#e5b97b56',.8);
  c.restore();
  ridge([[0,385],[85,340],[143,371],[241,294],[279,326],[360,263],[425,318],[488,280],[559,341],[624,324],[683,353],[770,276],[826,298],[934,207],[1004,275],[1056,250],[1130,308],[1200,266]],3.4,'#b6af96','#c8bda0','#938f7848');
  ridge([[0,405],[79,391],[170,414],[284,343],[323,356],[365,325],[430,386],[486,372],[553,401],[616,363],[672,379],[745,328],[786,350],[829,318],[915,378],[992,342],[1075,312],[1134,358],[1200,329]],4.4,'#9ca593','#adb39b','#778b7d88');
  ridge([[0,431],[128,375],[193,412],[267,398],[368,457],[456,419],[550,443],[650,417],[736,439],[822,392],[914,406],[1024,352],[1106,378],[1200,339]],3.5,'#82998a','#93a38d','#637f7277');
  const far=contour([[0,467],[118,446],[272,483],[447,465],[606,489],[774,456],[958,467],[1088,419],[1200,428]],2.3,9);
  poly([...far,[w,600],[0,600]],'#758d79');
  for(const [x,y] of far)for(let k=0;k<5;k++)fir(x+k*2,y+1,range(3,8),'#788e79');
  c.fillStyle=gradient(489,[[0,'#c1bfa0'],[.18,'#b8b99b'],[.57,'#8ea594'],[1,'#708f84']],410);c.fillRect(0,490,w,410);
  for(let i=0;i<590;i++){
    const y=range(493,892),x=range(0,w),length=range(2,17)*(1+(y-490)/160),light=Math.abs(x-620)<(y-455)*.7;
    line([[x,y],[x+length*.45,y-.6],[x+length,y]],light?'#e9d3a192':i%4?'#718e804a':'#cbd0af98',range(.65,1.6));
  }
  const shore=contour([[0,495],[94,467],[197,489],[292,480],[419,507],[490,504],[530,518],[624,511],[671,523],[706,526]],2,8);
  poly([...shore,[623,532],[354,525],[188,514],[0,520]],'#8b987e');
  for(let i=0;i<95;i++){const q=shore[Math.floor(rand()*shore.length)];fir(q[0],q[1]+1,range(4,13),'#778b75');}
  for(let i=0;i<11;i++)cottage(310+i*13,492+i*1.1,range(.23,.42));
  // The broken cliff faces change direction with the spur on which the city is built.
  const crest=contour([[343,641],[432,606],[493,565],[569,548],[619,514],[715,495],[806,495],[909,509],[1000,489],[1106,497],[1200,462]],3,17);
  const bed=contour([[342,652],[443,667],[537,655],[606,679],[734,661],[840,692],[948,669],[1046,683],[1200,639]],3,17);
  const cliff=[...crest,...bed.slice().reverse()];poly(cliff,'#898b73');c.save();path(cliff,true);c.clip();
  for(let i=0;i<crest.length-1;i++){
    const [x,y]=crest[i],[nx,ny]=crest[i+1],fall=range(48,156),tilt=range(-27,-5);
    poly([[x,y-1],[nx,ny-1],[nx+tilt,ny+fall*.78],[x+tilt*.8,y+fall]],['#afa483','#96967a','#777e6b','#a29c7d','#858873'][i%5]);
    for(let j=0;j<4;j++){const xx=x+range(0,nx-x);line([[xx,y+4],[xx-4,y+fall*.28],[xx+tilt,y+fall*.82]],'#646f5e70',range(.7,1.8));}
  }
  for(let i=0;i<85;i++){const x=range(360,1210),y=range(525,687);line([[x,y],[x+10,y-1],[x+range(11,35),y+2]],'#cbc09a70',1.1);}
  c.restore();line(bed,'#dad1ac',3);
  const top=contour([[345,641],[445,602],[518,552],[583,529],[668,497],[759,483],[844,488],[936,500],[1043,474],[1158,467],[1200,452]],2,12);
  poly([...top,...crest.slice().reverse()],'#959674');
  for(let i=0;i<76;i++){const q=top[Math.floor(rand()*top.length)];if(q[0]<572||q[0]>942)fir(q[0]+range(-7,7),q[1]+5,range(8,28),'#5c7561','#8c9574');}
  c.save();c.translate(748,503);c.scale(1.18,1.18);c.translate(-748,-503);
  tower(729,478,34,92,27);tower(824,475,31,100,35,true);
  poly([[679,446],[750,441],[774,453],[773,482],[680,486]],'#baac85','#676752');
  poly([[674,446],[689,426],[750,423],[759,443]],'#926a51','#625b48');
  tower(760,476,49,122,52,true);tower(698,478,31,82,37);
  tower(790,483,29,80,0);tower(861,479,25,73,30);
  for(let i=0;i<22;i++){const x=range(615,920);cottage(x,range(477,493)+(x>870?5:0),range(.54,.98));}
  wall(602,511,120,28);wall(722,503,140,32);wall(862,496,68,25);
  for(const [x,y,wide,tall,roof] of [[607,512,22,44,0],[663,508,19,40,14],[719,506,24,49,0],[855,501,25,49,20],[924,499,22,41,0]])tower(x,y,wide,tall,roof);
  tower(774,506,36,55,0);arch(772,506,14,25,'#4b564c');arch(770,506,9,21,'#393f38');
  for(let x=768;x<=773;x+=2.4)line([[x,488],[x,505]],'#897653',.65);
  banner(717,457,21);c.restore();
  for(let i=0;i<19;i++){const x=range(487,627);cottage(x,575-(x-487)*.36+range(-4,8),range(.52,1));}
  const road=[[747,514],[721,522],[686,524],[677,529],[693,532],[669,540],[616,544],[591,553],[593,562],[555,574],[506,590],[480,605],[445,612]];
  line(road,'#7f8068',5.8);line(road,'#d1b887',3.5);
  c.save();c.translate(283,639);c.rotate(-.082);
  c.beginPath();c.moveTo(0,0);c.lineTo(186,0);c.lineTo(186,31);c.lineTo(0,31);c.closePath();
  for(let k=0;k<6;k++){const x=3+k*30;c.moveTo(x,32);c.lineTo(x,23);c.quadraticCurveTo(x+12,0,x+24,23);c.lineTo(x+24,32);c.closePath();}
  c.fillStyle='#818775';c.fill('evenodd');line([[0,0],[186,0]],'#464f46',2.4);line([[0,-2],[186,-2]],'#c3b28a',2);
  c.restore();
  for(const [x,y,s] of [[435,706,1],[627,613,.51],[197,579,.38]]){
    poly([[x-12*s,y],[x+15*s,y],[x+9*s,y+4*s],[x-6*s,y+4*s]],'#645d49');
    line([[x,y-22*s],[x,y+1]],'#67624e',s);
    poly([[x-1,y-22*s],[x-10*s,y-2*s],[x-1,y-3*s]],'#dbc69d');
    poly([[x+2*s,y-19*s],[x+10*s,y-3*s],[x+2*s,y-4*s]],'#a98865');
  }
  const near=contour([[0,724],[77,692],[132,708],[191,683],[246,672],[309,681],[354,703],[404,710],[438,730]],3,8);
  poly([...near,[369,742],[294,729],[250,722],[172,746],[70,758],[0,764]],'#667d69');
  for(const [x,y] of near)fir(x,y+1,range(10,29),'#5a7462','#829077');
  const fore=contour([[0,765],[106,758],[223,791],[331,814],[396,839],[511,844],[587,860],[702,819],[809,802],[893,761],[982,724],[1064,695],[1200,669]],3.6,12);
  poly([...fore,[w,h],[0,h]],'#394f46');
  for(const [x,y] of fore)for(let j=0;j<2;j++)fir(x+range(-5,8),y+9,range(16,43),'#3b5549','#617864');
  for(let i=0;i<155;i++){const x=range(0,w),y=range(785,921);if((x>365&&x<750&&y<862)||y<810&&x<320)continue;line([[x,y],[x+6,y-2],[x+range(9,23),y-3]],'#76836a56',1.2);}
  for(const [x,y,size] of [[27,802,91],[81,799,62],[1115,760,94],[1150,748,121],[1191,758,108]])fir(x,y,size,'#324c42','#62745e');
  for(const [x,y,size] of [[513,236,11],[539,232,7],[564,248,6],[930,309,9],[945,301,6],[956,311,5],[367,325,5]]){
    c.beginPath();c.moveTo(x-size,y-2);c.quadraticCurveTo(x-size*.4,y-3,x,y+3);c.quadraticCurveTo(x+size*.35,y-2,x+size,y-2);
    c.strokeStyle='#5c6c5e';c.lineWidth=size*.16;c.stroke();
  }
  const grain=document.createElement('canvas');grain.width=grain.height=144;
  const g=grain.getContext('2d'),pixels=g.createImageData(144,144);
  for(let k=0;k<pixels.data.length;k+=4){const light=rand()>.49;pixels.data[k]=light?255:36;pixels.data[k+1]=light?241:43;pixels.data[k+2]=light?205:37;pixels.data[k+3]=range(3,19);}
  g.putImageData(pixels,0,0);c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(0,0,w,h);
}
