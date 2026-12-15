'use strict';
// 改名只需改 name，id 是效果标识。onceShown 限制出现次数，unique 限制选取次数。
const fateRules={interval:60,energy:10,dash:15,hpLimit:7,drain:20,samSeconds:2,
 entropyCost:2,entropyDamage:80,reviveShield:3,bonus:2,wait:30,damage:20,shield:5};
const fateCards=[
 {id:'light',name:'萤火微光',tier:0,desc:`击破、闪避和补给获得的能量提高 ${fateRules.energy}%。`,
  art:'M32 5 Q35 28 54 30 Q35 32 32 57 Q29 32 10 30 Q29 28 32 5Z M12 10v10 M7 15h10 M51 43v12 M45 49h12'},
 {id:'meteor',name:'流星划夜',tier:0,desc:`冲刺冷却时间降低 ${fateRules.dash}%。`,
  art:'M6 50 30 26 M19 54 36 37 M8 35 23 20 M42 6l4 12 12 4-12 4-4 12-4-12-12-4 12-4Z'},
 {id:'cake',name:'橡木蛋糕卷',tier:0,desc:`生命上限和当前生命各增加 1 点，上限最多 ${fateRules.hpLimit} 点。`,
  eligible:()=>P.maxHp<fateRules.hpLimit,
  art:'M22 51a16 16 0 1 1 16-16v16H22 M23 28a7 7 0 1 0 7 7 M15 20l17-9c12-7 26 4 26 16v14L38 51 M38 36l20-10 M45 33v6 M51 30v4'},
 {id:'ember',name:'余烬',tier:1,desc:'流萤普攻第三段额外释放一道剑气。',
  art:'M53 6Q33 40 7 43Q38 46 53 6Z M56 22Q43 50 15 54Q48 57 56 22Z'},
 {id:'flame',name:'不熄之焰',tier:1,desc:`萨姆持续燃烧的能量消耗降低 ${fateRules.drain}%。`,
  art:'M33 5C38 22 15 21 20 35Q13 31 14 23C-1 56 45 71 54 41Q59 28 45 17Q46 29 39 32Q46 18 33 5Z M33 35Q17 52 33 56Q47 53 33 35Z'},
 {id:'armor',name:'格拉默铁骑',tier:1,desc:`萨姆变身冷却减少 ${fateRules.samSeconds} 秒，对当前冷却也生效。`,
  eligible:()=>samCooldown()>0,art:'M32 5 53 14 50 40 32 58 14 40 11 14Z M20 20l12 7 12-7 M21 31l11 7 11-7 M32 38v10'},
 {id:'spark',name:'刹那花火',tier:1,unique:true,desc:'极限闪避成功时，立即重置强击冷却。',
  art:'M38 4 12 36h17l-5 24 28-36H34Z M12 12l6 6 M6 23l6 1 M49 43l6 6 M53 37l6 1'},
 {id:'entropy',name:'失熵症',tier:2,desc:`生命上限降低 ${fateRules.entropyCost} 点，两种形态的伤害提高 ${fateRules.entropyDamage}%。`,
  eligible:()=>P.maxHp>fateRules.entropyCost,art:'M13 8h38 M13 56h38 M18 8q0 17 14 24Q18 40 18 56 M46 8q0 17-14 24 14 9 14 24 M23 18h18 M23 50l9-7 9 7 M32 33v4'},
 {id:'revive',name:'向死而生',tier:2,onceShown:true,desc:`受到致命伤时满血复活一次，并获得 ${fateRules.reviveShield} 秒无敌。`,
  art:'M32 55C21 47 4 31 7 19Q13 3 32 17Q51 3 57 19C60 31 43 47 32 55Z M5 33h15l7-10 8 19 7-9h17'},
 {id:'ocean',name:'直到死亡，燃烧殆尽',tier:2,unique:true,desc:'萨姆终结技的剩余能量得分加成翻倍，不影响基础得分。',
  art:'M5 39q7-7 14 0t14 0t14 0t13 0 M5 49q7-7 14 0t14 0t14 0t13 0 M32 5l4 12 11 4-11 4-4 10-4-10-11-4 11-4Z'},
 {id:'self',name:'为自己而活',tier:2,unique:true,desc:`满能量不变身，每 ${fateRules.wait} 秒流萤伤害 +${fateRules.damage}%，无敌 ${fateRules.shield} 秒。可累积，变身后重置。`,
  art:'M32 33Q23 11 5 10Q9 35 32 33Q55 35 59 10Q41 11 32 33Z M32 34Q6 29 11 50Q26 51 32 34Q38 51 53 50Q58 29 32 34Z M32 36v21 M32 12v9 M28 16h8'}
];
const fateNames=Object.fromEntries(fateCards.map(c=>[c.id,c.name]));
function newFate(){
 return {next:fateRules.interval,levels:Object.fromEntries(fateCards.map(c=>[c.id,0])),
  seen:new Set(),choices:null,revived:false,wait:0,layers:0,ward:0};
}
function dashCooldown(){return cooldowns.dash*(1-fateRules.dash/100)**S.fate.levels.meteor}
function samCooldown(){return max(0,cooldowns.sam-fateRules.samSeconds*S.fate.levels.armor)}
function damageFactor(){
 const f=S.fate;
 return (1+f.levels.entropy*fateRules.entropyDamage/100)*(mode==='ground'?1+f.layers*fateRules.damage/100:1);
}
function revive(){
 const f=S.fate;
 if(!f.levels.revive||f.revived)return false;
 f.revived=true;P.hp=P.maxHp;P.shield=fateRules.reviveShield;P.recoil=0;
 pulse(P.x,P.y-50,gold,220);sparks(P.x,P.y-52,mint,32);tone(440,1320,.55,.16);
 announce(`${fateNames.revive}  ·  生命已恢复`);return true;
}
function resetResolve(){
 const f=S.fate;
 f.ward=f.layers=f.wait=0;
}
function shieldTime(){return max(P.shield,S.fate.ward)}
function tickResolve(dt){
 const f=S.fate;
 f.ward=max(0,f.ward-dt);
 if(mode!=='ground'||!f.levels.self||P.energy<100)return;
 f.wait+=dt;
 if(f.wait+1e-8<fateRules.wait)return;
 f.wait=max(0,f.wait-fateRules.wait);f.layers++;
 f.ward=fateRules.shield;
 pulse(P.x,P.y-50,mint,160);tone(660,1320,.32,.11);
 announce(`${fateNames.self}  ·  伤害 +${f.layers*fateRules.damage}%`);
}
function eligibleFates(){
 const f=S.fate;
 return fateCards.filter(c=>!(c.onceShown&&f.seen.has(c.id))&&!(c.unique&&f.levels[c.id])&&(!c.eligible||c.eligible()));
}
function drawFate(){
 const pool=eligibleFates();
 const choices=[];
 while(choices.length<3&&pool.length){
  const [card]=pool.splice(floor(random()*pool.length),1);
  choices.push(card);if(card.onceShown)S.fate.seen.add(card.id);
 }
 return choices;
}
function applyFate(id){
 const f=S.fate;
 f.levels[id]++;
 if(id==='cake'){P.maxHp++;P.hp++}
 if(id==='entropy'){P.maxHp-=fateRules.entropyCost;P.hp=min(P.hp,P.maxHp)}
 if(id==='meteor')P.dashCd*=1-fateRules.dash/100;
 if(id==='armor')P.samCd=max(0,P.samCd-fateRules.samSeconds);
}
function offerFate(){
 const f=S.fate;
 f.choices=drawFate();
 const destination=regionAt(f.next);
 $('#fate-time').textContent=timeString(f.next)+(destination!==region.index?'　·　前往 '+regions[destination].name:'');
 f.next+=fateRules.interval;
 const row=$('#fate-cards');row.replaceChildren();
 for(const [index,card] of f.choices.entries()){
  const btn=document.createElement('button');
  btn.className='fate-card tier-'+card.tier;btn.type='button';btn.dataset.id=card.id;
  const tag=card.onceShown?'仅出现一次':card.unique?'限选一次':`第 ${f.levels[card.id]+1} 层`;
  btn.innerHTML=`<span class="fate-rarity">${['稀有','史诗','传说'][card.tier]}　·　${tag}</span>
   <span class="fate-icon"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="${card.art}"/></svg></span>
   <strong>${card.name}</strong><span class="fate-desc">${card.desc}</span>
   <span class="fate-key"><kbd>${index+1}</kbd> 选择</span>`;
  btn.onclick=()=>chooseFate(index);row.append(btn);
 }
 pause('fate');
}
function chooseFate(index){
 const f=S.fate,card=f.choices?.[index];
 if(!card||!paused)return;
 f.choices=null;applyFate(card.id);pause();
 updateHud();tone(660,1120,.28,.12);announce(`获得强化  ·  ${card.name}`);
}
function showFateSummary(){
 const f=S.fate,list=$('#fate-list');list.replaceChildren();
 for(const card of fateCards){
  const level=f.levels[card.id];if(!level)continue;
  const item=document.createElement('li');item.className='tier-'+card.tier;
  let state=level>1?` ×${level}`:'';
  if(card.id==='revive')state=f.revived?' · 已使用':' · 可用';
  if(card.id==='self')state=` · ${f.layers} 层`;
  item.innerHTML=`<b>${card.name}${state}</b><small>${card.desc}</small>`;list.append(item);
 }
 list.hidden=!list.childElementCount;
 $('#fate-next').textContent=`下次抉择　${timeString(f.next)}`;
}
