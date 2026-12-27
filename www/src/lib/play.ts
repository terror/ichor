import { FINISHED, type Line, createSession } from './ichor';

export async function play(
  module: WebAssembly.Module,
  source: string
): Promise<Line[]> {
  const session = createSession(module, source, 'script');
  const lines: Line[] = [];

  while (true) {
    const status = session.advance(1_000_000);

    lines.push(...session.output());

    if (status === FINISHED) {
      return lines;
    }

    await Bun.sleep(Math.max(status, 0));
  }
}
