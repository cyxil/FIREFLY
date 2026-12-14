'use strict';
const $=s=>document.querySelector(s), stage=$('#stage'), g=stage.getContext('2d',{alpha:false});
const TAU=2*Math.PI, {sin,cos,atan2,hypot,abs,min,max,floor,round,random}=Math;
const clamp=(n,a,b)=>max(a,min(b,n)), rand=(a,b)=>a+random()*(b-a), mix=(a,b,t)=>a+(b-a)*t;
const mint='#72ffea', gold='#ffe39e', red='#ff5571';
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
function poly(c,color,...p){c.fillStyle=color;c.beginPath();c.moveTo(p[0],p[1]);for(let n=2;n<p.length;n+=2)c.lineTo(p[n],p[n+1]);c.closePath();c.fill()}
function line(c,color,w,...p){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(p[0],p[1]);for(let n=2;n<p.length;n+=2)c.lineTo(p[n],p[n+1]);c.stroke()}
function ring(c,x,y,r,color,w=2){c.beginPath();c.arc(x,y,r,0,TAU);c.strokeStyle=color;c.lineWidth=w;c.stroke()}
function rect(c,col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
function text(str,x,y,size,color='#fff',align='center'){
 g.font=`bold ${size}px Bahnschrift,"Microsoft YaHei",sans-serif`;g.textAlign=align;g.fillStyle=color;g.fillText(str,x,y);
}
function flare(c,x,y,r,col,alpha=1){
 c.save();c.globalAlpha*=alpha;const a=c.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,col);a.addColorStop(1,col+'00');rect(c,a,x-r,y-r,r*2,r*2);c.restore();
}
function grad(c,y,h,...colors){const a=c.createLinearGradient(0,y,0,y+h);colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));return a}
function star(c,x,y,r,col){poly(c,col,x-r,y,x-1,y-1,x,y-r*1.55,x+1,y-1,x+r,y,x+1,y+1,x,y+r*1.55,x-1,y+1)}
let seed=27;function noise(){seed=(seed*16807)%2147483647;return seed/2147483647}
const dust=Array.from({length:110},()=>[noise(),noise(),noise(),noise()]);
const motes=$('#motes'),mc=motes.getContext('2d');
function cover(t){
 const w=motes.clientWidth,h=motes.clientHeight;
 if(w!==motes.width||h!==motes.height){motes.width=w;motes.height=h}
 mc.clearRect(0,0,w,h);mc.globalCompositeOperation='lighter';
 for(const [u,v,z,k] of dust){const x=((u+t*.009*z)%1)*w+sin(t*k)*15,y=((v+1-t*.018*z%1)%1)*h,a=(.58+.4*sin(t*2*k+u*80))*(x<w*.53&&y>h*.17&&y<h*.83?.38:1);
 const col=k>.55?mint:'#ffbc56';mc.globalAlpha=a;flare(mc,x,y,13*z+3,col,.42);
 if(k>.9)star(mc,x,y,z*5+2,'#ffffe5');else rect(mc,col,x,y,z*3+.6,z*3+.6)}
 mc.globalAlpha=1;
}
// A single keyed source provides a small pixel sprite and a high-resolution flying billboard.
const beetle=new Image(), bugs=[];
beetle.onload=()=>{
 const src=canvas(beetle.width,beetle.height);src.drawImage(beetle,0,0);
 const pixels=src.getImageData(0,0,beetle.width,beetle.height);
 for(let i=0;i<pixels.data.length;i+=4){const d=pixels.data;if(min(d[i],d[i+1],d[i+2])>243)d[i+3]=0}
 src.putImageData(pixels,0,0);
 for(const width of [48,420]){let c=canvas(width,round(width*.657));c.imageSmoothingQuality='high';c.drawImage(src.canvas,0,47,951,625,0,0,width,c.canvas.height);bugs.push(c.canvas)}
};beetle.src=swarmPNG;
const ignite=new Image();ignite.src='assets/ignite.webp';
function insect(x,y,width,face,t,kind,hit=0,air=false){
 const sprite=bugs[+air];g.save();g.translate(x,y);g.scale(-face,1);g.rotate(.052*sin(t*9+x*.01));
 if(kind==='queen'||kind==='ram')flare(g,0,0,width*.74,kind==='queen'?'#fd552b':'#ff195a',.52);
 if(sprite){
   if(hit>0)g.filter='brightness(3)';
   g.drawImage(sprite,-width*.48,-width*.345,width,width*(.66+.035*sin(t*22)));g.filter='none';
 }else poly(g,red,-width*.5,0,0,-width*.25,width*.5,0,0,width*.25);
 if(width>29){g.globalCompositeOperation='lighter';flare(g,-width*.145,0,width*.13,'#ff263b',.94);if(kind==='spit')flare(g,-width*.24,0,width*.19,'#985eff',.8)}g.restore();
}
// Pixel-art horizon, broken orbital ring and skyline are baked once, in separate depth planes.
function sky(){
 const c=canvas(512,240);rect(c,grad(c,0,195,'#091027','#212654','#375984','#ab7392','#ffaf7b'),0,0,512,240);
 for(let i=0;i<410;i++)rect(c,`rgba(207,240,255,${noise()*.8})`,floor(noise()*512),floor(noise()*130),1,1);
 for(let i=0;i<19;i++)star(c,noise()*512,noise()*112,noise()*1.7+.4,'#b4fffe');
 const x=314,y=79,r=63;
 flare(c,x,y,r*1.62,'#50e0ff',.75);flare(c,264,115,88,'#99c7ee',.55);
 c.save();c.translate(x,y);c.rotate(-.32);
 for(const [height,color,w] of [[10,'#ffe3ba88',4],[16,'#9bbdff91',1],[12,'#fae0c8a6',.6]]){c.beginPath();c.ellipse(0,0,137,height,0,Math.PI,TAU);c.strokeStyle=color;c.lineWidth=w;c.stroke()}
 c.restore();c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();rect(c,grad(c,y-r,2*r,'#aaffff','#55b6da','#5067a0','#f39694'),x-r,y-r,r*2,r*2);
 for(let i=0;i<235;i++){const X=x-r+noise()*r*2,Y=y-r+noise()*r*2;line(c,'#b5f6fc24',noise()*3,X,Y,X+noise()*25,Y-6)}
 const shade=c.createRadialGradient(x+23,y-16,27,x+14,y-9,78);shade.addColorStop(0,'#161947ed');shade.addColorStop(.68,'#33396fb8');shade.addColorStop(1,'#527cab00');rect(c,shade,x-r,y-r,r*2,r*2);c.restore();ring(c,x,y,r,'#baffffac',.8);
 c.save();c.translate(x,y);c.rotate(-.32);for(const [height,color,w] of [[10,'#ffe3ba88',3],[16,'#9bbdff91',1],[12,'#fae0c8a6',1]]){c.beginPath();c.ellipse(0,0,137,height,0,0,Math.PI);c.strokeStyle=color;c.lineWidth=w;c.stroke()}c.restore();
 flare(c,254,110,23,'#65faff',.72);star(c,254,109,5,'#fefff1');
 for(let i=0;i<27;i++){
   const a=noise()*512,b=74+noise()*81;for(let n=0;n<24;n++)rect(c,'#ffd2d01c',floor(a+noise()*35),floor(b+noise()*6),floor(noise()*46),1+floor(noise()*2));
 }
 for(let i=0;i<110;i++){const a=noise()*512,b=105+noise()*75;if(noise()>.72){rect(c,'#ffdfc755',a,b,3,1);continue}poly(c,'#493e68ae',a,b,a+noise()*7,b-2,a+1,b+noise()*4)}
 for(let j=0;j<2;j++)for(let a=0;a<512;a+=7){const h=135+noise()*26+j*18+sin(a*.045)*11;poly(c,j?'#573f63':'#634b75ab',a-26,211,a,h,a+7,h+noise()*9,a+30,211)}
 return c.canvas;
}
function skyline(){
 const c=canvas(512,240);
 for(let j=0;j<2;j++){
   for(let i=0;i<65;i++){
    let x=floor(noise()*512),w=floor(noise()*17+4),h=round(140+noise()*36+j*15+sin(x*.084)*10);
    c.save();c.translate(x,h);c.rotate((noise()-.5)*.6);const col=j?'#151d39':'#2d2e54';rect(c,col,0,0,w,87);rect(c,j?'#263154':'#414575',0,0,3,72);rect(c,col,0,-4,w*.65,7);
    if(i%5===0){rect(c,col,1,-14,1,27);rect(c,'#ffa787',1,-14,1,1)}
    for(let n=0;n<9;n++)rect(c,noise()>.4?'#f5a773b2':'#79dee7ac',floor(noise()*(w-3)+1),floor(noise()*31)+2,1+floor(noise()*3),1);c.restore();
   }
 }
 for(const [x,y,w,a] of [[57,60,34,-.26],[144,114,18,.26],[428,71,23,.28],[385,104,10,-.25],[81,131,31,.04]]){
  c.save();c.translate(x,y);c.rotate(a);poly(c,'#16233e',0,135,0,21,w*.25,9,w,0,w,148);poly(c,'#354064',w*.64,127,w*.64,7,w,0,w,134);
  line(c,'#59678a',2,w-1,1,w-1,110);line(c,'#1c2544',2,0,31,w*.8,19,w,20);line(c,'#fc966c',1,w*.2,20,w*.2,58);rect(c,'#f5ce9c',w*.26,28,1,18);
  for(let k=0;k<14;k++)rect(c,'#27334a',0,45+k*5,w*.66,1);c.restore();
 }
 return c.canvas;
}
const skyLayer=sky(), cityLayer=skyline();
const floorY=590, ledges=[[126,460,273],[516,340,248],[881,460,273]];
function platform(x,y,w,base=false){
 g.save();g.translate(x,y);let h=base?145:23;
 rect(g,'#0b1124',0,0,w,h);rect(g,'#46627d',0,3,w,6);rect(g,'#151e38',0,11,w,9);
 for(let a=3;a<w-32;a+=36){rect(g,'#2b4361',a,6,32,3);rect(g,'#4da7ad',a,13,20,3)}
 if(base){for(let a=0;a<1280;a+=106){poly(g,'#161e37',a,25,a+84,25,a+97,37,a+97,120,a+12,120,a,100);poly(g,'#25324a',a,24,a+86,24,a+99,38,a+14,38);rect(g,'#41556b',a,27,84,2);rect(g,'#77c5cc',a+67,29,14,3)}rect(g,grad(g,30,90,'#0e152500','#04091bee'),0,33,w,h)}
 else{poly(g,'#162440',0,20,w,20,w-25,35,26,35);rect(g,'#41b9c6',w*.32,24,w*.36,3);for(const a of [0,w-30])for(let i=0;i<3;i++)poly(g,gold,a+i*8,7,a+4+i*8,7,a+i*8,15,a+i*8-4,15)}
 rect(g,'#7dedde',0,0,w,3);g.restore();
}
function groundScene(t,px){
 const dx=(px-640)/640;g.imageSmoothingEnabled=false;
 g.drawImage(skyLayer,-128-round(dx*22),0,1536,720);
 g.drawImage(cityLayer,-128-round(dx*92),0,1536,720);
 for(const [x,y,z,l] of dust){const a=((x*1280+t*(10+z*13))%1290),b=580-(y*530+t*(21+z*32))%530;rect(g,l>.58?'#ffbe72ba':'#b5fff692',a,b,1+z*2,2+z*3)}
 platform(0,floorY,1280,true);for(const p of ledges)platform(...p);
}
