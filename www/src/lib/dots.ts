export const SIDE = 16;

export const PRESETS = [
  { name: 'Ripple', code: 'Math.sin(t * 2 - Math.hypot(x - 7.5, y - 7.5))' },
  {
    name: 'Spiral',
    code: 'Math.sin(Math.atan2(y - 7.5, x - 7.5) * 3 + Math.hypot(x - 7.5, y - 7.5) - t * 3)',
  },
  { name: 'Squares', code: '((x ^ y) + Math.floor(t * 4)) % 8 / 8' },
  { name: 'Plasma', code: 'Math.sin(x / 3 + t) + Math.cos(y / 2 - t)' },
  {
    name: 'Ball',
    code: 'Math.max(0, 2.5 - Math.hypot(x - 7.5, y - 13 + 11 * Math.abs(Math.sin(t * 2.5))))',
  },
];

export function dotsSource(code: string): string {
  return `const dot = (t, i, x, y) => (
${code}
);

setInterval(() => {
  const t = performance.now() / 1000;
  const sizes = [];

  for (let i = 0; i < ${SIDE * SIDE}; i++) {
    const size = Number(dot(t, i, i % ${SIDE}, Math.floor(i / ${SIDE}))) || 0;
    sizes.push(Math.round(Math.max(-1, Math.min(1, size)) * 100));
  }

  console.log(sizes.join(' '));
}, 16);
`;
}
