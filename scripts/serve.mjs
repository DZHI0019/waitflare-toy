import { createServer } from 'node:http';
import { resolve, sep, extname } from 'node:path';
import { readFile } from 'node:fs/promises';
import { root } from './files.mjs';
const base = resolve(root, 'dist');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webp': 'image/webp',
};
const port = Number(process.env.PORT || 4173);
createServer(async (req, res) => {
  try {
    const route = new URL(req.url, 'http://localhost').pathname;
    const file = resolve(base, '.' + (route === '/' ? '/site/index.html' : route));
    if (!file.startsWith(base + sep) || !Object.hasOwn(types, extname(file))) throw new Error();
    const bytes = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)], 'Cache-Control': 'no-store' });
    res.end(bytes);
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(port, '127.0.0.1', () =>
  console.log(
    '本地预览 http://127.0.0.1:' +
      port +
      '/  接入示例 http://127.0.0.1:' +
      port +
      '/kit/index.html',
  ),
);
