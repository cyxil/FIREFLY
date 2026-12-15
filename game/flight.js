'use strict';
// Faceted armor: vertices in local 3D coordinates. +Z faces the chase camera.
// Convex sections join at articulating shoulders, hips and ankles.
const Mecha=(()=>{
 const mesh=[], alloys=[['#effaff','#c1d5e1','#8a9eb5','#516784','#344464'],['#58617a','#323b55','#1c263e','#10172b','#080f20'],['#ffefaf','#eabc63','#ac793e','#644333','#493322'],['#f3ffff','#94fff1','#4de1d1','#1b97ad','#14547b']];
 let part='body',side=1;
 function face(points,metal,tone=0){mesh.push({p:points.map(([x,y,z])=>[x*side,y,z]),metal,tone,part,side})}
 // Loft a hard-surface shell between elliptical cross sections.
 function shell(metal,...profiles){
  const loops=profiles.map(([x,y,z,w,d,slope=0])=>Array.from({length:8},(_,i)=>[x+w*sin(i*TAU/8),y+slope*cos(i*TAU/8),z+d*cos(i*TAU/8)]));
  face(loops[0],metal,0);face(loops.at(-1),metal,3);
  for(let j=1;j<loops.length;j++)for(let i=0;i<8;i++){
   const k=(i+1)%8,a=loops[j-1],b=loops[j];face([a[i],b[i],b[k],a[k]],metal,[1,2,3,2,1,2,3,2][i]);
  }
 }
 function plate(m,z,lift,xy,sign=1){
  const a=[];let x=0,y=0;
  for(let i=0;i<xy.length;i+=2){x+=xy[i];y+=xy[i+1];a.push([xy[i],xy[i+1],sign*z])}
  const core=[x/a.length,y/a.length,sign*(z+lift)];
  for(let i=0;i<a.length;i++){
   const b=a[(i+1)%a.length];face([a[i],b,core],m,[0,1,3,2,1,3][i%6]);
   if(lift>2)face([a[i],b,[b[0],b[1],b[2]-sign*5],[a[i][0],a[i][1],a[i][2]-sign*5]],m,3);
  }
 }
 shell(1,[0,-90,0,11,10],[0,-68,0,15,12],[0,-47,0,28,14],[0,1,0,14,11],[0,10,0,22,15]);
 shell(0,[0,-71,0,24,11],[0,-61,0,35,17],[0,-47,0,28,19],[0,-33,0,20,13]);
 for(let i=0;i<4;i++)shell(1,[0,-40+i*10,0,22-i,15],[0,-35+i*10,0,23-i,16],[0,-29+i*10,0,19-i,12]);
 shell(0,[0,-4,0,18,14],[0,4,0,23,16],[0,14,0,18,12]);
 // Helmet, dark faceplate and central crest.
 shell(1,[0,-104,0,7,6],[0,-95,0,14,14],[0,-79,0,11,11],[0,-74,0,7,8]);
 shell(0,[0,-108,1,6,5],[0,-100,1,14,12],[0,-92,2,15,13],[0,-83,4,11,10]);
 plate(1,15,3,[-13,-96,0,-92,13,-96,10,-81,0,-75,-10,-81],-1);
 plate(2,19,4,[0,-118,4,-97,0,-87,-4,-97],-1);
 plate(0,14,3,[0,-107,11,-96,6,-85,0,-81,-6,-85,-11,-96]);
 plate(1,18,3,[0,-103,4,-92,0,-84,-4,-92]);
 for(const s of [-1,1]){
  side=s;part='body';
  plate(2,10,5,[9,-92,13,-105,25,-116,16,-91,11,-83]);
  plate(2,16,4,[6,-92,9,-107,13,-103,17,-121,17,-99,9,-84],-1);
  plate(3,19,1,[1,-88,13,-94,9,-87,3,-85],-1);
  plate(0,15,4,[5,-82,13,-91,11,-79,3,-74],-1);
  plate(0,15,5,[0,-59,33,-73,34,-51,9,-31,3,-43],-1);
  plate(2,20,2,[2,-56,29,-70,24,-63,6,-52],-1);
  for(let i=0;i<3;i++)plate(3,16,1,[5,-35+i*10,19,-41+i*10,17,-37+i*10,6,-33+i*10]);
  plate(0,14,6,[0,-54,25,-68,32,-55,11,-31,0,-24]);
  plate(1,19,5,[5,-64,21,-80,37,-60,23,-42,13,-40]);
  // Layered breastplate, vents, abdominal lames and the waist lock.
  plate(1,20,2,[3,-46,18,-52,12,-39,5,-36],-1);
  plate(0,22,3,[7,-47,26,-56,18,-43,10,-39],-1);
  for(let i=0;i<3;i++){
    const y=-34+i*10;
    plate(1,17,3,[0,y+2,18-i,y-5,16-i,y+4,0,y+10],-1);
    plate(3,20,1,[5,y+4,17-i,y-2,15-i,y+1,6,y+6],-1);
  }
  for(const d of [-1,1]){
    plate(1,17,2,[0,-3,17,-6,11,8,0,13],d);
    plate(0,20,2,[0,1,16,-6,10,2,0,9],d);
    plate(2,23,1,[0,4,6,1,1,8],d);
  }
  plate(0,23,4,[4,-64,19,-73,17,-54,9,-43],1);
  plate(0,24,3,[13,-44,30,-58,27,-43,11,-34]);
  plate(2,27,1,[14,-44,27,-54,24,-48]);
  plate(1,26,2,[12,-54,19,-70,22,-66,17,-55]);
  // Wing pylons and shoulder crystals
  plate(1,6,8,[17,-62,33,-102,49,-111,57,-102,45,-61]);
  plate(0,12,7,[24,-75,36,-102,53,-108,46,-83]);
  plate(3,20,4,[33,-88,45,-111,72,-129,55,-104,51,-87]);
  plate(3,15,4,[47,-86,70,-106,59,-78,45,-69]);
  plate(2,21,2,[25,-65,37,-92,45,-99,35,-72]);
  part='arm';
  shell(1,[36,-61,0,10,9],[42,-44,0,12,10],[50,-24,1,7,8],[54,-12,3,9,8]);
  shell(0,[32,-68,0,10,8],[44,-61,0,18,17],[46,-48,0,14,12]);
  for(const dir of [1,-1]){
   plate(0,13,9,[27,-62,41,-75,69,-92,62,-65,47,-47,32,-53],dir);
   plate(1,21,3,[40,-60,60,-76,53,-60,42,-54],dir);
   plate(2,23,1,[47,-64,60,-76,51,-63],dir);
   plate(0,10,4,[35,-44,44,-52,52,-37,47,-29,42,-32],dir);
  }
  plate(3,4,4,[53,-60,72,-57,87,-44,64,-49,69,-42,48,-49]);
  shell(0,[50,-26,2,7,8],[57,-15,4,11,11],[61,3,6,6,7]);
  plate(0,14,4,[47,-17,60,-31,65,-13,63,3,56,0]);
  plate(2,19,2,[56,-22,60,-28,62,-17,57,-7]);
  shell(1,[61,0,6,6,6],[63,7,7,7,6],[64,13,8,5,5]);
  for(let k=0;k<4;k++)plate(k===3?0:1,13,1,[57+3*k,7,59+3*k,7,60+3*k,15,58+3*k,17]);
  plate(0,13,3,[46,-20,57,-27,65,-8,60,0,56,-10],-1);
  plate(2,16,2,[49,-22,57,-27,54,-15],-1);
  plate(0,11,3,[55,0,65,-3,69,8,58,10],-1);
  part='leg';
  shell(1,[12,8,0,12,11],[18,28,0,14,14],[22,60,0,8,9]);
  shell(0,[19,19,1,11,12],[21,34,1,14,14],[22,54,1,9,12]);
  for(const dir of [1,-1]){
   plate(0,13,5,[7,12,20,9,32,21,28,49,16,38],dir);
   plate(1,18,2,[11,16,21,16,28,35,17,30],dir);
   plate(0,17,6,[12,3,25,-7,36,6,45,35,29,24,23,13],dir);
   plate(2,24,1,[24,1,29,2,36,19,29,13],dir);
  }
  shell(1,[22,50,0,8,10],[23,60,0,10,10],[24,68,1,8,9]);
  shell(0,[23,64,0,10,9],[26,77,3,12,13],[33,104,6,6,7]);
  for(const dir of [1,-1]){
    plate(1,12,3,[14,53,22,49,31,58,27,71,16,64],dir);
    plate(0,17,3,[17,65,25,56,35,74,36,93,33,103,25,84],dir);
    plate(1,20,1,[19,65,26,61,32,72,27,76],dir);
    plate(3,22,1,[27,75,34,72,31,79],dir);
  }
  shell(1,[32,101,6,5,6],[34,112,1,8,11],[35,115,-5,9,18]);
  plate(0,21,4,[26,106,35,98,42,111,39,116,24,115],-1);
  plate(1,24,2,[23,114,33,110,41,113,39,117,24,117],-1);
  plate(2,14,2,[30,99,37,98,38,114,31,111]);plate(0,13,3,[27,106,34,101,43,108,43,114,29,111]);
 }
 part='body';side=1;
 plate(1,23,5,[0,-74,15,-60,11,-33,0,-21,-11,-33,-15,-60]);
 plate(3,29,3,[0,-64,8,-49,0,-30,-8,-49]);plate(0,33,1,[0,-58,4,-49,0,-39,-4,-49]);
 plate(3,23,4,[0,-53,6,-41,0,-32,-6,-41],-1);
 function wings(t,angle,yaw,release){
   for(const s of [-1,1]){
     g.save();g.scale(s,1);g.translate(30,-56);g.rotate(.05*sin(4*t+s)-angle*.08*s);g.scale(.15+.85*abs(cos(yaw)),1);
     const goldTips=[[131,121],[119,157],[95,143],[92,186],[68,167],[53,208],[37,168],[19,219],[9,151]];
     // Fan the vanes away from the pilot as their light fades.
     g.rotate(-release*1.18);g.globalAlpha=.89*(1-release);
     for(let i=0;i<goldTips.length;i++){
       const [span,len]=goldTips[i], w=span+sin(t*3+i*.34+s)*9,h=len+sin(t*3.1+i*.7)*6;
       const edge=w*.83+24,mid=h*.53,tip=w*.99,wide=17+(i%2)*6;
       const color=grad(g,0,h,'#c2ffff','#26e3deed','#7edef1bf','#fff29e80');
       poly(g,color,0,0,edge,mid,w+8,h*.8,tip,h,w-wide,h*.72,w*.39-8,h*.42);
       poly(g,'#faffff35',0,0,edge,mid,w+8,h*.8,tip,h,edge-8,mid+6);
       line(g,'#b3fff0ab',1.45,1,2,edge,mid,w+8,h*.8,tip,h);
       line(g,'#fff9be92',1,w-wide,h*.72,tip,h,w+6,h*.87);
       if(i%2===0)poly(g,'#a6fff9bc',0,0,edge*.64,mid*.51,edge*.78,mid*.86,edge*.36,mid*.55);
     }
     g.globalAlpha=1-release;
     flare(g,9,8,56,'#42ffeb',.85);g.restore();
   }
 }
 function draw(x,y,scale,bank,pitch,yaw,t,release=0){
   g.save();g.translate(x,y);g.scale(scale,scale);g.rotate(bank);wings(t,bank,yaw,release);
   const cy=cos(yaw),sy=sin(yaw),cx=cos(pitch),sx=sin(pitch);
   const faces=mesh.map(f=>{
     const shift=f.part==='leg'?f.side*(9+sin(t*3)*6):f.part==='arm'?7*sin(t*3+f.side):0;
     let depth=0;
     const points=f.p.flatMap(([a,b,c])=>{
       const z=c+shift,v=cy*z-sy*a,u=cy*a+sy*z,d=v*cx+b*sx,k=540/(540-d);depth+=d;return [k*u,k*(b*cx-v*sx)];
     });
     return {depth:depth/f.p.length,points,f};
   });
   faces.sort((a,b)=>a.depth-b.depth);
   for(const {points:p,f} of faces){
    // Release the outer plates first. Stagger by face, not by frame.
    if(release>0){
     const fade=clamp(2.1*release-.85+abs(p[0])*.008+abs(p[1])*.002+f.tone*.09,0,1);
     if(fade>=1)continue;
     if(fade>0){
      const dx=(p[0]+(p[0]<0?-18:18))*fade*2,dy=(p[1]*.4-64)*fade;
      for(let i=0;i<p.length;i+=2){p[i]+=dx;p[i+1]+=dy}
      g.globalAlpha=1-fade;poly(g,f.metal===2?gold:mint,...p);g.globalAlpha=1;continue;
     }
    }
    const col=alloys[f.metal][clamp(f.tone+(f.side<0&&f.tone===2?1:0),0,4)];
    poly(g,col,...p);g.strokeStyle=col;g.lineWidth=.68;g.stroke();
   }
   if(cy>.45){g.globalCompositeOperation='lighter';flare(g,0,-48,20,'#1ebaff',.7);
     for(const s of [-1,1]){const a=s*29;poly(g,'#54ffed80',a-8,-46,a+8,-46,a+s*22,72+sin(t*22)*13);poly(g,'#ceffff',a-3,-45,a+3,-45,a+s*12,14+sin(t*25)*6);flare(g,a,-41,24,'#45ffed')}
   }
   g.restore();
 }
 return {draw};
})();

