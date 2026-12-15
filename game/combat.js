'use strict';
// These effects share the game's simulation clock: no timers continue behind Pause.
function dodgeBackdrop(x,y){
 if(P.dodgeGlow<=0)return;
 const t=1-P.dodgeGlow/.45;
 g.save();g.globalAlpha=1-smoothStep(.42,1,t);
 const shade=g.createRadialGradient(x,y,38,x,y,760);
 shade.addColorStop(0,'#046d844d');shade.addColorStop(1,'#00091eee');
 rect(g,shade,0,0,1280,720);
 g.globalCompositeOperation='lighter';
 for(const [u,v,z] of dust){
  const a=u*TAU,r=95+v*800+t*130;
  line(g,'#7dfff745',1+z,x+cos(a)*r,y+sin(a)*r,x+cos(a)*(r+z*126),y+sin(a)*(r+z*126));
 }
 g.restore();
}
function drawDodgeTitle(){
 g.save();g.globalAlpha=min(1,P.dodgeGlow*7);
 g.shadowColor='#001028';g.shadowBlur=9;
 text('极 限 闪 避',640,144,32,'#defffb');
 for(const side of [-1,1]){
  line(g,mint,1,640+side*104,134,640+side*188,134);
  star(g,640+side*100,134,5,gold);
 }
 g.restore();
}
function drawImpacts(){
 for(const {x,y,life,heavy,angle} of impacts){
  const fade=life/.14,size=heavy?93:51;
  g.save();g.translate(x,y);g.rotate(angle);g.globalAlpha=fade;
  g.globalCompositeOperation='lighter';flare(g,0,0,size,heavy?mint:gold,.74);
  g.scale(1.25-.35*fade,fade);poly(g,'#fff9c9',-size,0,0,-4,size,0,0,4);
  star(g,0,0,size*.31,'#efffff');g.restore();
 }
}

// Energy tiers affect range and boss damage, not animation length or score rate.
const finishTiers=[
 {label:'终结·聚爆',boss:16,radius:220},
 {label:'终结·燎原',boss:35,radius:Infinity},
 {label:'终结·焚海',boss:65,radius:Infinity}
];
const finishWindup=.23,finishBurst=.62;
function finishTier(energy){return finishTiers[energy>70?2:energy>30?1:0]}
function startFinisher(){
 const tier=finishTier(P.energy);
 // Match the whole percentage on the energy gauge, before resolving any kills.
 finisher={tier,t:0,x:P.aimX,y:P.aimY,percent:Math.ceil(P.energy),
  targets:foes.filter(e=>e.active&&!e.passed&&e.dist<=tier.radius)};
 hud.hidden=true;shake=flash=slow=0;
 tone(110,880,finishWindup,.105,'triangle');
}
function updateFinisher(dt){
 const f=finisher;
 f.t+=dt;
 if(f.t>=finishWindup&&!f.result){
  const before=S.score,kills=S.finalKills;
  for(const e of f.targets){
   if(e.boss)e.hp-=f.tier.boss*damageFactor();
   if(!e.boss||e.hp<=0)kill(e);
  }
  const base=S.score-before,bonus=round(base*f.percent/100*(S.fate.levels.ocean?fateRules.bonus:1));
  S.score+=bonus;
  f.result={count:S.finalKills-kills,points:base+bonus,bonus,percent:f.percent};
  tone(172,31,.43,.32,'triangle');tone(1000,80,.23,.075,'sawtooth');
 }
 if(f.t>=finishWindup+finishBurst){
  P.finishResult=f.result;
  age+=f.t*.16;
  descend();
 }
}
function drawFinishScore(result,alpha=1){
 if(!result?.count||alpha<=0)return;
 const {count,points,bonus,percent}=result;
 g.save();g.globalAlpha=alpha;g.shadowColor='#020924';g.shadowBlur=9;
 text(`击破 × ${count}    +${points}`,640,147,32,'#f2fff9');
 text(`剩余能量 ${percent}%  ·  含加成 +${bonus}`,640,181,21,gold);g.restore();
}
function drawFinisher(){
 const {t,tier,x,y,result,targets}=finisher,clock=age+t*.16;
 const q=min(1,t/finishWindup),burst=clamp((t-finishWindup)/finishBurst,0,1);
 const launch=smoothStep(.32,1,q),back=smoothStep(.19,1,burst);
 const cx=640+453*P.x,cy=479+132*P.y+4*sin(clock*4);
 const shade=smoothStep(0,.35,q)*(1-smoothStep(0,.86,burst));
 airScene(clock,P.x,P.y);
 g.save();g.globalAlpha=shade;rect(g,'#01071c80',0,0,1280,720);g.restore();
 for(const e of foes){
  if(e.passed||!e.active)continue;
  g.save();g.globalAlpha=1-burst;
  insect(e.x,e.y,e.width,e.x>640?-1:1,clock+e.id,e.kind,0,true);
  if(!result&&targets.includes(e))ring(g,e.x,e.y,clamp(e.width*.56,18,124)+12*(1-q),gold,1.4);
  g.restore();
 }
 if(!result){
  if(isFinite(tier.radius))ring(g,x,y,tier.radius,gold,2);
  const px=mix(cx,x,launch),py=mix(cy,y,launch);
  Mecha.draw(px,py,mix(.94,.08,launch),P.bank,.28+P.tilt,P.bank*.88,clock);
  if(launch>0){
   g.save();g.globalCompositeOperation='lighter';
   const dx=px-cx,dy=py-cy,len=hypot(dx,dy)||1;
   g.globalAlpha=launch;
   for(let i=-3;i<=3;i++){
    const offset=i*19;
    poly(g,i%2?'#8fffea96':'#ffeeac92',cx-dy/len*offset,cy+dx/len*offset,
     px,py,cx-dy/len*(offset+7),cy+dx/len*(offset+7));
   }
   for(const [width,col] of [[65,'#44fbe460'],[23,'#70ffe7cc'],[8,'#ffffef']])line(g,col,width,cx,cy,px,py);
   flare(g,px,py,156,mint);star(g,px,py,48,'#ffffff');g.restore();
  }
 }else{
  const r=(1-(1-burst)**4)*(isFinite(tier.radius)?tier.radius:1160);
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha=1-burst;
  ring(g,x,y,r,mint,12*(1-burst)+.5);ring(g,x,y,r*.9,gold,2);
  flare(g,x,y,270+260*burst,mint);star(g,x,y,170*(1-burst),'#fffeda');
  for(const e of targets){
   line(g,'#8cfff787',4,x,y,e.x,e.y);flare(g,e.x,e.y,92,gold,.84);star(g,e.x,e.y,22,'#fffee6');
  }
  for(const [u,v,z] of dust){
   const a=u*TAU,d=r*v;
   line(g,z>.6?gold:mint,1+z*2,x+d*cos(a),y+d*sin(a),x+d*.86*cos(a),y+d*.86*sin(a));
  }
  g.restore();
  if(back>0)Mecha.draw(mix(x,cx,back),mix(y,cy,back),.94*back,P.bank,.28+P.tilt,P.bank*.88,clock);
  for(const e of targets)if(e.boss&&e.active)text('首领 −'+round(tier.boss*damageFactor()*10)/10,clamp(e.x,100,1180),clamp(e.y-84,210,590),22,gold);
  drawFinishScore(result);
 }
}
