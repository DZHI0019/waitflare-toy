/** 只处理组件内部的键盘，避免接管宿主页面的快捷键。 */
export function bindNavigation({ root, panel, dialog, layer, cancel, signal, position }) {
  const resize = () => position();
  const observer = new ResizeObserver(resize);
  observer.observe(panel);
  window.addEventListener('resize', resize, { signal });
  window.visualViewport?.addEventListener('resize', resize, { signal });
  window.visualViewport?.addEventListener('scroll', resize, { signal });
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  layer.addEventListener(
    'click',
    (e) => {
      if (e.target === layer) cancel();
    },
    { signal },
  );
  root.addEventListener(
    'keydown',
    (e) => {
      if (dialog.open || panel.hidden) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        cancel();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = [
        ...panel.querySelectorAll(
          'button:enabled,input:enabled,a[href],audio[controls],[tabindex="0"]',
        ),
      ].filter((el) => !el.closest('[hidden],[inert]'));
      if (!items.length) {
        e.preventDefault();
        return;
      }
      const active = root.activeElement;
      if (e.shiftKey && (active === items[0] || active === panel)) {
        items.at(-1).focus();
        e.preventDefault();
      }
      if (!e.shiftKey && active === items.at(-1)) {
        items[0].focus();
        e.preventDefault();
      }
    },
    { signal },
  );
}
