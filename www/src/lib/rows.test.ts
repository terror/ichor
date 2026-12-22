import { expect, test } from 'bun:test';

import { rowAt, scopeRows, treeRows } from './rows';

const TREE = {
  type: 'Foo',
  start: 0,
  end: 9,
  bar: [
    { type: 'Bar', start: 0, end: 3, name: 'bar' },
    null,
    { type: 'Baz', start: 4, end: 9, raw: '1' },
  ],
};

const SCOPES = [
  {
    kind: 'Foo',
    parent: 0,
    start: 0,
    end: 9,
    variables: [{ name: 'foo', kind: 'Let', captured: true, start: 1, end: 2 }],
  },
  { kind: 'Bar', parent: 1, start: 4, end: 9, variables: [] },
];

test('tree rows follow source order and skip collapsed children', () => {
  expect(
    treeRows(TREE, new Set()).map((row) => [row.path, row.depth, row.detail])
  ).toEqual([
    ['', 0, ''],
    ['/bar[0]', 1, 'bar'],
    ['/bar[2]', 1, '1'],
  ]);

  expect(treeRows(TREE, new Set([''])).map((row) => row.open)).toEqual([false]);
});

test('scope rows list variables and hide collapsed scopes', () => {
  expect(
    scopeRows(SCOPES, new Set()).map((row) => [
      row.label,
      row.field,
      row.detail,
    ])
  ).toEqual([
    ['Foo', '', ''],
    ['Let', 'foo', 'captured'],
    ['Bar', '', ''],
  ]);

  expect(scopeRows(SCOPES, new Set(['0'])).map((row) => row.label)).toEqual([
    'Foo',
  ]);
});

test('the deepest row holding a position is active', () => {
  const rows = treeRows(TREE, new Set());

  expect(rowAt(rows, 5)).toBe(2);
  expect(rowAt(rows, 10)).toBe(-1);
});
