'use strict';
// Keep optional combat clips in the same media library as the main site.
const battleLines={
 dodge:['chapter3_3_firefly_154','chapterfinality1_5_firefly_102','chapter3_2_firefly_124'],
 low:['chapterfinality1_7_firefly_146','chapter3_26_firefly_106'],
 combo:['chapter3_2_firefly_195','chapterfinality1_7_firefly_137'],
 elite:['chapter3_20_firefly_162','chapterfinality1_6_firefly_188'],
 airDodge:['chapter3_8_sam_110','chapter3_6_sam_105'],
 airCombo:['chapter3_6_sam_104'],
 boss:['chapter3_4_firefly_126','chapter3_20_firefly_164']
};
const battleBase=['xn--qzw410c.wiki','www.xn--qzw410c.wiki','cyxil.github.io'].includes(location.hostname)
 ?'https://cdn.xn--qzw410c.wiki/audio/liuying/':'../audio/流萤/';
let voiceEnabled=true,voiceReady=0;
const previousClip={};
function battleLine(event){
 if(!sound||!voiceEnabled||paused||finisher||S.time<voiceReady||voice&&!voice.ended&&!voice.error)return;
 // Air dodges, combos and boss kills share one line per flight.
 if(mode==='air'&&P.airVoiceUsed)return;
 const pool=battleLines[event];
 const choices=pool.length>1?pool.filter(id=>id!==previousClip[event]):pool;
 const clip=choices[floor(random()*choices.length)];
 previousClip[event]=clip;
 if(mode==='air')P.airVoiceUsed=true;
 say(clip,battleBase);
}
function setupVoiceToggle(){
 const button=$('#voice-toggle');
 try{voiceEnabled=localStorage.getItem(saveKey+'-voice')!=='off'}catch{}
 function reflect(){
  button.title=voiceEnabled?'关闭角色语音':'开启角色语音';
  button.setAttribute('aria-label',button.title);
  button.setAttribute('aria-pressed',voiceEnabled);
 }
 reflect();
 button.onclick=()=>{
  voiceEnabled=!voiceEnabled;
  if(!voiceEnabled){voice?.pause();voice=null}
  try{localStorage.setItem(saveKey+'-voice',voiceEnabled?'on':'off')}catch{}
  reflect();
 };
}

function createArchive(){
 const key=saveKey+'-archive';
 const medals=[
  ['enter','初见萤火','第一次进入游戏','wing'],
  ['armor','格拉默铁骑','第一次变身萨姆','boost'],
  ['dream','不愿醒来的梦','单局存活 300 秒','rise','longest',300],
  ['self','为自己而活','开局不变身，存活 180 秒','strike','alone',180],
  ['sea','我将点燃大海','累计击破 1000 只虫子','cup','kills',1000],
  ['fate','命运并非无可违逆','单局完成 20 次极限闪避','boost','dodges',20],
  ['perfect','我是流萤','完整回应首页彩蛋的三个问题','wing']
 ];
 const data={kills:0,runs:0,longest:0,alone:0,dodges:0,unlocked:{}};
 const notices=[],notice=$('#medal-notice');
 let remaining=0,opener,dirty=false;
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved){
   for(const field of ['kills','runs','longest','alone','dodges']){
    if(Number.isSafeInteger(saved[field])&&saved[field]>=0)data[field]=saved[field];
   }
   for(const [id] of medals){
    const date=saved.unlocked?.[id];
    if(typeof date==='string'&&/^\d{4}\.\d{2}\.\d{2}$/.test(date))data.unlocked[id]=date;
   }
  }
 }catch{}
 function save(){
  if(!dirty)return;
  try{localStorage.setItem(key,JSON.stringify(data))}
  catch{$('#archive-storage').textContent='仅本次有效，浏览器未保存'}
  dirty=false;
 }
 function count(){
  for(const el of document.querySelectorAll('.archive-count'))el.textContent=`${Object.keys(data.unlocked).length} / ${medals.length}`;
 }
 function unlock(id){
  if(data.unlocked[id])return;
  const now=new Date(),pad=n=>String(n).padStart(2,'0');
  data.unlocked[id]=`${now.getFullYear()}.${pad(now.getMonth()+1)}.${pad(now.getDate())}`;
  dirty=true;save();count();
  if(mode!=='home')notices.push(medals.find(m=>m[0]===id)[1]);
 }
 function begin(){
  data.runs++;dirty=true;save();notices.length=0;remaining=0;notice.hidden=true;
 }
 function kill(){
  data.kills++;dirty=true;
  if(data.kills>=1000)unlock('sea');
  if(data.kills%10===0)save();
 }
 function dodge(){
  if(S.dodges<=data.dodges)return;
  data.dodges=S.dodges;dirty=true;
  if(data.dodges>=20)unlock('fate');
 }
 function tick(dt){
  const sec=floor(S.time);
  if(sec>data.longest){data.longest=sec;dirty=true;if(sec>=300)unlock('dream')}
  if(!S.forms&&sec>data.alone){data.alone=sec;dirty=true;if(sec>=180)unlock('self')}
  if(remaining>0){remaining-=dt;if(remaining<=0)notice.hidden=true}
  if(remaining<=0&&notices.length){
   notice.textContent='✦  成就解锁  ·  '+notices.shift();notice.hidden=false;remaining=2.6;
  }
 }
 function open(event){
  opener=event.currentTarget;
  const stats=[['最高得分',scoreString(best)],['作战次数',data.runs],['累计击破',data.kills],['最长生存',timeString(data.longest)]];
  $('#archive-summary').innerHTML=stats.map(([name,value])=>`<div><small>${name}</small><b>${value}</b></div>`).join('');
  $('#medals').replaceChildren();
  for(const [id,title,hint,icon,field,goal] of medals){
   const date=data.unlocked[id],item=document.createElement('li');
   const progress=field?` · ${min(data[field],goal)}/${goal}`:'';
   item.className=date?'earned':'locked';
   item.innerHTML=`<span class="seal"><svg><use href="#${icon}"/></svg></span><div><b>${date?title:'未揭晓'}</b><small>${hint}${date?'':progress}</small></div>`;
   if(date){const time=document.createElement('time');time.textContent=date;item.append(time)}
   $('#medals').append(item);
  }
  panel('archive');$('#archive').scrollTop=0;
 }
 function close(){panel(mode==='over'?'result':'');opener.focus({preventScroll:true})}
 for(const button of document.querySelectorAll('.archive-open'))button.onclick=open;
 $('#archive-close').onclick=close;
 window.addEventListener('pagehide',save);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
 count();unlock('enter');
 try{if(localStorage.getItem('firefly-memory-v1')==='perfect')unlock('perfect')}catch{}
 return {unlock,begin,kill,dodge,tick,save,close};
}
