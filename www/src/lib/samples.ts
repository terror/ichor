export type Sample = { name: string; text: string; source: string };

export const SAMPLES: Sample[] = [
  {
    name: 'Primes',
    text: 'Generators and iterator helpers',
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
  .flatMap((p, i, all) =>
    all[i + 1] === p + 2 ? [[p, p + 2]] : []
  );

console.log(twins.length, 'twin primes, ending with', twins.at(-1));

console.log(Object.groupBy(primes().take(25), (p) => p % 10));
`,
  },
  {
    name: 'Event loop',
    text: 'Timers, microtasks and promises',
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

const results = await Promise.allSettled([
  countdown(3),
  sleep(200, 'quick'),
  Promise.reject(new RangeError('too far')),
]);

console.log(results);
`,
  },
  {
    name: 'Closures',
    text: 'Open Scopes to see what is captured',
    source: `const shared = [];
const separate = [];

for (var i = 0; i < 3; i++) {
  shared.push(() => i);
}

for (let j = 0; j < 3; j++) {
  separate.push(() => j);
}

console.log(shared.map((read) => read()));
console.log(separate.map((read) => read()));

function counter() {
  let count = 0;
  const step = 1;
  const unused = 'nobody asks for this';

  return {
    next: () => (count += step),
    reset: () => (count = 0),
  };
}

const { next, reset } = counter();

next();
next();
console.log(next());
reset();
console.log(next());
`,
  },
  {
    name: 'Calculator',
    text: 'A parser and evaluator for sums',
    source: `const POWER = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };

function parse(text) {
  const tokens = text.match(/[\\d.]+|[-+*/^()]/g);

  function operand() {
    const token = tokens.shift();
    if (token === '-') return ['-', 0, operand()];
    if (token !== '(') return Number(token);
    const inside = expression(0);
    tokens.shift();
    return inside;
  }

  function expression(floor) {
    let left = operand();

    while (POWER[tokens[0]] > floor) {
      const sign = tokens.shift();
      const next = POWER[sign] - (sign === '^' ? 1 : 0);
      left = [sign, left, expression(next)];
    }

    return left;
  }

  return expression(0);
}

function evaluate(node) {
  if (typeof node === 'number') return node;

  const [sign, left, right] = node;
  const [a, b] = [evaluate(left), evaluate(right)];

  switch (sign) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    case '/': return a / b;
    case '^': return a ** b;
  }
}

for (const text of ['1 + 2 * 3', '(1 + 2) * 3', '2 ^ 3 ^ 2']) {
  const tree = parse(text);
  console.log(text, '=', evaluate(tree), JSON.stringify(tree));
}
`,
  },
  {
    name: 'Signals',
    text: 'Values that rerun what reads them',
    source: `let running = null;

function signal(value) {
  const readers = new Set();

  return {
    get value() {
      if (running) readers.add(running);
      return value;
    },
    set value(next) {
      value = next;
      for (const reader of [...readers]) reader();
    },
  };
}

function effect(work) {
  const run = () => {
    running = run;
    work();
    running = null;
  };

  run();
}

const price = signal(20);
const count = signal(1);

effect(() => {
  console.log(\`\${count.value} for \${price.value * count.value}\`);
});

count.value = 3;
price.value = 15;
`,
  },
  {
    name: 'Clean up',
    text: 'using closes things in reverse order',
    source: `class Connection {
  constructor(name) {
    this.name = name;
    console.log('open', name);
  }

  [Symbol.dispose]() {
    console.log('close', this.name);
  }
}

function copy(rows) {
  using source = new Connection('source');
  using target = new Connection('target');

  if (rows === 0) {
    throw new RangeError(\`nothing in \${source.name}\`);
  }

  console.log('copy', rows, 'rows to', target.name);
}

copy(12);

try {
  copy(0);
} catch (error) {
  console.warn(error.message);
}
`,
  },
  {
    name: 'Decorators',
    text: 'Count and remember method calls',
    source: `function memoize(method) {
  const known = new Map();

  return function (n) {
    if (!known.has(n)) known.set(n, method.call(this, n));
    return known.get(n);
  };
}

function count(method, { name }) {
  return function (n) {
    this.calls[name] = (this.calls[name] ?? 0) + 1;
    return method.call(this, n);
  };
}

class Fibonacci {
  calls = {};

  @count
  slow(n) {
    return n < 2 ? n : this.slow(n - 1) + this.slow(n - 2);
  }

  @memoize
  @count
  fast(n) {
    return n < 2 ? n : this.fast(n - 1) + this.fast(n - 2);
  }
}

const fibonacci = new Fibonacci();

console.log(fibonacci.slow(20), fibonacci.fast(20));
console.log('calls:', fibonacci.calls);
`,
  },
  {
    name: 'Time zones',
    text: 'A weekly meeting across a clock change',
    source: `const meeting = Temporal.ZonedDateTime.from(
  '2027-03-12T09:00[America/Toronto]'
);

const cities = [
  'America/Los_Angeles',
  'Europe/Paris',
  'Asia/Kolkata',
  'Asia/Tokyo',
];

const weekly = [0, 1].map((weeks) => meeting.add({ weeks }));

console.table(
  cities.map((city) => {
    const [first, second] = weekly.map((time) =>
      time.withTimeZone(city).toPlainTime().toString().slice(0, 5)
    );

    return { city, first, second };
  })
);

const [first, second] = weekly;

console.log(first.until(second, { largestUnit: 'week' }).toString());
console.log(first.until(second).total('hours'), 'hours');
`,
  },
  {
    name: 'Access log',
    text: 'Named groups and console.table',
    source: `const log = \`
09:14:02 GET /playground 200 12ms
09:14:03 GET /ichor.wasm 200 48ms
09:14:09 POST /run 500 131ms
09:14:11 GET /favicon.svg 304 3ms
\`;

const line =
  /^(?<time>\\S+) (?<method>\\w+) (?<path>\\S+) (?<status>\\d+) (?<ms>\\d+)ms$/gm;

const requests = [...log.matchAll(line)].map(({ groups }) => ({
  ...groups,
  status: Number(groups.status),
  ms: Number(groups.ms),
}));

console.table(requests);

const slowest = requests.toSorted((a, b) => b.ms - a.ms)[0];
const total = Math.sumPrecise(requests.map(({ ms }) => ms));

console.log('slowest:', slowest);
console.log(\`\${total} ms in all\`);
`,
  },
  {
    name: 'Digits of pi',
    text: 'Two hundred digits with BigInt',
    source: `function* digits() {
  let [q, r, t, k, n, l] = [1n, 0n, 1n, 1n, 3n, 3n];

  while (true) {
    if (4n * q + r - t < n * t) {
      yield n;
      const next = 10n * (r - n * t);
      n = (10n * (3n * q + r)) / t - 10n * n;
      q *= 10n;
      r = next;
    } else {
      const next = (2n * q + r) * l;
      n = (q * (7n * k) + 2n + r * l) / (t * l);
      q *= k;
      t *= l;
      l += 2n;
      k += 1n;
      r = next;
    }
  }
}

const pi = digits().take(200).toArray().join('');

for (const row of pi.match(/.{1,40}/g)) {
  console.log(row.replace(/.{10}/g, '$& '));
}
`,
  },
  {
    name: 'Life',
    text: 'An animation in the console',
    source: `const WIDTH = 44;
const HEIGHT = 20;

let cells = Array.from(
  { length: WIDTH * HEIGHT },
  () => Math.random() < 0.3
);

const alive = (x, y) =>
  cells[
    ((y + HEIGHT) % HEIGHT) * WIDTH + ((x + WIDTH) % WIDTH)
  ];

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
