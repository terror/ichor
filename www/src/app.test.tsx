import { expect, test } from 'bun:test';
import path from 'path';
import { act } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './app';

const wasm = path.resolve(import.meta.dirname, '../public/ichor.wasm');

test('the playground runs a sample and shows its tree and scopes', async () => {
  Object.assign(globalThis, {
    IS_REACT_ACT_ENVIRONMENT: true,
    fetch: async () => new Response(await Bun.file(wasm).arrayBuffer()),
  });

  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);

  await act(async () => root.render(<App />));

  while (host.querySelectorAll('[role=log] pre').length < 3) {
    await act(() => Bun.sleep(10));
  }

  expect(host.querySelector('[role=log] pre')!.textContent).toBe(
    '[ 2, 3, 5, 7, 11, 13, 17, 19, 23, 29 ]'
  );

  const open = (view: string) =>
    act(async () => {
      [
        ...host.querySelectorAll<HTMLButtonElement>(
          '[aria-label=Output] button'
        ),
      ]
        .find((button) => button.textContent === view)!
        .click();
    });

  await open('Tree');

  const labels = () =>
    [...host.querySelectorAll('[role=treeitem]')]
      .slice(0, 3)
      .map((row) => row.textContent);

  expect(labels()).toEqual([
    '›Program',
    '›body[0]FunctionDeclaration',
    'idIdentifierprimes',
  ]);

  await open('Scopes');

  expect(labels()).toEqual(['›Script', 'primesFunction', 'twinsConst']);

  await act(async () => root.unmount());
});
