/** 统一坐标系，状态徽章和底部指示箭头由同一个 fault 字段驱动。 */
const shapes = {
  browser:
    '<rect x="27" y="1" width="98" height="80" rx="10"/><path d="M36 25h80v46H36zm20-15h60v6H56z" fill="var(--stripe)"/><g fill="var(--stripe)"><circle cx="39" cy="13" r="3.5"/><circle cx="49" cy="13" r="3.5"/></g>',
  edge: '<path d="M16 80a16 16 0 0 1 0-32 19 19 0 0 1 29-20 41 41 0 0 1 80 13 20 20 0 1 1 8 39Z"/>',
  host: '<path d="M26 51 39 9Q41 1 50 1h52q9 0 11 8l13 42v20q0 10-10 10H36q-10 0-10-10z"/><rect x="34" y="49" width="84" height="24" rx="4" fill="var(--stripe)"/><circle cx="106" cy="61" r="5"/>',
};
export function nodeIcon(kind, error) {
  const mark = error ? 'M70 67l12 12m0-12L70 79' : 'M69 74l5 6 10-15';
  return `<svg class="hardware" viewBox="0 0 152 97" aria-hidden="true">
 <g fill="#999">${shapes[kind]}</g>
 <g class="badge"><circle cx="76" cy="73" r="23.5" fill="currentColor"/>
 <path d="${mark}" fill="none" stroke="#fff" stroke-width="${error ? 3.4 : 4.5}" stroke-linejoin="round" stroke-linecap="round"/></g>
 </svg>`;
}
