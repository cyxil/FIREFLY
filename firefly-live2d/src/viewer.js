// This bundle runs only in the widget's transparent iframe, never in the host window.
const shaders = SHADERS;
window.assetUrl = path => {
  const url = window.fireflyAssets[path.replace(/^\.?\//, '')];
  if (!url) throw new Error(`Missing Firefly resource: ${path}`);
  return url;
};
window.readAsset = async path => {
  const shader = shaders[path.split('/').pop()];
  if (shader !== undefined) return new Response(shader);
  const data = atob(window.assetUrl(path).split(',')[1]);
  return new Response(Uint8Array.from(data, char => char.charCodeAt(0)));
};

// The pinned Firefly checkout combines Core 5.1 with the newer Framework blend API.
const core = window.Live2DCubismCore;
const modes = 'Normal AddGlow Add Darken Multiply ColorBurn LinearBurn Lighten Screen ColorDodge Overlay SoftLight HardLight LinearLight Hue Color AddCompatible MultiplyCompatible';
modes.split(' ').forEach((name, index) => { core[`ColorBlendType_${name}`] ??= index; });
const fromMoc = core.Model.fromMoc;
core.Model.fromMoc = moc => {
  const result = fromMoc(moc);
  result.offscreens ??= { count: 0, opacities: [], masks: [], maskCounts: [] };
  result.parts.offscreenIndices ??= new Int32Array(result.parts.count).fill(-1);
  result.drawables.blendModes ??= Uint16Array.from(result.drawables.constantFlags, flags => {
    if (core.Utils.hasBlendAdditiveBit(flags)) return core.ColorBlendType_AddCompatible;
    if (core.Utils.hasBlendMultiplicativeBit(flags)) return core.ColorBlendType_MultiplyCompatible;
    return core.ColorBlendType_Normal;
  });
  return result;
};

window.startViewer = async canvas => {
  const { CubismFramework, Option } = await import('@framework/live2dcubismframework');
  const { LAppSubdelegate } = await import('@viewer/lappsubdelegate');
  const { LAppPal } = await import('@viewer/lapppal');
  CubismFramework.startUp(new Option());
  CubismFramework.initialize();
  const viewer = new LAppSubdelegate();
  if (!viewer.initialize(canvas)) throw new Error('WebGL unavailable');
  const model = viewer.getLive2DManager().getModel();
  const deadline = performance.now() + 20000;
  while (!model.isLoaded()) {
    if (viewer.getGl().isContextLost()) throw new Error('WebGL context lost');
    if (performance.now() > deadline) throw new Error('Model loading timed out');
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  const manifest = await (await window.readAsset('/model/FileReferences_Moc_0.model3.json')).json();
  const faces = await Promise.all(manifest.FileReferences.Expressions.map(async entry =>
    (await window.readAsset(`/model/${entry.File}`)).json()));
  delete window.fireflyAssets;

  // Compose accessories with a facial expression instead of replacing it.
  function express(face, ears, glasses) {
    const name = `face-${face}-${ears}-${glasses}`;
    if (!model._expressions.has(name)) {
      const selected = [face, ears && 2, glasses && 1].filter(Boolean);
      const parameters = selected.flatMap(id => faces[id].Parameters);
      const data = { ...faces[face], Parameters: selected.length ? parameters : faces[0].Parameters };
      const buffer = new TextEncoder().encode(JSON.stringify(data)).buffer;
      model._expressions.set(name, model.loadExpression(buffer, buffer.byteLength, name));
    }
    model.setExpression(name);
  }

  let frame, last = 0;
  function render(now) {
    if (now - last >= 1000 / 30 - 1) {
      LAppPal.updateTime();
      viewer.update();
      last = now;
    }
    frame = requestAnimationFrame(render);
  }
  viewer.onPointBegan(0, 0);
  LAppPal.updateTime();
  frame = requestAnimationFrame(render);
  return {
    express,
    look: (x, y) => viewer.onPointMoved(x, y),
    hit: (x, y) => ['饮料', '蛋糕', '刘海', '右侧后发', '左侧后发'].find(area => model.hitTest(area, x, y)),
    motion(index, done) {
      if (index) model.startMotion('表情组', index, 3, done);
      else model.startMotion('Tick2', 0, 3);
    },
    mute(muted) { if (model._currentAudio) model._currentAudio.muted = muted; },
    dispose() {
      cancelAnimationFrame(frame);
      model._currentAudio?.pause();
      viewer.getGl().getExtension('WEBGL_lose_context')?.loseContext();
    }
  };
};