// The pilot flies toward +Z; rocks, enemies and particles advance toward the camera.
const flightDust=Array.from({length:210},()=>[noise()*130-65,noise()*68-34,noise()*95,noise()]);
function project(x,y,z){let k=680/max(.4,z);return [640+x*k,278+y*k,k]}
function orbitalSky(px,py,planetScale){
 rect(g,grad(g,0,720,'#040a20','#18376a','#277494','#776295','#181733','#050f27'),0,0,1280,720);
 g.save();g.translate(-px*37,-py*20);
 for(const [x,y,l] of dust)star(g,x*1380,y*318,l*2,'#b7f4ff');
 const x=915,y=62;
 flare(g,x,y,407,'#6adce6',.35);g.save();g.translate(x,y);g.scale(planetScale,planetScale);g.rotate(-.35);
 g.beginPath();g.arc(0,0,191,0,TAU);g.fillStyle=grad(g,-191,382,'#0c1534','#122449','#31558b','#8bfbf9');g.fill();ring(g,0,0,192,'#a3fffa99',2);
 for(let n=0;n<8;n++){g.beginPath();g.ellipse(0,0,400+n*8,37+n*2,0,0,Math.PI);g.lineWidth=n===2?6:1;g.strokeStyle='#f7e0cc77';g.stroke()}
 g.restore();g.restore();
 flare(g,640,278,360,'#ffa8af',.43);flare(g,640,278,114,'#ffedcd',.62);
}
function airScene(t,px,py,planetScale=1){
 g.imageSmoothingEnabled=true;
 drawLandscape(t,px,true,py,planetScale);
 for(const [u,v,d,k] of flightDust){
   const z=95-(d+t*(k>.84?13:23))%95,[x,y,f]=project(u-px*1.5,v-py,z);
   if(x< -145||x>1420||y< -120||y>840)continue;
   if(k>.84&&abs(u)>15){
     g.save();g.translate(x,y);g.rotate(t*.12+u);g.scale(f,f);
     poly(g,'#141d39',-3,1,-1,-3,2,-2,3,.5,1,2,-2,2);poly(g,'#464361',-3,1,-1,-3,2,-2,.4,-1);poly(g,'#262947',.4,-1,2,-2,3,.5,1,2);line(g,'#9f7c95',.08,-3,1,-1,-3,2,-2);g.restore();
   }else line(g,'#d1f9ff77',min(2,f*.07),x,y,x+(x-640)*.003*f,y+(y-278)*.003*f);
 }
 // Traveling luminous perspective grid below the clouds.
 const haze=grad(g,330,390,'#5672a400','#1019349c','#011424');rect(g,haze,0,330,1280,390);
 function grid(index,opacity){
  const color=regions[index].grid+'42';
  g.save();g.globalAlpha*=opacity;
  for(let i=-15;i<=15;i++){
   line(g,color,1,640+i*22,346,640+i*180-px*120,770);
   const y=335+490/((i+15-t*5%1)+1.25);line(g,color,1,0,y,1280,y);
  }
  g.restore();
 }
 if(region.blend<1)grid(region.from,1-region.blend);
 grid(region.index,region.blend);
}
