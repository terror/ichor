import { expect, test } from 'bun:test';

import { releases } from './changelog';

test('releases are split at their headings', () => {
  expect(releases('# foo\n\n## [bar](baz)\n\n`bob`\n\n## qux\n')).toEqual([
    { name: '<a href="baz">bar</a>', body: '<p><code>bob</code></p>\n' },
    { name: 'qux', body: '' },
  ]);
});
