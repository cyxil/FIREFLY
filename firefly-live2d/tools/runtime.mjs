import { build } from 'esbuild';
import { copyFileSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const repo = resolve(process.argv[2] || 'upstream');
const web = `${repo}/web`;
const shaders = {};
for (const name of readdirSync(`${web}/Framework/Shaders/WebGL`)) {
  shaders[name] = readFileSync(`${web}/Framework/Shaders/WebGL/${name}`, 'utf8').replaceAll('\r\n', '\n');
}
mkdirSync('vendor', { recursive: true });
copyFileSync(`${web}/Core/live2dcubismcore.min.js`, 'vendor/live2dcubismcore.min.js');
copyFileSync(`${repo}/LICENSE`, 'vendor/Firefly-LICENSE');
copyFileSync(`${web}/Framework/LICENSE.md`, 'vendor/Framework-LICENSE.md');
copyFileSync('node_modules/lucide/LICENSE', 'vendor/Lucide-LICENSE');

await build({
  entryPoints: ['src/viewer.js'], outfile: 'vendor/viewer.js', bundle: true, minify: true,
  alias: { '@framework': `${web}/Framework/src`, '@viewer': `${web}/src/live2d` },
  define: { SHADERS: JSON.stringify(shaders) },
  banner: { js: '/*! Scighost/Firefly + Live2D Cubism Web Framework | see vendor licenses */' },
  plugins: [{
    name: 'firefly-core-5.1',
    setup(builder) {
      // Match this checkout's Core API. Only the isolated viewer uses the packed resources.
      builder.onLoad({ filter: /[\\/](cubismshader_webgl|cubismmodel|cubismmoc|lappmodel|lapptexturemanager)\.ts$/ }, ({ path }) => ({
        loader: 'ts',
        contents: readFileSync(path, 'utf8').replaceAll('\r\n', '\n')
          .replace('csmGetMocVersion(mocBytes)', 'csmGetMocVersion(moc, mocBytes)')
          .replace('this._model.getRenderOrders()', 'this._model.drawables.renderOrders')
          .replaceAll('fetch(', 'window.readAsset(')
          .replace('img.src = fileName;', 'img.src = window.assetUrl(fileName);')
          .replace('new Audio(this._modelHomeDir + voice)', 'new Audio(voice.replaceAll("#", "%23"))')
      }));
    }
  }]
});
