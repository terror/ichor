import { type Program, execute } from './execute';
import type { Line } from './ichor';

export type Request =
  { type: 'run'; id: number; program: Program } | { type: 'stop'; id: number };

export type Reply =
  | { type: 'print'; id: number; lines: Line[] }
  | { type: 'finish'; id: number; elapsed: number };

const post = (reply: Reply) => postMessage(reply);

let controller = new AbortController();

async function run(id: number, program: Program) {
  controller.abort();
  controller = new AbortController();

  const started = performance.now();

  try {
    await execute(program, controller.signal, (lines) =>
      post({ type: 'print', id, lines })
    );
  } catch (error) {
    const text =
      error instanceof RangeError
        ? 'The program ran out of memory.'
        : 'The engine crashed on this program.';

    post({
      type: 'print',
      id,
      lines: [
        { level: 'error', depth: 0, position: -1, parts: [['error', text]] },
      ],
    });
  }

  post({ type: 'finish', id, elapsed: performance.now() - started });
}

addEventListener('message', ({ data }: MessageEvent<Request>) => {
  if (data.type === 'run') {
    void run(data.id, data.program);
  } else {
    controller.abort();
  }
});
