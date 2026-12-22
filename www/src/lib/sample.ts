export const SAMPLE = `class Counter {
  #count = 0;

  increment(by = 1) {
    return (this.#count += by);
  }
}

function memoize(fn) {
  const cache = new Map();

  return (key) => {
    if (!cache.has(key)) cache.set(key, fn(key));
    return cache.get(key);
  };
}

const slug = memoize((title) =>
  title.toLowerCase().replace(/[^\\p{L}]+/gu, '-')
);
`;
