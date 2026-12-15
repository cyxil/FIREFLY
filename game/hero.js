'use strict';
// Advance the rig in simulation time, not on paint. Movement and hits stay immediate.
function newHeroMotion(){
 return {stride:0,run:0,air:0,rush:0,wind:0,stroke:null};
}
function stepHeroMotion(p,dt,travel){
 const m=p.motion, speed=clamp(travel/(366*dt),0,1);
 const running=p.grounded&&!p.dash ? speed : 0;
 const approach=(value,target,rate)=>mix(value,target,1-Math.exp(-rate*dt));
 m.run=approach(m.run,Math.sqrt(running),running?21:18);
 m.air=approach(m.air,p.grounded?0:1,24);
 m.rush=approach(m.rush,p.dash?1:0,p.dash?36:20);
 m.wind=approach(m.wind,m.run+.6*m.air+1.5*m.rush,12);
 if(running)m.stride=(m.stride+TAU*travel/(126*Math.sqrt(running)))%TAU;
 if(m.stroke){
  m.stroke.time+=dt;
  if(m.stroke.time>=recoveryTime)m.stroke=null;
 }
}
// Time, hand X/Y, blade heading, torso lean, extension, locomotion blend.
// The two arms have separate keyframes and share a clock, not a pose.
const recoveryTime=.44;
const guard=[0,16,23,.64,0,0,1];
const swings=[
 [[.068,10,18,-.38,-.12,.25],[.14,31,13,-.09,.29,1],[.21,29,14,.02,.25,.89],[.32,18,22,.43,.06,.12]],
 [[.071,24,6,-1.29,-.07,.41],[.137,29,13,-.12,.17,1],[.207,23,21,.39,.2,.77],[.30,17,23,.55,.07,.12]],
 [[.063,15,24,.48,-.05,.32],[.13,30,16,.07,.14,1],[.215,25,6,-1.16,.12,.78],[.30,21,10,-.7,-.04,.1]],
 [[.07,25,5,-1.36,-.1,.6],[.14,32,12,-.22,.25,1.22],[.23,23,20,.36,.29,.9],[.31,14,24,.59,.08,.2]]
].map(frames=>frames.map(frame=>[...frame,0]));
// Time, upper-arm angle, forearm angle, open palm. The far hand prepares
// before contact and settles after the sword rather than copying its reach.
const counters=[
 [[.04,-.21,-1.55,.48],[.15,1.32,.72,1],[.23,1.36,.86,1],[.355,.2,-1.68,.28]], // thrust
 [[.059,-.95,-1.62,.85],[.144,-.63,-2.8,.24],[.23,-.32,-2.72,.07],[.31,-.48,-2.45,.18]], // down
 [[.082,-.44,-2.67,.15],[.156,-.72,-1.14,.85],[.234,-.65,-.62,1],[.325,-.31,-1.96,.46]], // up
 [[.05,-.39,-1.48,.8],[.16,1.28,.61,1],[.25,1.4,.85,1],[.36,.25,-1.4,.55]] // heavy
].map(frames=>frames.map(frame=>[...frame,0]));
const relaxed=[0,0,0,0,1];
function swingHero(m,kind){
 const link=(frames,old,neutral)=>{
  const from=old?sampleFrames(old,m.stroke.time):neutral;
  return [[0,...from.slice(1)],...frames,[recoveryTime,...neutral.slice(1)]];
 };
 m.stroke={time:0,kind,frames:link(swings[kind],m.stroke?.frames,guard),
  counter:link(counters[kind],m.stroke?.counter,relaxed)};
}
function sampleFrames(frames,time){
 const i=frames.findIndex(f=>f[0]>time);
 if(i<1)return i===0?frames[0]:frames.at(-1);
 const a=frames[i-1],b=frames[i],prev=frames[i-2]||a,next=frames[i+1]||b;
 const u=(time-a[0])/(b[0]-a[0]);
 // Cubic interpolation carries momentum through the contact frame.
 return a.map((v,j)=>mix(v,b[j],u*u*(3-2*u))+.5*u*(1-u)*((1-u)*(b[j]-prev[j])-u*(next[j]-v)));
}

