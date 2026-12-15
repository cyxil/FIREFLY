'use strict';
// One minute of combat per region. Platforms: left, top, width, horizontal and vertical excursion.
// Central ledge: minimum y of 308 keeps the dodge cue below the HUD.
const regions=[
 {name:'星球废墟',edge:'#7dedde',spark:'#ffbe72',grid:'#72ddd9',layout:[[126,460,273],[516,340,248],[881,460,273]]},
 {name:'黄昏战场',edge:'#ffcf85',spark:'#ff9a55',grid:'#ffbc72',layout:[[84,474,310,20,0],[495,368,265,34,0],[935,290,230,0,15]]},
 {name:'繁育侵蚀区',edge:'#ff94b4',spark:'#ff7499',grid:'#db779f',layout:[[114,312,225,0,17],[461,450,355,0,15],[946,312,225,0,17]]},
 {name:'深空残骸',edge:'#a4c8ff',spark:'#a9a4ff',grid:'#91a3ff',layout:[[86,370,240,35,34],[510,320,260,44,12],[905,443,270,30,27]]},
 {name:'燃烧的星海',edge:'#ffe19f',spark:'#ffdc76',grid:'#4cffe0',layout:[[136,456,243,48,26],[500,334,280,0,26],[901,456,243,48,26]]}
];
const regionSeconds=60,regionFade=3;
const regionAt=t=>min(regions.length-1,floor(t/regionSeconds));
const ledges=regions[0].layout.map(p=>p.slice());
const previousTops=ledges.map(p=>p[1]);
const region={index:0,from:0,blend:1};
function syncRegion(time,carry=true){
 const index=regionAt(time),elapsed=time-index*regionSeconds;
 const blend=index?smoothStep(0,regionFade,elapsed):1;
 const from=blend<1?index-1:index;
 region.index=index;region.from=from;region.blend=blend;
 for(let i=0;i<ledges.length;i++){
  const ledge=ledges[i],[left,top,width]=ledge;
  previousTops[i]=top;
  const a=regions[from].layout[i],b=regions[index].layout[i];
  // The outgoing platform keeps its phase throughout the crossfade.
  const wave=(id,axis)=>sin(time*(axis===0 ? .51 : .76)+i*1.87+id*.8);
  for(let axis=0;axis<2;axis++){
   const start=a[axis]+(a[axis+3]||0)*wave(from,axis);
   const end=b[axis]+(b[axis+3]||0)*wave(index,axis);
   ledge[axis]=mix(start,end,blend);
  }
  ledge[2]=mix(a[2],b[2],blend);
  if(!carry){previousTops[i]=ledge[1];continue}
  if(mode!=='ground'||(left===ledge[0]&&top===ledge[1]&&width===ledge[2]))continue;
  // Anchor feet and supplies to a fraction of the platform as it changes width.
  if(P.grounded&&P.y===top&&P.x>=left-7&&P.x<=left+width+7){
   const weight=clamp((P.x-left)/width,0,1);
   P.x+=ledge[0]-left+weight*(ledge[2]-width);P.y=ledge[1];
  }
  supplies.carry(ledge,left,width);
 }
}

