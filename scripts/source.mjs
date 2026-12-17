import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { root, read, write, zip, json } from './files.mjs';
import { checkContainer, checkText } from './privacy.mjs';
import { library } from './library.mjs';

// 单独运行归档命令时，也要核对每条素材来源与标注。
await library();
const entries = {};
function include(name) {
  const bytes = read(name);
  if (/\.(webp|wav)$/.test(name)) checkContainer(bytes, name);
  else checkText(bytes.toString(), name);
  entries['waitflare/' + name] = bytes;
}
function sourceFiles(dir) {
  for (const item of readdirSync(join(root, dir), { withFileTypes: true })) {
    const name = dir + '/' + item.name;
    if (item.isDirectory()) sourceFiles(name);
    else if (item.isFile() && /\.(js|mjs|ts|css|html|md)$/.test(name)) include(name);
  }
}
for (const dir of ['src', 'docs', 'examples', 'types', 'scripts', 'tests']) sourceFiles(dir);
for (const name of [
  'README.md',
  'AGENTS.md',
  'LICENSE',
  '.gitattributes',
  '.gitignore',
  '.prettierrc.json',
  'eslint.config.js',
  'tsconfig.json',
  'package.json',
  'package-lock.json',
  'assets/photos/index.json',
  'assets/voice/credits.json',
])
  include(name);
for (const photo of json('assets/photos/index.json')) {
  if (!/^[A-Za-z0-9_-]+\.webp$/.test(photo.file)) throw new Error('无效照片名');
  include('assets/photos/' + photo.file);
}
for (let i = 0; i < 10; i++) include('assets/voice/' + i + '.wav');
write('release/waitflare-source.zip', zip(entries));
console.log('源码归档完成，共 ' + Object.keys(entries).length + ' 个文件。');
