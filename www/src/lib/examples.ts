export type Example = { name: string; source: string };

export const EXAMPLES: Example[] = [
  {
    name: 'Maze',
    source: `const WIDTH = 25;
const HEIGHT = 15;

const maze = Array.from({ length: HEIGHT }, () =>
  Array(WIDTH).fill('██')
);

const turns = [[1, 0], [0, 1], [-1, 0], [0, -1]];

function* carve(x, y) {
  maze[y][x] = '  ';

  const left = [...turns];

  while (left.length > 0) {
    const pick = Math.floor(Math.random() * left.length);
    const [[dx, dy]] = left.splice(pick, 1);

    if (maze[y + dy * 2]?.[x + dx * 2] === '██') {
      maze[y + dy][x + dx] = '  ';
      yield;
      yield* carve(x + dx * 2, y + dy * 2);
    }
  }
}

function* solve(x, y) {
  if (maze[y][x] !== '  ') return false;

  maze[y][x] = '··';
  yield;

  if (x === WIDTH - 2 && y === HEIGHT - 2) return true;

  for (const [dx, dy] of turns) {
    if (yield* solve(x + dx, y + dy)) return true;
  }

  maze[y][x] = '░░';
  return false;
}

async function play(steps) {
  for (const _ of steps) {
    console.clear();
    console.log(maze.map((row) => row.join('')).join('\\n'));
    await new Promise((resolve) => setTimeout(resolve, 30));
  }
}

play(Iterator.concat(carve(1, 1), solve(1, 1)));
`,
  },
  {
    name: 'Time zones',
    source: `const party = Temporal.ZonedDateTime.from(
  '2026-12-31T20:00[America/New_York]'
);

const cities = {
  Honolulu: 'Pacific/Honolulu',
  'São Paulo': 'America/Sao_Paulo',
  Lagos: 'Africa/Lagos',
  Kathmandu: 'Asia/Kathmandu',
  Tokyo: 'Asia/Tokyo',
};

const guests = Object.entries(cities).map(([city, zone]) => {
  const local = party.withTimeZone(zone);

  return {
    city,
    time: local.toLocaleString('en', { timeStyle: 'short' }),
    day: local.toLocaleString('en', { weekday: 'long' }),
  };
});

console.table(guests);

const midnight = party.add({ days: 1 }).startOfDay();
const wait = party.until(midnight);

console.log(
  'Midnight in New York is',
  wait.toLocaleString('en', { style: 'long' }),
  'away'
);
`,
  },
  {
    name: 'Transaction',
    source: `class Account {
  constructor(name, balance) {
    this.name = name;
    this.balance = balance;
  }

  take(amount) {
    if (amount > this.balance) {
      throw new RangeError(\`\${this.name} is short\`);
    }

    this.balance -= amount;
  }
}

function transaction(...accounts) {
  const before = accounts.map(({ balance }) => balance);
  let done = false;

  return {
    commit: () => (done = true),
    [Symbol.dispose]() {
      if (done) return;
      accounts.forEach((account, i) => {
        account.balance = before[i];
      });
      console.log('rolled back');
    },
  };
}

function transfer(from, to, amount) {
  using change = transaction(from, to);

  to.balance += amount;
  from.take(amount);
  change.commit();
}

const ada = new Account('Ada', 100);
const alan = new Account('Alan', 20);

for (const amount of [70, 50]) {
  try {
    transfer(ada, alan, amount);
  } catch (error) {
    console.log(error.message);
  }

  console.log('Ada:', ada.balance, 'Alan:', alan.balance);
}
`,
  },
  {
    name: 'Decorators',
    source: `function counted(method, { name }) {
  let calls = 0;

  return function (n) {
    calls += 1;
    const result = method.call(this, n);
    if (n === this.top) console.log(name, calls, 'calls');
    return result;
  };
}

function remembered(method) {
  const results = new Map();

  return function (n) {
    return results.getOrInsertComputed(n, () =>
      method.call(this, n)
    );
  };
}

class Fibonacci {
  top = 20;

  @counted
  plain(n) {
    return n < 2 ? n : this.plain(n - 1) + this.plain(n - 2);
  }

  @remembered
  @counted
  quick(n) {
    return n < 2 ? n : this.quick(n - 1) + this.quick(n - 2);
  }
}

const fibonacci = new Fibonacci();

console.log(fibonacci.plain(20));
console.log(fibonacci.quick(20));
`,
  },
  {
    name: 'Words',
    source: `const text = \`
  How much wood would a woodchuck chuck
  if a woodchuck could chuck wood?
  He would chuck, he would, as much as he could,
  and chuck as much wood as a woodchuck would
  if a woodchuck could chuck wood.
\`;

const splitter = new Intl.Segmenter('en', {
  granularity: 'word',
});

const counts = new Map();

for (const part of splitter.segment(text)) {
  if (part.isWordLike) {
    const word = part.segment.toLowerCase();
    counts.set(word, counts.getOrInsert(word, 0) + 1);
  }
}

const common = [...counts].sort(([, a], [, b]) => b - a);

for (const [word, count] of common.slice(0, 8)) {
  console.log(word.padStart(9), '█'.repeat(count * 4), count);
}
`,
  },
  {
    name: 'Pi',
    source: `function* digits() {
  let [q, r, t, k, n, l] = [1n, 0n, 1n, 1n, 3n, 3n];

  while (true) {
    if (4n * q + r - t < n * t) {
      yield n;
      const next = (10n * (3n * q + r)) / t - 10n * n;
      [q, r, n] = [10n * q, 10n * (r - n * t), next];
    } else {
      const next =
        (q * (7n * k + 2n) + r * l) / (t * l);
      [q, r, t] = [q * k, (2n * q + r) * l, t * l];
      [k, n, l] = [k + 1n, next, l + 2n];
    }
  }
}

for (const line of digits().chunks(50).take(12)) {
  console.log(line.join(''));
}
`,
  },
];
