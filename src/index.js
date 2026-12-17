// @ts-check
import layout from './ui/template.html';
import base from './ui/page.css';
import grid from './ui/grid.css';
import puzzles from './ui/puzzles.css';
import listening from './ui/audio.css';
import assets from 'waitflare:assets';
import { normalizeOptions } from './core/policy.js';
import { createSession } from './session.js';
import { mountError } from './errors/index.js';

/** @typedef {import('../types/index.js').Instance} Instance */
/** @type {WeakMap<HTMLElement,Instance>} */
const mounted = new WeakMap();
// 资源与发行脚本放在一起。Toy 使用带版本号的子目录，不能从域名根路径解析。
const script = document.currentScript;
const baseUrl = script instanceof HTMLScriptElement && script.src ? script.src : document.baseURI;

/** @type {import('../types/index.js').WaitflareApi['mount']} */
function mount(container, options = {}) {
  if (!(container instanceof HTMLElement)) throw new TypeError('mount 需要一个 HTML 容器');
  if (mounted.has(container)) throw new Error('同一容器请先 destroy 再重新挂载');
  const config = normalizeOptions(options);
  const shell = document.createElement('div');
  const root = shell.attachShadow({ mode: 'open' });
  // 模板与样式只来自构建时导入的静态文件。宿主不提供 HTML 字符串。
  root.innerHTML = '<style>' + [base, grid, puzzles, listening].join('\n') + '</style>' + layout;
  const photos = assets.photos.map((photo) => ({
    ...photo,
    url: new URL(photo.url, baseUrl).href,
  }));
  container.append(shell);
  const session = createSession(root, config, photos, assets.voice);
  let active = true;
  const instance = {
    reset() {
      if (active) session.reset();
    },
    destroy() {
      if (!active) return;
      active = false;
      session.destroy();
      shell.remove();
      mounted.delete(container);
    },
  };
  mounted.set(container, instance);
  return instance;
}
/** @type {import('../types/index.js').WaitflareApi} */
const api = { mount, mountError };
window.Waitflare = Object.freeze(api);
