import { afterEach, beforeAll, expect, test } from 'bun:test';
import path from 'path';
import { type ReactNode, act } from 'react';
import { type Root, createRoot } from 'react-dom/client';

import { ChangelogPage } from './changelog';
import { ComparePage } from './compare';
import { DocsPage } from './docs';
import { Home } from './home';
import { PlaygroundPage } from './playground';

const wasm = path.resolve(import.meta.dirname, '../../public/ichor.wasm');

let host: HTMLElement;
let root: Root;

beforeAll(() => {
  Object.assign(globalThis, {
    IS_REACT_ACT_ENVIRONMENT: true,
    fetch: async () => new Response(await Bun.file(wasm).arrayBuffer()),
  });
});

afterEach(async () => {
  await act(async () => root.unmount());
});

async function render(page: ReactNode) {
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);

  await act(async () => root.render(page));
}

async function until(ready: () => boolean) {
  while (!ready()) {
    await act(() => Bun.sleep(10));
  }
}

const press = (scope: string, name: string) =>
  act(async () => {
    [...host.querySelectorAll<HTMLButtonElement>(`${scope} button`)]
      .find((button) => button.textContent === name)!
      .click();
  });

const texts = (selector: string) =>
  [...host.querySelectorAll(selector)].map((element) => element.textContent);

test('the playground runs a sample and shows its tree and scopes', async () => {
  await render(<PlaygroundPage code={null} />);
  await until(() => texts('[role=log] pre').length >= 3);

  expect(texts('[role=log] pre')[0]).toBe(
    '[ 2, 3, 5, 7, 11, 13, 17, 19, 23, 29 ]'
  );

  await press('[aria-label=Output]', 'Tree');

  expect(texts('[role=treeitem]').slice(0, 3)).toEqual([
    '›Program',
    '›body[0]FunctionDeclaration',
    'idIdentifierprimes',
  ]);

  await press('[aria-label=Output]', 'Scopes');

  expect(texts('[role=treeitem]').slice(0, 3)).toEqual([
    '›Script',
    'primesFunction',
    'twinsConst',
  ]);
});

test('the playground runs the code in a link', async () => {
  await render(<PlaygroundPage code="console.log('foo')" />);
  await until(() => texts('[role=log] pre').length > 0);

  expect(texts('[role=log] pre')).toEqual(['foo']);
});

test('the home page runs its program', async () => {
  await render(<Home />);
  await until(() => texts('[role=log] pre').length > 0);

  expect(texts('[role=log] pre')).toEqual([
    '[ 0, 2, 8, 34, 144, 610, 2584, 10946 ]',
  ]);
});

test('the engine answers the quiz', async () => {
  await render(<Home />);

  const choices = '[aria-label=Quiz] button';

  await until(() => !host.querySelector<HTMLButtonElement>(choices)!.disabled);

  await press('[aria-label=Quiz]', '[ 1, 10, 9 ]');

  expect(texts('[aria-label=Quiz] [role=status]')).toEqual([
    'Right. Without a comparator, sort compares its items as text. Open in the playground',
  ]);
});

test('the comparison page groups engines and leaves gaps', async () => {
  const engine = { version: '1', mode: 'jit', test262: null } as const;

  await render(
    <ComparePage
      results={{
        measured: '2000-01-02',
        machine: 'foo',
        engines: [
          {
            ...engine,
            id: 'ichor',
            name: 'Ichor',
            octane: { overall: 10, tests: { Bar: 10 } },
            test262: { passed: 3, total: 4, revision: 'foo' },
          },
          {
            ...engine,
            id: 'bar',
            name: 'Bar',
            octane: { overall: 25, tests: {} },
          },
          { ...engine, id: 'baz', name: 'Baz', octane: null },
        ],
      }}
    />
  );

  expect(texts('ol li')).toEqual([
    'Ichor 175.00%, 1 failed',
    'Bar 125',
    'Ichor 110',
  ]);

  expect(texts('tr')).toEqual(['TestIchorBar', 'Bar10none', 'Overall1025']);

  expect(host.textContent).toContain(
    'Ichor places 2 of 2 overall. Bar scores 2.5× as high.'
  );

  expect(host.textContent).toContain(
    'Measured on January 2, 2000, speed on foo.'
  );
});

test('the comparison page renders without results', async () => {
  await render(
    <ComparePage results={{ measured: '', machine: '', engines: [] }} />
  );

  expect(texts('section > div:last-child').slice(0, 2)).toEqual([
    'No results yet.',
    'No results yet.',
  ]);
});

test('the changelog lists releases', async () => {
  await render(<ChangelogPage />);

  expect(texts('h2').at(-1)).toBe('0.1.0 - 2026-12-23');
});

test('the docs show how to install', async () => {
  await render(<DocsPage />);

  expect(host.querySelector('#install pre')!.textContent).toContain(
    'ichor-0.2.0-aarch64-apple-darwin/ichor program.js'
  );
});
