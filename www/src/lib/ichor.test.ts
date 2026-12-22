import { expect, test } from 'bun:test';
import path from 'path';

import { createInspect } from './ichor';

const wasm = path.resolve(import.meta.dirname, '../../public/ichor.wasm');

const inspect = createInspect(
  await WebAssembly.compile(await Bun.file(wasm).arrayBuffer())
);

test('module syntax depends on the source type', () => {
  expect(inspect('export {}', 'module').errors).toEqual([]);
  expect(inspect('export {}', 'script').errors).toHaveLength(1);
});

test('output larger than the first buffer is complete', () => {
  expect(inspect('foo;'.repeat(5000), 'script').tree?.body).toHaveLength(5000);
});

test('deeply nested source is one error', () => {
  const deep = '(()=>{'.repeat(450) + '})()'.repeat(450);

  expect(inspect(deep, 'script').errors).toHaveLength(1);
});
