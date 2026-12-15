'use strict';
const home=$('#home'), hud=$('#hud'), overlay=$('#overlay'), energy=$('#energy');
const scoreString=n=>String(n).padStart(6,'0');
const timeString=t=>`${String(floor(t/60)).padStart(2,'0')}:${String(floor(t)%60).padStart(2,'0')}`;
const saveKey='firefly-breakout-v1';
const cooldowns={sam:30,dash:1.28,groundPower:4.2,airPower:3.4};
$('#sam-duration').textContent=cooldowns.sam;
const samReady=()=>mode==='ground'&&P.samCd===0&&P.energy>=100;
const seconds=time=>(Math.ceil(time*10)/10).toFixed(1)+'s';
let best=0,sound=true,fullStart=false;
// Only the archive embeds the quiz. Opening game/index.html directly still works.
if(window.parent!==window){
 const offline=location.protocol==='file:';
 const notify=type=>window.parent.postMessage(type,offline?'*':location.origin);
 window.addEventListener('message',event=>{
  if(event.source!==window.parent||(!offline&&event.origin!==location.origin))return;
  if(event.data?.type==='memory:result'){
   fullStart=event.data.perfect===true;
   $('#archive-links').hidden=false;$('#route-hint').hidden=false;
   if(fullStart)archive.unlock('perfect');
  }else if(event.data==='memory:celebrate'&&fullStart&&mode==='home'){
   $('#memory-reward').showModal();
  }
 });
 $('#retry-quiz').onclick=()=>notify('memory:retry');
 $('#back-home').onclick=()=>notify('memory:exit');
 notify('memory:ready');
}
try{best=Number(localStorage.getItem(saveKey))||0;sound=localStorage.getItem(saveKey+'-mute')!=='1'}catch{}
$('#best').textContent=scoreString(best);
let ac,voice,master,beat=0,beatWait=0;
function unlock(){
 if(!sound||!window.AudioContext)return;
 if(!ac){ac=new AudioContext();master=ac.createGain();master.gain.value=.5;master.connect(ac.destination)}
 if(ac.state==='suspended')ac.resume().catch(()=>{});
}
function tone(a,b,d=.12,v=.12,w='sine',delay=0){
 if(!ac||!sound||ac.state!=='running')return;
 const o=ac.createOscillator(),gain=ac.createGain(),at=ac.currentTime+delay;
 o.type=w;o.frequency.setValueAtTime(a,at);o.frequency.exponentialRampToValueAtTime(b,at+d);
 gain.gain.setValueAtTime(.0001,at);gain.gain.linearRampToValueAtTime(v,at+.012);gain.gain.exponentialRampToValueAtTime(.0001,at+d);
 o.connect(gain);gain.connect(master);o.start(at);o.stop(at+d+.01);
}
function say(name,base='assets/'){
 voice?.pause();voice=null;
 if(!sound||!voiceEnabled)return;
 voiceReady=S.time+8;
 const clip=new Audio(base+name+'.flac');voice=clip;clip.volume=.65;
 clip.play().catch(()=>{if(voice===clip&&!paused)voice=null});
}
function music(dt){
 beatWait-=dt;if(beatWait>0)return;
 const flying=mode==='air';beatWait=flying?.158:.236;
 const bass=[55,43.65,65.41,49][floor(beat/16)%4];
 if(beat%4===0){tone(bass,bass,1,.136,'triangle');tone(124,39,.24,.12)}
 const freq=bass*[4,6,8,12,9,8,6,8][beat%8];tone(freq,freq,.6,flying?.065:.038,'sine');
 if(flying&&beat%2===1)tone(2500,320,.08,.02,'triangle');beat++;
}
function audioIcon(){const title=sound?'关闭声音':'开启声音';$('#volume use').setAttribute('href',sound?'#sound':'#mute');$('#volume').title=title;$('#volume').setAttribute('aria-label',title)}
audioIcon();$('#volume').onclick=()=>{sound=!sound;audioIcon();if(!sound){voice?.pause();voice=null}if(master)master.gain.value=sound?.5:0;if(sound){unlock();tone(660,990)}try{localStorage.setItem(saveKey+'-mute',sound?'0':'1')}catch{}};
if(!document.fullscreenEnabled)$('#full').hidden=true;
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
document.addEventListener('fullscreenchange',()=>{$('#full use').setAttribute('href',document.fullscreenElement?'#minimize':'#expand');$('#full').title=document.fullscreenElement?'退出全屏':'全屏'});

