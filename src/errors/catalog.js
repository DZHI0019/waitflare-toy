/**
 * 这些是可复现的页面场景。一个 HTTP 状态码可能有不同原因，
 * 此表只决定本次展示的红叉位置和说明，不会探测网络。
 */
export const scenarios = Object.freeze({
  500: {
    title: 'Internal server error',
    fault: 'edge',
    description: 'An internal error occurred on the Cloudflare network.',
  },
  502: {
    title: 'Bad gateway',
    fault: 'host',
    description: 'The web server returned an invalid response to the gateway.',
  },
  520: {
    title: 'Web server is returning an unknown error',
    fault: 'host',
    description: 'Cloudflare received an unexpected response from the origin web server.',
    action:
      'Check the origin error logs and include the Ray ID below when contacting your hosting provider.',
  },
  521: {
    title: 'Web server is down',
    fault: 'host',
    description:
      'The origin web server refused the connection. The requested page cannot be displayed.',
    action: 'Check that the origin web server is online and accepting connections.',
  },
  522: {
    title: 'Connection timed out',
    fault: 'host',
    description:
      'The connection between Cloudflare and the origin web server timed out before the page could load.',
    action:
      'Ask your hosting provider to check whether the origin server is responding to connections from Cloudflare.',
  },
  524: {
    title: 'A timeout occurred',
    fault: 'host',
    description:
      'The origin web server accepted the connection but did not send a response in time.',
    action:
      'Check the duration of requests on your server and look for processes that may be slowing down the site.',
  },
  525: {
    title: 'SSL handshake failed',
    fault: 'host',
    description: 'Cloudflare could not establish a secure connection with the origin web server.',
    action: 'Ask your hosting provider to review the TLS configuration on the origin server.',
  },
  526: {
    title: 'Invalid SSL certificate',
    fault: 'host',
    description:
      'Cloudflare could not validate the certificate presented by the origin web server.',
    action: 'Check the certificate, hostname and certificate chain on the origin server.',
  },
});
export function resolveCode(value) {
  if (value === 'random') {
    // 故障位置各占一半，避免增加源站错误种类后冲淡节点故障。
    const hostCodes = [502, 520, 521, 522, 524, 525, 526];
    return Math.random() < 0.5 ? 500 : hostCodes[Math.floor(Math.random() * hostCodes.length)];
  }
  if (typeof value !== 'number' || !Object.hasOwn(scenarios, value))
    throw new RangeError('不支持的错误码 ' + value);
  return value;
}
