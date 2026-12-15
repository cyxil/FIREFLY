'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const quotes = [
  '我想以「流萤」的身份，\n在这个世界上留下属于我的痕迹。',
  '如果明天还有时间，\n要不要再去一次秘密基地？',
  '愿每一只小小的萤火虫，\n都能飞向自己选择的黎明。',
  '我梦见一片焦土，一株破土而生的新蕊，\n它迎着朝阳绽放，向我低语呢喃。',
  '我最喜欢这家店的橡木蛋糕卷，\n每天都要吃一个！',
  '我想沐浴在光中的人，一定都会被那种温暖所吸引吧，\n就像无数追逐火焰的飞萤',
  '尽管这个世界并不真实，但这感受却无比珍贵，\n就像此时此刻',
  '人们为何选择沉睡。\n我想是因为害怕从梦中醒来',
  '还记得我和你说过的医疗舱吗？那就是萨姆，\n苍穹战线的格拉默铁骑，火萤四型战略强袭装甲，\n它是我生命的摇篮，是我诞生于世的意义',
  '大家好，我是流萤，嗯，也是一个喜欢到处冒险的普通女孩，\n希望在旅途的终点，每个人都能抵达向往的结局',
  '并非是命运塑造了我们，\n而是我们塑造了命运',
  '或许吧，但是，当再次邂逅的那天到来，\n我想我会假装我们素未谋面，再重新认识你一次，\n让一切，从头开始',
  '我和他有约定，重逢就在眼前，我没有理由不尽力而为，\n但我不会忘记，无论这个故事会如何结束，\n我都要让他笑着开始',
  '无论格拉默铁骑的身份，还是失熵症，都不仅仅是伤痕而已，\n正是这样的过去，教会我珍惜，催促我找寻，\n让我懂得如何去爱',
  '我赋予自己的名字是流萤，\n以前我还以为是我觉得自己和萤火虫很像，\n只是转瞬即逝的微光',
  '飞蛾扑火，不是渴望光芒，\n是要穿过火焰，点燃自己，发出最热烈的光',
  '我的命运不会坠入黑暗，\n我会自己照亮身边的所有',
  '火萤这种生物很神奇吧？\n它们或许会扑向火烛，或许会突然老化。\n但在那之前的每一个夜晚，它们的光芒会比星星更耀眼'
];
// The rare line is separate so adding normal quotes won't change its odds.
const memoryChance = 0.05;
const memoryQuote = document.createElement('button');
memoryQuote.type = 'button';
memoryQuote.id = 'memory-quote';
memoryQuote.setAttribute('aria-haspopup', 'dialog');
memoryQuote.setAttribute('aria-controls', 'memory');
memoryQuote.textContent = '烧绝净尽是格拉默铁骑的荣耀，\n正如「命运」，无可违逆；\n但在那之前，我仍有选择的权利。';

// Use the same no-repeat rule for manual changes and page reloads.
let lastQuote;
try { lastQuote = sessionStorage.getItem('firefly-last-quote'); } catch {}
function changeQuote() {
  if (lastQuote !== memoryQuote.textContent && Math.random() < memoryChance) {
    lastQuote = memoryQuote.textContent;
    $('#quote').replaceChildren(memoryQuote);
  } else {
    const choices = quotes.filter(text => text !== lastQuote);
    lastQuote = choices[Math.floor(Math.random() * choices.length)] ?? quotes[0];
    $('#quote').textContent = lastQuote;
  }
  try { sessionStorage.setItem('firefly-last-quote', lastQuote); } catch {}
}
changeQuote();
$('#change-quote').addEventListener('click', changeQuote);

const cover = window.covers?.dream || 'dream.webp';
const art = $('.art');
const coverImage = new Image();
coverImage.onload = () => {
  // Tall, phone-shaped covers need a lower focal point than the original artwork.
  art.classList.toggle('portrait', coverImage.naturalWidth / coverImage.naturalHeight < 0.6);
  art.style.setProperty('--pic', `url("${coverImage.src}")`);
};
coverImage.src = `assets/${encodeURIComponent(cover)}`;

function select(group, index) {
  $$(group+' button').forEach((button,i)=>{
    button.classList.toggle('active',i===index);
    button.setAttribute('aria-pressed',i===index);
  });
}
for (const [x,y,size] of [[5,34,4],[23,17,3],[34,70,4],[40,25,6],[28,84,7],[3,76,7],[51,78,3],[86,14,3],[93,58,7],[74,91,4],[58,10,2],[46,54,2],[82,74,4],[11,64,2],[98,29,4]]) {
  const light=document.createElement('i');
  light.style.cssText=`left:${x}%;top:${y}%;width:${size}px;height:${size}px`;
  $('#dust').append(light);
}

