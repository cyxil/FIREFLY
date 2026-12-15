'use strict';
// All timers use combat time. Pickups live in stage coordinates in both modes.
const supplies=(()=>{
 const colors={health:'#ff859e',shield:'#78cdff',energy:'#ffdc76'};
 const icons={
  health:new Path2D('M0 11 L-10 1 C-17 -8 -6 -15 0 -7 C6 -15 17 -8 10 1Z'),
  shield:new Path2D('M0 -12 L11 -8 L10 2 Q9 8 0 13 Q-9 8 -10 2 L-11 -8Z'),
  energy:new Path2D('M2 -13 H10 L2 -3 H10 L-7 14 L-3 3 H-10Z')
 };
 const items=[];
 function clear(){items.length=0}
 function drop(e){
  const air=mode==='air',elite=e.kind==='queen';
  const chance=(.05+.05*min(1,S.time/120))*(air?.5:1);
  if(!elite&&++S.dry<(air?20:20)&&random()>=chance)return;
  S.dry=0;
  const options=[];
  if(P.hp<P.maxHp)options.push(['health',P.hp<=2?7:4]);
  if(S.time>=S.nextShield)options.push(['shield',3]);
  if(P.energy<100)options.push(['energy',air?2:4]);
  if(!options.length)return;
  let roll=random()*options.reduce((sum,[,w])=>sum+w,0);
  const [type]=options.find(([,w])=>(roll-=w)<=0);
  if(type==='shield')S.nextShield=S.time+12;
  items.push({type,x:clamp(e.x,air?215:32,air?1065:1248),y:clamp(e.y,air?117:109,air?463:558),
   vy:-158,age:0,life:air?5:9,landed:false,pulled:false});
 }
 function carry(ledge,left,width){
  for(const item of items)if(item.support===ledge&&!item.pulled){
   item.x=ledge[0]+(item.x-left)*ledge[2]/width;item.y=ledge[1]-26;
  }
 }
 function collect(type,x,y,air){
  let message;
  if(type==='health'){P.hp++;message='生命 +1'}
  if(type==='shield'){P.shield=3;message='无敌 3 秒'}
  if(type==='energy'){
   const value=charge(air?4:8);
   message=`能量 +${Math.round(value*10)/10}%`;
  }
  const color=colors[type];
  sparks(x,y,color,9);pulse(x,y,color,60);
  popup(clamp(x,90,1190),max(148,y-(air?48:83)),message,color);
  const note={health:524,shield:660,energy:784}[type];
  tone(note,note,.15,.14);tone(note*1.5,note*2,.29,.12,'sine',.08);
 }
 function update(dt){
  const air=mode==='air',x=air?P.aimX:P.x,y=air?P.aimY:P.y-53;
  for(let i=items.length-1;i>=0;i--){
   const item=items[i];item.age+=dt;item.life-=dt;
   if(item.life<=0){items.splice(i,1);continue}
   const d=hypot(item.x-x,item.y-y);
   const useful=item.type==='health'?P.hp<P.maxHp:item.type==='energy'?P.energy<100:!shieldTime();
   if(useful&&item.age>.28&&d<(air?132:114))item.pulled=true;
   if(item.pulled&&useful){
    if(d<34){collect(item.type,x,y,air);items.splice(i,1);continue}
    const pull=min(1,dt*(air?1170:900)/d);
    item.x=mix(item.x,x,pull);item.y=mix(item.y,y,pull);
   }else if(!air&&!item.landed){
    item.vy+=dt*640;
    let base=floorY-26,support=null;
    for(let j=0;j<ledges.length;j++){
     const [a,h,w]=ledges[j];
     if(item.x>=a&&item.x<=a+w&&item.y<=previousTops[j]-26&&h-26<base){base=h-26;support=ledges[j]}
    }
    item.y+=item.vy*dt;
    if(item.y>=base){item.y=base;item.landed=true;item.support=support}
   }
  }
 }
 function draw(){
  for(const item of items){
   const {type,x,y,age,life}=item,color=colors[type];
   g.save();g.translate(x,y+sin(age*4)*3);
   g.globalAlpha=min(1,age*7,life*1.5)*(life<1.6?.75+.25*sin(age*16):1);
   flare(g,0,0,44,color,.64);
   g.beginPath();g.arc(0,0,18,0,TAU);g.fillStyle='#081837';g.fill();
   ring(g,0,0,18,color,2);ring(g,0,0,15,color+'66',1);
   g.fillStyle=color;g.fill(icons[type]);
   if(type==='shield')poly(g,'#185a9a',0,-8,7,-5,6,2,0,9);
   if(type==='health')line(g,'#fff8ed',2.4,-8,-4,-6,-6,-4,-6);
   star(g,cos(age*2)*21,sin(age*2)*21,3.6,'#fffffa');g.restore();
  }
 }
 function barrier(x,y,r){
  if(!shieldTime())return;
  g.save();g.translate(x,y);g.rotate(S.time*1.7);g.globalAlpha=min(1,shieldTime()*3);
  const glow=g.createRadialGradient(0,0,r*.68,0,0,r);
  glow.addColorStop(0,'#6ecaff00');glow.addColorStop(1,'#76caff55');
  g.beginPath();g.arc(0,0,r,0,TAU);g.fillStyle=glow;g.fill();ring(g,0,0,r,'#8cefff',2);
  for(let i=0;i<3;i++){
   g.rotate(TAU/3);star(g,r,0,4,'#fff');
   g.beginPath();g.arc(0,0,r+5,.06,1.1);g.lineWidth=2;g.strokeStyle='#a6f4ff';g.stroke();
  }
  g.restore();
 }
 return {clear,drop,update,draw,barrier,carry};
})();
