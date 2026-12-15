'use strict';
(() => {
  const questions = [
    { prompt: '告诉我，过去，你是什么人？', answer: '格拉默铁骑' },
    { prompt: '现在呢？', answer: '星核猎手' },
    { prompt: '那么往后，你要成为谁？', answer: '往后，我要成为流萤，为自己而活，直到死亡，燃烧殆尽', keyword: '流萤' }
  ];
  const normalize = text => text.normalize('NFKC').replace(/[\p{P}\s]/gu, '');
  const key = 'firefly-memory-v1';
  const offline = location.protocol === 'file:';
  const dialog = $('#memory'), form = $('#memory-quiz');
  const passage = $('#memory-passage');
  const input = $('#memory-answer'), message = $('#memory-message');
  const steps = $$('.memory-steps li');
  let result, index, perfect, frame, resumeMusic = false;

  const shortcut = $('#memory-star');
  function syncShortcut() {
    try { result = localStorage.getItem(key); } catch {}
    shortcut.hidden = result !== 'passed' && result !== 'perfect';
    shortcut.classList.toggle('perfect', result === 'perfect');
    $('#memory-spark').hidden = !shortcut.hidden;
  }
  syncShortcut();
  window.addEventListener('storage', event => {
    if (!dialog.open && (event.key === key || event.key === null)) syncShortcut();
  });

  function showQuestion() {
    steps.forEach((step, i) => {
      step.classList.toggle('answered', i < index);
      if (i === index) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    });
    $('#memory-question').textContent = questions[index].prompt;
    input.value = '';
    input.removeAttribute('aria-invalid');
    message.textContent = '';
    input.focus();
  }
  function quiz() {
    frame?.remove();
    frame = null;
    form.hidden = false;
    index = 0;
    perfect = true;
    showQuestion();
  }
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const targetOrigin = offline ? '*' : location.origin;
  async function play(justAnswered = false) {
    if (frame) return;
    form.hidden = true;
    const game = document.createElement('iframe');
    frame = game;
    game.title = '萤火突围';
    game.allowFullscreen = true;
    // Share the public game URL; file:// needs an explicit filename.
    game.src = offline ? 'game/index.html' : 'game/';
    const animate = justAnswered && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const celebrate = justAnswered && result === 'perfect';
    const current = () => dialog.open && frame === game;
    const loaded = new Promise(resolve => game.addEventListener('load', resolve, {once:true}));
    game.inert = justAnswered;
    passage.hidden = !animate;
    if (animate) game.style.visibility = 'hidden';
    dialog.append(game);
    if (!justAnswered) return game.focus();

    // Load underneath the transition, then let the game title settle before the reward.
    await Promise.all([loaded, wait(animate ? 650 : 0)]);
    if (!current()) return;
    if (animate) {
      game.style.visibility = '';
      const fade = passage.animate([{opacity:1}, {opacity:0}], {duration:330, fill:'forwards'});
      try { await fade.finished; } catch { return; }
      passage.hidden = true;
      fade.cancel();
    }
    if (celebrate) await wait(420);
    if (!current()) return;
    game.inert = false;
    game.focus();
    if (celebrate) game.contentWindow.postMessage('memory:celebrate', targetOrigin);
  }
  shortcut.onclick = memoryQuote.onclick = () => {
    resumeMusic = !music.paused;
    if (resumeMusic) music.pause();
    dialog.showModal();
    if (result === 'passed' || result === 'perfect') play();
    else quiz();
  };
  input.onkeydown = event => {
    if (event.key === 'Enter' && !event.isComposing && event.keyCode !== 229 && !event.shiftKey) {
      event.preventDefault();
      if (!event.repeat) form.requestSubmit();
    }
  };
  input.oninput = () => {
    input.removeAttribute('aria-invalid');
    message.textContent = '';
  };
  form.onsubmit = event => {
    event.preventDefault();
    if (frame || form.hidden) return;
    const {answer, keyword} = questions[index];
    const value = normalize(input.value);
    if (!value.includes(keyword || answer)) {
      input.setAttribute('aria-invalid', 'true');
      message.textContent = value ? '记忆似乎有些模糊，再想一想？' : '请先写下你的回答。';
      input.focus();
      return;
    }
    perfect = perfect && value === normalize(answer);
    if (++index < questions.length) return showQuestion();
    // Only a completed attempt replaces the last result. Never store the input text.
    result = perfect ? 'perfect' : 'passed';
    try { localStorage.setItem(key, result); } catch {}
    syncShortcut();
    input.value = '';
    play(true);
  };
  window.addEventListener('message', event => {
    if (!frame || event.source !== frame.contentWindow || (!offline && event.origin !== location.origin)) return;
    if (event.data === 'memory:ready') {
      frame.contentWindow.postMessage({type: 'memory:result', perfect: result === 'perfect'}, targetOrigin);
    } else if (event.data === 'memory:retry') quiz();
    else if (event.data === 'memory:exit') dialog.close();
  });
  $('#memory-close').onclick = () => dialog.close();
  dialog.onclick = event => { if (event.target === dialog && !frame) dialog.close(); };
  // Esc belongs to the game's pause menu while the frame is active.
  dialog.oncancel = event => { if (frame && !frame.inert) event.preventDefault(); };
  window.addEventListener('hashchange', () => { if (dialog.open) dialog.close(); });
  dialog.onclose = () => {
    frame?.remove();
    frame = null;
    passage.getAnimations().forEach(animation => animation.cancel());
    passage.hidden = true;
    form.hidden = true;
    input.value = '';
    if (resumeMusic) music.play().catch(() => {});
  };
})();
