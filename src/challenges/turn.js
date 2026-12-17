/** 两个视角使用同一份车身几何体，方向以 45 度为单位，插值只参与渲染。 */
export function makeTurn(host, api) {
  const random = (n) => Math.floor(Math.random() * n);
  const target = random(8);
  let step = (target + 1 + random(7)) % 8;
  let angle = step,
    start = step,
    started = 0,
    frame = 0;
  const unit = Math.PI / 4;
  const reducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const button = (
    sign,
    label,
  ) => `<button type="button" class="tt-rotate" data-turn="${sign}" aria-label="${label} 45 度">
    <svg aria-hidden="true" viewBox="0 0 32 32" width="28" height="28" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" fill="none">
      <g transform="translate(16 16) scale(${sign} 1)"><path d="M-9 0H9M2-7L9 0 2 7"/></g>
    </svg></button>`;
  host.innerHTML =
    api.heading('用箭头将右侧的汽车转到', '相同方向', '与左侧示例的车头方向保持一致', 'car') +
    `<div class="board tt-board">
      <canvas width="840" height="840" role="img"></canvas>
      ${button(-1, '逆时针旋转')}${button(1, '顺时针旋转')}
    </div>`;
  const canvas = host.querySelector('.tt-board canvas');
  const c = canvas.getContext('2d');
  const names = ['右', '右下', '下', '左下', '左', '左上', '上', '右上'];
  const index = (n) => ((n % 8) + 8) % 8;
  const tau = Math.PI * 2;

  function fill(color, stroke, width) {
    if (color) {
      c.fillStyle = color;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke();
    }
  }
  function oval(x, y, rx, ry, color, stroke, width) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, tau);
    fill(color, stroke, width);
  }
  function gradient(y1, y2, ...colors) {
    const g = c.createLinearGradient(0, y1, 0, y2);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function line(points, color, width) {
    c.beginPath();
    points.forEach(([x, y]) => c.lineTo(x, y));
    fill(null, color, width);
  }
  function label(text, x, y, color, size) {
    c.fillStyle = color;
    c.font = 'bold ' + size + 'px "Microsoft YaHei", "PingFang SC", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, x, y);
  }

  function stage(cx, cy, scale, rot) {
    c.save();
    c.translate(cx, cy);
    c.scale(scale, scale);
    const yaw = rot * unit,
      s = Math.sin(yaw),
      q = Math.cos(yaw);
    const pitch = 0.65,
      up = Math.sqrt(1 - pitch * pitch);
    const project = (x, y, z = 0) => [q * x - s * y, pitch * (s * x + q * y) - z * up];
    const poly = (points, color, stroke, width = 0.5) => {
      c.beginPath();
      for (const point of points) c.lineTo(...project(...point));
      c.closePath();
      fill(color, stroke, width);
    };
    const path = (points, color, width = 0.65) =>
      line(
        points.map((p) => project(...p)),
        color,
        width,
      );
    // Ground marker and shadow are drawn before the body for correct occlusion.
    oval(0, 5, 108, 108 * pitch, '#d1def1');
    oval(0, 0, 108, 108 * pitch, gradient(-70, 72, '#fbfdff', '#e4edfa'), '#bdcde2', 1);
    oval(0, 0, 98, 98 * pitch, null, '#ccd9eb', 1);
    for (let i = 0; i < 8; i++) {
      const [x, y] = project(Math.cos(i * unit - yaw) * 98, Math.sin(i * unit - yaw) * 98);
      oval(x, y, 3, 2, '#a5bad8');
    }
    // Lift the pointer when the hood would hide it behind the car.
    const lift = -Math.min(0, s) * 56;
    poly(
      [
        [81, -6],
        [92, -6],
        [92, -13],
        [107, 0],
        [92, 13],
        [92, 6],
        [81, 6],
      ].map(([x, y]) => [x, y, lift]),
      '#286de0',
      '#ffffff',
      0.8,
    );
    c.save();
    c.translate(3, 2);
    c.scale(1, pitch);
    c.rotate(yaw);
    for (let i = 0; i < 7; i++) oval(0, 0, 76 - 1.5 * i, 45 - i, '#24314d14');
    c.restore();

    // A ring is a bevelled rectangle in a horizontal plane. Each band is
    // convex, so the projected winding identifies visible faces without WebGL.
    const ring = (a, b, w, z, r) => [
      [b, -w + r, z],
      [b, w - r, z],
      [b - r, w, z],
      [a + r, w, z],
      [a, w - r, z],
      [a, -w + r, z],
      [a + r, -w, z],
      [b - r, -w, z],
    ];
    function band(bottom, top, colors) {
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8,
          a = bottom[i],
          b = bottom[j];
        const A = project(...a),
          B = project(...b),
          D = project(...top[i]);
        if ((B[0] - A[0]) * (D[1] - A[1]) <= (B[1] - A[1]) * (D[0] - A[0])) continue;
        const light = Math.cos(yaw + i * unit + 2.36);
        const color =
          typeof colors === 'string' ? colors : colors[light > 0.35 ? 2 : light > -0.45 ? 1 : 0];
        poly([a, b, top[j], top[i]], color, color, 0.36);
      }
    }
    function wheel(x, side, near) {
      const disk = (y, r) =>
        Array.from({ length: 32 }, (_, i) => [
          x + r * Math.cos((i * tau) / 32),
          side * y,
          14 + r * Math.sin((i * tau) / 32),
        ]);
      const tire = disk(36.5, 14);
      // Rounded tread extends out of the wheel well.
      for (let i = 0; i <= 10; i++) poly(disk(26 + i, 14), '#151d2b', '#151d2b');
      if (!near) return;
      poly(tire, '#253040', '#111926', 0.9);
      poly(disk(37, 10), '#ced9e7', '#121c2d', 1.25);
      poly(disk(37, 8), '#506178');
      for (let i = 0; i < 6; i++) {
        const spoke = (i * tau) / 6;
        path(
          [
            [x, 37 * side, 14],
            [x + 8 * Math.cos(spoke), 37 * side, 14 + 8 * Math.sin(spoke)],
          ],
          '#dfebf5',
          2.25,
        );
      }
      poly(disk(37.2, 4), '#b5c1cd', '#e9f4ff', 0.5);
      poly(disk(37.5, 2.3), '#36455b');
    }
    const side = q >= 0 ? 1 : -1;
    for (const x of [-46, 46]) wheel(x, -side, false);
    const chassis = ring(-69, 70, 31, 10, 6);
    const bumper = ring(-75, 76, 34, 15, 6);
    const lower = ring(-75, 76, 34, 20, 6);
    const belt = ring(-74, 75, 34, 32, 7);
    const hood = ring(-69, 70, 30, 37, 5);
    band(chassis, bumper, ['#1f2836', '#343d4c', '#4a5262']);
    band(bumper, lower, ['#cf7700', '#ee9700', '#ffaf00']);
    band(lower, belt, ['#eb8a02', '#ffb000', '#ffc807']);
    band(belt, hood, ['#ffaf03', '#ffcb14', '#ffe15b']);
    poly(hood, gradient(-65, 17, '#fff393', '#ffda21', '#ffb100'));
    path(
      [
        [64, -24, 37],
        [68, -20, 37],
        [68, 20, 37],
        [64, 24, 37],
      ],
      '#fff68a',
      1.4,
    );

    // Bumper and fascia at the visible end.
    const front = s > 0;
    const end = front ? 76 : -75;
    const face = (y1, y2, z1, z2, color, stroke, width = 0.5) =>
      poly(
        [
          [end, y1, z1],
          [end, y2, z1],
          [end, y2, z2],
          [end, y1, z2],
        ],
        color,
        stroke,
        width,
      );
    if (Math.abs(s) > 0.015) {
      face(-26, 26, 13, 16, '#324055');
      face(-25, 25, 16, 17, '#ffd43d');
      if (front) {
        face(-13, 13, 21, 30, '#182234', '#e0b04d');
        for (let z = 23; z < 31; z += 3) face(-12, 12, z, z + 0.85, '#748398');
        face(-2, 2, 24, 28, '#d1dfed');
      } else {
        face(-9, 9, 20, 26, '#f6b913', '#b87415');
        face(-5, 5, 29, 31, '#374252');
      }
      for (const d of [-1, 1]) {
        face(
          d * 15,
          d * 26,
          22,
          31,
          front ? '#f4fcff' : '#db2d22',
          front ? '#80612a' : '#942e11',
          1.2,
        );
        face(d * 16, d * 25, 23, 25, front ? '#bad2e9' : '#ff902f');
        face(d * 17, d * 23, 28, 30, front ? 'white' : '#ff6145');
      }
      face(-7, 7, front ? 13 : 20, front ? 19 : 26, '#eaf5ff', '#303649', 0.9);
      face(-4, 4, front ? 15 : 22, front ? 17 : 24, '#69829a');
    }

    // Yellow doors, black checker band, and chrome handles.
    const sy = 34.1 * side;
    if (Math.abs(q) > 0.015) {
      poly(
        [
          [61, sy, 24],
          [68, sy, 24],
          [68, sy, 31],
          [63, sy, 31],
        ],
        '#f4fdff',
        '#b57a16',
        0.65,
      );
      poly(
        [
          [-67, sy, 23],
          [-60, sy, 23],
          [-61, sy, 31],
          [-67, sy, 31],
        ],
        '#e23524',
        '#a34412',
        0.7,
      );
      path(
        [
          [-66, sy, 25],
          [-61, sy, 25],
        ],
        '#ff9c31',
        1.7,
      );
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 14; i++)
          if ((i + j) % 2 === 0) {
            const left = -29 + 4 * i,
              z = 24 + 4 * j;
            poly(
              [
                [left, sy, z],
                [left + 4, sy, z],
                [left + 4, sy, z + 4],
                [left, sy, z + 4],
              ],
              '#22252c',
            );
          }
      for (const x of [-31, -9, 28])
        path(
          [
            [x, sy, 17],
            [x, sy, 32],
            [x - 1, 30 * side, 37],
          ],
          '#9f600a',
        );
      for (const x of [-27, -5])
        path(
          [
            [x, 32 * side, 34],
            [x + 6, 32 * side, 34],
          ],
          '#494035',
          1.8,
        );
      path(
        [
          [-30, sy, 16],
          [28, sy, 16],
        ],
        '#ffda38',
        1.1,
      );
      for (const x of [-46, 46]) {
        const arc = Array.from({ length: 17 }, (_, i) => [
          x + 15.5 * Math.cos((i * Math.PI) / 16),
          sy,
          14 + 15.5 * Math.sin((i * Math.PI) / 16),
        ]);
        poly(arc, '#202938', '#303542', 1.5);
        wheel(x, side, true);
      }
    }

    // Glazed cabin with foreshortened highlights, then its roof.
    const foot = ring(-57, 43, 30, 37, 5);
    const crown = ring(-39, 18, 24, 58, 4);
    band(foot, crown, ['#e69a10', '#ffc220', '#ffde42']);
    for (const which of [0, 2, 4, 6]) {
      const value = which === 0 ? s : which === 2 ? q : which === 4 ? -s : -q;
      const point = (u, v) =>
        foot[which].map(
          (n, k) =>
            ((1 - u) * n + u * foot[which + 1][k]) * (1 - v) +
            ((1 - u) * crown[which][k] + u * crown[which + 1][k]) * v,
        );
      const v0 = project(...point(0, 0)),
        v1 = project(...point(1, 0)),
        v2 = project(...point(0, 1));
      if ((v1[0] - v0[0]) * (v2[1] - v0[1]) <= (v1[1] - v0[1]) * (v2[0] - v0[0])) continue;
      function pane(left, right) {
        const glass = [
          point(left, 0.09),
          point(right, 0.09),
          point(right, 0.92),
          point(left, 0.92),
        ];
        const g = c.createLinearGradient(
          ...project(...point(0.5, 0.95)),
          ...project(...point(0.5, 0.1)),
        );
        g.addColorStop(0, value < 0 ? '#97c5e8' : '#6b9dcb');
        g.addColorStop(0.52, '#355678');
        g.addColorStop(1, '#1c2c45');
        poly(glass, g, '#1b293d', 1.6);
        poly(
          [
            point(left + 0.018, 0.86),
            point(right - 0.02, 0.86),
            point(right - 0.02, 0.72),
            point(left + 0.018, 0.37),
          ],
          '#b4e2ff39',
        );
        const u = right - left;
        poly(
          [
            point(left + u * 0.35, 0.89),
            point(left + u * 0.56, 0.89),
            point(left + u * 0.36, 0.13),
            point(left + u * 0.15, 0.13),
          ],
          '#ceefff28',
        );
      }
      if (which === 0 || which === 4) {
        pane(0.05, 0.95);
        if (which === 4)
          for (let i = 0.23; i < 0.8; i += 0.14)
            path([point(0.1, i), point(0.9, i)], '#e1edfa51', 0.55);
        if (which === 0) path([point(0.15, 0.1), point(0.53, 0.16)], '#171f2c', 1.5);
      } else {
        const divider = which === 2 ? 0.54 : 0.46;
        pane(0.035, divider - 0.03);
        pane(divider + 0.03, 0.965);
      }
    }
    const roof = ring(-36, 16, 21.5, 61, 5);
    band(crown, roof, ['#f9ae00', '#ffd023', '#fff17a']);
    poly(roof, gradient(-65, -20, '#ffe657', '#ffc40b'));
    path(
      [
        [-31, 19 * side, 61],
        [11, 19 * side, 61],
      ],
      '#fff280',
      1.45,
    );
    const sign = ring(-14, -3, 14, 62, 1),
      cap = ring(-13, -4, 12, 71, 1);
    poly(ring(-15, -2, 15, 61, 2), '#87511f');
    band(sign, cap, ['#ece1c3', '#fff6d6', '#fffce7']);
    poly(cap, '#fffefa');
    if (Math.abs(s) > 0.1) {
      const a = project(front ? -3 : -14, front ? 11 : -11, 63);
      const b = project(front ? -3 : -14, front ? -11 : 11, 63);
      c.save();
      c.transform((b[0] - a[0]) / 22, (b[1] - a[1]) / 22, 0, up, a[0], a[1]);
      c.fillStyle = '#202735';
      c.font = '900 8px sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'bottom';
      c.fillText('TAXI', 11, 1, 20);
      c.restore();
    }
    c.restore();
  }
  function draw() {
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.fillStyle = gradient(0, 420, '#f7faff', '#e9f1fc');
    c.fillRect(0, 0, 420, 420);
    for (let x = 10; x < 420; x += 20)
      for (let y = 10; y < 420; y += 20) oval(x, y, 1, 1, '#cddbf0');
    label('目标方向', 79, 58, '#4b5b70', 17);
    label('当前方向', 287, 58, '#2865c8', 17);
    line(
      [
        [159, 80],
        [159, 282],
      ],
      '#c4d2e7',
      1,
    );
    stage(79, 196, 0.635, target);
    stage(289, 204, 1.09, angle);
    for (let i = 0; i < 8; i++) {
      const a = i * unit;
      oval(
        210 + Math.cos(a) * 16,
        359 + Math.sin(a) * 16,
        3,
        3,
        index(step) === i ? '#286de0' : '#a4bada',
      );
    }
    c.save();
    c.translate(210, 359);
    c.rotate(angle * unit);
    c.beginPath();
    c.moveTo(10, 0);
    c.lineTo(-6, -6);
    c.lineTo(-3, 0);
    c.lineTo(-6, 6);
    c.closePath();
    fill('#286de0');
    c.restore();
    canvas.setAttribute(
      'aria-label',
      '目标车头朝' + names[target] + '，当前朝' + names[index(step)] + '。可用左右方向键调整。',
    );
  }
  function animate(now) {
    const t = Math.max(0, Math.min((now - started) / 240, 1));
    angle = step + (start - step) * (1 - t) ** 3;
    draw();
    frame = t < 1 ? requestAnimationFrame(animate) : 0;
  }
  function turn(delta) {
    cancelAnimationFrame(frame);
    start = angle;
    step += delta;
    started = performance.now();
    animate(started + (reducedMotion ? 240 : 0));
  }
  function onKey(e) {
    if (
      e.defaultPrevented ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      !host.isConnected ||
      !canvas.getClientRects().length
    )
      return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (e.target.closest) {
      const dialog = e.target.closest('dialog,[role="dialog"]');
      if (dialog && !dialog.contains(canvas)) return;
      if (e.target.closest('input,textarea,select,[contenteditable="true"]')) return;
    }
    if (canvas.closest('[inert],[aria-hidden="true"]')) return;
    e.preventDefault();
    turn(e.key === 'ArrowLeft' ? -1 : 1);
  }
  const controls = host.querySelectorAll('.tt-rotate');
  for (const b of controls) b.onclick = () => turn(+b.dataset.turn);
  host.addEventListener('keydown', onKey);
  draw();
  return {
    check: () => index(step) === target,
    hint: () =>
      '左边的车头朝' +
      names[target] +
      '，把右边的车头也转向' +
      names[target] +
      '。白灯是车头，红灯是车尾。',
    destroy() {
      cancelAnimationFrame(frame);
      host.removeEventListener('keydown', onKey);
      for (const b of controls) b.onclick = null;
    },
  };
}
