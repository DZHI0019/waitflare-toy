import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decide, drawVisual, normalizeOptions } from '../src/core/policy.js';
import { makePhotoDeck, newDigits } from '../src/core/random.js';
import { scenarios, resolveCode } from '../src/errors/catalog.js';
import { renderWave } from '../src/core/wave.js';
import { readWave, validatePhoto, library } from '../scripts/library.mjs';
import { read, json } from '../scripts/files.mjs';

test('所有首抽区间都只能出现视觉验证', () => {
  const modes = new Set(Array.from({ length: 10000 }, (_, i) => drawVisual(i / 10000)));
  assert.deepEqual([...modes], ['light', 'bike', 'grid', 'slide', 'turn']);
});
test('正确性与随机拒绝分别判定，错误答案不会被误放行', () => {
  assert.equal(decide(false, 0), 'incorrect');
  assert.equal(decide(true, 0), 'passed');
  assert.equal(
    decide(true, 1, () => 0.1),
    'refused',
  );
  assert.equal(
    decide(true, 1, () => 0.9),
    'expired',
  );
});
test('配置边界与错误码', () => {
  for (const invalid of [
    { delayMs: -1 },
    { expiryMs: 500 },
    { refusalRate: NaN },
    { errorPage: 404 },
    { onResult: 7 },
  ])
    assert.throws(() => normalizeOptions(invalid));
  for (const key of Object.keys(scenarios)) assert.equal(resolveCode(+key), +key);
  assert.throws(() => resolveCode('500'));
});
test('标注与轮换队列，包括跨轮首尾', async () => {
  const { photos } = await library();
  const draw = makePhotoDeck(photos);
  for (const kind of ['bike', 'light']) {
    const count = photos.filter((p) => p.kind === kind).length;
    const seq = Array.from({ length: 2 * count }, () => draw(kind));
    assert.equal(new Set(seq.slice(0, count)).size, count);
    assert.equal(new Set(seq.slice(count)).size, count);
    assert.notEqual(seq[count - 1], seq[count]);
  }
});
test('越界、冲突与不合规来源会阻止打包', () => {
  const item = json('assets/photos/index.json')[0];
  for (const change of [
    { answer: [16] },
    { answer: [2], optional: [2] },
    { source: 'data:text/plain,test' },
    { position: [50, -1] },
  ])
    assert.throws(() => validatePhoto({ ...item, ...change }));
});
test('离线合成可重放且无削波', () => {
  const clips = Array.from({ length: 10 }, (_, digit) => {
    const data = readWave(read('assets/voice/' + digit + '.wav'));
    return Int16Array.from({ length: data.length / 2 }, (_, i) => data.readInt16LE(i * 2));
  });
  const digits = [0, 7, 4, 5, 2];
  const bytes = renderWave(clips, digits, 24000, 7);
  assert.deepEqual(bytes, renderWave(clips, digits, 24000, 7));
  assert.equal(Buffer.from(bytes).readUInt32LE(40), bytes.length - 44);
  const wav = new DataView(bytes.buffer);
  let peak = 0;
  for (let i = 44; i < bytes.length; i += 2) peak = Math.max(peak, Math.abs(wav.getInt16(i, true)));
  assert.ok(peak > 1000 && peak < 32767);
  assert.notEqual(newDigits('00000').join(''), '00000');
});
