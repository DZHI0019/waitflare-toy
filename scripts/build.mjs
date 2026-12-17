import { build } from 'esbuild';
import { root, write, read, zip } from './files.mjs';
import { hash, library } from './library.mjs';

const { photos, inline, voice, files } = await library();
// 单文件会被直接复制给宿主，代码授权需要随脚本一起保留。
const license = read('LICENSE').toString().trim();
const notice =
  '/*! Waitflare code only. Bundled photos and voice retain their own licenses.\n' +
  license +
  '\n*/';
async function bundle(bank) {
  const result = await build({
    absWorkingDir: root,
    entryPoints: ['src/index.js'],
    bundle: true,
    write: false,
    format: 'iife',
    target: 'es2020',
    charset: 'utf8',
    loader: { '.html': 'text', '.css': 'text' },
    minify: true,
    banner: { js: notice },
    legalComments: 'none',
    plugins: [
      {
        name: 'bundled-media',
        setup(ctx) {
          ctx.onResolve({ filter: /^waitflare:assets$/ }, () => ({
            path: 'media',
            namespace: 'wf',
          }));
          ctx.onLoad({ filter: /.*/, namespace: 'wf' }, () => ({
            loader: 'json',
            contents: JSON.stringify({ photos: bank, voice }),
          }));
        },
      },
    ],
  });
  return result.outputFiles[0].text;
}
const [external, standalone] = await Promise.all([bundle(photos), bundle(inline)]);
const script = 'waitflare-' + hash(external) + '.js';
const shell = read('src/shell.html').toString();
const page = (tag) => shell.replace('<!--bundle-->', () => tag);
const index = page('<script src="./' + script + '"></script>');
const errorBuild = await build({
  absWorkingDir: root,
  entryPoints: ['src/errors/standalone.js'],
  banner: { js: notice },
  write: false,
  bundle: true,
  target: 'es2020',
  minify: true,
  charset: 'utf8',
  loader: { '.css': 'text' },
});
const errorHtml =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Internal server error</title><link rel="icon" href="data:,"></head><body style="margin:0"><div id="diagnostic"></div><script>' +
  errorBuild.outputFiles[0].text +
  '</script></body></html>';
write('dist/error.html', errorHtml);
write('dist/host.html', errorHtml.replace('id="diagnostic"', 'id="diagnostic" data-code="521"'));
write('dist/waitflare-errors-toy.zip', zip({ 'index.html': errorHtml }));
if (Buffer.byteLength(index) > 1_000_000) throw new Error('Toy 入口文件超过限制');
const site = { ...files, [script]: external, 'index.html': index, 'error.html': errorHtml };
for (const [name, content] of Object.entries(site)) write('dist/site/' + name, content);
write('dist/waitflare-toy.zip', zip(site));
write(
  'dist/waitflare.html',
  page('<script>' + standalone.replaceAll(/<\/script/gi, '<\\/script') + '</script>'),
);
// 单脚本发行件内嵌资源，跨 Toy 子路径复制时无需重写图片路径。
const kit = {
  LICENSE: read('LICENSE'),
  'PRIVACY.md': read('docs/PRIVACY.md'),
  'waitflare.js': standalone,
  'index.html': read('examples/index.html'),
  'palette.html': read('examples/palette.html'),
  'index.d.ts': read('types/index.d.ts'),
  'INTEGRATE.md': read('docs/INTEGRATE.md'),
  'MEDIA.md': read('docs/MEDIA.md'),
  'photo-credits.json': read('assets/photos/index.json'),
  'voice-credits.json': read('assets/voice/credits.json'),
};
for (const [name, content] of Object.entries(kit)) write('dist/kit/' + name, content);
write('dist/waitflare-kit.zip', zip(kit));
console.log(
  '已生成 Toy 包、离线页面和接入包。照片 ' +
    photos.length +
    ' 张，语音 ' +
    voice.clips.length +
    ' 段。',
);