let mode='home',paused=false,P,S,age=0,spawn=0,eliteAt=40,shake=0,flash=0,banner='',notice=0;
let foes=[],shots=[],dustFX=[],rings=[],labels=[],beams=[],warnings=[];
const archive=createArchive();
setupVoiceToggle();
const keys=new Set(),pressed=new Set(),fingers=new Map();
const down=k=>keys.has(k)||[...fingers.values()].includes(k);
const aliases={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d',shift:'k',' ':'space'};
const active=()=>!['home','over'].includes(mode)&&!paused;
const joy={x:0,y:0,id:null};
function clearInput(){keys.clear();pressed.clear();fingers.clear();joy.x=joy.y=0;joy.id=null;$('.pad i').style.transform=''}
function panel(id){
 overlay.hidden=!id;
 for(const el of overlay.children)el.hidden=el.id!==id;
 if(id)$('#'+id).querySelector('.main, #archive-close, #fate-title').focus({preventScroll:true});
}
function pause(target='pausePanel'){
 if(mode==='home'||mode==='over'||(paused&&S.fate.choices))return;
 paused=!paused;clearInput();
 if(paused&&target==='pausePanel')showFateSummary();
 panel(paused?target:'');
 if(paused){archive.save();voice?.pause();ac?.suspend().catch(()=>{})}
 else{unlock();if(sound&&voiceEnabled&&voice&&!voice.ended)voice.play().catch(()=>{});last=performance.now()}
}
$('#help').onclick=()=>panel('guide');$('#guide .x').onclick=$('#ok').onclick=()=>{panel('');$('#help').focus()};
$('#pauseGame').onclick=$('#resume').onclick=()=>pause();
$('.tools').addEventListener('click',e=>e.target.closest('button')?.blur());
$('#start').onclick=$('#restart').onclick=start;
for(const el of document.querySelectorAll('.leave'))el.onclick=()=>{
 archive.save();clearInput();voice?.pause();paused=false;mode='home';document.body.classList.remove('playing');home.hidden=false;hud.hidden=true;$('#pauseGame').hidden=true;panel('');$('#best').textContent=scoreString(best);
};
window.addEventListener('blur',()=>{if(active())pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active())pause()});
function keyName(e){
 return /^Key[WASDJKL]$/.test(e.code) ? e.code.slice(3).toLowerCase() : aliases[e.key.toLowerCase()]||e.key.toLowerCase();
}
window.addEventListener('keydown',e=>{
 const k=keyName(e);
 if(S?.fate.choices){
  if(['1','2','3'].includes(k)){e.preventDefault();if(!e.repeat)chooseFate(Number(k)-1)}
  else if(k==='space'||k==='escape'||(k==='enter'&&e.repeat))e.preventDefault();
  return;
 }
 if(k==='escape'&&!e.repeat){if(!$('#archive').hidden)archive.close();else if(!$('#guide').hidden)$('#ok').click();else pause();return}
 if(!active())return;
 if(['a','d','w','s','j','k','l','space'].includes(k)){
  e.preventDefault();if(e.repeat)return;pressed.add(k);keys.add(k);
 }
});
window.addEventListener('keyup',e=>keys.delete(keyName(e)));
function touchKey(el,key){el.addEventListener('pointerdown',e=>{
 if(!active())return;e.preventDefault();el.setPointerCapture(e.pointerId);
 const k=key||(e.button===2?'l':'j');fingers.set(e.pointerId,k);pressed.add(k);
})}
for(const el of document.querySelectorAll('[data-key]'))touchKey(el,el.dataset.key);
touchKey(stage);stage.oncontextmenu=e=>e.preventDefault();energy.onclick=()=>{if(active())pressed.add('space')};
const pad=$('.pad');function stick(e){
 const b=pad.getBoundingClientRect(),f=b.width*.4,dx=(e.clientX-b.left-b.width*.5)/f,dy=(e.clientY-b.top-b.height*.5)/f;
 const vertical=matchMedia('(orientation:portrait)').matches,k=max(1,hypot(dx,dy));
 joy.x=(vertical?dy:dx)/k;joy.y=(vertical?-dx:dy)/k;
 $('.pad i').style.transform=`translate(${joy.x*91}%,${joy.y*91}%)`;
}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);joy.id=e.pointerId;stick(e)};
pad.onpointermove=e=>{if(joy.id===e.pointerId)stick(e)};
for(const evt of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(evt,e=>{
 fingers.delete(e.pointerId);if(joy.id===e.pointerId){joy.id=null;joy.x=joy.y=0;$('.pad i').style.transform=''}
});
function axes(){return [clamp(+down('d')-down('a')+joy.x,-1,1),clamp(+down('s')-down('w')+joy.y,-1,1)]}
// freeze and slow use unpaused wall time; gameplay timers use simulation time.
let freeze=0,slow=0,finisher=null,impacts=[];
function clearArena(){
 freeze=slow=0;finisher=null;impacts=[];
 Object.assign(P,{evade:null,counter:0,dodgeGlow:0,recoil:0,strike:null});
 supplies.clear();S.dry=0;foes=[];shots=[];dustFX=[];rings=[];labels=[];beams=[];warnings=[];notice=0;shake=0;
}
function setMode(next){
 mode=next;age=0;clearArena();pressed.clear();const air=mode==='air';
 hud.classList.toggle('flying',air);hud.hidden=!air&&mode!=='ground';
 $('#identity').textContent=air?'萨姆':'流萤';$('#phase').textContent=air?'完全燃烧':'地面作战';
 $('#up').textContent=air?'升降':'二段跳';$('#atk').textContent=air?'连射':'连击';$('#skill').textContent=air?'突击':'弧光斩';
 $('#up').previousElementSibling.textContent=air?'W S':'W';
 Object.assign(P,{dash:0,dashCd:0,cd:0,power:0,safe:1.5});
}
function start(){
 unlock();panel('');clearInput();document.body.classList.add('playing');paused=false;home.hidden=true;$('#pauseGame').hidden=false;
 S={fate:newFate(),time:0,score:0,ground:0,air:0,forms:0,combo:0,dodges:0,finalKills:0,record:0,chainTime:0,level:1,dry:0,nextShield:0};P={hp:5,maxHp:5,energy:0,shield:0};eliteAt=38;beat=beatWait=flash=0;
 syncRegion(0,false);archive.begin();land(false);say('go');last=performance.now();
}
function land(returning=true){
 setMode('ground');P.energy=0;P.finishResult=null;
 P.samCd=returning?samCooldown():0;
 Object.assign(P,{x:640,y:floorY,vx:0,vy:0,grounded:true,jumps:0,chain:0,dir:1,drop:0,motion:newHeroMotion()});spawn=1.7;
 if(returning){
  P.motion.wind=1.1;P.safe=2.3;
  tone(135,42,.21,.17,'triangle');tone(880,1320,.35,.045);
  announce('装甲解除  ·  返回地面');
 }
 else if(fullStart)charge(100);
 else announce('击破虫群  ·  积蓄能量');
 spawnGround(-1,'normal',207);spawnGround(1,'normal',1024);
}
function takeoff(){
 resetResolve();S.forms++;archive.unlock('armor');P.hp=min(P.maxHp,P.hp+1);setMode('rise');tone(70,900,1.6,.25,'triangle');say('sam');flash=.45;
}
function fly(){
 setMode('air');spawn=.48;Object.assign(P,{airVoiceUsed:false,x:0,y:0,bank:0,tilt:0,vx:0,vy:0,aimX:640,aimY:280,energy:100});
 spawnAir(0,0,26,'normal');spawnAir(.58,-.46,37,'normal');spawnAir(-.54,.4,33,'normal');
 flash=.84;announce('完全燃烧  ·  移动锁定目标');
 if(S.forms%3===0){
   const queen=spawnAir(0,-.35,34,'queen');queen.boss=true;queen.hp=queen.total=65+S.level*4;
   announce('虫群首领  ·  躲避红色锁定区');
 }
 // The first air frame can render before flight() runs.
 for(const e of foes)airPoint(e);
}
const descentTime=1.16;
function smoothStep(start,end,t){
 const u=clamp((t-start)/(end-start),0,1);
 return u*u*(3-2*u);
}
function descend(){
 // Carry the last flight pose through the camera turn, before setMode resets age.
 P.flightTime=age;
 setMode('fall');flash=0;
 tone(240,76,.68,.12);tone(523,1046,.44,.085,'sine',.48);tone(784,1568,.42,.05,'sine',.64);
}
function end(){
 archive.save();mode='over';clearInput();hud.hidden=true;$('#pauseGame').hidden=true;
 const record=S.score>best;best=max(best,S.score);try{localStorage.setItem(saveKey,String(best))}catch{}
 $('#recordLabel').textContent=record?'✦  新纪录  ·  NEW RECORD  ✦':'MISSION REPORT';$('#final').textContent=scoreString(S.score);
 $('#stats').replaceChildren();for(const [name,n] of [['生存时间',timeString(S.time)],['最高得分',scoreString(best)],['地面击破',S.ground],['空中击破',S.air],['装甲启动',S.forms],['最高连击',S.record],['极限闪避',S.dodges],['终结技击破',S.finalKills]]){
  const div=document.createElement('div'),v=document.createElement('b');v.textContent=n;div.textContent=name;div.append(v);$('#stats').append(div);
 }
 panel('result');tone(300,55,.85,.24);say('retry');
}
function announce(msg){banner=msg;notice=2.1}
// Keep the keyboard and touch indicators tied to the same skill, not DOM order.
function skillIndicator(id,key){
 const desktop=$(id),button=$(`#touch [data-key=${key}]`);
 const label=desktop.querySelector('small'),counter=button.querySelector('small');
 return (remaining,duration,alert=false)=>{
  const cooling=remaining>0;
  const value=cooling?seconds(remaining):alert?'闪避':'就绪';
  if(label.textContent===value&&desktop.dataset.duration===String(duration))return;
  desktop.dataset.duration=duration;
  label.textContent=value;counter.hidden=!cooling;
  counter.textContent=cooling?value.slice(0,-1):'';
  for(const el of [desktop,button]){
   el.classList.toggle('cooldown',cooling);
   el.classList.toggle('dodge-alert',alert);
   el.style.setProperty('--recovered',`${100*(1-remaining/duration)}%`);
  }
 };
}
const showDash=skillIndicator('#dash-key','k'),showPower=skillIndicator('#power-key','l');
function updateHud(canDodge=groundThreat()){
 const air=mode==='air',ready=samReady();
 // Keep achievement banners clear of the player on the raised central ledge.
 const medal=$('#medal-notice');
 if(medal.hidden)medal.style.left='';
 else if(!medal.style.left)medal.style.left=air?'50%':P.x>=640?'23%':'77%';
 $('#timer').textContent=timeString(S.time);$('#points').textContent=scoreString(S.score);$('#level').textContent=regions[region.index].name+'  ·  威胁 '+String(S.level).padStart(2,'0');
 $('#combo').textContent=S.combo>1?`${S.combo} 连击  ×${multiplier()}`:'';
 const health=`${P.hp}/${P.maxHp}`;
 if($('#hearts').dataset.hp!==health){
  $('#hearts').dataset.hp=health;$('#hearts').innerHTML=Array.from({length:P.maxHp},(_,i)=>`<i class="${i<P.hp?'':'out'}"></i>`).join('');
 }
 const shield=shieldTime();
 $('#protection').hidden=!shield;
 if(shield)$('#protection').textContent=`无敌  ${seconds(shield)}`;
 $('#percent').textContent=Math.ceil(P.energy)+'%';$('.bar div').style.width=P.energy+'%';energy.classList.toggle('ready',ready);
 energy.classList.toggle('cooldown',P.samCd>0);
 const space=matchMedia('(pointer:coarse)').matches?'点击':'空格';
 $('#phase').textContent=P.counter>0?`反击 ×2 · ${seconds(P.counter)}`:air?'完全燃烧':'地面作战';
 $('#charge').textContent=air?(age<=.9?'终结技准备中':`${space} · ${finishTier(P.energy).label}`):P.samCd>0?`萨姆冷却 ${seconds(P.samCd)}`:ready?`${space} · 启动萨姆`:'装甲能量';
 const resolve=$('#resolve'),f=S.fate;
 resolve.hidden=air||!f.levels.self||P.energy<100;
 if(!resolve.hidden)resolve.textContent=`增伤 +${f.layers*fateRules.damage}%　${Math.ceil(fateRules.wait-f.wait)}s`;
 showDash(P.dashCd,dashCooldown(),canDodge);
 showPower(P.power,air?cooldowns.airPower:cooldowns.groundPower);
}
function sparks(x,y,color,n=14){for(let i=0;i<n;i++){let a=random()*TAU,v=rand(45,390);dustFX.push({x,y,dx:cos(a)*v,dy:sin(a)*v,color,life:rand(.16,.62),size:rand(1.6,5)})}}
function pulse(x,y,col,size){rings.push({x,y,col,size,t:0})}
function popup(x,y,str,col){labels.push({x,y,str,col,t:.75})}
function multiplier(){return 1+min(4,floor(S.combo/8))}
const groundEnergy={normal:4,ram:5,spit:5,queen:12};
function announceReady(){
 announce('能量充满  ·  启动萨姆');
 for(let i=0;i<3;i++)tone(440*(1+i*.5),660*(1+i*.5),.38,.2,'sine',i*.1);
}
function charge(amount){
 const previous=P.energy,gain=amount*(1+S.fate.levels.light*fateRules.energy/100);
 P.energy=min(100,previous+gain);
 if(previous<100&&samReady())announceReady();
 return P.energy-previous;
}
function kill(e){
 if(!e.active)return;e.active=false;const air=mode==='air';S[mode]++;S.combo++;S.record=max(S.record,S.combo);S.chainTime=3.8;
 const value=e.boss?5000*multiplier():({normal:100,ram:160,spit:180,queen:900}[e.kind]+(air?40:0))*multiplier();S.score+=value;
 archive.kill();
 if(finisher){S.finalKills++;return}
 if(e.boss)battleLine('boss');
 else if(S.combo%10===0)battleLine(air?'airCombo':'combo');
 charge(air?(e.kind==='queen'?6:1.1):groundEnergy[e.kind]);
 supplies.drop(e);
 if(e.kind==='queen')slow=max(slow,.21);
 sparks(e.x,e.y,air?gold:mint,e.kind==='queen'?50:15);pulse(e.x,e.y,air?gold:mint,e.kind==='queen'?220:64);
 popup(e.x,e.y-22,'+'+value,air?gold:mint);tone(166,36,.23,.14,'triangle');
}
function hit(e,n,weight=0){
 if(!e.active)return;
 e.hp-=n*damageFactor();e.hit=.085;
 const heavy=weight===2,elite=e.kind==='queen'&&e.hp<=0;
 sparks(e.x,e.y,heavy?mint:'#ffe79f',heavy?12:5);
 impacts.push({x:e.x,y:e.y,heavy,angle:rand(-.85,.85),life:.14});
 // Take the strongest impact in a sweep, not one pause per enemy.
 const stop=elite?.076:heavy?.052:weight?.028:0;
 if(stop>freeze){
  freeze=stop;shake=max(shake,heavy?6:2);
  tone(heavy?185:340,55,.1,heavy?.16:.09,'triangle');
 }
 if(e.hp<=0)kill(e);
 else if(mode==='ground'&&e.kind!=='queen')e.x+=Math.sign(e.x-P.x)*(heavy?63:29);
}
function perfectDodge(){
 if(S.fate.levels.spark)P.power=0;
 P.evade=null;P.counter=2.5;P.dodgeGlow=.45;slow=.5;S.dodges++;
 const air=mode==='air',x=air?640+P.x*453:P.x,y=air?479+P.y*132:P.y-56;
 archive.dodge();battleLine(air?'airDodge':'dodge');
 charge(air?4:8);pulse(x,y,mint,air?208:135);sparks(x,y,mint,22);
 tone(740,1480,.16,.14);tone(1109,1661,.25,.08,'sine',.07);
}
function airDanger(touches){
 if(P.evade&&P.dash>dashTime-airWindow&&!shieldTime()&&touches(P.evade))perfectDodge();
 return touches(P);
}
// Decide from the incoming path *before* the dash changes facing or enemy steering.
// All distances use the 1280 x 720 simulation, not browser pixels.
const groundWindow=.18,dodgeMargin=5;
const bodyHit={offset:46,radius:21},shotHit={offset:45,radius:25};
function groundThreat(){
 if(mode!=='ground'||P.dashCd>0||P.dash>0||P.safe>0||shieldTime()>0)return false;
 const pose=dodgeBody(P,age);
 // Project existing movement, never the new dash velocity. The standing path
 // remains valid when the player lets go of movement to dodge backwards.
 const run=clamp(P.vx,-366,366),rise=P.grounded?0:P.vy;
 const body={x:P.x,y:P.y-bodyHit.offset,r:bodyHit.radius};
 function incoming(obj,vx,vy,time,hit){
  if(time<=0)return false;
  body.y=P.y-hit.offset;body.r=hit.radius;
  function crosses(part){
   const dx=obj.x-part.x,dy=obj.y-part.y,radius=obj.r+part.r;
   if(dx*dx+dy*dy<=radius*radius)return true;
   // Do not turn a receding projectile into a threat by chasing it.
   if(dx*vx+dy*vy>=0)return false;
   function pathHits(travelX,travelY){
    const length2=travelX**2+travelY**2;
    if(!length2)return false;
    const t=clamp(-(dx*travelX+dy*travelY)/length2,0,1);
    return (dx+travelX*t)**2+(dy+travelY*t)**2<=(radius+dodgeMargin)**2;
   }
   if(pathHits(vx*time,vy*time))return true;
   if(!run&&P.grounded)return false;
   const moveX=clamp(P.x+run*time,30,1250)-P.x;
   let moveY=P.grounded?0:clamp(P.y+(rise+1025*time)*time,135,floorY)-P.y;
   for(const [left,top,width] of ledges){
    if(P.y<=top&&P.x+moveX>=left-7&&P.x+moveX<=left+width+7)moveY=min(moveY,top-P.y);
   }
   return pathHits(vx*time-moveX,vy*time-moveY);
  }
  return crosses(body)||pose.some(crosses);
 }
 for(const a of shots){
  if(a.bad&&incoming(a,a.vx,a.vy,min(groundWindow,a.life),shotHit))return true;
 }
 for(const e of foes){
  if(!e.active)continue;
  if(e.wind>0||e.rush>0){
   const remaining=e.wind>0?groundWindow-e.wind:min(groundWindow,e.rush);
   if(incoming(e,e.vx,e.vy,max(0,remaining),bodyHit))return true;
  }else{
   const [vx,vy]=groundVelocity(e);
   if(incoming(e,vx,vy,groundWindow,bodyHit))return true;
  }
 }
 return false;
}
function attackBoost(){
 if(P.counter<=0)return 1;
 P.counter=0;tone(1050,520,.18,.13);return 2;
}
function hurt(){
 if(shieldTime()>0||P.safe>0||P.dash>0)return;S.combo=0;P.safe=1.38;P.recoil=.22;shake=11;tone(145,40,.29,.16,'sawtooth');
 if(mode==='air'){P.energy=max(0,P.energy-16);popup(640+P.x*435,410+P.y*140,'−16%',red);return}
 P.hp--;if(P.hp===1)battleLine('low');if(P.hp<=0&&!revive())end();
}
function kindOf(){
 if(S.time>=eliteAt){eliteAt=S.time+max(20,43-S.level*1.5);announce('警报  ·  精英真蛰虫');if(mode==='ground')battleLine('elite');return 'queen'}
 const a=random();return S.time>14&&a<.18?'spit':S.time>7&&a<.46?'ram':'normal';
}
function enemy(kind){
 const hp=({normal:2,ram:2,spit:3,queen:14}[kind]+floor((S.level-1)/3))*(mode==='air'?1.5:1);
 return {active:true,hp,total:hp,kind,hit:0,id:rand(0,20),age:0,wait:rand(1,2.2),r:kind==='queen'?63:31};
}
function spawnGround(from=random()<.5?-1:1,kind=kindOf(),start=from<0?-45:1325){
 const e=enemy(kind);Object.assign(e,{x:start,y:kind==='spit'||kind==='queen'?rand(180,327):rand(328,555),vx:0,vy:0,dir:-from,wind:0,rush:0});foes.push(e);
}
// Use the same steering for the pre-dash preview and the actual enemy step.
function groundVelocity(e){
 const dx=P.x-e.x,dy=P.y-44-e.y,d=hypot(dx,dy)||1,queen=e.kind==='queen';
 const speed=79+S.level*11+e.id*1.4;
 if(e.kind==='spit'||queen){
  const ax=clamp(P.x-(dx<0?-1:1)*(queen?310:240),100,1180),ay=clamp(P.y-170+sin(e.age*2)*80,162,460);
  return [clamp(ax-e.x,-speed,speed),clamp(ay-e.y,-speed,speed)];
 }
 return [dx/d*speed,dy/d*speed+sin(e.age*4+e.id)*24];
}
function groundFoe(e,dt){
 e.age+=dt;e.wait-=dt;e.hit-=dt;const dx=P.x-e.x,dy=P.y-44-e.y,d=hypot(dx,dy)||1,queen=e.kind==='queen';
 if(e.rush>0){e.rush-=dt;e.x+=e.vx*dt;e.y+=e.vy*dt}
 else if(e.wind>0){e.wind-=dt;if(e.wind<=0){e.rush=.48;tone(300,70,.21,.055)}}
 else{
  e.dir=dx<0?-1:1;
  if(e.kind==='ram'&&e.wait<=0&&d<470){e.wind=.73;e.vx=dx/d*740;e.vy=dy/d*740;e.wait=3.6}
  const [vx,vy]=groundVelocity(e);e.x+=vx*dt;e.y+=vy*dt;
  if(e.kind==='spit'||queen){
   if(e.wait<=0){const n=queen?2:0;for(let j=-n;j<=n;j++){
     const a=atan2(dy,dx)+j*.28,v=208+S.level*13;shots.push({x:e.x,y:e.y,vx:v*cos(a),vy:v*sin(a),bad:true,r:9,life:6});
   }e.wait=queen?1.65:2.65}
  }
 }
 e.x=clamp(e.x,-80,1360);e.y=clamp(e.y,110,567);
 if(hypot(e.x-P.x,e.y-P.y+bodyHit.offset)<e.r+bodyHit.radius){hurt();if(!queen&&!P.dash){e.x-=e.dir*64;e.y-=24}}
}
const dashTime=.17,airWindow=.13;
function dash(x,y){
 P.evade=mode==='air'&&P.safe<=0&&!shieldTime()?{x:P.x,y:P.y}:null;
 if(mode==='ground'&&groundThreat())perfectDodge();
 P.dash=dashTime;P.dashCd=dashCooldown();P.safe=max(.32,P.safe);P.dx=x;P.dy=y;shake=3;tone(640,65,.21,.11,'triangle');
}
function groundAttack(power){
 if(power){P.power=cooldowns.groundPower;P.safe=max(P.safe,.43)}
 else{P.cd=.29;P.chain=(P.chain+1)%3}
 const kind=power?3:P.chain;
 swingHero(P.motion,kind);
 // Resolve damage on the outward swing rather than freezing the wind-up pose.
 P.strike={kind};
 if(power)tone(110,920,.32,.14,'triangle');
 else tone(460+P.chain*90,90,.11,.084,'triangle');
}
function connectSwing(){
 const {kind}=P.strike;P.strike=null;
 const power=kind===3,third=kind===0;
 let boost=1;
 if(power){
  boost=attackBoost();pulse(P.x,P.y-48,mint,260);
  for(const e of foes)if(hypot(e.x-P.x,e.y-P.y+48)<265)hit(e,7*boost,2);
  shots=shots.filter(a=>!a.bad);
 }else{
  const close=foes.filter(e=>e.active&&abs(e.y-P.y+48)<96&&abs(e.x-P.x)<155).sort((a,b)=>abs(a.x-P.x)-abs(b.x-P.x));
  if(close.length&&abs(P.vx)<10)P.dir=Math.sign(close[0].x-P.x)||P.dir;
  const targets=close.filter(e=>(e.x-P.x)*P.dir>=-40);
  if(targets.length||third)boost=attackBoost();
  for(const e of targets)hit(e,(third?3:2)*boost,third||boost>1?2:1);
 }
 if(power||third){
  const count=power?2:1+S.fate.levels.ember;
  for(let i=0;i<count;i++){
   const d=power?(i?1:-1):P.dir;
   const lift=power?0:i*min(30,100/max(1,count-1));
   shots.push({x:P.x,y:P.y-(power?44:55)-lift,vx:d*(power?900:795),vy:power?-108:-lift*1.3,r:power?99:54,life:power?1.35:.53,damage:(power?5:2)*boost,hits:new Set()});
  }
 }
}
function ground(dt){
 const [x,y]=axes();const old=P.y,previousX=P.x;
 if(pressed.has('space')){
  if(samReady()){takeoff();return}
  if(P.samCd>0)announce(P.energy>=100?'能量已满  ·  等待萨姆冷却':'萨姆冷却中  ·  仍可积蓄能量');
 }
 if(pressed.has('k')&&P.dashCd<=0)dash(Math.sign(x)||P.dir,0);
 if(x)P.dir=Math.sign(x);
 if(pressed.has('w')&&P.jumps<2){P.vy=-790;P.jumps++;P.grounded=false;P.drop=0;pulse(P.x,P.y,mint,38);tone(450,960,.14,.08)}
 if(y>.55&&P.grounded&&P.y<floorY)P.drop=.2;
 P.drop-=dt;P.vx=P.dash>0?P.dx*1030:x*366;
 P.x=clamp(P.x+P.vx*dt,30,1250);P.vy+=dt*(y>.5?3400:2050);if(P.dash<=0)P.y+=P.vy*dt;
 if(P.y<135){P.y=135;P.vy=max(0,P.vy)}
 let resting=floorY;
 if(P.vy>=0&&P.drop<=0)for(let i=0;i<ledges.length;i++){
  const [a,h,w]=ledges[i];
  if((old<=previousTops[i]||old===h)&&P.x>=a-7&&P.x<=a+w+7)resting=min(h,resting);
 }
 if(P.y>=resting){P.y=resting;P.vy=P.jumps=0;P.grounded=true}else{P.grounded=false;P.jumps=max(1,P.jumps)}
 stepHeroMotion(P,dt,abs(P.x-previousX));
 if(P.strike&&P.motion.stroke.time>=.12)connectSwing();
 if(pressed.has('l')&&P.power<=0)groundAttack(true);
 else if(!P.strike&&(down('j')||pressed.has('j'))&&P.cd<=0)groundAttack(false);
 spawn-=dt;if(spawn<=0){spawn=max(.32,1.18-.072*S.level);if(foes.length<32)spawnGround()}
 for(const e of foes){if(e.active)groundFoe(e,dt);if(mode!=='ground')return}
 for(const a of shots){
  a.x+=a.vx*dt;a.y+=a.vy*dt;a.life-=dt;
  if(a.bad){
   if(hypot(a.x-P.x,a.y-P.y+shotHit.offset)<shotHit.radius+a.r&&!P.dash){hurt();a.life=0;if(mode!=='ground')return}
  }
  else for(const e of foes)if(!a.hits.has(e)&&abs(a.x-e.x)<e.r+22&&abs(a.y-e.y)<a.r+e.r){hit(e,a.damage);a.hits.add(e)}
 }
 foes=foes.filter(e=>e.active);shots=shots.filter(a=>a.life>0&&a.x>-100&&a.x<1380&&a.y<640);
}
function spawnAir(u=rand(-1.05,1.05),v=rand(-1,1),z=rand(36,50),kind=kindOf()){
 const e=enemy(kind);Object.assign(e,{u,v,z,x:640,y:278});foes.push(e);return e;
}
function airPoint(e){
 const k=1+e.z*.082;
 const [x,y,f]=project(e.u*2.86*k-P.x*.88,e.v*1.44*k-P.y*.33+.75,e.z);
 e.x=x;e.y=y;e.width=f*(e.boss?8:e.kind==='queen'?4.5:1.86);e.dist=hypot(x-P.aimX,y-P.aimY);
}
function flight(dt){
 const [u,v]=axes();
 if(P.energy>0&&pressed.has('space')&&age>.9){startFinisher();return}
 if(pressed.has('k')&&P.dashCd<=0)dash(u||v?u:P.x>0?-1:1,v);
 P.x=clamp(P.x+dt*(P.dash>0?P.dx*4.9:u*1.67),-1,1);P.y=clamp(P.y+dt*(P.dash>0?P.dy*5:v*2.04),-1,1);
 P.bank=mix(P.bank,u*.36,dt*7);P.tilt=mix(P.tilt,v*.26,dt*7);
 P.aimX=640+P.x*422;P.aimY=290+P.y*173;
 P.energy=max(0,P.energy-dt*(4+age*.12)*(1-fateRules.drain/100)**S.fate.levels.flame);if(P.energy<=0){descend();return}
 spawn-=dt;if(spawn<=0){spawn=max(.19,.57-S.level*.029);if(foes.length<32)spawnAir()}
 let lock=null;
 for(const e of foes){
   e.age+=dt;e.hit-=dt;e.z-=dt*(6.2+S.level*.6)*(e.kind==='ram'?1.57:e.kind==='queen'?.54:1);
   if(e.boss){e.z=max(23,e.z);e.u=sin(e.age*.95)*.93;e.v=-.38+sin(e.age*1.32)*.41}
   if(e.kind==='spit')e.u+=dt*cos(e.age*2.3)*.48;
   if(e.kind==='spit'||e.kind==='queen'){
     e.wait-=dt;
     if(e.wait<=0&&e.z>11){
       warnings.push({x:P.x,y:P.y,t:0,limit:e.boss?.88:1.16,source:e});
       e.wait=e.boss?1.65:3.3;tone(235,411,.21,.06);
     }
   }
   if(e.kind==='ram')e.u+=clamp(P.x-e.u,-.5,.5)*dt;
   airPoint(e);
   if(e.z<5.3&&!e.passed){e.passed=true;if(airDanger(p=>hypot(e.u-p.x,e.v-p.y)<(e.kind==='queen'?.68:.46)))hurt()}
   if(e.z<=1.6)e.active=false;
   if(!e.passed&&e.dist<125+e.width*.32&&(!lock||e.dist+e.z*3.6<lock.dist+lock.z*3.6))lock=e;
 }
 for(const w of warnings){
   w.t+=dt;
   if(w.t>=w.limit&&w.source.active){
     const x=640+w.x*453,y=479+w.y*132;
     pulse(x,y,red,115);sparks(x,y,red);beams.push({x:w.source.x,y:w.source.y,tx:x,ty:y,life:.23,bad:true});
     if(airDanger(p=>hypot((p.x-w.x)*453,(p.y-w.y)*132)<105))hurt();
   }
 }
 warnings=warnings.filter(w=>w.t<w.limit&&w.source.active);
 P.lock=lock;
 if(P.energy<=0){descend();return}
 if((down('j')||pressed.has('j'))&&P.cd<=0&&!(pressed.has('l')&&P.power<=0)){
   P.cd=.12;const x=lock?lock.x:P.aimX,y=lock?lock.y:P.aimY;
   for(const dir of [-1,1])beams.push({x:640+P.x*453+dir*61,y:479+P.y*132,tx:x,ty:y,life:.11});
   if(lock){const boost=attackBoost();hit(lock,2*boost,boost===2?2:0)}tone(650,180,.087,.046,'triangle');
 }
 if(pressed.has('l')&&P.power<=0){
   P.power=cooldowns.airPower;P.safe=1;tone(70,850,.4,.16,'triangle');
   const targets=foes.filter(e=>e.active&&!e.passed).sort((a,b)=>a.dist-b.dist).slice(0,6);
   if(targets.length)flash=.16;
   const boost=targets.length?attackBoost():1;
   for(const e of targets){
     beams.push({x:640+P.x*453,y:479+P.y*132,tx:e.x,ty:e.y,life:.38});hit(e,10*boost,2);
   }
 }
 foes=foes.filter(e=>e.active);foes.sort((a,b)=>b.z-a.z);
}
function update(dt){
 if(paused)return;
 if(finisher){updateFinisher(dt);pressed.clear();return}
 if(freeze>0){
  const held=min(dt,freeze);freeze-=held;dt-=held;
  if(dt<=0)return; // keep pressed edges buffered through hit stop
 }
 if(slow>0){slow=max(0,slow-dt);dt*=1-.68*smoothStep(0,.18,slow)}
 age+=dt;flash=max(0,flash-dt*1.9);shake=max(0,shake-dt*31);notice=max(0,notice-dt);
 if(mode==='rise'){if(age>=3.55)fly();pressed.clear();return}
 if(mode==='fall'){if(age>=descentTime)land();pressed.clear();return}
 S.time+=dt;archive.tick(dt);S.level=1+floor(S.time/19);S.chainTime-=dt;if(S.chainTime<=0)S.combo=0;
 for(const k of ['dash','dashCd','safe','shield','cd','power','counter','dodgeGlow','recoil'])P[k]=max(0,P[k]-dt);
 if(mode==='ground'&&P.samCd>0){
  P.samCd=P.samCd<=dt+1e-8?0:P.samCd-dt;
  if(samReady())announceReady();
 }
 tickResolve(dt);
 if(S.time+1e-8>=S.fate.next){
  S.time=max(S.time,S.fate.next);updateHud();offerFate();return;
 }
 syncRegion(S.time);
 supplies.update(dt);
 if(mode==='ground')ground(dt);else flight(dt);pressed.clear();if(!active())return;
 for(const p of impacts)p.life-=dt;
 impacts=impacts.filter(p=>p.life>0);
 for(const p of dustFX){p.life-=dt;p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy+=dt*240}
 for(const p of labels){p.t-=dt;p.y-=dt*65}
 for(const p of rings)p.t+=dt*2.4;for(const p of beams)p.life-=dt;
 dustFX=dustFX.filter(p=>p.life>0);rings=rings.filter(p=>p.t<1);labels=labels.filter(p=>p.t>0);beams=beams.filter(p=>p.life>0);music(dt);
}
function groundDraw(canDodge=false){
 groundScene(S.time,P.x);dodgeBackdrop(P.x,P.y-55);
 const returning=mode==='ground'&&S.forms>0&&age<.6;
 if(returning){g.save();g.globalAlpha=smoothStep(0,.2,age)}
 for(const e of foes){
  if(e.wind>0){g.save();g.setLineDash([13,8]);line(g,'#ff4564ba',4,e.x,e.y,e.x+e.vx*.48,e.y+e.vy*.48);g.restore();ring(g,e.x,e.y,49+sin(age*17)*6,red);text('!',e.x,e.y-49,29,'#ffcc8f')}
  if(e.rush>0)line(g,'#ff27568a',16,e.x,e.y,e.x-e.vx*.19,e.y-e.vy*.19);
  const width=e.r*3.45;insect(e.x,e.y,width,e.dir,age+e.id,e.kind,e.hit);
  if(e.hp<e.total||e.kind==='queen')hpBar(e,width*.67,e.r*1.3);
 }
 if(returning)g.restore();
 for(const s of shots){
  g.save();g.translate(s.x,s.y);g.globalCompositeOperation='lighter';
  if(s.bad){flare(g,0,0,24,'#fc1355');ring(g,0,0,9,'#ffa5bc',3);ring(g,0,0,4,'#ffccbf',7)}
  else{g.scale(Math.sign(s.vx),1);g.beginPath();g.arc(-s.r*.8,0,s.r*1.22,-1,1);g.arc(-s.r*1.45,0,s.r*1.57,.72,-.72,true);g.fillStyle=mint;g.shadowColor='#42ffea';g.shadowBlur=22;g.fill()}
  g.restore();
 }
 const ready=samReady();
 flare(g,P.x,P.y-39,90,mint,ready?.55:.18);
 if(ready){for(let i=0;i<7;i++)star(g,P.x+cos(age*3+i)*54,P.y-55+sin(age*4+i)*61,4,gold)}
 supplies.draw();
 // The knees absorb the impact during playable frames, never locking input.
 const brace=returning&&P.grounded&&!P.dash&&!P.motion.stroke?
  smoothStep(0,.075,age)*(1-smoothStep(.09,.38,age))*(1-P.motion.run):0;
 if(returning){releaseSparks(descentTime+age,640);landingLight(age)}
 if(P.strike?.kind===3){
  const windup=clamp(P.motion.stroke.time/.12,0,1);
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha=windup;
  ring(g,P.x,P.y-52,155-108*windup,mint,2);
  flare(g,P.x+P.dir*33,P.y-62,115,mint,.6);g.restore();
 }
 hero(P,age,brace);supplies.barrier(P.x,P.y-62,77);
 if(canDodge){
  const y=P.y-147;
  g.save();g.shadowColor='#6e4206';g.shadowBlur=6;
  flare(g,P.x,y,28,'#ffbc3c',.5);star(g,P.x,y,10,'#fff3bc');
  for(const side of [-1,1])line(g,gold,2,P.x+side*15,y,P.x+side*25,y);
  g.restore();
 }
}
function hpBar(e,w,y){
 rect(g,'#190f25',e.x-w/2-2,e.y-y-2,w+4,8);rect(g,e.kind==='queen'?gold:red,e.x-w/2,e.y-y,w*e.hp/e.total,4);
}
function flightDraw(){
 airScene(age,P.x,P.y);dodgeBackdrop(640+P.x*453,479+P.y*132);
 for(const e of foes){
  insect(e.x,e.y,e.width,e.x>640?-1:1,age+e.id,e.kind,e.hit,true);
  if(e.kind==='queen')hpBar(e,e.width*.8,e.width*.4);
  if(e.z<11&&!e.passed&&hypot(e.u-P.x,e.v-P.y)<.7){ring(g,e.x,e.y,e.width*.56,red,3);text('闪避',e.x,e.y-e.width*.58,16,'#ffcacf')}
 }
 supplies.draw();
 const cx=P.aimX,cy=P.aimY;
 if(P.lock?.active){
   const {x,y,width}=P.lock,r=clamp(width*.55,23,90);
   line(g,'#bffef775',1,cx,cy,x,y);
   for(let i=0;i<4;i++){g.beginPath();g.arc(x,y,r,i*TAU/4+.24,i*TAU/4+1.31);g.strokeStyle=gold;g.lineWidth=3;g.stroke()}
 }
 ring(g,cx,cy,26,'#d5ffffae',2);for(let i of [-1,1]){line(g,'white',2,cx+17*i,cy,cx+35*i,cy);line(g,'white',2,cx,cy+17*i,cx,cy+35*i)}star(g,cx,cy,4,mint);
 const x=640+P.x*453,y=479+P.y*132+sin(age*4)*4;
 if(P.dash>0)flare(g,x,y,240,mint,.52);
 if(P.dodgeGlow>0){
  g.save();g.globalAlpha=min(1,P.dodgeGlow*5);g.globalCompositeOperation='lighter';
  for(const d of [-1,1])for(let i=0;i<5;i++){
   const sx=x+d*(40+i*19),sy=y-32+i*11;
   line(g,'#93ffea85',3,sx,sy,sx-P.dx*168,sy-P.dy*117+35);
  }
  g.restore();
 }
 Mecha.draw(x,y,.94,P.bank,.28+P.tilt-.22*sin(Math.PI*P.recoil/.22),P.bank*.88,age);supplies.barrier(x,y,112);
 for(const b of beams){
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha=min(1,b.life*10);
  line(g,b.bad?'#ff295b99':'#22ffe573',10,b.x,b.y,b.tx,b.ty);line(g,b.bad?red:'#89fdec',3,b.x,b.y,b.tx,b.ty);flare(g,b.tx,b.ty,21,b.bad?red:mint);g.restore();
 }
 for(const w of warnings){
   const x=640+w.x*453,y=479+w.y*132;
   g.save();g.setLineDash([7,6]);line(g,'#ff3f73b0',2,w.source.x,w.source.y,x,y);ring(g,x,y,105,red,2);g.restore();
   ring(g,x,y,105*(1-w.t/w.limit),red,3);text('闪避',x,y-109,20,'#ffd0d8');
 }
}
function effects(){
 drawImpacts();
 g.save();g.globalCompositeOperation='lighter';
 for(const p of rings){g.globalAlpha=1-p.t;ring(g,p.x,p.y,p.size*(1-(1-p.t)**3),p.col,5*(1-p.t)+.6)}
 for(const p of dustFX){g.globalAlpha=min(1,p.life*4);line(g,p.color,p.size,p.x,p.y,p.x-p.dx*.033,p.y-p.dy*.033)}
 g.restore();g.save();g.shadowColor='#011425';g.shadowBlur=8;
 for(const l of labels){g.globalAlpha=min(1,l.t*4);text(l.str,l.x,l.y,22,l.col)}g.restore();
 if(P.dodgeGlow>0)drawDodgeTitle();
 else if(notice>0){g.save();g.globalAlpha=min(1,notice*2);const bg=g.createLinearGradient(430,0,850,0);bg.addColorStop(0,'#03173100');bg.addColorStop(.5,'#031731cf');bg.addColorStop(1,'#03173100');rect(g,bg,430,106,420,47);text(banner,640,137,20,'#fff9db');g.restore()}
 if(P.safe>1&&P.hp<P.maxHp&&age>2){const a=g.createRadialGradient(640,360,320,640,360,730);a.addColorStop(0,'#f22a4800');a.addColorStop(1,'#ff305e79');rect(g,a,0,0,1280,720)}
}
function landingLight(t){
 const fade=1-smoothStep(.04,.6,t),spread=1-(1-t/.6)**3;
 g.save();g.translate(640,floorY);g.globalCompositeOperation='lighter';g.globalAlpha=fade;
 g.save();g.scale(1,.115);flare(g,0,0,110+spread*190,mint,.75);
 ring(g,0,0,24+spread*242,'#b4fff3',4-3*spread);g.restore();
 for(const [u,v,z,k] of dust){
  if(k>.34)continue;
  const x=(u-.5)*(62+spread*420),y=-sin(t*4)*(10+v*66);
  star(g,x,y,1+z*2.6,k>.22?gold:mint);
 }
 g.restore();
}
function drawDescent(){
 const t=age,clock=P.flightTime+t,turn=smoothStep(0,.62,t);
 const skyFade=smoothStep(.12,.61,t),pullback=1-smoothStep(.43,descentTime,t);
 if(skyFade<1)airScene(clock,P.x,P.y,1+.4*smoothStep(0,.46,t));
 if(skyFade>0){
  // Match the original orbital view, or pull back around the new horizon.
  const zoom=1+.42*pullback;
  const orbital=region.index===0?1:region.from===0?1-region.blend:0;
  g.save();g.globalAlpha=skyFade;
  g.translate(814+(101*orbital-P.x*37)*pullback,237-(175*orbital+P.y*20)*pullback);
  g.scale(zoom,zoom);g.translate(-814,-237);
  groundScene(S.time+t-descentTime,640);g.restore();
 }
 // Arc from the actual air position to a brief apex, then accelerate to the floor.
 const side=P.x>0?-1:1,center=smoothStep(0,.88,t);
 const x=640+P.x*453*(1-center)+side*52*sin(Math.PI*center);
 const drop=clamp((t-.51)/(descentTime-.51),0,1);
 const y=mix(479+P.y*132+sin(P.flightTime*4)*4,260,smoothStep(0,.51,t))+(floorY-60-260)*drop*drop;
 const release=smoothStep(.5,.94,t),glow=sin(Math.PI*release);
 flare(g,x,y,180+glow*145,mint,.14+.4*glow);
 if(release>.47){
  const size=1+.62*(1-smoothStep(.58,descentTime,t));
  const motion=newHeroMotion();motion.air=1-smoothStep(.97,descentTime,t);motion.wind=1.1+.55*motion.air;
  g.save();g.translate(x,y);g.scale(size,size);g.imageSmoothingEnabled=true;
  hero({x:0,y:60,dir:1,motion},t-descentTime);g.restore();
 }
 if(release<1){
  const bank=P.bank*(1-turn)-side*.26*sin(Math.PI*turn);
  const scale=.94+.42*turn-.48*release;
  Mecha.draw(x,y,scale,bank,(.28+P.tilt)*(1-turn),mix(P.bank*.88,side*3.02,turn),clock,release);
 }
 if(release>0&&release<1){
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.88*glow**5;
  g.translate(x,y);g.scale(1,1.3);flare(g,0,0,169,'#8cfff1');flare(g,0,0,121,'#fff4d6');
  g.scale(1,.074);flare(g,0,0,335,'#9bfff4');g.restore();
 }
 releaseSparks(t,x);
}
function releaseSparks(t,x){
 // Each spark keeps its own birth time and trajectory, even on slow displays.
 g.save();g.globalCompositeOperation='lighter';
 for(const [u,v,z,k] of dust){
  const life=(t-.49-.4*v)/.69;
  if(life<=0||life>=1)continue;
  const dir=u<.5?-1:1,r=sin(Math.PI*life),col=k>.67?gold:mint;
  const px=x+dir*(34+abs(u-.5)*270+life*150)+sin(life*6+z*12)*28;
  const py=132+v*376-life*(60+z*170);
  g.globalAlpha=r;flare(g,px,py,6+z*10,col,.48);
  if(k>.55)star(g,px,py,(2+z*5)*r,col);
  else line(g,col,1+2*z,px,py,px-dir*(1-life)*14,py+(1-life)*18);
 }
 g.restore();
}
function transition(){
 if(mode==='fall'){
  drawDescent();
  drawFinishScore(P.finishResult,1-smoothStep(.44,.84,age));
  return;
 }
 const q=clamp((age-2.43)/1.05,0,1),ease=q*q*(3-2*q);
 airScene(age*2,0,0);
 if(age<.7){
  g.save();g.translate(640,360);g.scale(1+age*.65,1+age*.65);g.rotate(-.1*age);g.translate(-640,-360);groundDraw();g.restore();
  for(const [u,v,k] of dust){
   const a=age*8+k*7,x=u*1280,y=v*720;
   poly(g,'#aaffedb5',x,y,x+11*a,y-5*a,x+2,y-4);
  }
 }
 if(age<2.32){
  g.save();g.globalAlpha=clamp(age*3,0,1)*clamp((2.32-age)*2.4,0,1);rect(g,'#040c1bda',0,0,1280,720);
  g.save();poly(g,'#174662',-60,0,865,0,545,720,-60,720);g.clip();if(ignite.naturalWidth)g.drawImage(ignite,0,-190+age*85,855,1512);g.restore();
  line(g,mint,4,865,0,545,720);text('S A M    /    T Y P E   -   I V',1006,272,20,mint);
  text('火萤IV型-完全燃烧',1006,357,49);text(age<1.28?'我将……':'我将……点燃大海！',1006,421,25,gold);
  g.restore();
 }
 if(age>1.88){g.save();g.globalAlpha=clamp((age-1.88)*3,0,1);flare(g,640,369,490,mint,.45);Mecha.draw(640,346+123*ease,2.48-ease*1.51,-.08,.24*ease,Math.PI*(1-ease)-.12*(1-ease),age);g.restore()}
 const f=max(0,1-abs(age-.52)*4,1-abs(age-2.06)*4);if(f>0){g.globalAlpha=f;rect(g,'#edfffd',0,0,1280,720);g.globalAlpha=1}
}
function render(){
 if(finisher){drawFinisher();return}
 g.save();if(shake>0){g.translate(640+rand(-shake,shake),360+rand(-shake,shake));g.scale(1+shake/350,1+shake/350);g.translate(-640,-360)}
 if(mode==='rise'||mode==='fall')transition();else{
  const canDodge=groundThreat();
  if(mode==='ground')groundDraw(canDodge);else flightDraw();effects();updateHud(canDodge);
 }
 g.restore();if(flash>0){g.save();g.globalAlpha=flash;rect(g,'#edfffd',0,0,1280,720);g.restore()}
}
let last=performance.now(),lastMenu=0;
function frame(now){
 let dt=clamp((now-last)/1000,0,.09);last=now;
 if(mode==='home'){
  if(now-lastMenu>33){cover(now*.001);lastMenu=now}
 }else if(active()){
  // Bound simulation steps to prevent tunneling through platforms on slow displays.
  while(dt>0&&active()){const step=min(dt,1/90);update(step);dt-=step}
  if(active())render();
 }
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
