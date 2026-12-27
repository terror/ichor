import { expect, test } from 'bun:test';
import path from 'path';

import { settle } from './draft';
import { execute } from './execute';
import { type Line, createInspect } from './ichor';
import { SAMPLES } from './samples';

const wasm = path.resolve(import.meta.dirname, '../../public/ichor.wasm');

const module = await WebAssembly.compile(await Bun.file(wasm).arrayBuffer());

const inspect = createInspect(module);

test('samples run without errors', async () => {
  for (const { source } of SAMPLES.filter(({ name }) => name !== 'Life')) {
    const lines: Line[] = [];

    await execute(
      { module, source, kind: settle(inspect, { source, kind: 'script' }) },
      new AbortController().signal,
      (added) => lines.push(...added)
    );

    expect(lines.length).toBeGreaterThan(0);
    expect(lines.filter((line) => line.level === 'error')).toEqual([]);
  }
});

test('programs that never finish can be stopped', async () => {
  const controller = new AbortController();
  const source = "console.log('foo'); while (true) {}";
  const lines: Line[] = [];

  await execute(
    { module, source, kind: 'script' },
    controller.signal,
    (added) => {
      lines.push(...added);
      controller.abort();
    }
  );

  expect(lines).toEqual([
    { level: 'log', depth: 0, position: 8, parts: [['plain', 'foo']] },
  ]);
});
