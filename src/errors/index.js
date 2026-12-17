import css from './page.css';
import { nodeIcon } from './status-icons.js';
import { resolveCode, scenarios } from './catalog.js';

/**
 * 仅显示文档保留地址和虚构站点，不读取用户 IP、网络、时区或浏览器指纹。
 * @param {HTMLElement} container
 * @param {import('../../types/index.js').ErrorOptions} [options]
 */
export function mountError(container, { code = 500, onRetry } = {}) {
  if (!(container instanceof HTMLElement)) throw new TypeError('需要一个 HTML 容器');
  if (onRetry !== undefined && typeof onRetry !== 'function')
    throw new TypeError('onRetry 必须是函数');
  const resolved = resolveCode(code);
  const scenario = scenarios[resolved];
  const shell = document.createElement('div');
  const root = shell.attachShadow({ mode: 'open' });
  const nodes = [
    ['browser', 'You', 'Browser'],
    ['edge', 'Singapore', 'Cloudflare'],
    ['host', 'login.example', 'Host'],
  ];
  const info = 'https://www.cloudflare.com/5xx-error-landing/';
  const status = nodes
    .map(([kind, location, name]) => {
      const error = kind === scenario.fault;
      return `<section class="node ${error ? 'failed' : ''}" data-kind="${kind}">
   ${nodeIcon(kind, error)}
   <div class="location">${location}</div>
   <h2>${kind === 'edge' ? '<a href="' + info + '" target="_blank" rel="noreferrer">' + name + '</a>' : name}</h2>
   <div class="state">${error ? 'Error' : 'Working'}</div></section>`;
    })
    .join('');
  const time = new Date().toISOString();
  const id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('');
  const help = scenario.action ? `<h3>If you’re a visitor of this website:</h3>` : '';
  const owner = scenario.action
    ? `<h3>If you’re the owner of this website:</h3><p>${scenario.action}</p>`
    : '';
  // 文案与链接均来自只读目录。嵌入者无需、也不能传入任意 HTML。
  root.innerHTML = `<style>${css}</style><main lang="en">
 <header class="frame">
 <h1 tabindex="-1">${scenario.title} <span class="code">Error code ${resolved}</span></h1>
 <p>Visit <a href="${info}" target="_blank" rel="noreferrer">cloudflare.com</a> for more information.</p>
 <time datetime="${time}">${time.slice(0, 19).replace('T', ' ')} UTC</time></header>
 <div class="stripe"><div class="frame nodes">${status}</div></div>
 <div class="frame detail"><section><h2>What happened?</h2><p>${scenario.description}</p></section>
 <section><h2>What can I do?</h2>${help}<p><button id="retry" type="button" title="Retry">Please try again in a few minutes.</button></p>${owner}</section></div>
 <footer class="frame"><span>Cloudflare Ray ID: <strong>${id}</strong></span><span>Your IP: <button id="reveal">Click to reveal</button></span><span>Performance &amp; security by <a href="${info}" target="_blank" rel="noreferrer">Cloudflare</a></span></footer></main>`;
  root.getElementById('reveal').onclick = (e) => e.currentTarget.replaceWith('192.0.2.42');
  const retry = root.getElementById('retry');
  retry.onclick = () => {
    if (onRetry) {
      onRetry();
      return;
    }
    // 独立演示没有上游站点可访问，只在组件内部重新产生当前故障。
    root.querySelector('strong').textContent = Array.from(
      crypto.getRandomValues(new Uint8Array(8)),
      (n) => n.toString(16).padStart(2, '0'),
    ).join('');
    const now = new Date().toISOString();
    const stamp = root.querySelector('time');
    stamp.dateTime = now;
    stamp.textContent = now.slice(0, 19).replace('T', ' ') + ' UTC';
    root.querySelector('main').scrollTop = 0;
  };
  container.append(shell);
  root.querySelector('h1').focus({ preventScroll: true });
  return {
    destroy() {
      shell.remove();
    },
  };
}
