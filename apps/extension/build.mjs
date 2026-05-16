import * as esbuild from 'esbuild';
import { cpSync, mkdirSync } from 'fs';

mkdirSync('./dist', { recursive: true });

const watch = process.argv.includes('--watch');

const baseConfig = {
  bundle: true,
  platform: 'browser',
  target: 'chrome120',
  sourcemap: watch ? 'inline' : false,
};

const builds = [
  { entryPoints: ['src/popup.ts'], outfile: 'dist/popup.js' },
  { entryPoints: ['src/content.ts'], outfile: 'dist/content.js' },
  { entryPoints: ['src/background.ts'], outfile: 'dist/background.js' },
];

if (watch) {
  const contexts = await Promise.all(
    builds.map((b) => esbuild.context({ ...baseConfig, ...b }))
  );
  await Promise.all(contexts.map((ctx) => ctx.watch()));
  console.log('Watching for changes...');
} else {
  await Promise.all(builds.map((b) => esbuild.build({ ...baseConfig, ...b })));
  cpSync('./src/popup.html', './dist/popup.html');
  cpSync('./src/popup.css', './dist/popup.css');
  cpSync('./manifest.json', './dist/manifest.json');
  console.log('Build complete → dist/');
}
