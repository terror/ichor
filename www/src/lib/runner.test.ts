import { expect, test } from 'bun:test';

import type { Level, Line } from './ichor';
import { IDLE, append } from './runner';

const line = (level: Level): Line => ({
  level,
  depth: 0,
  position: -1,
  parts: [],
});

test('old lines are dropped', () => {
  const run = append(IDLE, Array(1001).fill(line('log')));

  expect(run.lines).toHaveLength(1000);
  expect(run.dropped).toBe(1);
});

test('clearing removes earlier lines', () => {
  const added = [line('warn'), line('clear'), line('log')];

  expect(append(append(IDLE, [line('info')]), added)).toEqual({
    ...IDLE,
    lines: [line('log')],
  });
});
