/** text 只使用本地状态短语。点击处理器在每个状态显式替换。 */
export function paintStatus($, state, text, click = null) {
  const b = $('human');
  if (b.dataset.state === state && $('humanLabel').textContent === text && b.onclick === click)
    return;
  b.dataset.state = state;
  if (state === 'bad') $('humanLabel').innerHTML = '<small>' + text + '</small><u>查看详情</u>';
  else $('humanLabel').textContent = text;
  b.setAttribute('aria-checked', String(state === 'good'));
  b.setAttribute('aria-busy', String(state === 'pending'));
  b.disabled = !click;
  b.onclick = click;
}
