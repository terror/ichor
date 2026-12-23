import { FINISHED, type Session, createSession } from './ichor';

export const BARS = 40;

export const RACERS = [
  {
    name: 'Bubble',
    code: `for (let end = bars.length - 1; end > 0; end--) {
  for (let i = 0; i < end; i++) {
    const left = bars[i];
    const right = bars[i + 1];

    if (left > right) {
      put(i, right);
      put(i + 1, left);
    }
  }
}`,
  },
  {
    name: 'Insertion',
    code: `for (let i = 1; i < bars.length; i++) {
  const value = bars[i];
  let hole = i;

  while (hole > 0 && bars[hole - 1] > value) {
    put(hole, bars[hole - 1]);
    hole--;
  }

  put(hole, value);
}`,
  },
  {
    name: 'Heap',
    code: `const sink = (root, end) => {
  const value = bars[root];

  for (;;) {
    let child = root * 2 + 1;
    if (child >= end) break;
    if (child + 1 < end && bars[child + 1] > bars[child]) child++;
    if (bars[child] <= value) break;
    put(root, bars[child]);
    root = child;
  }

  put(root, value);
};

for (let i = bars.length >> 1; i-- > 0; ) sink(i, bars.length);

for (let end = bars.length - 1; end > 0; end--) {
  const last = bars[end];
  put(end, bars[0]);
  put(0, last);
  sink(0, end);
}`,
  },
  {
    name: 'Quick',
    code: `const sort = (low, high) => {
  if (low >= high) return;

  const pivot = bars[(low + high) >> 1];
  let left = low;
  let right = high;

  while (left <= right) {
    while (bars[left] < pivot) left++;
    while (bars[right] > pivot) right--;

    if (left <= right) {
      const value = bars[left];
      put(left++, bars[right]);
      put(right--, value);
    }
  }

  sort(low, right);
  sort(left, high);
};

sort(0, bars.length - 1);`,
  },
] as const;

export type Lane = {
  name: string;
  bars: readonly number[];
  touched: number;
  steps: number;
  place: number;
};

export type Race = {
  state: 'ready' | 'running' | 'paused' | 'finished';
  lanes: readonly Lane[];
};

export function raceSource(code: string, bars: readonly number[]): string {
  return `const bars = [${bars.join(', ')}];

const put = (index, value) => {
  bars[index] = value;
  console.log(index, value);
};

${code}
`;
}

export function shuffled(): number[] {
  const bars = Array.from({ length: BARS }, (_, index) => index + 1);

  for (let i = bars.length - 1; i > 0; i--) {
    const other = Math.floor(Math.random() * (i + 1));
    [bars[i], bars[other]] = [bars[other], bars[i]];
  }

  return bars;
}

function ready(bars: readonly number[]): Race {
  return {
    state: 'ready',
    lanes: RACERS.map(({ name }) => ({
      name,
      bars,
      touched: -1,
      steps: 0,
      place: 0,
    })),
  };
}

export class Track {
  #race: Race;
  #start: readonly number[];
  #sessions: Session[] = [];
  #listeners = new Set<() => void>();

  constructor(bars: readonly number[]) {
    this.#start = bars;
    this.#race = ready(bars);
  }

  subscribe = (listener: () => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  snapshot = () => this.#race;

  get start() {
    return this.#start;
  }

  reset(bars: readonly number[] = this.#start) {
    this.#start = bars;
    this.#sessions = [];
    this.#update(ready(bars));
  }

  draw(index: number, height: number) {
    if (this.#race.state === 'ready') {
      this.reset(this.#start.with(index, height));
    }
  }

  run(module: WebAssembly.Module) {
    if (this.#race.state === 'finished') {
      this.reset();
    }

    if (this.#race.state === 'ready') {
      this.#sessions = RACERS.map(({ code }) =>
        createSession(module, raceSource(code, this.#start), 'script')
      );
    }

    this.#update({ ...this.#race, state: 'running' });
  }

  pause() {
    if (this.#race.state === 'running') {
      this.#update({ ...this.#race, state: 'paused' });
    }
  }

  advance(steps: number) {
    const before = this.#race.lanes.filter((lane) => lane.place > 0).length;
    const lanes = this.#race.lanes.map((lane, index) =>
      lane.place > 0 ? lane : this.#move(lane, index, steps, before + 1)
    );

    const finished = lanes.every((lane) => lane.place > 0);

    this.#update({ state: finished ? 'finished' : this.#race.state, lanes });
  }

  #move(lane: Lane, index: number, steps: number, place: number): Lane {
    const session = this.#sessions[index];
    const status = session.advance(steps + 1);
    const bars = [...lane.bars];

    let touched = -1;

    for (const { parts } of session.output()) {
      const [at, value] = parts
        .map(([, text]) => text)
        .join('')
        .split(' ')
        .map(Number);

      bars[at] = value;
      touched = at;
    }

    return {
      ...lane,
      bars,
      touched: status === FINISHED ? -1 : touched,
      steps: lane.steps + steps,
      place: status === FINISHED ? place : 0,
    };
  }

  #update(race: Race) {
    this.#race = race;
    this.#listeners.forEach((listener) => listener());
  }
}
