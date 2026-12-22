export type Sample = { name: string; source: string };

export const SAMPLES: Sample[] = [
  {
    name: 'Generators',
    source: `function* primes() {
  const found = [];

  for (let n = 2; ; n++) {
    if (found.every((prime) => n % prime !== 0)) {
      found.push(n);
      yield n;
    }
  }
}

console.log(primes().take(10).toArray());

const twins = primes()
  .take(100)
  .toArray()
  .flatMap((p, i, all) => (all[i + 1] === p + 2 ? [[p, p + 2]] : []));

console.log(\`\${twins.length} twin primes, ending with\`, twins.at(-1));

const endings = Object.groupBy(primes().take(25), (p) => p % 10);

console.log(endings);
`,
  },
  {
    name: 'Event loop',
    source: `const sleep = (ms, value) =>
  new Promise((resolve) => setTimeout(resolve, ms, value));

async function countdown(from) {
  for (let n = from; n > 0; n--) {
    console.log(n);
    await sleep(400);
  }

  return 'liftoff';
}

setTimeout(() => console.log('timeout'), 0);
queueMicrotask(() => console.log('microtask'));
console.log('script');

Promise.allSettled([
  countdown(3),
  sleep(200, 'quick'),
  Promise.reject(new RangeError('too far')),
]).then((results) => console.log(results));
`,
  },
  {
    name: 'Classes',
    source: `class Matrix {
  #rows;

  constructor(rows) {
    this.#rows = rows;
  }

  static identity(size) {
    return new Matrix(
      Array.from({ length: size }, (_, y) =>
        Array.from({ length: size }, (_, x) => Number(x === y))
      )
    );
  }

  get size() {
    return this.#rows.length;
  }

  times(other) {
    return new Matrix(
      this.#rows.map((row) =>
        row.map((_, x) =>
          row.reduce((sum, value, i) => sum + value * other.#rows[i][x], 0)
        )
      )
    );
  }

  power(n) {
    if (n === 0) return Matrix.identity(this.size);
    const half = this.power(Math.floor(n / 2));
    const square = half.times(half);
    return n % 2 ? square.times(this) : square;
  }

  *[Symbol.iterator]() {
    yield* this.#rows;
  }
}

const fibonacci = new Matrix([
  [1, 1],
  [1, 0],
]);

for (const n of [10, 40, 70]) {
  const [[, value]] = fibonacci.power(n);
  console.log(\`fibonacci(\${n}) =\`, value);
}
`,
  },
  {
    name: 'Regex',
    source: `const log = \`
09:14:02 GET /playground 200 12ms
09:14:03 GET /ichor.wasm 200 48ms
09:14:09 POST /run 500 131ms
09:14:11 GET /favicon.svg 304 3ms
\`;

const line =
  /^(?<time>[\\d:]+) (?<method>[A-Z]+) (?<path>\\S+) (?<status>\\d{3}) (?<ms>\\d+)ms$/gm;

const requests = [...log.matchAll(line)].map(({ groups }) => ({
  ...groups,
  status: Number(groups.status),
  ms: Number(groups.ms),
}));

console.table(requests);

const slowest = requests.toSorted((a, b) => b.ms - a.ms)[0];

console.log('Slowest:', slowest);
console.log(slowest.path.replace(/(?<=\\/)\\w/, (letter) => letter.toUpperCase()));
`,
  },
  {
    name: 'Life',
    source: `const WIDTH = 44;
const HEIGHT = 20;

let cells = Array.from({ length: WIDTH * HEIGHT }, () => Math.random() < 0.3);

const alive = (x, y) =>
  cells[((y + HEIGHT) % HEIGHT) * WIDTH + ((x + WIDTH) % WIDTH)];

function neighbours(x, y) {
  let count = 0;

  for (const dy of [-1, 0, 1]) {
    for (const dx of [-1, 0, 1]) {
      if ((dx || dy) && alive(x + dx, y + dy)) count++;
    }
  }

  return count;
}

function step() {
  cells = cells.map((cell, i) => {
    const count = neighbours(i % WIDTH, Math.floor(i / WIDTH));
    return count === 3 || (cell && count === 2);
  });
}

function draw() {
  const rows = Array.from({ length: HEIGHT }, (_, y) =>
    cells
      .slice(y * WIDTH, (y + 1) * WIDTH)
      .map((cell) => (cell ? '●' : ' '))
      .join('')
  );

  console.clear();
  console.log(rows.join('\\n'));
}

let generation = 0;

const timer = setInterval(() => {
  draw();
  step();
  if (++generation === 200) clearInterval(timer);
}, 80);
`,
  },
];
