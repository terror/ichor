import { expect, test } from 'bun:test';

import { describePosition } from './position';

test('positions count lines and columns from one', () => {
  expect(describePosition('foo\nbar', 5)).toBe('2:2');
  expect(describePosition('foo\r\nbar', 5)).toBe('2:1');
});