// Only published sites use R2. file:// and local development stay offline-capable.
const publishedHosts = ['xn--qzw410c.wiki', 'www.xn--qzw410c.wiki', 'cyxil.github.io'];
const mediaBase = publishedHosts.includes(location.hostname) ? 'https://cdn.xn--qzw410c.wiki/' : '';

// Ignore nested paths even when an older gallery index is cached.
const pictures = (window.photos || [])
  .filter(({path})=>!/[\\/]/.test(path))
  .map(({path:filename,thumb,width,height})=>{
    const name=encodeURIComponent(filename);
    const id='photos/'+name; // Keep the original localStorage keys across CDN migrations.
    const src=mediaBase ? mediaBase+'image/'+name : id;
    const thumbBase=mediaBase ? mediaBase+'image/thumbs/' : 'thumbs/';
    return {id,src,filename,width,height,thumb:thumb ? thumbBase+encodeURIComponent(thumb) : src};
  });

// Shuffle only once per page load, so likes and back navigation keep their order.
for(let i=pictures.length-1;i>0;i--) {
  const j=Math.floor(Math.random()*(i+1));
  [pictures[i],pictures[j]]=[pictures[j],pictures[i]];
}
let liked=new Set();
try {
  liked=new Set(JSON.parse(localStorage.getItem('firefly-stars')||'[]'));
} catch {}
let page, visible=[], current=0;
const onWall = () => page==='wall' || page==='likes';
const modal=$('#photo-viewer');
const grid=$('.grid');
const more=$('#more');
let columns=[], heights=[], rendered=0;
const hearts=new Map();
function mark(btn,photo) {
  const on=liked.has(photo.id);
  btn.setAttribute('aria-pressed',on);
  btn.setAttribute('aria-label',on?'取消收藏':'收藏');
}
function toggle(photo) {
  if(liked.has(photo.id)) liked.delete(photo.id); else liked.add(photo.id);
  try {localStorage.setItem('firefly-stars',JSON.stringify([...liked]));} catch {}
  if(modal.open) mark($('.caption .like'),photo);
  if(hearts.has(photo)) mark(hearts.get(photo),photo);
  if(page==='likes'&&!modal.open) renderWall();
}
const lazyImages=new IntersectionObserver(entries=>{
  for(const entry of entries) {
    if(!entry.isIntersecting) continue;
    const img=entry.target;
    img.src=img.dataset.thumb;
    lazyImages.unobserve(img);
  }
},{rootMargin:'600px 0px'});
function cardFor(photo,index) {
  const card=document.createElement('article');
  card.innerHTML='<button class="thumb"><img loading="lazy" decoding="async"></button><button class="like"><svg><use href="#heart"/></svg></button>';
  const img=card.querySelector('img');
  img.alt=`照片 ${index+1}`;
  img.style.aspectRatio=`auto ${photo.width||4}/${photo.height||5}`;
  img.dataset.thumb=photo.thumb;
  lazyImages.observe(img);
  card.querySelector('.thumb').onclick=()=>preview(index);
  const like=card.querySelector('.like');
  mark(like,photo);
  hearts.set(photo,like);
  like.onclick=()=>toggle(photo);
  return card;
}
// Append to the shortest column instead of rebalancing existing photos while scrolling.
const batches=new IntersectionObserver(entries=>{
  if(entries.some(entry=>entry.isIntersecting)&&onWall()) appendBatch();
},{rootMargin:'900px 0px'});
function appendBatch(size=40) {
  batches.unobserve(more);
  const end=Math.min(rendered+size,visible.length);
  const width=columns[0].clientWidth;
  const gap=parseFloat(getComputedStyle(grid).columnGap);
  while(rendered<end) {
    const photo=visible[rendered];
    const col=heights.indexOf(Math.min(...heights));
    columns[col].append(cardFor(photo,rendered));
    heights[col]+=Math.max(80,width*(photo.height||5)/(photo.width||4))+gap;
    rendered++;
  }
  if(rendered<visible.length) batches.observe(more);
}
function columnCount() {
  return Math.min(visible.length || 1,Number(getComputedStyle(grid).getPropertyValue('--columns')));
}
function renderWall(size=40) {
  const favorites=page==='likes';
  select('.filters',favorites?1:0);
  visible=favorites?pictures.filter(p=>liked.has(p.id)):pictures;
  $('.empty').hidden=visible.length>0;
  $('.empty span').textContent=favorites?'还没有收藏，点亮照片上的爱心，把喜欢的瞬间留在这里。':'照片墙还没有照片。';
  $('.empty a').hidden=!favorites;
  rendered=0;
  lazyImages.disconnect();
  hearts.clear();
  columns=Array.from({length:columnCount()},()=>document.createElement('div'));
  grid.style.setProperty('--shown',columns.length);
  heights=columns.map(()=>0);
  grid.replaceChildren(...columns);
  appendBatch(size);
}
new ResizeObserver(()=>{
  if(onWall()&&columns.length!==columnCount()) renderWall(Math.max(40,rendered));
}).observe(grid);

