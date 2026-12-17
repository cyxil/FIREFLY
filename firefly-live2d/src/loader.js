import { createElement, Sparkles, Smile, Cat, Glasses, Music2, Flame, Square, RotateCcw, EyeOff } from 'lucide';
import css from './widget.css';

const script = document.currentScript;
const base = new URL('.', script.src);
const options = script.dataset;
const lines = [
  ['archive_firefly_1', '嗨，又见面啦…我的意思，很高兴见到你。和往常一样，叫我「流萤」吧。'],
  ['chapter3_2_firefly_135', '我最喜欢这家店的橡木蛋糕卷，每天都要吃一个。'],
  ['chapter3_17_firefly_103', '这可真是…令人意外。'],
  ['chapter3_3_firefly_177', '这里是游客不会踏足的拓荒地，所以不像市中心那样热闹…但我很喜欢这种僻静的气氛。'],
  ['chapter3_17_firefly_146', '…谢谢你。'],
  ['chapter3_20_firefly_106', '大家好，我是流萤，嗯…也是一个喜欢到处冒险的普通女孩。']
];

function mount() {
  if (window.FireflyLive2D) return;
  const host = document.createElement('div');
  host.id = 'firefly-live2d';
  const root = host.attachShadow({ mode: 'open' });
  const $ = selector => root.querySelector(selector);
  root.innerHTML = `<style>${css}</style>
    <button id="restore" hidden></button>
    <section aria-label="流萤看板娘" hidden>
      <div id="stage" tabindex="0" role="button" aria-label="和流萤说话"></div>
      <div id="bubble" role="status" hidden></div>
      <div id="actions" role="group" aria-label="与流萤互动"></div>
    </section>`;
  const controller = new AbortController();
  const listen = (el, event, handler) => el.addEventListener(event, handler, { signal: controller.signal });
  const voice = new Audio();
  const panel = $('section'), stage = $('#stage'), bubble = $('#bubble'), menu = $('#actions');
  const storageKey = `firefly-widget:${base.pathname}:`;
  function read(key) { try { return localStorage.getItem(storageKey + key); } catch { return null; } }
  function save(key, value) { try { localStorage.setItem(storageKey + key, value); } catch {} }
  let muted = read('muted') === 'true';
  let frame, viewer, loading, drag, bubbleTimer, motion = 0, face = 0, line = 0;
  let ears = false, glasses = false;
  let position = null;
  try {
    const saved = JSON.parse(read('position'));
    if (Number.isFinite(saved?.x) && Number.isFinite(saved?.y)) position = saved;
  } catch { /* Ignore invalid preferences. */ }
  const mobile = matchMedia('(max-width: 640px)');
  const width = Math.max(160, Math.min(Number(options.width) || 288, 640));
  host.style.setProperty('--ff-width', `${width}px`);
  if (options.side === 'left') host.classList.add('left');
  document.body.append(host);

  function button(el, icon, label, action) {
    el.replaceChildren(createElement(icon));
    el.title = label;
    el.setAttribute('aria-label', label);
    el.onclick = action;
  }
  function fitBubble() {
    if (bubble.hidden) return;
    const box = panel.getBoundingClientRect();
    bubble.classList.toggle('below', box.top < bubble.offsetHeight + 8 && innerHeight - box.bottom >= bubble.offsetHeight);
    bubble.style.translate = '';
    const rect = bubble.getBoundingClientRect();
    const x = Math.max(8 - rect.left, Math.min(0, document.documentElement.clientWidth - rect.right - 8));
    bubble.style.translate = `${x}px ${Math.max(0, 8 - rect.top)}px`;
  }
  // Keep the model and its toolbar together, even across viewport changes.
  function place(left, top) {
    if (panel.hidden) return;
    const box = panel.getBoundingClientRect();
    const maxX = Math.max(0, document.documentElement.clientWidth - box.width);
    const maxY = Math.max(0, innerHeight - box.height);
    const clamp = n => Math.max(0, Math.min(1, n));
    if (left !== undefined) {
      position = { x: clamp(left / (maxX || 1)), y: clamp(top / (maxY || 1)) };
    }
    host.style.inset = position ? `${clamp(position.y) * maxY}px auto auto ${clamp(position.x) * maxX}px` : '';
    fitBubble();
  }
  function say(text, duration = 4200) {
    clearTimeout(bubbleTimer);
    bubble.textContent = text;
    bubble.hidden = !text;
    fitBubble();
    if (duration) bubbleTimer = setTimeout(() => { bubble.hidden = true; }, duration);
  }
  function refresh() {
    $('#ears').setAttribute('aria-pressed', ears);
    $('#glasses').setAttribute('aria-pressed', glasses);
    button($('#song'), motion === 1 ? Square : Music2, motion === 1 ? '停止' : '唱歌', () => play('song'));
  }
  function setMuted(value) {
    muted = !!value;
    voice.muted = muted;
    viewer?.mute(muted);
    save('muted', muted);
    refresh();
  }
  function stop() {
    voice.pause();
    if (motion) {
      motion = 0;
      viewer?.motion(0);
    }
  }
  function play(action) {
    if (!viewer) return false;
    const previous = motion;
    stop();
    say('');
    switch (action) {
      case 'talk': {
        const [file, text] = lines[line++ % lines.length];
        say(text, Math.max(3500, text.length * 230));
        if (!muted) {
          voice.src = new URL(`voices/${file}.flac`, base);
          voice.play().catch(e => { if (e.name !== 'AbortError') console.warn(e); });
        }
        break;
      }
      case 'face': face = face < 4 ? 10 : face - 1; break;
      case 'ears': ears = !ears; break;
      case 'glasses': glasses = !glasses; break;
      case 'reset':
        face = line = 0;
        ears = glasses = false;
        position = null;
        save('position', 'null');
        place();
        break;
      case 'song':
      case 'ignite': {
        if (action === 'song' && previous === 1) break;
        face = 0;
        const index = motion = action === 'song' ? 1 : 2;
        say(index === 1 ? '♫ 使一颗心免于哀伤' : '我将，点燃星海！', 2600);
        viewer.motion(index, () => {
          if (motion === index) { motion = 0; refresh(); }
        });
        viewer.mute(muted);
        break;
      }
      default: return false;
    }
    viewer.express(face, ears, glasses);
    refresh();
    return true;
  }

  function load(doc, file) {
    return new Promise((resolve, reject) => {
      const tag = doc.createElement('script');
      tag.src = new URL(file, base);
      tag.onload = resolve;
      tag.onerror = () => reject(new Error(`Failed to load ${tag.src}`));
      doc.head.append(tag);
    });
  }
  async function openFrame(target) {
    const doc = target.contentDocument;
    const baseTag = doc.createElement('base');
    baseTag.href = base.href;
    doc.head.append(baseTag);
    doc.body.style.cssText = 'margin:0;overflow:hidden;background:transparent';
    const canvas = doc.createElement('canvas');
    canvas.style.cssText = 'display:block;width:100vw;height:100vh';
    doc.body.append(canvas);
    try {
      await Promise.all([load(doc, 'vendor/live2dcubismcore.min.js'), load(doc, 'model.js')]);
      if (target !== frame) return false;
      await load(doc, 'vendor/viewer.js');
      if (target !== frame) return false;
      const runtime = await target.contentWindow.startViewer(canvas);
      if (target !== frame) return false;
      viewer = runtime;
      viewer.express(face, ears, glasses);
      canvas.addEventListener('webglcontextlost', () => { if (target === frame) fail(); });
      host.classList.add('ready');
      if (!mobile.matches) say('嗨，又见面啦！', 3500);
      return true;
    } catch (error) {
      if (target === frame) { console.error('[Firefly]', error); fail(); }
      return false;
    }
  }
  function show() {
    if (frame || !host.isConnected) return loading;
    $('#restore').hidden = true;
    panel.hidden = false;
    place();
    frame = document.createElement('iframe');
    frame.title = '流萤 Live2D';
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
    stage.append(frame);
    loading = openFrame(frame);
    return loading;
  }
  function hide() {
    if (frame) save('position', JSON.stringify(position));
    frame = null;
    loading = null;
    drag = null;
    stop();
    viewer?.dispose();
    viewer = null;
    stage.replaceChildren();
    host.classList.remove('ready');
    host.style.inset = '';
    panel.hidden = true;
    $('#restore').hidden = false;
    clearTimeout(bubbleTimer);
    bubble.hidden = true;
    refresh();
    button($('#restore'), Sparkles, '唤回流萤', () => show());
  }
  function fail() {
    hide();
    button($('#restore'), RotateCcw, '流萤加载失败，点击重试', () => show());
  }
  function destroy() {
    hide();
    controller.abort();
    host.remove();
    if (window.FireflyLive2D === api) delete window.FireflyLive2D;
  }

  for (const [key, icon, title] of [
    ['face', Smile, '换表情'], ['glasses', Glasses, '墨镜'], ['ears', Cat, '猫耳'],
    ['ignite', Flame, '点燃心海'], ['song', Music2, '唱歌'], ['reset', RotateCcw, '复原'], ['hide', EyeOff, '隐藏']
  ]) {
    const el = document.createElement('button');
    el.id = key;
    menu.append(el);
    button(el, icon, title, () => key === 'hide' ? hide() : play(key));
  }
  listen(window, 'resize', () => place());
  listen(document, 'pointermove', e => {
    if (!viewer || !e.isPrimary) return;
    const box = stage.getBoundingClientRect();
    viewer.look(e.clientX - box.left, e.clientY - box.top);
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    place(drag.left + dx, drag.top + dy);
  });
  stage.onpointerdown = e => {
    if (!viewer || !e.isPrimary || e.button !== 0) return;
    stage.setPointerCapture(e.pointerId);
    const { left, top } = panel.getBoundingClientRect();
    drag = { x: e.clientX, y: e.clientY, left, top };
  };
  stage.onlostpointercapture = () => { drag = null; };
  stage.onpointerup = e => {
    if (!drag || drag.moved || !e.isPrimary) return;
    play('talk');
  };
  stage.onkeydown = e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play('talk'); }
  };
  const api = window.FireflyLive2D = {
    show, hide, destroy, play, setMuted,
    get ready() { return loading || Promise.resolve(false); },
    get visible() { return !!frame; },
    toggleCatEars: () => play('ears'), toggleSunglasses: () => play('glasses'),
    getAccessories: () => ({ catEars: ears, sunglasses: glasses }),
    randomAction: () => play(['talk', 'face', 'ears', 'glasses', 'ignite'][Math.floor(Math.random() * 5)])
  };
  hide();
}

if (document.body) mount();
else document.addEventListener('DOMContentLoaded', mount, { once: true });
