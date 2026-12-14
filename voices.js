'use strict';

function createVoiceArchive(music, mediaBase = '') {
  const root = document.querySelector('#voice');
  const find = selector => root.querySelector(selector);
  const player = find('.voice-player');
  const line = find('#voice-line');
  const toggle = find('#voice-toggle');
  const seek = find('#voice-seek');
  const elapsed = find('#voice-elapsed');
  const total = find('#voice-total');
  const state = find('#voice-state');
  const clips = find('.voice-clips');
  const shuffle = find('#voice-shuffle');
  const template = find('#voice-template');
  const musicVolume = music.volume;
  const heard = new Set();
  const lastBatches = new Map();
  const batchSize = 4;
  let collection, audioBase, selected, audio, activeCard, frame;

  function clock(seconds) {
    const whole = Math.ceil(seconds);
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
  }

  function drawWave(container, peaks, step) {
    const bars = [];
    for (let i = 0; i < peaks.length; i += step) {
      const bar = document.createElement('i');
      const peak = Math.max(...Array.from(peaks.slice(i, i + step), hex => parseInt(hex, 16)));
      bar.style.height = `${8 + 92 * peak / 15}%`;
      bars.push(bar);
    }
    container.replaceChildren(...bars);
  }

  function progress(fraction) {
    const time = fraction >= 1 ? total.textContent : clock(Math.floor(fraction * selected.duration));
    if (elapsed.textContent !== time || fraction === 0) {
      elapsed.textContent = time;
      seek.setAttribute('aria-valuetext', `${time} / ${total.textContent}`);
    }
    seek.value = Math.round(fraction * 1000);
    const fill = `${fraction * 100}%`;
    player.style.setProperty('--played', fill);
    activeCard?.style.setProperty('--played', fill);
    // Sample the precomputed envelope; no extra requests or Web Audio permissions.
    const level = parseInt(selected.peaks[Math.floor(fraction * selected.peaks.length)] || '0', 16);
    root.style.setProperty('--level', level / 15);
  }

  function tick() {
    if (!audio || audio.paused || !audio.duration) return;
    progress(audio.currentTime / audio.duration);
    frame = requestAnimationFrame(tick);
  }

  function setState(label, playing = false) {
    cancelAnimationFrame(frame);
    root.classList.toggle('is-playing', playing);
    music.volume = playing ? musicVolume * .18 : musicVolume;
    state.textContent = label;
    toggle.setAttribute('aria-pressed', playing);
    toggle.setAttribute('aria-label', playing ? '暂停语音' : '播放语音');
    activeCard?.setAttribute('aria-pressed', playing);
    if (playing) tick();
  }

  function stop() {
    const old = audio;
    audio = null;
    if (old) {
      old.pause();
      old.removeAttribute('src');
      old.load();
    }
    setState('点击聆听');
    activeCard?.style.removeProperty('--played');
    activeCard = null;
  }

  function select(entry, card = null) {
    if (audio || activeCard) stop();
    selected = entry;
    // Very short FLAC streams may have no seekable frame beyond the start.
    seek.disabled = entry.duration < 1;
    seek.title = seek.disabled ? '不足一秒的语音仅支持从头播放' : '';
    activeCard = card;
    line.textContent = entry.text;
    total.textContent = clock(entry.duration);
    drawWave(find('.voice-track .voice-wave'), entry.peaks, 1);
    progress(0);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      line.animate([{opacity: .25}, {opacity: 1}], {duration: 320});
    }
  }

  function createAudio() {
    const clip = new Audio(audioBase + encodeURIComponent(selected.file));
    const start = Number(seek.value) / 1000;
    if (!seek.disabled && start > 0 && start < 1) clip.currentTime = start * selected.duration;
    clip.onplaying = () => {
      if (audio !== clip) return;
      heard.add(selected);
      activeCard?.classList.add('heard');
      setState('正在播放', true);
    };
    clip.onpause = () => {
      if (audio === clip && !clip.ended) setState('已暂停');
    };
    clip.onended = () => {
      if (audio !== clip) return;
      progress(1);
      setState('播放结束');
    };
    clip.onerror = () => {
      if (audio !== clip) return;
      audio = null;
      setState('播放失败，点击重试');
    };
    return clip;
  }

  function playOrPause() {
    if (audio?.ended && seek.disabled) {
      progress(0);
      audio = null;
    }
    if (!audio) audio = createAudio();
    const clip = audio;
    if (!clip.paused) {
      clip.pause();
      return;
    }
    if (clip.ended) progress(0);
    setState('正在加载…');
    clip.play().catch(error => {
      if (error.name !== 'AbortError') clip.onerror();
    });
  }

  toggle.onclick = line.onclick = playOrPause;
  seek.oninput = () => {
    if (seek.disabled) return;
    const fraction = Number(seek.value) / 1000;
    if (audio) audio.currentTime = fraction * (audio.duration || selected.duration);
    progress(fraction);
  };

  function clipButton(entry) {
    const button = template.content.firstElementChild.cloneNode(true);
    button.classList.toggle('heard', heard.has(entry));
    button.querySelector('.voice-text').textContent = entry.text;
    button.querySelector('.voice-duration').textContent = clock(entry.duration);
    drawWave(button.querySelector('.voice-wave'), entry.peaks, 2);
    button.onclick = () => {
      if (entry !== selected) select(entry, button);
      playOrPause();
      if (line.getBoundingClientRect().top < 0) player.scrollIntoView({block: 'center'});
    };
    return button;
  }

  // Shuffle before deduplication so alternate recordings can also be heard.
  function drawBatch(initial = false) {
    const pool = [...collection.entries];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const unique = [...new Map(pool.map(entry => [entry.text, entry])).values()];
    const previous = lastBatches.get(collection) || new Set();
    const fresh = unique.filter(entry => !previous.has(entry.text));
    const choices = fresh.concat(unique.filter(entry => previous.has(entry.text)));
    if (initial) select(choices.shift());
    else activeCard = null; // Changing recommendations must not interrupt the player.
    const batch = choices.filter(entry => entry.text !== selected.text).slice(0, batchSize);
    lastBatches.set(collection, new Set([selected, ...batch].map(entry => entry.text)));
    shuffle.hidden = unique.length <= batchSize + 1;
    find('.voice-more').hidden = !batch.length;
    clips.replaceChildren(...batch.map(clipButton));
  }

  function show(key) {
    stop();
    root.classList.toggle('moguang', key === 'moguang');
    for (const link of root.querySelectorAll('.voice-characters a')) {
      if (link.hash === location.hash) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    collection = window.voiceData?.[key];
    const empty = find('.voice-empty');
    empty.hidden = !!collection?.entries.length;
    player.hidden = find('.voice-more').hidden = !empty.hidden;
    if (!empty.hidden) {
      empty.textContent = collection ? `${collection.folder}的语音待收录` : '语音清单未加载，请刷新重试。';
      clips.replaceChildren();
      return;
    }
    const folder = mediaBase ? (key === 'moguang' ? 'moguang' : 'liuying') : collection.folder;
    audioBase = `${mediaBase}audio/${encodeURIComponent(folder)}/`;
    find('#voice-name').textContent = collection.folder;
    drawBatch(true);
  }

  shuffle.onclick = () => drawBatch();
  window.addEventListener('pagehide', stop);
  return {show, stop};
}
