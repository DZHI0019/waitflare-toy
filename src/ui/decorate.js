import { icon } from './icons.js';
/** 保持指示器节点不变，避免切题时重启转圈动画。 */
export function decorate($) {
  const brand =
    '<svg viewBox="0 0 36 40" aria-hidden="true"><path fill="#337af2" d="M18 1 34 7v11c0 10-6 16-16 21C8 34 2 28 2 18V7Z"/><path fill="#1c61d6" d="M18 1v38c10-5 16-11 16-21V7Z"/><path fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" d="m10 19 5 5 11-11"/></svg>';
  $('brand').innerHTML = brand;
  $('cloud').innerHTML =
    '<svg viewBox="0 0 68 33" aria-hidden="true"><path fill="#ffa126" d="M35 30A14 14 0 1 1 54 12a9.4 9.4 0 0 1 2 18Z"/><path fill="#f77912" stroke="#fafafa" stroke-width="2" d="M8 31a7 7 0 0 1 0-14 9 9 0 0 1 11-6c8-15 29-10 28 7 7 0 9 7 6 13Z"/><path stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" d="M23 15h11m-11 10h11m-10-9 9 8m0-8-9 8"/></svg>';
  $('reload').innerHTML = icon('reload', 2.3);
  $('info').innerHTML = icon('info', 2.1);
  $('dismiss').innerHTML = icon('close');
  $('busy').innerHTML =
    '<g>' +
    Array.from(
      { length: 8 },
      (_, i) => '<circle cx="15" cy="1.5" r="1.5" transform="rotate(' + i * 45 + ' 15 15)"/>',
    ).join('') +
    '</g>';
}
