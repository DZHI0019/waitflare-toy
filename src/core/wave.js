/**
 * 生成独立的 16 位单声道 WAV。每道题只混合一次，下载和所有重播共享同一个 Blob。
 * 振幅使用带符号 PCM 的量纲。拼接处保留停顿，微小的底噪只填充语音间隙。
 */
export function renderWave(samples, digits, rate, seed = 47) {
  const clips = digits.map((digit) => samples[digit]);
  let state = seed || 47;
  function noise() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  }
  const gaps = clips.map(() => Math.round((0.14 + noise() * 0.13) * rate));
  const pad = Math.round(rate * 0.19);
  const count = clips.reduce((n, clip, i) => n + clip.length + gaps[i], pad * 2);
  const bytes = new Uint8Array(44 + count * 2);
  const view = new DataView(bytes.buffer);
  const write = (offset, value) => view.setUint32(offset, value, true);
  const label = (offset, s) => bytes.set(new TextEncoder().encode(s), offset);
  label(0, 'RIFF');
  write(4, 36 + count * 2);
  label(8, 'WAVEfmt ');
  write(16, 16);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  write(24, rate);
  write(28, rate * 2);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  label(36, 'data');
  write(40, count * 2);
  let cursor = 0,
    bed = 0,
    previous = 0;
  function append(voice = 0) {
    // 限制高频毛刺，模拟低带宽语音。原始录音永远不被改写。
    bed = 0.72 * bed + 0.28 * (noise() - 0.5);
    previous = 0.35 * previous + 0.65 * voice;
    const mixed = previous + bed * 850;
    view.setInt16(44 + 2 * cursor++, Math.max(-32768, Math.min(32767, Math.round(mixed))), true);
  }
  for (let i = 0; i < pad; i++) append();
  clips.forEach((clip, i) => {
    const gain = 0.88 + noise() * 0.1;
    for (let j = 0; j < clip.length; j++) {
      const envelope = Math.min(1, j / (rate * 0.005), (clip.length - 1 - j) / (rate * 0.005));
      append(clip[j] * gain * envelope);
    }
    for (let j = 0; j < gaps[i]; j++) append();
  });
  while (cursor < count) append();
  return bytes;
}
export function decodePcm(base64) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  return Int16Array.from({ length: bytes.length / 2 }, (_, i) => view.getInt16(2 * i, true));
}
