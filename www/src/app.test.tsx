import { expect, test } from 'bun:test';
import path from 'path';
import { act } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './app';

const wasm = path.resolve(import.meta.dirname, '../public/ichor.wasm');

test('the playground shows the tree and scopes of the sample', async () => {
  Object.assign(globalThis, {
    IS_REACT_ACT_ENVIRONMENT: true,
    fetch: async () => new Response(await Bun.file(wasm).arrayBuffer()),
  });

  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);

  await act(async () => root.render(<App />));

  while (host.querySelector('[role=treeitem]') === null) {
    await act(() => Bun.sleep(10));
  }

  const labels = () =>
    [...host.querySelectorAll('[role=treeitem]')]
      .slice(0, 3)
      .map((row) => row.textContent);

  expect(labels()).toEqual([
    '›Program',
    '›body[0]ClassDeclaration',
    'idIdentifierCounter',
  ]);

  await act(async () => {
    host
      .querySelector<HTMLButtonElement>(
        '[aria-label=Output] button:last-child'
      )!
      .click();
  });

  expect(labels()).toEqual(['›Script', 'CounterClass', 'memoizeFunction']);

  await act(async () => root.unmount());
});
