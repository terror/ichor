import { expect, test } from 'bun:test';

import { forward } from './links';

test('old links to the playground are forwarded', () => {
  expect(forward('#playground')).toBe('/playground/');
  expect(forward('#code=foo')).toBe('/playground/#code=foo');
  expect(forward('#race')).toBe(null);
});
