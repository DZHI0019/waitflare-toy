import { heading } from '../ui/icons.js';
import { makePhotoDeck, rnd, shuffled } from '../core/random.js';
/** 每次挂载拥有独立的照片轮换队列。 */
export function createImageChallenges({ host, photos, explainError, problem, onAssetError }) {
  const choosePhoto = makePhotoDeck(photos);
  function picture(p, i = 0, n = 1) {
    const img = new Image();
    img.draggable = false;
    img.alt = '';
    img.style.cssText =
      'width:' +
      100 * n +
      '%;height:' +
      100 * n +
      '%;left:' +
      -100 * (i % n) +
      '%;top:' +
      -100 * Math.floor(i / n) +
      '%;object-fit:cover;object-position:' +
      p.position.join('% ') +
      '%';
    img.onerror = () => {
      if (img.isConnected) onAssetError();
    };
    img.src = p.url;
    return img;
  }
  function cell(grid, p, i, n) {
    const b = document.createElement('button');
    b.className = 'cell';
    b.type = 'button';
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-label', '第' + (1 + Math.floor(i / n)) + '行第' + ((i % n) + 1) + '列');
    b.innerHTML = '<span class="image"></span>';
    b.firstChild.append(n === 3 ? picture(p) : picture(p, i, n));
    grid.append(b);
    return b;
  }
  function select(b, on) {
    if (b.classList.contains('selected') === on) return;
    b.classList.toggle('selected', on);
    b.setAttribute('aria-pressed', String(on));
  }
  function makePhoto(type) {
    const p = choosePhoto(type),
      name = type === 'light' ? '红绿灯' : '自行车';
    host.innerHTML =
      heading('请选择所有包含以下物体的方格', name, '选择完毕后，请点击“验证”。', type) +
      '<div class="board grid" style="--n:4"></div>';
    const grid = host.querySelector('.grid'),
      active = new Set();
    function set(i, on) {
      if (on) active.add(i);
      else active.delete(i);
      select(cells[i], on);
    }
    const cells = Array.from({ length: 16 }, (_, i) => {
      const b = cell(grid, p, i, 4);
      b.onclick = (e) => {
        if (e.detail === 0) set(i, !active.has(i));
      };
      return b;
    });
    // 拖动期间以落笔前的选区为快照。手指往回收时恢复框外格子，取消手势时完整回滚。
    let drag;
    function at(e) {
      const r = grid.getBoundingClientRect(),
        clamp = (v) => Math.max(0, Math.min(3, Math.floor(4 * v)));
      return [clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height)];
    }
    function draw(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const [x, y] = at(e);
      cells.forEach((b, i) => {
        const a = i % 4,
          c = Math.floor(i / 4);
        const inside = (x - a) * (drag.x - a) <= 0 && (y - c) * (drag.y - c) <= 0;
        set(i, inside ? drag.on : drag.before.has(i));
      });
    }
    grid.onpointerdown = (e) => {
      if (drag || e.button !== 0) return;
      const [x, y] = at(e);
      drag = { id: e.pointerId, x, y, on: !active.has(y * 4 + x), before: new Set(active) };
      grid.setPointerCapture(e.pointerId);
      draw(e);
    };
    grid.onpointermove = draw;
    grid.onpointerup = (e) => {
      draw(e);
      if (drag?.id === e.pointerId) drag = null;
    };
    grid.onpointercancel = grid.onlostpointercapture = (e) => {
      if (drag?.id !== e.pointerId) return;
      cells.forEach((_, i) => set(i, drag.before.has(i)));
      drag = null;
    };
    const need = p.answer,
      allowed = new Set([...need, ...(p.optional || [])]);
    return {
      check: () => need.every((i) => active.has(i)) && [...active].every((i) => allowed.has(i)),
      empty: () => !active.size,
      hint: () =>
        '点选方格，或拖出矩形一次选中多格。再点一下可以取消。' +
        (type === 'light'
          ? '灯罩和灯箱都算，支架和电线不算。'
          : '车轮、车把和车架都算，地上的影子不算。') +
        '只有一点擦过边界的格子可选可不选。',
    };
  }
  function makeDynamic() {
    const kind = rnd(2) ? 'bike' : 'light',
      name = kind === 'light' ? '红绿灯' : '自行车';
    const targets = shuffled(photos.filter((p) => p.kind === kind));
    const rest = shuffled(photos.filter((p) => p.kind !== kind && p.kind !== 'sky'));
    const count = Math.min(3, targets.length - 1);
    const cards = shuffled([...targets.splice(0, count), ...rest.splice(0, 9 - count)]);
    const queue = targets.slice(0, 2);
    let pending = 0,
      wrong = false,
      dead = false;
    const timers = new Set();
    function after(ms, fn) {
      const id = setTimeout(() => {
        timers.delete(id);
        if (!dead) fn();
      }, ms);
      timers.add(id);
    }
    function destroy() {
      dead = true;
      timers.forEach(clearTimeout);
      timers.clear();
    }
    host.innerHTML =
      heading('请选择所有包含以下物体的图片', name, '没有此类图片后，请点击“验证”。', kind) +
      '<div class="board grid dynamic" style="--n:3"></div>';
    const grid = host.querySelector('.grid');
    cards.forEach((p, i) => {
      const b = cell(grid, p, i, 3);
      b.onclick = (e) => {
        if (dead || b.disabled) return;
        const root = host.getRootNode(),
          panel = host.closest('[role="dialog"]');
        const keyboard = e.detail === 0 && root.activeElement === b;
        // 禁用当前按钮会把键盘焦点丢给宿主，导致切图时 Escape 和 Tab 失效。
        if (root.activeElement === b) panel.focus({ preventScroll: true });
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const hold = 270,
          out = 600 + Math.min(pending, 3) * 105 + rnd(100),
          fadeIn = 560;
        b.style.setProperty('--fade-out', out + 'ms');
        b.style.setProperty('--fade-in', fadeIn + 'ms');
        b.disabled = true;
        b.setAttribute('aria-busy', 'true');
        select(b, true);
        pending++;
        const next = queue.length
          ? queue.shift()
          : rest.shift() ||
            shuffled(photos.filter((t) => t.kind !== kind && !cards.includes(t)))[0];
        // 淡出时并行解码新图。destroy 后解码仍可能返回，必须先检查 dead。
        const img = picture(next);
        const ready = img.decode
          ? img.decode().then(
              () => true,
              () => false,
            )
          : new Promise((resolve) => {
              if (img.complete) resolve(img.naturalWidth > 0);
              else {
                img.onload = () => resolve(true);
                img.onerror = () => resolve(false);
              }
            });
        function unlock() {
          b.classList.remove('revealing');
          b.disabled = false;
          b.removeAttribute('aria-busy');
          pending--;
          if (keyboard && root.activeElement === panel) b.focus({ preventScroll: true });
          if (!pending && problem.textContent === '请等待所有图片加载完成。') explainError();
        }
        if (!reduced) after(hold, () => b.classList.add('fading'));
        after(hold + out + (reduced ? fadeIn : 0), async () => {
          const loaded = await ready;
          if (dead) return;
          if (loaded) {
            if (cards[i].kind !== kind) wrong = true;
            cards[i] = next;
            b.firstChild.replaceChildren(img);
          } else {
            if (next.kind === kind) queue.unshift(next);
            onAssetError();
          }
          select(b, false);
          b.classList.remove('fading');
          if (reduced) {
            unlock();
            return;
          }
          b.classList.add('revealing');
          after(fadeIn, unlock);
        });
      };
    });
    return {
      check: () => !wrong && !pending && cards.every((p) => p.kind !== kind),
      pending: () => pending,
      hint: () =>
        '选中的图片会逐一替换。请等所有新图片出现后，继续选择含有' +
        name +
        '的图片，直到一张也没有。误选也会验证失败。',
      destroy,
    };
  }

  return { light: () => makePhoto('light'), bike: () => makePhoto('bike'), grid: makeDynamic };
}
