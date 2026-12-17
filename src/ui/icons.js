const paths = {
  image:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m4 17 6-6 4 4 2-2 4 4"/><circle cx="16" cy="9" r="1.6"/>',
  light:
    '<rect x="7" y="1" width="10" height="22" rx="3"/><circle cx="12" cy="5.5" r="1.65"/><circle cx="12" cy="12" r="1.65"/><circle cx="12" cy="18.5" r="1.65"/><path d="M7 4H3l4 4m0 2H3l4 4m0 2H3l4 4M17 4h4l-4 4m0 2h4l-4 4m0 2h4l-4 4"/>',
  bike: '<circle cx="5" cy="16" r="4"/><circle cx="19" cy="16" r="4"/><path d="m5 16 5-8 3 8H5m8 0 3-8H10L9 6H7m12 10-4-12h-2"/>',
  puzzle:
    '<path d="M8.5 4H4v5a2.8 2.8 0 1 1 0 5v6h6a2.8 2.8 0 1 1 5 0h5v-6a2.7 2.7 0 1 0 0-5V4h-6a2.8 2.8 0 1 0-5.5 0Z"/>',
  car: '<path d="m5 9 2-5h10l2 5 2 2v8h-3v-2H6v2H3v-8l2-2Zm0 0h14M6 13h2m8 0h2"/>',
  audio:
    '<path d="M3 15v-3a9 9 0 1 1 18 0v3"/><path d="M3 13h4v7H5a2 2 0 0 1-2-2zm18 0h-4v7h2a2 2 0 0 0 2-2z" fill="currentColor"/>',
  reload: '<path d="M20 11a8 8 0 1 0-1.7 6M20 4v7h-7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.3"/>',
  good: '<path d="m5 12 5 5L20 7"/>',
  close: '<path d="m6 6 12 12m0-12L6 18"/>',
};
export function icon(name, w = 1.9) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="' +
    w +
    '">' +
    paths[name] +
    '</svg>'
  );
}
export function heading(pre, title, more, glyph) {
  return (
    '<div class="prompt"><div>' +
    pre +
    '<strong>' +
    title +
    '</strong><small>' +
    more +
    '</small></div>' +
    icon(glyph, 1.15) +
    '</div>'
  );
}
