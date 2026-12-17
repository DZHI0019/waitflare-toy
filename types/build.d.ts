declare module '*.css' {
  const text: string;
  export default text;
}
declare module '*.html' {
  const text: string;
  export default text;
}
declare module 'waitflare:assets' {
  const bundle: {
    photos: Array<{ url: string; kind: string }>;
    voice: { clips: string[]; rate: number };
  };
  export default bundle;
}
