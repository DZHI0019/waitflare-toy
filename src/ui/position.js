/** 软键盘可能只平移、缩短可视区，CSS 媒体查询仍然读到完整屏幕。 */
export function place({ $, panel, layer, surface }) {
  if (panel.hidden || !panel.isConnected) return;
  const viewport = window.visualViewport;
  const width = viewport?.width ?? window.innerWidth;
  const height = viewport?.height ?? window.innerHeight;
  const left = viewport?.offsetLeft ?? 0;
  const top = viewport?.offsetTop ?? 0;

  // 滚动层限定在可见区域。极矮的设备仍可在键盘上方滚到工具栏。
  layer.style.inset = top + 'px auto auto ' + left + 'px';
  layer.style.width = width + 'px';
  layer.style.height = height + 'px';
  // 先选择排版，再测量实际高度。阈值不能取决于测量结果，以免反复触发 ResizeObserver。
  const audio = panel.classList.contains('audio');
  panel.classList.toggle('compact', audio && height < 310);
  panel.classList.toggle('columns', audio && height < 250 && width >= 390);

  // 锚点相对于布局视口，面板相对于上面已移动的滚动层。
  const anchor = $('human').parentElement.getBoundingClientRect();
  const right = anchor.right - left;
  const mid = anchor.top - top + anchor.height / 2;
  const w = panel.offsetWidth;
  const h = panel.offsetHeight;
  const fits = width >= 900 && right + w + 52 < width && height > 560 && mid >= 38 && mid < height;
  layer.classList.toggle('floating', fits);
  surface.classList.toggle('side', fits);
  const x = fits ? right + 26 : (width - w) / 2;
  const alertHeight = $('problem').offsetHeight;
  const center = Math.min(height - h - 4, (height - h + alertHeight) / 2);
  const y = Math.max(4, fits ? Math.min(center, mid - 38) : center);
  panel.style.left = Math.max(0, Math.round(x)) + 'px';
  panel.style.top = Math.round(y) + 'px';
  panel.style.setProperty('--pointer', Math.max(24, Math.min(h - 24, mid - y)) + 'px');
}