// Separate baked sky and middle-distance silhouettes keep the parallax inexpensive.
// Only the scenery uses this seed; visiting a region never changes combat RNG.
function bakeRegion(index){
 let state=4177+index*139;
 const rnd=()=>{state=state*16807%2147483647;return state/2147483647};
 const sky=canvas(512,240),front=canvas(512,240);
 function night(...colors){
  rect(sky,grad(sky,0,208,...colors),0,0,512,240);
  for(let i=0;i<340;i++)rect(sky,'#d9faff'+(40+floor(rnd()*120)).toString(16),floor(rnd()*512),floor(rnd()*162),1,1);
  for(let i=0;i<21;i++)star(sky,rnd()*512,rnd()*128,rnd()*1.5+.6,'#ddf7ffd9');
 }
 function disc(c,x,y,r,...colors){
  c.fillStyle=grad(c,y-r,2*r,...colors);c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
 }
 function ridges(c,base,depth,col){
  c.beginPath();c.moveTo(0,240);
  for(let x=0;x<=524;x+=12)c.lineTo(x,base-(.55+.25*sin(x*.047)+.16*sin(x*.1)+rnd()*.32)*depth);
  c.lineTo(524,240);c.closePath();c.fillStyle=col;c.fill();
 }
 function shard(c,x,y,h,w,lean,base,lit,vein){
  c.save();c.translate(x,y);c.rotate(lean);
  poly(c,base,-w*.7,0,-w,-.58*h,0,-h,w,-.68*h,w*.65,0);
  poly(c,lit,0,-h,w,-.68*h,w*.65,0,w*.1,-.54*h);
  line(c,vein,.8,-w*.7,-.5*h,0,-h,w*.65,-.65*h);
  line(c,vein,.5,w*.25,-.26*h,0,-.55*h,-w*.7,-.72*h);c.restore();
 }
 if(index===1){
  night('#180f32','#633052','#da5c55','#ffb568','#48223f');
  const x=182,y=102;
  flare(sky,x,y,129,'#ff9d45',.88);
  disc(sky,x,y,54,'#fff7c5','#ffdc88','#ff7b54');
  sky.save();sky.clip();
  for(let i=0;i<8;i++)rect(sky,'#ce5359aa',x-55,96+i*7,110,1+i*.49);
  sky.restore();
  for(let i=0;i<52;i++){
   const a=rnd()*512,b=36+rnd()*101,w=12+rnd()*87;
   poly(sky,i%2?'#49204555':'#ffbc8f54',a,b,a+w*.3,b-3,a+w,b-5,a+w*.4,b);
  }
  // Receding mesa silhouettes and the remains of a viaduct.
  ridges(sky,174,45,'#9e4956');ridges(sky,184,42,'#71354e');
  for(let x=0;x<520;x+=17){const h=round(8+rnd()*28);rect(sky,'#532743',x,187-h,14,h);rect(sky,'#ffb38088',x,187-h,2,h)}
  for(const [x,y,w] of [[12,101,126],[335,121,46],[394,89,118]]){
   rect(front,'#291b36',x,y,w,8);rect(front,'#ec8659',x,y,w,1);
   for(let a=x;a<x+w-15;a+=38){
    poly(front,'#27192e',a,y+7,a+24,y+7,a+14,y+24,a+11,217,a+3,217,a+7,y+23);
    line(front,'#8b414c',1,a,y+8,a+8,y+22,a+5,217);
    for(let j=0;j<5;j++)rect(front,'#ffc373',a+j*5,y+3,2,1);
   }
  }
  for(const [x,y,h,a] of [[71,121,72,-.21],[112,105,30,.08],[438,96,59,.21],[407,93,22,.1]]){
   front.save();front.translate(x,y);front.rotate(a);
   rect(front,'#27172f',-4,-h,8,h);rect(front,'#ec8b5a',-4,-h,1,h);
   line(front,'#28172d',1,0,-h,0,-h-14);star(front,0,-h-13,2,'#ffdc8c');
   for(let j=0;j<3;j++)rect(front,'#48203b',-8,-h+6+j*5,16,3);front.restore();
  }
  for(let i=0;i<39;i++){
   const x=rnd()*512,y=130+rnd()*54;
   rect(front,'#421f37',x,y,3+rnd()*11,63);line(front,'#4e263b',1,x,y-9,x,y+2);
   for(let j=0;j<4;j++)rect(front,'#f48a66',x+1,y+j*5,2,1);
  }
  ridges(front,206,42,'#321b38');ridges(front,216,32,'#191327');
 }else if(index===2){
  night('#100d25','#461639','#9c294a','#d55452','#270e2b');
  flare(sky,321,76,108,'#ff593a',.83);
  disc(sky,321,76,48,'#201229','#2a1129','#7d1d42');ring(sky,321,76,48,'#ff9b66',1.6);
  for(let i=0;i<78;i++){
   const a=rnd()*TAU,r=50+rnd()*24;
   line(sky,'#ffab7777',.6,321+cos(a)*r,76+sin(a)*r,321+cos(a)*(r+2+rnd()*6),76+sin(a)*(r+2+rnd()*6));
  }
  // A honeycomb spreads from the dark limb of the eclipsed star.
  for(let j=0;j<10;j++)for(let i=0;i<23;i++){
   const x=i*22.5,y=j*26+(i%2)*13;
   if(rnd()<.28||hypot(x-321,y-76)<60)continue;
   sky.beginPath();for(let k=0;k<6;k++)sky.lineTo(x+15*cos(k*TAU/6),y+15*sin(k*TAU/6));
   sky.closePath();sky.strokeStyle='#ff82753b';sky.lineWidth=.65;sky.stroke();
   if(rnd()>.84){sky.fillStyle='#500e2f4d';sky.fill()}
  }
  ridges(sky,192,61,'#631a3c');
  for(let i=0;i<50;i++){
   const x=rnd()*510,h=35+rnd()*48;
   shard(front,x,212,h,6+rnd()*11,(rnd()-.5)*.6,'#36122d','#601635','#d14762');
  }
  for(const side of [-1,1]){
   front.save();front.translate(side===1?0:512,0);front.scale(side,1);
   for(let i=0;i<5;i++){
    const x=36+i*20,y=25+i*26;
    front.beginPath();front.moveTo(x-29,213);front.quadraticCurveTo(x+46,y+61,x+95,y);
    front.quadraticCurveTo(x+35,y+28,x-13,138);front.lineTo(x-60,215);front.fillStyle='#240e29';front.fill();
    front.beginPath();front.moveTo(x-22,191);front.quadraticCurveTo(x+21,y+40,x+95,y);front.strokeStyle='#da3a61';front.lineWidth=1.6;front.stroke();
   }
   front.restore();
  }
  for(const [x,y] of [[96,95],[140,143],[78,158],[420,100],[382,151],[442,142]]){
   flare(front,x,y,17,'#e91d64',.55);disc(front,x,y,4,'#ffb66c','#fa3568','#8e1449');
   for(let i=0;i<5;i++)rect(front,'#e84464',x+rnd()*20-10,y+rnd()*24-12,1,2);
  }
  ridges(front,211,38,'#190f28');
 }else if(index===3){
  night('#05081d','#121d4e','#2e4383','#7686ae','#181b44');
  for(let i=0;i<75;i++){
   const x=rnd()*512;flare(sky,x,162-x*.28+rnd()*30,15+rnd()*52,i%2?'#436bff':'#ab7aff',.13);
  }
  flare(sky,152,84,89,'#83b7ff',.88);disc(sky,152,84,44,'#d8f9ff','#6986cf','#383f8e');
  disc(sky,161,80,40,'#131734','#22285b','#373686');ring(sky,152,84,44,'#c6edffb3',.7);
  disc(sky,212,55,9,'#d2e5ff','#5966b8');
  // A shattered orbital station, with missing segments and radial struts.
  sky.save();sky.translate(340,90);sky.rotate(-.53);sky.scale(1,.48);
  for(let i=0;i<42;i++){
   if(i%9<2||i===21)continue;
   const a=i*TAU/42;
   for(const [r,w,col] of [[143,12,'#141833'],[150,2,'#7086bd'],[135,2,'#28204b'],[139,1,'#87cafe']]){
    sky.beginPath();sky.arc(0,0,r,a,a+.136);sky.lineWidth=w;sky.strokeStyle=col;sky.stroke();
   }
   if(i%4===0)line(sky,'#171c3b',6,cos(a)*121,sin(a)*121,cos(a)*158,sin(a)*158);
  }
  sky.restore();
  for(let i=0;i<66;i++){
   const x=rnd()*512,y=135+rnd()*92,w=4+rnd()*31;
   front.save();front.translate(x,y);front.rotate(rnd()*TAU);
   poly(front,'#111531',-w,0,-w*.6,-w*.34,w*.4,-w*.42,w,0,.5*w,.39*w,-.45*w,.24*w);
   poly(front,'#363e6a',-w,0,-w*.6,-w*.34,w*.4,-w*.42,-w*.08,-w*.15);
   line(front,'#779aea',.7,-w,0,-w*.6,-w*.34,w*.4,-w*.42);front.restore();
  }
 }else{
  night('#04142b','#094757','#218985','#e3c27a','#092643');
  // Streamers of polar light and a luminous horizon.
  for(let i=0;i<3;i++)for(let x=0;x<512;x++){
   const y=50+19*i+18*sin(x*.023+i*.55)+8*cos(x*.051)-x*.034;
   const h=23+15*sin(x*.041)+rnd()*15;
   rect(sky,grad(sky,y-h,h,'#67ffe000','#67ffe023',i===2?'#f8dc7f65':'#71ffeb80'),x,y-h,1,h);
  }
  const x=266,y=108;
  flare(sky,x,y,110,'#fff2a1',.82);disc(sky,x,y,46,'#ffffda','#ffdf86','#f5a267');
  for(let i=0;i<6;i++)ring(sky,x,y,51+i*5,'#fffcb64d',.5);
  flare(sky,x,156,89,'#fff1c3',.77);
  rect(sky,grad(sky,153,65,'#fff1b5','#458588','#13405b','#07152d'),0,153,512,88);
  for(let i=0;i<420;i++){
   const a=rnd()*512,b=154+rnd()*52;
   rect(sky,abs(a-x)<12+(b-154)*.9?'#fff8afbd':'#c1fff84a',a,b,rnd()*17,1);
  }
  for(let i=0;i<22;i++){
   const a=rnd()*512;
   if(abs(a-256)>86)shard(front,a,203,30+rnd()*94,4+rnd()*13,(a-256)*.0013,'#0c2c42','#185163','#86e6ce');
  }
  ridges(front,225,35,'#092335');
 }
 return {sky:sky.canvas,front:front.canvas};
}
const landscapes=[{sky:skyLayer,front:cityLayer}];
function drawLandscape(t,px,air=false,py=0,zoom=1){
 const dx=air?px:(px-640)/640;
 const draw=(i,alpha)=>{
  if(air&&i===0){orbitalSky(px,py,zoom);return}
  const layers=landscapes[i]??(landscapes[i]=bakeRegion(i));
  g.save();g.globalAlpha*=alpha;
  if(air){
   g.translate(640,260);g.scale(zoom,zoom);g.translate(-640,-260);
   g.drawImage(layers.sky,-192-dx*37,-38-py*20,1664,780);
  }else{
   g.drawImage(layers.sky,-128-round(dx*22),0,1536,720);
  }
  g.restore();
 };
 if(region.blend<1)draw(region.from,1);
 draw(region.index,region.blend);
 for(const i of region.from===region.index?[region.index]:[region.from,region.index]){
  const alpha=i===region.index?region.blend:1-region.blend;
  if(alpha<=0||(air&&i===0))continue;
  const {front}=landscapes[i],{edge,spark}=regions[i];
  g.save();g.globalAlpha*=alpha;
  if(!air)g.drawImage(front,-128-round(dx*92),0,1536,720);
  else{
   g.drawImage(front,-176-dx*65,78-py*31,1632,765);
   rect(g,grad(g,0,720,'#01082145','#040f2955','#08132bc9'),0,0,1280,720);
  }
  // A thin band of glints drifts over the sea without obscuring the platforms.
  if(i===4&&!air){
   for(const [u,v,z] of dust){
    const x=670+sin(t*.84+u*20)*(60+145*v),y=469+v*116;
    rect(g,'#fff1aca0',x,y,2+z*(8+7*cos(t*2+u*43)),1+z);
   }
  }
  // Small drifting debris, showers of embers, or falling stars.
  for(const [u,v,z,k] of dust){
   const x=(u*1440+t*(10+20*z))%1440-80;
   const y=578-(v*548+t*(18+z*34))%548;
   if(i===3&&k>.78){
    const r=z*10+2;g.save();g.translate(x,y);g.rotate(t*.19+v*TAU);
    poly(g,'#0c1129',-r,0,-r*.4,-r*.5,r*.65,-r*.4,r,0,0,r*.6);line(g,'#788acc',1,-r,0,-r*.4,-r*.5,r*.65,-r*.4);g.restore();
   }else if(i===4&&k>.93){
    const sx=1460-(v*1720+t*(270+170*z))%1720,sy=sin(v*51)*85+340-sx*.24;
    line(g,'#ffefa275',2,sx,sy,sx+84,sy-20);star(g,sx,sy,4,'#fffac4');
   }else{
    const col=k>.5?spark:edge;
    if(i===2&&k>.72)flare(g,x,y,6+z*9,col,.38+.22*sin(3*t+v*40));
    rect(g,col+'a8',x,y,1+z*2,i===1?4+z*6:2+z*3);
   }
  }
  g.restore();
 }
}
