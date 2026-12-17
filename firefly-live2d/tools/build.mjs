import { build } from 'esbuild';

await build({
  entryPoints: ['src/loader.js'], outfile: 'firefly-loader.js', bundle: true, minify: true,
  loader: { '.css': 'text' },
  banner: { js: '/*! Firefly Live2D | edit src/loader.js and src/widget.css, then npm run build */' }
});
