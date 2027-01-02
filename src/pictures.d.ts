/** What the build painted ahead, by the name of the style. See `paint/plugin.mjs`. */
declare module 'virtual:pictures' {
  const styles: Partial<
    Record<string, () => Promise<{ default: import('./render/pictures').PaintedStyle }>>
  >;
  export default styles;
}
