import test from 'node:test';
import assert from 'node:assert/strict';
import { checkContainer, checkMediaLink, checkText } from '../scripts/privacy.mjs';
import { json, read } from '../scripts/files.mjs';

test('公开资源链接拒绝用户信息、临时参数、裸 IP 和本机地址', () => {
  checkMediaLink('https://images.example/photo/1', 'example');
  for (const url of [
    'https://user' + '@photos.example/photo',
    'https://images.example/photo?temporary=1',
    'https://127.0.0.1/file',
    'https://localhost/file',
    'https://[::1]/file',
  ]) {
    assert.throws(() => checkMediaLink(url, 'example'));
  }
});
test('拒绝带隐藏附加块或尾随数据的媒体', () => {
  for (const path of [
    'assets/voice/0.wav',
    'assets/photos/' + json('assets/photos/index.json')[0].file,
  ]) {
    const original = read(path);
    checkContainer(original, path);
    const appended = Buffer.concat([original, Buffer.from('XMP '), Buffer.alloc(4)]);
    assert.throws(() => checkContainer(appended, path));
    appended.writeUInt32LE(appended.length - 8, 4);
    assert.throws(() => checkContainer(appended, path), /元数据/);
  }
});
test('本机路径及临时预览地址不能出现在发行归档，报错不回显内容', () => {
  const values = [
    '/home/' + 'fixture/project',
    'C:/' + 'Users/fixture/demo',
    'author_' + '12345678',
  ];
  for (const value of values) {
    assert.throws(
      () => checkText(value, 'notes.md'),
      (err) => err.message.includes('notes.md') && !err.message.includes(value),
    );
  }
});
