import { marked } from 'marked';

import source from '../../../CHANGELOG.md?raw';

export type Release = { name: string; body: string };

export function releases(markdown: string): Release[] {
  return markdown
    .split(/^## /m)
    .slice(1)
    .map((release) => {
      const [name, ...body] = release.split('\n');

      return {
        name: marked.parseInline(name, { async: false }),
        body: marked.parse(body.join('\n'), { async: false }),
      };
    });
}

export const RELEASES = releases(source);
