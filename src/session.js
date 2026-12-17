import { decide, drawVisual } from './core/policy.js';
import { makeJobs } from './core/jobs.js';
import { rnd } from './core/random.js';
import { factories } from './challenges/index.js';
import { decorate } from './ui/decorate.js';
import { wireDialogs } from './ui/dialogs.js';
import { paintStatus } from './ui/status.js';
import { place } from './ui/position.js';
import { bindNavigation } from './ui/navigation.js';
import { icon } from './ui/icons.js';
import { mountError } from './errors/index.js';
import { resolveCode } from './errors/catalog.js';

/**
 * 每个宿主独立持有一次会话。流程为 ready → checking → question → submitting
 * → waiting → done。视觉题答错会回到 question。waiting 中的绿色勾还是临时结果。
 * 只有 settle 可以通知宿主，因而“显示成功后过期”绝不会误放行。
 */
export function createSession(root, options, photos, voice) {
  const $ = (id) => root.getElementById(id);
  const surface = $('surface'),
    intro = $('intro'),
    foot = root.querySelector('footer');
  const panel = $('panel'),
    dialog = $('dialog'),
    layer = $('layer'),
    host = $('content');
  const problem = $('problem'),
    alternate = $('switch');
  const headline = $('headline'),
    explain = $('explain');
  const defaultTitle = headline.innerHTML,
    defaultText = explain.textContent,
    welcome = $('humanLabel').textContent;
  headline.parentElement.dataset.size = headline.textContent;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const lifetime = new AbortController();
  const jobs = makeJobs();
  let phase = 'ready',
    mode = null,
    lastVisual = null,
    canHear = false;
  /** @type {import('./challenges/index.js').Challenge|null} */
  let current = null;
  let errorPage = null;
  const errorSlot = document.createElement('div');
  root.append(errorSlot);
  decorate($);
  const show = wireDialogs($, photos, voice);
  const paint = (...args) => paintStatus($, ...args);
  const position = () => place({ $, panel, layer, surface });
  const creators = factories({ host, photos, voice, problem, explainError, onAssetError, submit });

  function explainError(text = '') {
    problem.hidden = !text;
    problem.textContent = text;
  }
  function details(open) {
    $('why').setAttribute('aria-expanded', String(open));
    $('details').hidden = !open;
  }
  $('why').onclick = () => details($('details').hidden);

  // 销毁题面不取消判定计时器，两者生命周期不同。
  function clearQuestion() {
    current?.destroy?.();
    current = null;
    host.inert = false;
    $('tools').inert = false;
    panel.classList.remove('sending', 'refreshing', 'fresh');
    host.replaceChildren();
    explainError();
  }
  function hidePanel() {
    panel.hidden = true;
    layer.hidden = true;
    layer.classList.remove('closing');
    surface.classList.remove('active', 'side');
    clearQuestion();
  }
  function release() {
    jobs.clear();
    errorPage?.destroy();
    errorPage = null;
    surface.inert = false;
    if (dialog.open) dialog.close();
    hidePanel();
    intro.inert = false;
    foot.inert = false;
  }
  function reset(preserveTrouble = false) {
    release();
    if (!preserveTrouble) canHear = false;
    mode = null;
    lastVisual = null;
    phase = 'ready';
    details(false);
    $('ray').textContent = Array.from({ length: 16 }, () => rnd(16).toString(16)).join('');
    $('retry').hidden = true;
    $('why').hidden = false;
    headline.innerHTML = defaultTitle;
    explain.textContent = defaultText;
    paint('ready', welcome, begin);
  }
  function begin() {
    if (phase !== 'ready') return;
    phase = 'checking';
    details(false);
    paint('pending', '正在验证…');
    // 用户仍在阅读说明时，等待对话框关闭，不能把焦点抢到背后。
    function reveal() {
      if (dialog.open) {
        jobs.later(150, reveal);
        return;
      }
      ask(drawVisual());
    }
    jobs.later(1100 + rnd(720), reveal);
  }
  function updateAlternative() {
    const audio = mode === 'audio';
    alternate.hidden = !canHear;
    alternate.title = audio ? '切换为图片验证' : '切换为语音验证';
    alternate.setAttribute('aria-label', alternate.title);
    alternate.innerHTML = icon(audio ? 'image' : 'audio', 2);
  }
  function trouble() {
    canHear = true;
    updateAlternative();
  }
  function onAssetError() {
    if (phase !== 'question') return;
    trouble();
    explainError('图片加载失败，请刷新或改用语音验证。');
  }
  function ask(which, message = '', refresh = false) {
    jobs.clear();
    clearQuestion();
    mode = which;
    phase = 'question';
    if (which !== 'audio') lastVisual = which;
    panel.classList.toggle('audio', which === 'audio');
    layer.hidden = false;
    panel.hidden = false;
    layer.scrollTop = 0;
    intro.inert = true;
    foot.inert = true;
    surface.classList.add('active');
    paint('pending', '正在验证…');
    updateAlternative();
    current = creators[which]();
    if (refresh) {
      panel.classList.add('fresh');
      jobs.later(260, () => panel.classList.remove('fresh'));
    }
    explainError(message);
    position();
    panel.setAttribute('aria-label', current.title ?? host.querySelector('.prompt').textContent);
    if (current.focus) current.focus();
    else panel.focus({ preventScroll: true });
    jobs.later(options.expiryMs, () => settle('expired', '本次验证已过期。请重新验证后再登录。'));
  }
  function replace(which) {
    if (phase !== 'question') return;
    jobs.clear();
    phase = 'changing';
    trouble();
    current.pause?.();
    host.inert = true;
    panel.classList.remove('fresh');
    panel.classList.add('refreshing');
    jobs.later(still.matches ? 0 : 150, () => ask(which, '', true));
  }
  function cancel() {
    if (phase !== 'question' || dialog.open) return;
    phase = 'closing';
    jobs.clear();
    current.pause?.();
    layer.classList.add('closing');
    jobs.later(still.matches ? 0 : 145, () => {
      reset(true);
      $('human').focus({ preventScroll: true });
    });
  }
  function settle(outcome, reason) {
    release();
    phase = 'done';
    if (outcome === 'refused' && options.errorPage) {
      const errorCode = resolveCode(options.errorPage);
      surface.inert = true;
      errorPage = mountError(errorSlot, { code: errorCode, onRetry: () => reset(true) });
      options.onResult(Object.freeze({ outcome, mode, errorCode }));
      return;
    }
    const success = outcome === 'passed';
    if (success) {
      headline.textContent = '验证成功';
      explain.textContent = '您现在可以继续访问 login.example。';
    } else {
      canHear = true;
      headline.textContent = '登录请求被拒绝';
      explain.textContent = reason;
      paint('bad', outcome === 'expired' ? '验证已过期' : '验证失败', () =>
        show('验证未通过', reason + ' 点击“重试”后可以再次勾选方框。'),
      );
    }
    $('why').hidden = true;
    const retry = $('retry');
    retry.hidden = false;
    retry.textContent = success ? '重新验证' : '重试';
    retry.onclick = () => {
      reset(!success);
      $('human').focus({ preventScroll: true });
    };
    // 回调允许宿主立即 destroy，之后不能继续操作组件或发出第二次结果。
    options.onResult(Object.freeze({ outcome, mode }));
  }
  function judge(outcome) {
    if (outcome === 'incorrect') {
      trouble();
      const audio = mode === 'audio';
      ask(
        audio ? 'audio' : drawVisual(),
        audio ? '输入有误，请听新的录音。' : '验证失败，无法登录。请重试。',
      );
      return;
    }
    if (outcome === 'refused') {
      settle('refused', '我们未能确认您是真人。请重新验证后再登录。');
      return;
    }
    release();
    phase = 'waiting';
    paint('good', '验证成功！');
    headline.textContent = '正在等待 login.example 响应…';
    explain.textContent = '这可能需要几秒钟时间。请勿刷新页面。';
    $('why').hidden = true;
    jobs.later(1500, () => settle(outcome, '登录会话已过期。请重新验证后再试。'));
  }
  function submit() {
    if (phase !== 'question' || !current || dialog.open) return;
    if (current.pending?.()) {
      explainError('请等待所有图片加载完成。');
      return;
    }
    if (current.empty?.()) {
      explainError(current.emptyMessage ?? '请先选择符合条件的方格。');
      return;
    }
    const outcome = decide(current.check(), options.refusalRate);
    phase = 'submitting';
    jobs.clear();
    current.pause?.();
    panel.focus({ preventScroll: true });
    host.inert = true;
    $('tools').inert = true;
    panel.classList.add('sending');
    if (options.delayMs > 515) {
      jobs.later(370, () => layer.classList.add('closing'));
      jobs.later(515, hidePanel);
    }
    jobs.later(options.delayMs, () => judge(outcome));
  }
  $('verify').onclick = submit;
  $('reload').onclick = () => replace(mode);
  alternate.onclick = () => {
    if (canHear) replace(mode === 'audio' ? lastVisual : 'audio');
  };
  $('info').onclick = () => {
    if (phase !== 'question') return;
    current.pause?.();
    trouble();
    show('验证提示', current.hint(), mode === 'audio' ? null : () => replace('audio'));
  };
  bindNavigation({ root, panel, dialog, layer, cancel, signal: lifetime.signal, position });
  reset();
  return {
    reset: () => reset(),
    destroy() {
      lifetime.abort();
      release();
      phase = 'disposed';
    },
  };
}
