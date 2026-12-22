import {
  FINISHED,
  type Kind,
  type Line,
  RUNNING,
  createSession,
} from './ichor';

export type Program = {
  module: WebAssembly.Module;
  source: string;
  kind: Kind;
};

const BUDGET = 200_000;
const FLUSH_INTERVAL = 40;

const channel = new MessageChannel();
const waiting: (() => void)[] = [];

channel.port1.onmessage = () => waiting.shift()?.();

function pause(delay: number): Promise<void> {
  return new Promise((resolve) => {
    if (delay > 0) {
      setTimeout(resolve, delay);
    } else {
      waiting.push(resolve);
      channel.port2.postMessage(null);
    }
  });
}

export async function execute(
  { module, source, kind }: Program,
  signal: AbortSignal,
  print: (lines: Line[]) => void
): Promise<void> {
  const session = createSession(module, source, kind);

  let flushed = 0;

  while (!signal.aborted) {
    const status = session.advance(BUDGET);
    const time = performance.now();

    if (status !== RUNNING || time - flushed >= FLUSH_INTERVAL) {
      const lines = session.output();

      if (lines.length > 0) {
        print(lines);
      }

      flushed = time;
    }

    if (status === FINISHED) {
      return;
    }

    await pause(status);
  }
}
