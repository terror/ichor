import { Glob } from 'bun';
import { expect, test } from 'bun:test';
import { Marked, type Tokens } from 'marked';
import path from 'path';

import { parse } from './docs';
import { play } from './play';

const root = path.resolve(import.meta.dirname, '../../../docs');
const wasm = path.resolve(import.meta.dirname, '../../public/ichor.wasm');

const module = await WebAssembly.compile(await Bun.file(wasm).arrayBuffer());

const files = Object.fromEntries(
  await Promise.all(
    [...new Glob('**/*.md').scanSync(root)].map(async (file) => [
      file,
      await Bun.file(path.join(root, file)).text(),
    ])
  )
);

async function print(source: string): Promise<string> {
  const lines = await play(module, source);

  return lines
    .map(({ depth, parts }) =>
      parts
        .map(([, text]) => text)
        .join('')
        .replace(/^/gm, '  '.repeat(depth))
    )
    .join('\n');
}

test('details keep inline code', () => {
  const { pages } = parse({
    'README.md': '# foo\n\nbar\n\n## baz\n\n- [bob](bob.md): Use `qux`.\n',
    'bob.md': '# bob\n',
  });

  expect(pages.map(({ detail }) => detail)).toEqual(['Use qux.']);
});

for (const { path, source } of parse(files).pages) {
  const blocks = new Marked()
    .lexer(source)
    .filter((token): token is Tokens.Code => token.type === 'code');

  const samples = blocks.flatMap(({ lang, text }, index) =>
    lang === 'js' ? [{ output: blocks[index + 1], source: text }] : []
  );

  if (samples.length > 0) {
    test(`the samples in ${path} print what they say`, async () => {
      for (const { output, source } of samples) {
        expect(output.lang).toBe('output');
        expect(await print(source)).toBe(output.text);
      }
    }, 30_000);
  }
}
