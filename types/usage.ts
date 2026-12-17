import type { Result } from './index.js';
const target = document.createElement('div');
const view = window.Waitflare.mount(target, {
  onResult(result: Result) {
    if (result.outcome === 'passed') view.destroy();
  },
});
view.reset();
// @ts-expect-error 宿主不应该拿到用户输入
window.Waitflare.mount(target, { onResult: (result) => console.log(result.answer) });
// @ts-expect-error 概率参数仅接受数字
window.Waitflare.mount(target, { refusalRate: '25%' });
