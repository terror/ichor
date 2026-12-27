import type { Program } from './execute';
import type { Line } from './ichor';
import type { Reply, Request } from './worker';

export type Run = {
  state: 'idle' | 'running' | 'finished' | 'stopped';
  lines: Line[];
  dropped: number;
  elapsed: number;
};

export const IDLE: Run = { state: 'idle', lines: [], dropped: 0, elapsed: 0 };

const MAX_LINES = 1000;
const STOP_TIMEOUT = 300;

export function append(run: Run, added: Line[]): Run {
  const clear = added.findLastIndex((line) => line.level === 'clear');
  const lines = clear < 0 ? [...run.lines, ...added] : added.slice(clear + 1);
  const extra = Math.max(0, lines.length - MAX_LINES);

  return {
    ...run,
    lines: lines.slice(extra),
    dropped: (clear < 0 ? run.dropped : 0) + extra,
  };
}

export class Runner {
  #id = 0;
  #busy = false;
  #run = IDLE;
  #worker: Worker | null = null;
  #timeout: ReturnType<typeof setTimeout> | undefined;
  #listeners = new Set<() => void>();

  subscribe = (listener: () => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  snapshot = () => this.#run;

  start(program: Program) {
    if (this.#busy) {
      this.close();
    }

    this.#id += 1;
    this.#busy = true;
    this.#update({ ...IDLE, state: 'running' });
    this.#send({ type: 'run', id: this.#id, program });
  }

  stop = () => {
    if (this.#run.state !== 'running') {
      return;
    }

    this.#update({ ...this.#run, state: 'stopped' });
    this.#send({ type: 'stop', id: this.#id });
    this.#timeout = setTimeout(this.close, STOP_TIMEOUT);
  };

  close = () => {
    clearTimeout(this.#timeout);
    this.#worker?.terminate();
    this.#worker = null;
    this.#busy = false;
  };

  #update(run: Run) {
    this.#run = run;
    this.#listeners.forEach((listener) => listener());
  }

  #send(request: Request) {
    this.#worker ??= this.#connect();
    this.#worker.postMessage(request);
  }

  #connect(): Worker {
    const worker = new Worker(new URL('./worker.ts', import.meta.url), {
      type: 'module',
    });

    worker.addEventListener('message', ({ data }: MessageEvent<Reply>) => {
      if (data.id !== this.#id) {
        return;
      }

      if (data.type === 'finish') {
        clearTimeout(this.#timeout);
        this.#busy = false;
      }

      if (this.#run.state !== 'running') {
        return;
      }

      if (data.type === 'print') {
        this.#update(append(this.#run, data.lines));
      } else {
        this.#update({
          ...this.#run,
          state: 'finished',
          elapsed: data.elapsed,
        });
      }
    });

    worker.addEventListener('error', () => {
      this.close();
      this.#update(
        append({ ...this.#run, state: 'stopped' }, [
          {
            level: 'error',
            depth: 0,
            position: -1,
            parts: [['error', 'The engine stopped. Run the program again.']],
          },
        ])
      );
    });

    return worker;
  }
}