const picker=$('.story-picker');
document.addEventListener('click',e=>{
  if(!picker.contains(e.target) || e.target.closest('.story-options a')) picker.open=false;
});
document.addEventListener('focusin',e=>{
  if(!picker.contains(e.target)) picker.open=false;
});
picker.addEventListener('keydown',e=>{
  if(e.key==='Escape' && picker.open) {
    picker.open=false;
    picker.querySelector('summary').focus();
  }
});

// Keep existing #story/2 bookmarks; the second collection uses #story/moguang/2.
let collection, storyBase, chapters, chapter=0;
const chapterHash = i => i ? `${storyBase}/${i}` : storyBase;
function selectCollection(moguang) {
  const base=moguang?'#story/moguang':'#story';
  if(base===storyBase) return;
  storyBase=base;
  collection=moguang?moguangStories:stories;
  const name=moguang?'流萤·末光':'流萤';
  $('#story').classList.toggle('moguang',moguang);
  $('#story').setAttribute('aria-label',name+'的角色故事');
  $('.story-name b').textContent=name;
  chapters=collection.map(({title},i)=>{
    const link=document.createElement('a');
    link.href=chapterHash(i);
    link.setAttribute('aria-label',title);
    link.dataset.short=i?'故事'+title.slice(-1):'详情';
    link.innerHTML='<i aria-hidden="true"></i><span></span>';
    link.querySelector('span').textContent=title;
    return link;
  });
  $('.chapters').replaceChildren(...chapters);
}
function renderStory(index) {
  chapter=index;
  const story=collection[index];
  const text=$('.story-text');
  $('#story-title').textContent=story.title;
  $('#story-kind').textContent=story.kind || '';
  chapters.forEach((link,i)=>{
    if(i===index) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  text.replaceChildren();
  function paragraph(value,tag='p') {
    const p=document.createElement(tag);
    p.textContent=value;
    text.append(p);
  }
  // Standalone newlines separate passages; ignore them only in an empty chapter.
  if(story.paragraphs.some(value=>value.trim())) {
    for(const value of story.paragraphs) {
      if(value.trim()) {
        paragraph(value);
        continue;
      }
      for(const char of value) {
        if(char==='\n') text.append(document.createElement('br'));
      }
    }
  }
  if(story.summary) {
    paragraph('后续梗概','h3');
    for(const value of story.summary) paragraph(value);
  }
  if(!text.childElementCount) {
    paragraph('故事待补充');
    text.firstChild.className='story-empty';
  }
  text.scrollTop=0;
  for(const [link,target] of [[$('.story-prev'),index-1],[$('.story-next'),index+1]]) {
    link.hidden=!collection[target];
    if(!link.hidden) link.href=chapterHash(target);
  }
}
function route() {
  const hash=location.hash.slice(1);
  const storyRoute=hash.match(/^story(?:\/(moguang))?(?:\/(\d+))?$/);
  picker.open=false;
  const voiceRoute=hash.match(/^voice(?:\/(moguang))?$/);
  page=storyRoute?'story':voiceRoute?'voice':['wall','likes'].includes(hash)?hash:'home';
  modal.close();
  $('#home').hidden=page!=='home';
  $('#story').hidden=page!=='story';
  $('#gallery').hidden=!onWall();
  $('#voice').hidden=!voiceRoute;
  if(voiceRoute) voices.show(voiceRoute[1] || 'firefly');
  else voices.stop();
  const section=onWall()?'#wall':`#${page}`;
  $$('nav > a').forEach(a=>a.classList.toggle('active',a.hash===section));
  picker.querySelector('summary').classList.toggle('active',page==='story');
  if(onWall()) renderWall();
  if(storyRoute) {
    selectCollection(!!storyRoute[1]);
    const index=Number(storyRoute[2]);
    renderStory(collection[index]?index:0);
  }
  $$('.story-options a').forEach(link=>{
    if(page==='story' && link.hash===storyBase) link.setAttribute('aria-current','true');
    else link.removeAttribute('aria-current');
  });
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
$$('.filters button').forEach((btn,i)=>btn.onclick=()=>{location.hash=i?'likes':'wall'});

const original=$('.original');
const statusLabel=$('.load-state');
const download=$('.download');
// One request per CDN original. A blob URL supports both preview and cross-origin download.
let originalRequest, originalURL;
function releaseOriginal() {
  originalRequest?.abort();
  originalRequest=null;
  original.removeAttribute('src');
  download.removeAttribute('href');
  if(originalURL) URL.revokeObjectURL(originalURL);
  originalURL=null;
}
function showOriginal(photo,url,openOnly=false) {
  original.src=url;
  download.href=url;
  download.rel='noopener';
  download.target=openOnly?'_blank':'_self';
  download.title=openOnly?'打开原图后按 Ctrl + S 或右键另存为':'下载原图';
  download.lastChild.textContent=openOnly?'打开原图':'下载原图';
  if(openOnly) download.removeAttribute('download');
  else download.download=photo.filename;
}
async function loadOriginal(photo) {
  if(!mediaBase) return showOriginal(photo,photo.src,location.protocol==='file:');
  const request=originalRequest=new AbortController();
  download.lastChild.textContent='加载中…';
  try {
    const response=await fetch(photo.src,{signal:request.signal});
    if(!response.ok) throw new Error('Original unavailable');
    const data=await response.blob();
    if(request.signal.aborted) return;
    originalURL=URL.createObjectURL(data);
    showOriginal(photo,originalURL);
  } catch {
    // Even if CORS is unavailable, allow normal image display and manual saving.
    if(!request.signal.aborted) showOriginal(photo,photo.src,true);
  }
}
function preview(index) {
  current=(index+visible.length)%visible.length;
  const photo=visible[current];
  releaseOriginal();
  statusLabel.hidden=false;
  statusLabel.textContent='正在加载原图…';
  original.hidden=true;
  original.alt=`照片 ${current+1}`;
  original.onload=()=>{
    original.hidden=false;
    statusLabel.hidden=true;
  };
  original.onerror=()=>{ statusLabel.textContent='原图加载失败，请检查文件或网络'; };
  loadOriginal(photo);
  $('.caption span').textContent=`${current+1} / ${visible.length}`;
  mark($('.caption .like'),photo);
  if(!modal.open) modal.showModal();
}
$('.caption .like').onclick=()=>toggle(visible[current]);
modal.querySelector('.close').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal) modal.close()};
modal.onclose=()=>{
  if(modal.open) return;
  releaseOriginal();
  if(page==='likes'&&visible.some(p=>!liked.has(p.id))) renderWall(Math.max(40,rendered));
};
modal.querySelector('.prev').onclick=()=>preview(current-1);
modal.querySelector('.forward').onclick=()=>preview(current+1);
window.addEventListener('keydown',e=>{
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight') return;
  const dir=e.key==='ArrowLeft'?-1:1;
  if(modal.open) preview(current+dir);
  else if(page==='story' && !picker.open && !e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey && collection[chapter+dir]) {
    e.preventDefault();
    location.hash=chapterHash(chapter+dir);
  }
});
if(!document.fullscreenEnabled) $('.tools').classList.add('no-full');
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();

const music = $('#bgm');
const audioButton = $('#audio');
music.volume = 0.5;
function updateMusicButton() {
  const playing = !music.paused && !music.error;
  audioButton.setAttribute('aria-pressed', playing);
  audioButton.title = playing ? '暂停背景音乐' : '播放背景音乐';
  audioButton.setAttribute('aria-label', audioButton.title);
}
music.onplay = music.onpause = updateMusicButton;
audioButton.onclick = async () => {
  if (!music.paused) {
    music.pause();
    return;
  }
  try {
    await music.play();
  } catch (error) {
    if (error.name === 'AbortError') return;
    updateMusicButton();
    audioButton.title = '背景音乐播放失败，点击重试';
    audioButton.setAttribute('aria-label', audioButton.title);
  }
};

const voices = createVoiceArchive(music,mediaBase);
route();
