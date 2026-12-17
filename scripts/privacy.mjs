import assert from 'node:assert/strict';
import { isIP } from 'node:net';

// 归档检查只报告文件和类别，不将命中内容写进 CI 日志。
const sensitive = [
  ['用户目录', /(?:[a-z]:[\\/]Users[\\/]|\/(?:Users|home)\/[^\s/]+\/|file:\/\/\/[a-z]:\/)/i],
  ['作者预览链接', /(?:\/toy\/preview\/|author_[a-zA-Z0-9]{7,})/i],
  ['私钥', /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/],
  [
    '认证信息',
    /(?:_authToken|Authorization|access[_-]?token|refresh[_-]?token|SESSDATA|bili_jct)\s*[:=]\s*['"]?(?:Bearer\s+)?[\w+/.=%-]{8,}/i,
  ],
  ['访问令牌', /\b(?:gh[pousr]_[a-z0-9]{30,}|github_pat_[a-z0-9_]{40,}|npm_[a-z0-9]{25,})\b/i],
  ['认证链接', /https?:\/\/[^/\s:@]+:[^/\s@]+@/i],
];
export function checkText(text, file) {
  for (const [label, pattern] of sensitive) {
    if (pattern.test(text)) throw new Error('请复核 ' + file + ' 中可能包含的' + label);
  }
}

/** 只接受可长期分享的素材来源，禁止账号、临时签名、局域网地址等混入发行件。 */
export function checkMediaLink(value, file) {
  const url = new URL(value);
  const host = url.hostname.replace(/^\[|\]$/g, '');
  assert.ok(
    url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      host.includes('.') &&
      !isIP(host) &&
      !host.endsWith('.local') &&
      !host.endsWith('.localhost'),
    file + ' 需要去掉鉴权信息和临时参数的公开 HTTPS 来源页',
  );
}

// 仅允许发行件真正使用的图像/PCM 数据。跳过 EXIF、XMP、LIST、ID3 等
// 字段会使其仍留在原文件中，故遇到它们应停止归档并请维护者重新导出。
export function checkContainer(bytes, file) {
  const webp = file.endsWith('.webp');
  const signature = webp ? 'WEBP' : 'WAVE';
  const allowed = webp ? ['VP8 ', 'VP8L', 'VP8X', 'ALPH'] : ['fmt ', 'data'];
  const valid =
    bytes.length >= 12 &&
    bytes.toString('ascii', 0, 4) === 'RIFF' &&
    bytes.toString('ascii', 8, 12) === signature &&
    bytes.readUInt32LE(4) + 8 === bytes.length;
  assert.ok(valid, file + ' 的文件头或长度异常');
  const seen = new Set();
  let offset = 12;
  while (offset < bytes.length) {
    assert.ok(offset + 8 <= bytes.length, file + ' 存在尾随数据');
    const tag = bytes.toString('latin1', offset, offset + 4);
    assert.ok(allowed.includes(tag) && !seen.has(tag), file + ' 存在元数据或多余数据块');
    seen.add(tag);
    const size = bytes.readUInt32LE(offset + 4);
    offset += 8 + size + (size % 2);
  }
  assert.equal(offset, bytes.length, file + ' 数据块长度异常');
  assert.ok(
    webp ? seen.has('VP8 ') !== seen.has('VP8L') : seen.has('fmt ') && seen.has('data'),
    file + ' 有效数据块异常',
  );
}
