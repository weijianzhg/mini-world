// Package the same game and fonts for opening directly from disk.
import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const { outputFiles } = await build({
  stdin: {
    contents: `
      import { createRoot } from 'react-dom/client';
      import Home from './app/page';
      import './app/globals.css';
      createRoot(document.getElementById('root')).render(<Home/>);
    `,
    loader: 'tsx',
    resolveDir: process.cwd(),
  },
  alias: { '@': resolve('.') },
  bundle: true,
  jsx: 'automatic',
  loader: { '.woff2': 'dataurl', '.svg': 'dataurl' },
  define: { 'process.env.NODE_ENV': '"production"' },
  minify: true,
  legalComments: 'inline',
  target: 'es2022',
  write: false,
  outfile: 'outputs/app.js',
});
const inline = (ext) => outputFiles.find((f) => f.path.endsWith(ext)).text;
const icon = await readFile('public/favicon.svg');
const licenses = await Promise.all(
  [
    '@fontsource-variable/nunito',
    '@fontsource-variable/fraunces',
    'three',
    'react',
    'react-dom',
    'lucide-react',
  ].map((name) => readFile('node_modules/' + name + '/LICENSE', 'utf8')),
);
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Mini World</title><link rel="icon" href="data:image/svg+xml;base64,${icon.toString('base64')}">
<style>${inline('.css')}</style></head>
<body><div id="root"></div><script>${inline('.js')}</script>
<!-- ${licenses.join('\n').replaceAll('--', '–')} --></body></html>`;
await mkdir('outputs', { recursive: true });
await writeFile('outputs/Mini World.html', html);
console.log('Created', resolve('outputs/Mini World.html'));
