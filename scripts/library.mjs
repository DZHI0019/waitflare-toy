import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { read, json } from './files.mjs';
import { checkMediaLink, checkContainer } from './privacy.mjs';

export const hash = (buffer) => createHash('sha256').update(buffer).digest('hex').slice(0, 12);
function credits(asset) {
  for (const field of ['title', 'author', 'license'])
    assert.ok(asset[field]?.trim(), asset.file + ' 缺失 ' + field);
  for (const field of ['source', 'licenseUrl', 'collection', 'originalLicenseUrl']) {
    if (field === 'source' || field === 'licenseUrl' || field in asset)
      checkMediaLink(asset[field], asset.file);
  }
}
export function validatePhoto(asset) {
  credits(asset);
  const { kind, file, position, answer, optional = [] } = asset;
  assert.match(file, /^[a-zA-Z0-9_-]+\.webp$/);
  assert.ok(['bike', 'light', 'other', 'sky'].includes(kind), file);
  assert.ok(
    position.length === 2 && position.every((n) => Number.isFinite(n) && n >= 0 && n <= 100),
    file,
  );
  if (kind === 'bike' || kind === 'light') {
    assert.ok(answer?.length > 0 && answer.length < 16, file + ' 缺失答案或全选');
    const cells = [...answer, ...optional];
    assert.ok(
      cells.every((n) => Number.isInteger(n) && n >= 0 && n < 16),
      file + ' 格子越界',
    );
    assert.equal(new Set(cells).size, cells.length, file + ' 格子标注冲突');
  }
}
/** 只读取无压缩的 24kHz 单声道 PCM。入库时另行检查整个 RIFF 容器。 */
export function readWave(bytes) {
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
  assert.equal(bytes.toString('ascii', 8, 12), 'WAVE');
  let formatChecked = false;
  for (let offset = 12; offset + 8 <= bytes.length; ) {
    const type = bytes.toString('ascii', offset, offset + 4);
    const length = bytes.readUInt32LE(offset + 4);
    const start = offset + 8;
    assert.ok(start + length <= bytes.length, 'WAV 数据截断');
    if (type === 'fmt ') {
      assert.equal(bytes.readUInt16LE(start), 1);
      assert.equal(bytes.readUInt16LE(start + 2), 1);
      assert.equal(bytes.readUInt32LE(start + 4), 24000);
      assert.equal(bytes.readUInt16LE(start + 14), 16);
      formatChecked = true;
    }
    if (type === 'data') {
      assert.ok(
        formatChecked && length > 4800 && length < 96000 && length % 2 === 0,
        '检查录音长度与格式',
      );
      const pcm = bytes.subarray(start, start + length);
      let peak = 0;
      for (let i = 0; i < length; i += 2) peak = Math.max(peak, Math.abs(pcm.readInt16LE(i)));
      assert.ok(peak > 1000 && peak < 32767, '存在静音或削波');
      return pcm;
    }
    offset = start + length + (length % 2);
  }
  throw new Error('缺少 WAV data 区块');
}
export async function library() {
  const files = {};
  const photos = [];
  const manifest = json('assets/photos/index.json');
  const sources = new Set();
  for (const item of manifest) {
    validatePhoto(item);
    const { file, ...data } = item;
    const bytes = read('assets/photos/' + file);
    checkContainer(bytes, file);
    const info = await sharp(bytes).metadata();
    assert.ok(
      info.format === 'webp' && info.width < 10000 && info.height < 10000 && !info.exif,
      '照片格式、尺寸或隐私元数据异常 ' + file,
    );
    const key = 'images/street-' + hash(bytes) + '.webp';
    assert.ok(!files[key] && !sources.has(item.source), '重复照片 ' + file);
    sources.add(item.source);
    files[key] = bytes;
    photos.push({ ...data, url: './' + key });
  }
  for (const kind of ['bike', 'light'])
    assert.ok(photos.filter((p) => p.kind === kind).length >= 4, '每种目标照片至少需要四张');
  assert.ok(photos.filter((p) => p.kind === 'other').length >= 6, '干扰照片不足');
  assert.equal(photos.filter((p) => p.kind === 'sky').length, 1, '需要一张拼图背景');
  const speech = json('assets/voice/credits.json');
  assert.equal(speech.length, 10);
  const clips = speech.map((item, index) => {
    credits(item);
    assert.equal(item.file, index + '.wav');
    assert.equal(item.digit, index);
    const bytes = read('assets/voice/' + item.file);
    checkContainer(bytes, item.file);
    return readWave(bytes).toString('base64');
  });
  const {
    collection,
    author,
    license,
    licenseUrl,
    copyright,
    originalLicense,
    originalLicenseUrl,
    changes,
  } = speech[0];
  checkMediaLink(collection, '录音合集');
  checkMediaLink(originalLicenseUrl, '原始录音许可');
  const voice = {
    clips,
    rate: 24000,
    title: 'Audio-CMN',
    source: collection,
    author,
    license,
    licenseUrl,
    copyright,
    originalLicense,
    originalLicenseUrl,
    edits: changes + ' 播放时拼接并添加轻微底噪，改编录音沿用 CC BY-SA 4.0。',
  };
  const inline = photos.map((p) => ({
    ...p,
    url: 'data:image/webp;base64,' + files[p.url.slice(2)].toString('base64'),
  }));
  return { files, photos, voice, inline };
}
