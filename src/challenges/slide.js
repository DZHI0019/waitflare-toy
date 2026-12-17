/** 拼图基准为 400 × 304，拖动量存为比例。横竖屏切换不会改变已完成的位移。 */
export function makeSlide(host, api) {
  host.innerHTML =
    api.heading('请拖动下方滑块完成', '拼图验证', '将拼图移动到缺口处', 'puzzle') +
    `<div class="board sl-board">
      <canvas class="sl-scene" width="800" height="608" aria-label="拼图缺口"></canvas>
      <canvas class="sl-piece" width="216" height="216" aria-hidden="true" hidden></canvas>
      <div class="sl-info" role="status">正在加载拼图…</div>
      <div class="sl-track">
        <div class="sl-fill"></div>
        <span class="sl-label">向右滑动完成拼图</span>
        <div class="sl-thumb" role="slider" aria-label="拖动拼图，或按左右方向键微调" aria-orientation="horizontal"
          aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-disabled="true" tabindex="0">
          <svg aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">
            <path d="m10 11 9 9-9 9m11-18 9 9-9 9"/>
          </svg>
        </div>
      </div>
    </div>`;
  const board = host.querySelector('.sl-board');
  const el = (name) => board.querySelector('.sl-' + name);
  const scene = el('scene'),
    piece = el('piece'),
    info = el('info');
  const track = el('track'),
    thumb = el('thumb'),
    fill = el('fill'),
    label = el('label');
  const image = new Image();
  const left = 43,
    span = 294;
  const holeX = Math.round(170 + 151 * Math.random());
  const holeY = Math.round(94 + 139 * Math.random());
  const target = (holeX - left) / span;
  let ready = false,
    destroyed = false,
    value = 0,
    drag = null;
  board.classList.add('sl-loading');

  function shape(c) {
    c.beginPath();
    c.moveTo(-29, -33);
    c.lineTo(-9, -33);
    c.bezierCurveTo(-3, -33, -11, -39, -11, -44);
    c.bezierCurveTo(-11, -58, 11, -58, 11, -44);
    c.bezierCurveTo(11, -39, 3, -33, 9, -33);
    c.lineTo(29, -33);
    c.quadraticCurveTo(33, -33, 33, -29);
    c.lineTo(33, -9);
    c.bezierCurveTo(33, -3, 39, -11, 44, -11);
    c.bezierCurveTo(58, -11, 58, 11, 44, 11);
    c.bezierCurveTo(39, 11, 33, 3, 33, 9);
    c.lineTo(33, 29);
    c.quadraticCurveTo(33, 33, 29, 33);
    c.lineTo(-29, 33);
    c.quadraticCurveTo(-33, 33, -33, 29);
    c.lineTo(-33, 9);
    c.bezierCurveTo(-33, 3, -27, 11, -22, 11);
    c.bezierCurveTo(-8, 11, -8, -11, -22, -11);
    c.bezierCurveTo(-27, -11, -33, -3, -33, -9);
    c.lineTo(-33, -29);
    c.quadraticCurveTo(-33, -33, -29, -33);
    c.closePath();
  }

  function render() {
    if (destroyed) return;
    const bg = scene.getContext('2d'),
      tile = piece.getContext('2d');
    const scale = Math.max(400 / image.naturalWidth, 304 / image.naturalHeight);
    const w = image.naturalWidth * scale,
      h = image.naturalHeight * scale;
    const dx = (400 - w) * (0.2 + 0.8 * Math.random()),
      dy = (304 - h) / 2;
    bg.scale(2, 2);
    bg.drawImage(image, dx, dy, w, h);

    // Both canvases sample the same rectangle, without reading any pixels.
    tile.scale(2, 2);
    tile.translate(44, 64);
    shape(tile);
    tile.save();
    tile.clip();
    tile.drawImage(image, dx - holeX, dy - holeY, w, h);
    tile.restore();
    tile.strokeStyle = '#fff';
    tile.lineWidth = 2.4;
    tile.stroke();

    bg.translate(holeX, holeY);
    shape(bg);
    bg.fillStyle = 'rgba(4,17,39,.64)';
    bg.fill();
    bg.strokeStyle = 'rgba(255,255,255,.9)';
    bg.lineWidth = 2.4;
    bg.stroke();
    bg.save();
    bg.clip();
    bg.rect(-90, -90, 180, 180);
    bg.fillStyle = '#021d43';
    bg.shadowOffsetX = 2;
    bg.shadowOffsetY = 6;
    bg.shadowBlur = 10;
    bg.shadowColor = 'rgba(0,9,27,.85)';
    bg.fill('evenodd');
    bg.restore();

    piece.style.top = (holeY - 64) / 4 + '%';
    piece.hidden = false;
    info.hidden = true;
    ready = true;
    board.classList.remove('sl-loading');
    thumb.setAttribute('aria-disabled', 'false');
    move(0);
  }

  function move(next) {
    value = Math.min(1, Math.max(0, next));
    piece.style.left = (left + span * value - 44) / 4 + '%';
    thumb.style.left = 81 * value + '%';
    fill.style.width = value ? 81 * value + 9.5 + '%' : '0';
    label.style.opacity = String(Math.max(0, 1 - value * 8));
    thumb.setAttribute('aria-valuenow', String(Math.round(100 * value)));
  }
  function width() {
    return board.getBoundingClientRect().width || 400;
  }
  function travel(onPiece) {
    return width() * (onPiece ? span / 400 : 0.81);
  }
  function offset() {
    return (target - value) * travel(true);
  }
  function down(e) {
    if (!ready || drag || e.button !== 0) return;
    const onPiece = e.target === piece;
    if (!onPiece && !track.contains(e.target)) return;
    e.preventDefault();
    thumb.focus({ preventScroll: true });
    if (!onPiece && !thumb.contains(e.target)) {
      const r = track.getBoundingClientRect();
      move(((e.clientX - r.left) / r.width - 0.095) / 0.81);
    }
    drag = { id: e.pointerId, x: e.clientX, onPiece };
    board.setPointerCapture(e.pointerId);
    board.classList.add('sl-moving');
  }
  function update(e) {
    if (!drag || drag.id !== e.pointerId) return;
    move(value + (e.clientX - drag.x) / travel(drag.onPiece));
    drag.x = e.clientX;
  }
  function release(e) {
    if (!drag || drag.id !== e.pointerId) return;
    if (e.type === 'pointerup') update(e);
    drag = null;
    board.classList.remove('sl-moving');
    if (board.hasPointerCapture(e.pointerId)) board.releasePointerCapture(e.pointerId);
  }
  function key(e) {
    if (!ready || drag || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (
      !board.isConnected ||
      !board.getClientRects().length ||
      board.closest('[inert],[aria-hidden="true"]')
    )
      return;
    if (e.target.closest) {
      const dialog = e.target.closest('dialog,[role="dialog"]');
      if (dialog && !dialog.contains(board)) return;
      if (e.target.closest('input,textarea,select,[contenteditable="true"]')) return;
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const direction = e.key === 'ArrowLeft' ? -1 : 1;
      move(value + (direction * (e.shiftKey ? 10 : 1)) / travel(true));
    } else if (e.target === thumb && (e.key === 'Home' || e.key === 'End')) {
      move(e.key === 'Home' ? 0 : 1);
    } else return;
    e.preventDefault();
  }
  board.addEventListener('pointerdown', down);
  board.addEventListener('pointermove', update);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    board.addEventListener(type, release);
  host.addEventListener('keydown', key);
  image.onload = render;
  image.onerror = () => {
    if (!destroyed) info.textContent = '图片加载失败，请点击刷新重试';
  };
  image.src = api.wall;
  return {
    pending: () => !ready || !!drag,
    check: () => ready && !drag && Math.abs(offset()) <= 5,
    hint: () =>
      !ready
        ? info.textContent
        : Math.abs(offset()) <= 5
          ? '拼图已经对齐，点击验证即可。'
          : '再往' +
            (offset() > 0 ? '右' : '左') +
            '移一点。可以直接拖动拼图，也可以按左右方向键微调。',
    destroy() {
      destroyed = true;
      image.onload = image.onerror = null;
      if (drag && board.hasPointerCapture(drag.id)) board.releasePointerCapture(drag.id);
      drag = null;
      board.removeEventListener('pointerdown', down);
      board.removeEventListener('pointermove', update);
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
        board.removeEventListener(type, release);
      host.removeEventListener('keydown', key);
    },
  };
}
