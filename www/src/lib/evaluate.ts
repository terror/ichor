import { FINISHED, createSession } from './ichor';

const BUDGET = 5_000_000;

export function evaluate(module: WebAssembly.Module, source: string): string {
  const session = createSession(module, source, 'script');

  if (session.advance(BUDGET) !== FINISHED) {
    throw new Error('the program did not finish');
  }

  return session
    .output()
    .map((line) => line.parts.map(([, text]) => text).join(''))
    .join('\n');
}