// Use the same pose for drawing and for the ground dodge, even between paint frames.
function heroPose(p,t,brace=0){
  const m=p.motion,{stride,run,air,rush,stroke}=m;
  const dash=p.dash>0,breath=sin(t*3.6),step=sin(stride)*run;
  const [,x,y,angle,tilt,power,blend]=stroke?sampleFrames(stroke.frames,stroke.time):guard;
  const reach=clamp(power,0,1),guardWeight=clamp(blend,0,1);
  const wind=.25+.12*breath+.9*m.wind+.16*run*sin(2*stride-.8)+reach*.24;
  const recoil=p.recoil>0?sin(Math.PI*p.recoil/.22):0;
  const lean=.06-.22*recoil+.16*run+.04*step+.1*air+.39*rush+.32*brace+tilt*(1-.65*rush);
  const neutralHeight=Math.sqrt(33*33-(6+reach*8)**2)-.25;
  const height=mix(mix(neutralHeight,26.8-2.2*cos(2*stride),run),30,air)-11*brace;
  const bob=mix(34-height,10,rush);
  const neck=-34+breath*(1-run)+.85*run*sin(2*stride-.6);
  const headTilt=-lean*.72+.028*breath+.025*step;
  return {dash,breath,step,x,y,angle,power,reach,guardWeight,wind,lean,height,bob,neck,headTilt};
}
function dodgeBody(p,t){
 const {bob,lean,neck,headTilt}=heroPose(p,t);
 const hipY=p.y+bob-37,dx=p.dir*sin(lean),dy=cos(lean);
 const neckX=p.x-neck*dx,neckY=hipY+neck*dy,angle=lean+headTilt;
 // Inset circles follow the face, chest and hips. Ignore hair, blade and afterimages.
 return [
  {x:neckX+p.dir*(3*cos(angle)+24*sin(angle)),y:neckY+3*sin(angle)-24*cos(angle),r:22},
  {x:neckX-9*dx,y:neckY+9*dy,r:17},
  {x:p.x+3*dx,y:hipY-3*dy,r:18}
 ];
}

