import { expect, test } from 'bun:test';

import { type Engine, correctnessClaim, speedClaim } from './engines';

const engine = (
  id: string,
  passed: number,
  overall: number,
  revision = 'foo'
): Engine => ({
  id,
  name: id,
  version: '',
  mode: 'interpreter',
  test262: { passed, total: 10, revision },
  octane: { overall, tests: {} },
});

test('claims follow the numbers', () => {
  const ahead = [engine('ichor', 10, 30), engine('bar', 9, 20)];

  expect(correctnessClaim(ahead)).toBe(
    'Ichor passes more of test262 than bar.'
  );
  expect(speedClaim(ahead, 'interpreter')).toBe(
    'Ichor scores highest overall, 1.5× bar.'
  );
  expect(speedClaim(ahead, 'jit')).toBe(null);

  const tied = [engine('ichor', 9, 20), engine('bar', 9, 20)];

  expect(correctnessClaim(tied)).toBe(
    "Ichor doesn't lead here: bar passed at least as much."
  );

  expect(
    correctnessClaim([engine('ichor', 10, 1), engine('bar', 9, 1, 'bar')])
  ).toBe(null);
});
