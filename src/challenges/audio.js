import { newDigits } from '../core/random.js';
import { decodePcm, renderWave } from '../core/wave.js';

/**
 * 只在第一次切入语音时解码。题目答案属于单个挑战，禁止透传到宿主回调。
 * 用户手势直接触发 play，避免移动浏览器的自动播放限制。
 */
export function createAudioFactory({ host, voice, explainError, submit }) {
  let samples;
  let previous = '';
  return function makeAudio() {
    samples ??= voice.clips.map(decodePcm);
    const digits = newDigits(previous);
    const answer = digits.join('');
    previous = answer;
    const data = renderWave(
      samples,
      digits,
      voice.rate,
      1 + Math.floor(Math.random() * 0x7ffffffe),
    );
    const url = URL.createObjectURL(new Blob([data], { type: 'audio/wav' }));
    host.innerHTML = `<section class="listening">
    <h3 id="instructions">请输入您听到的数字</h3>
    <div class="playback">
      <button type="button" id="play" aria-describedby="instructions">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg><span>播放</span>
      </button>
      <audio id="recording" preload="auto" aria-label="验证录音"></audio>
      <a id="download" download="digits.wav" aria-label="下载这段录音" title="下载这段录音">
       <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18h14v2H5z"/></svg>
      </a>
    </div>
    <label class="answer">
      <span>输入答案</span>
      <input type="text" id="digits" inputmode="numeric" autocomplete="off" autocapitalize="off"
        spellcheck="false" aria-describedby="instructions audioNotice" enterkeyhint="done"/>
    </label>
    <p id="audioNotice" aria-live="polite">如需重听，请按 R 键或再次播放。</p>
    </section>`;
    const player = host.querySelector('audio');
    const input = host.querySelector('input');
    const button = host.querySelector('#play');
    const label = button.querySelector('span');
    const link = host.querySelector('a');
    const notice = host.querySelector('#audioNotice');
    const native = matchMedia('(pointer:coarse)').matches;
    player.controls = native;
    player.hidden = !native;
    button.hidden = native;
    if (native) notice.textContent = '如需重听，请重新播放这段录音。';
    link.href = url;
    let destroyed = false;
    function invalidPlayback() {
      if (!destroyed) explainError('无法播放，请下载录音或刷新验证。');
    }
    function focus() {
      (native ? player : button).focus({ preventScroll: true });
    }
    function replay() {
      if (destroyed || host.inert) return;
      player.currentTime = 0;
      player.play().catch((e) => {
        if (e.name !== 'AbortError') invalidPlayback();
      });
      if (!native) input.focus({ preventScroll: true });
    }
    function update() {
      if (destroyed) return;
      const playing = !player.paused && !player.ended;
      label.textContent = playing ? '重新播放' : player.currentTime > 0 ? '重播' : '播放';
      button.classList.toggle('playing', playing);
      button.style.setProperty(
        '--timeline',
        (100 * player.currentTime) / (player.duration || 1) + '%',
      );
    }
    for (const event of ['play', 'pause', 'ended', 'timeupdate'])
      player.addEventListener(event, update);
    player.onerror = invalidPlayback;
    player.src = url;
    button.onclick = replay;
    // 输入值始终是字符串。丢掉前导 0 会令一些正确答案永远无法通过。
    input.oninput = () => {
      input.value = input.value
        .normalize('NFKC')
        .replace(/[^0-9]/g, '')
        .slice(0, digits.length);
      input.parentElement.classList.toggle('filled', Boolean(input.value));
      if (input.value) explainError();
    };
    input.onkeydown = (event) => {
      if (event.isComposing || event.ctrlKey || event.altKey || event.metaKey || event.repeat)
        return;
      if (event.key.toLowerCase() === 'r') {
        event.preventDefault();
        replay();
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        submit();
      }
    };
    return {
      title: '语音验证',
      empty: () => input.value.length !== digits.length,
      emptyMessage: '请输入录音中的五位数字。',
      check: () => input.value === answer,
      focus,
      pause: () => player.pause(),
      hint: () =>
        '播放录音后，按顺序输入听到的五位数字。按 R 可重播，按回车提交。刷新会更换录音，图片按钮可以切回原验证方式。',
      destroy() {
        destroyed = true;
        player.pause();
        player.onerror = null;
        player.removeAttribute('src');
        player.load();
        URL.revokeObjectURL(url);
      },
    };
  };
}