// Local rig: the feet anchor the sprite; the body pivots at the hips, the head at the collar.
const hero=(()=>{
 const c=canvas(344,332),ink='#16162f',plum='#544860',shadow='#aaa3c1',white='#fffaf5',sea='#44dfcf',navy='#292842';
 const paths=new Map();
 function paint(d,fill,edge=ink,w=1.6){
  if(!paths.has(d))paths.set(d,new Path2D(d));
  const path=paths.get(d);
  if(fill){c.fillStyle=fill;c.fill(path)}
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(path)}
 }
 const fill=(d,color)=>paint(d,color,null);
 const stroke=(d,color,w=1)=>paint(d,null,color,w);
 const shade=(y,h,...colors)=>grad(c,y,h,...colors);
 function joint(x,y,a=0){c.save();c.translate(x,y);c.rotate(a)}
 function oval(x,y,w,h,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill()}
 function eye(x,far,blink,focus){
  joint(x,-16,focus?(far?-.18:.18):0);c.scale(far?.76:1,blink?.12:1);
  oval(0,0,5.7,6.1,white);
  oval(1,0,4.8,6.25,shade(-5,11,'#181539','#49428c','#67cdfa','#fda7db'));
  oval(1,-1,2.2,3.4,'#262656');oval(1.2,4,2.3,1.2,'#c7fcff');
  fill('M-8 -7 Q-5 -5 -4 -6 Q1 -9 6 -5 L6 -3 Q-1 -6 -4 -2 L-5 2 L-6 -3 Z','#35253f');
  oval(-.7,-2.2,1.75,1.8,'white');oval(3.9,1.9,.85,.85,white);c.restore();
 }
 function head(blink,focus){
  const silver=shade(-55,55,'#fffdf6','#ede6e7','#c4c0d6','#88e6e3');
  paint('M-26 -14 Q-30 -54 1 -55 Q25 -57 29 -30 L30 -10 L23 -5 L12 -15 L-20 0Z',silver);
  paint('M-17 -31 L24 -36 Q29 -26 26 -13 Q26 -5 13 -.5 Q8 2 -4 -2 Q-16 -6 -17 -16Z',shade(-27,26,'#e5a398','#ffdfc9','#fff1dc'),'#55374b',1.4);
  oval(1,-9,4.6,1.7,'#fda299aa');oval(24,-10,2.5,1.3,'#ffa596');
  eye(5,false,blink,focus);eye(22,true,blink,focus);
  stroke('M12 -5 L15 -5.5','#aa625f',1.2);
  // Tapered fringe, alternating silver lights and lavender shadow planes.
  paint('M-28 -14 C-32 -39 -16 -56 3 -55 Q24 -57 29 -31 L31 -23 L26 -27 L27 -21 Q22 -24 17 -34 Q19 -23 11 -17 L12 -23 L8 -20 Q5 -26 5 -32 Q3 -25 -5 -21 L-7 -12 L-9 -15 Q-10 -6 -4 -5 Q-11 -2 -16 -7 Q-16 -1 -22 3 Q-20 -5 -24 -9 L-28 -4Z',silver,'#71657a',1.25);
  fill('M-23 -14 Q-17 -41 -1 -49 Q-16 -34 -17 -14 L-20 -20Z M-5 -26 Q2 -31 5 -39 Q4 -29 -5 -23Z M10 -22 Q15 -28 13 -37 Q18 -27 10 -22 M20 -42 Q26 -34 26 -28 L22 -32Z',shadow);
  fill('M-22 -31 Q-13 -54 4 -53 Q-11 -48 -22 -31 M-10 -31 L-5 -38 L-6 -32 L-2 -35 L-4 -30Z M9 -34 L12 -35 L11 -32 L9 -31Z M17 -39 L21 -34 L19 -34Z',white);
  stroke('M-14 -26 Q-18 -13 -10 -9 M-25 -21 L-26 -14 M24 -42 L29 -31','#fefffb',1.6);
  // Headband with the split teal diamond and a two-winged hair ornament.
  paint('M-22 -26 Q-17 -49 6 -50 Q16 -49 20 -42 Q-2 -46 -22 -26Z',navy,ink,1.3);
  paint('M-10 -43 L-4 -44 L0 -48 L-1 -44 L3 -42 L-3 -42 L-8 -38 L-6 -42Z',sea,gold,1);
  paint('M-21 -25 Q-32 -26 -42 -35 Q-39 -22 -28 -21 Q-37 -17 -40 -10 Q-26 -10 -21 -25Z',shade(-30,20,'#fffef4','#88fff7','#c1f6ff'),'#334663',1.3);
  stroke('M-38 -31 L-24 -23 L-35 -13','#62b9c8');
  paint('M-24 -29 L-19 -24 L-23 -18 L-28 -22Z','#fba844','#78503d',1.2);star(c,-24,-24,2.4,white);
  stroke('M-5 -53 Q1 -64 14 -58 Q5 -59 1 -54',plum,2.5);stroke('M-5 -53 Q1 -64 14 -58 Q5 -59 1 -54',white,1.4);
 }
 function hair(wind,t){
  joint(-5,-22,wind*.24);
  paint('M-19 -6 Q-25 29 -51 38 Q-39 40 -30 34 L-40 48 Q-10 45 3 14Z',shade(0,48,shadow,'#ece4e8','#64dbd4'));
  paint('M-21 -11 C-18 15 -32 40 -47 52 Q-38 51 -33 46 L-40 60 Q-26 58 -13 37 L-15 53 Q-4 46 0 36 L24 53 Q26 31 29 16 L28 -10Z',shade(0,57,'#8c829e','#cdc5d4','#74e8dc'));
  fill('M-21 1 Q-21 35 -42 49 Q-26 43 -19 28 L-24 44 Q-11 31 -13 3 M19 15 Q25 21 23 41 L17 27Z','#f5e8ef');
  stroke('M-14 16 Q-12 37 -35 56 M20 18 L23 32','#b7fff6',1.8);
  c.restore();
  joint(-23,-22,.28*wind+.1*sin(t*5));
  paint('M0 -1 C-6 15 -30 7 -34 26 Q-21 15 -16 21 Q-9 19 -3 11 Q-6 28 -18 34 Q-2 35 3 9Z','#393366');
  stroke('M-3 6 Q-6 12 -17 14 L-26 16','#87dcef',2);stroke('M0 8 Q-4 28 -12 30','#786ece',2);c.restore();
 }
 function leg(x,hip,knee,foot){
  joint(x,-39,hip);
  paint('M-5 -1 L6 -1 L4 20 L-4 20Z','#ffcfbb');
  joint(0,17,knee);
  paint('M-5 -3 L0 -1 L5 -4 L4 5 L2.5 17 L-3 17 L-5 3Z',shade(-4,20,'#61ded8','#39577c','#222039'));
  stroke('M-5 -3 L0 0 L5 -3',gold,1.5);star(c,.6,.4,2,gold);stroke('M-3 2 L-2 9','#adffff',1.3);
  joint(0,16,foot);
  paint('M-4 -3 L3 -3 L6 0 Q13 1 11 5 L-5 5Z',navy);
  fill('M-3 -1 L2 -2 L6 1 L0 2Z','#75c7db');stroke('M-4 4 L10 4',sea,1.4);stroke('M4 0 L2 2',gold,2);
  c.restore();c.restore();c.restore();
 }
 function dress(flutter){
  joint(0,26,flutter);c.translate(0,-5);
  paint('M-13 -1 Q-22 8 -35 16 L-24 17 L-29 24 L-4 18 L18 12 L10 -5Z',navy);
  stroke('M-28 15 L-16 12 L-22 20','#dda96a',1.5);
  paint('M-12 0 L11 -3 Q15 7 26 17 L17 18 L12 22 L3 19 L-6 23 L-15 19 L-27 20 Q-19 11 -12 0Z',shade(0,22,'#126487','#50dac4','#ceffda'));
  fill('M-7 4 L-15 18 L-9 16 L-6 21 L0 7 L5 17 L10 17 L7 6 L17 17 L22 16 L10 2Z','#c5fff1');
  stroke('M-23 18 L-15 17 L-6 21 L3 17 L12 20 L17 16 L22 16',white,1.4);
  paint('M-11 -3 L-21 10 L-13 15 L-2 4 L9 0 L17 12 L21 10 L12 -3Z','#4fbabd',white,1.5);
  star(c,-13,9,2.5,white);star(c,14,12,2,gold);c.restore();
 }
 function jacket(){
  paint('M-6 -4 L-17 3 L-13 14 L-12 23 L-4 27 L4 21 L11 25 L14 16 L17 4 L7 -3Z',shade(0,25,'#3f384b','#212339','#37566e'));
  stroke('M-16 4 L-11 14 L-11 21 L-4 25 L2 21 M14 5 L12 15 L10 22',gold,1.4);
  fill('M-6 0 L12 0 L6 17Z',white);fill('M-3 6 L5 10 L14 5 L10 14 L4 15 L-1 11Z',sea);
  paint('M5 11 L-5 8 L0 16 L-3 24 L5 20 L7 14 L11 23 L14 19 L10 13 L16 8Z','#ec933c','#80442c',1);
  stroke('M-3 10 L4 13 L0 21 M14 10 L8 13 L12 19',gold,1.5);star(c,6,12,3.5,'#fff4bf');oval(6,12,1.6,2,'#28bcc8');
 }
 // In the right-facing pose the near (sword) shoulder is on the left
 // of the sprite. The far arm belongs behind the chest, on the other side.
 const shoulders={near:[-11,8],far:[11,7]};
 function freeArm(upper,lower,open){
  // Rotate the far shoulder inward as the torso turns side-on in a thrust.
  const turn=clamp(upper,0,1)*clamp(lower+.45,0,1);
  joint(shoulders.far[0]-9*turn,shoulders.far[1],upper);
  paint('M-6 0 Q-5 -6 0 -6 Q6 -5 6 0 L5 15 L-5 15Z',navy);
  stroke('M-5 5 L0 7 L5 5',gold,1.4);
  joint(0,15,lower-upper);
  paint('M-5 -1 Q0 -7 5 -1 L4 12 L-4 12Z',shade(-3,16,'#8091b7','#d9d9ee','#a4b1d0'));
  paint('M-6 -2 L5 -2 L5 1 L0 4 L-6 2Z','#389f9f',ink,1.1);
  stroke('M-5 1 L0 3 L4 1','#95f1ed',1.2);
  // The wrist turns out and the fingers uncurl as the arm extends.
  joint(0,12,.13*open);c.scale(1-.1*open,1+.18*open);c.translate(0,-12);
  paint('M-3 12 L-4 16 Q-4 20 0 20 L3 19 Q5 18 4 15 L3 12Z','#efb297',ink,1.35);
  paint('M-3 13 Q-6 14 -4 17 L0 16 Q1 14 -3 13Z','#ffdec2','#995a58',.8);
  if(open>.01){
   c.globalAlpha=open;
   paint('M-3 16 L-4 21 Q-4 23 -2 22 L-1 21 Q2 23 3 20 L4 16','#ffdbbd',ink,1.15);
   fill('M-3 15 L3 15 L3 19 L-3 19Z','#ffdbbd');
  }
  c.restore();
  paint('M-5 9 L5 9 L5 13 L-5 13Z','#393758',ink,1.1);
  star(c,2,11,1.7,gold);
  c.restore();c.restore();
 }
 function balanceArm(m,breath){
  const {stride,run,air,rush,stroke}=m;
  const swing=sin(stride-.32);
  // Oppose the far leg, with the wrist trailing the shoulder by part of a step.
  let upper=mix(-.46+.035*breath,-.28+.78*swing,run);
  let lower=mix(-2.6+.055*breath,-2.08+.68*sin(stride-.66),run);
  upper=mix(mix(upper,-.88,air),1.14,rush);
  lower=mix(mix(lower,-1.42,air),.7,rush);
  let open=mix(.23*run,1,max(air,rush));
  if(stroke){
   const [,arm,forearm,palm,blend]=sampleFrames(stroke.counter,stroke.time);
   const weight=clamp(blend,0,1);
   upper=arm+weight*upper;lower=forearm+weight*lower;open=palm+weight*open;
  }
  freeArm(upper,lower,clamp(open,0,1));
 }
 function swordArm(x,y,tx,ty){
  const dx=tx-x,dy=ty-y,d=hypot(dx,dy);
  const bend=Math.sqrt(max(0,18*18-d*d/4))/d;
  const ex=x+dx/2-dy*bend,ey=y+dy/2+dx*bend;
  c.lineCap='round';
  line(c,ink,12,x,y,ex,ey,tx,ty);line(c,navy,9,x,y,ex,ey);
  line(c,white,8,ex,ey,tx,ty);
  line(c,sea,8,ex,ey,mix(ex,tx,.27),mix(ey,ty,.27));
  star(c,ex,ey,2.3,white);
  joint(x,y);paint('M-6 -4 L2 -6 L6 2 L-2 7 L-8 4Z','#39334b');stroke('M-7 3 L-2 5 L4 2',gold,1.4);c.restore();
  oval(tx,ty,5.2,5.2,ink);oval(tx,ty,3.6,3.5,'#ffddbd');star(c,tx-3,ty-3,2,gold);
 }
 // Sample the actual sword path, not a fixed arc rotating with the wrist.
 function trail(stroke,lean,limit){
  if(!stroke||stroke.time<.078||stroke.time>.31)return;
  const {time,kind}=stroke;
  const edge=[],inside=[];
  for(let n=0;n<=10;n++){
   const u=n/10;
   const [,x,y,angle,,power]=sampleFrames(stroke.frames,max(.065,time-.105*u));
   const length=63+43*power,a=min(angle,limit)-lean,dx=cos(a),dy=sin(a);
   const width=(1-u)*(kind===0?10:24);
   edge.push(x+dx*length,y+dy*length);
   inside.unshift(x+dx*(length-width),y+dy*(length-width));
  }
  c.save();c.globalAlpha=clamp((time-.078)*22,0,1)*clamp((.31-time)*10,0,1);
  const glow=c.createLinearGradient(edge[0],edge[1],edge.at(-2),edge.at(-1));
  glow.addColorStop(0,'#c7fff8');glow.addColorStop(.42,'#4affdfaa');glow.addColorStop(1,'#40efe500');
  poly(c,glow,...edge,...inside);line(c,'#abfff5ae',1.6,...edge);c.restore();
 }
 function blade(x,y,a,length){
  joint(x,y,a);
  c.shadowColor='#19ffdb';c.shadowBlur=8;
  poly(c,'#14beba',6,-5,19,-7,length,0,22,6,6,4);
  poly(c,'#e3fff3',6,-3,19,-5,length,0,17,2,6,2);c.shadowBlur=0;
  poly(c,'#5fffea',15,0,28,-2,length,0,25,1);
  paint('M-12 -2 L6 -2 L2 -11 L13 -4 L23 0 L13 4 L2 11 L6 2 L-12 2Z','#ebaf58','#533949',1.2);
  star(c,10,0,4,white);oval(10,0,2,2,sea);c.restore();
 }
 // Solve each leg from a travelling ankle. The planted foot sweeps back as
 // the body moves forward, then the heel lifts on the return half-cycle.
 function strideLeg(i,m,height,reach){
  const {stride,run,air,rush}=m;
  const pass=i*cos(stride),lift=max(0,pass);
  const dx=mix(i*(6+reach*8),i*19*sin(stride),run);
  const dy=height-run*lift*lift*(13-i*5*sin(stride));
  const knee=Math.acos(clamp((dx*dx+dy*dy-17*17-16*16)/(2*17*16),-1,1));
  const hip=atan2(-dx,dy)-atan2(16*sin(knee),17+16*cos(knee));
  const h=mix(mix(hip,i>0?-1.1:.38,air),i*.88-.24,rush);
  const k=mix(mix(knee,i>0?1.22:.7,air),.37,rush);
  const toe=run*lift*(.35-.52*i*sin(stride));
  leg(i*(6-4*run),h,k,-(h+k)*(1-.5*air)+toe);
 }
 return function hero(p,t,brace=0){
  const m=p.motion;
  const {stride,run,air,rush,stroke}=m;
  const {dash,breath,step,x,y,angle,power,reach,guardWeight,wind,lean,height,bob,neck,headTilt}=heroPose(p,t,brace);
  c.clearRect(0,0,344,332);c.lineJoin='round';c.lineCap='round';joint(140,181+bob);
  strideLeg(1,m,height,reach);strideLeg(-1,m,height,reach);
  joint(0,-37,lean);c.translate(0,neck);
  hair(wind,t);
  const handX=x+guardWeight*(4*step+7*rush-2*air);
  const handY=y+guardWeight*(breath+2*step-3*run-5*rush-8*brace);
  const heading=angle+guardWeight*(.035*breath-.26*run+.1*step-.5*rush-.18*air-.44*brace);
  balanceArm(m,breath);
  dress(wind*.11-lean*.55+.055*sin(t*7)+.1*run*sin(stride*2-1));
  jacket();
  joint(0,0,headTilt);head(!stroke&&!dash&&t%3.7>3.56,reach>.18||dash);c.restore();
  // Respect the actual wrist height even at the lowest point of a stride.
  const length=63+43*power;
  const wristY=c.getTransform().transformPoint({x:handX,y:handY}).y;
  const limit=Math.asin(clamp((180-wristY)/length,0,1));
  trail(stroke,lean,limit);
  blade(handX,handY,min(heading,limit)-lean,length);
  swordArm(shoulders.near[0]+8*reach,shoulders.near[1],handX,handY);
  c.restore();c.restore();
  g.save();g.translate(round(p.x),round(p.y));g.scale(p.dir,1);
  if(p.grounded){g.fillStyle='#080e29a6';g.beginPath();g.ellipse(0,1,37,5,0,0,TAU);g.fill()}
  if(dash||p.dodgeGlow>0){
   g.save();const perfect=p.dodgeGlow>0;
   if(perfect)g.globalCompositeOperation='lighter';
   for(let i=3;i>0;i--){
    g.globalAlpha=perfect?(.44-i*.08)*min(1,p.dodgeGlow*5):.44-i*.11;
    g.drawImage(c.canvas,-140-i*(perfect?35:23),-181);
   }
   g.restore();
  }
  g.globalAlpha=p.safe>0&&t>1.5&&floor(t*14)%2?.65:1;
  g.drawImage(c.canvas,-140,-181);g.restore();
 };
})();
