import { expect, test } from 'bun:test';
import path from 'path';

import { pack, settle, unpack } from './draft';
import { createInspect } from './ichor';

const wasm = path.resolve(import.meta.dirname, '../../public/ichor.wasm');

const module = await WebAssembly.compile(await Bun.file(wasm).arrayBuffer());

test('drafts survive a link', async () => {
  const draft = { kind: 'module', source: "'é #%'\n".repeat(100) } as const;
  const hash = await pack(draft);

  expect(hash).toMatch(/^#module=[\w-]+$/);
  expect(await unpack(hash)).toEqual(draft);
  expect(await unpack('#code=%C3%A9%0A')).toEqual({
    kind: 'script',
    source: 'é\n',
  });

  for (const broken of ['#foo', '#code=%', '#script=foo']) {
    expect(unpack(broken)).rejects.toThrow();
  }
});

test('programs that only parse as modules become modules', () => {
  const inspect = createInspect(module);
  const settled = (source: string) =>
    settle(inspect, { kind: 'script', source });

  expect(settled('foo')).toBe('script');
  expect(settled('await foo')).toBe('module');
  expect(settled('foo(')).toBe('script');
});
