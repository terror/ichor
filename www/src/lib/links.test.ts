import { expect, test } from 'bun:test';

import { codeUrl, forward, readCode } from './links';

test('code survives a link', () => {
  const url = codeUrl("'#% é'\n");

  expect(readCode(url.slice(url.indexOf('#')))).toBe("'#% é'\n");
  expect(readCode('#code=%')).toBe(null);
  expect(readCode('#foo')).toBe(null);
});

test('old links to the playground are forwarded', () => {
  expect(forward('#playground')).toBe('/playground/');
  expect(forward('#code=foo')).toBe('/playground/#code=foo');
  expect(forward('#race')).toBe(null);
});
