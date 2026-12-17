import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { zipSync } from 'fflate';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const read = (name) => readFileSync(resolve(root, name));
export const json = (name) => JSON.parse(read(name).toString());
export function write(name, content) {
  const file = resolve(root, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}
/** 只压缩显式传入的产物，绝不遍历工作区、登录缓存或历史构建目录。 */
export function zip(entries) {
  const files = Object.fromEntries(
    Object.entries(entries)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([key, value]) => [key, Buffer.from(value)]),
  );
  return zipSync(files, { level: 6, mtime: new Date(2020, 0, 1, 0, 0, 0) });
}
