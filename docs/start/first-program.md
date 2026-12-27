# Your first program

This program counts words. It uses only the JavaScript standard library and `console`.

```js
const text = `the quick brown fox jumps over the lazy dog
the dog barks and the fox runs`;

const groups = Object.groupBy(text.split(/\s+/), (word) => word);

const counts = Object.entries(groups)
  .map(([word, uses]) => ({ word, count: uses.length }))
  .sort((a, b) => b.count - a.count);

console.table(counts.slice(0, 3));
```

```output
┌─────────┬───────┬───────┐
│ (index) │ word  │ count │
├─────────┼───────┼───────┤
│ 0       │ 'the' │ 4     │
│ 1       │ 'fox' │ 2     │
│ 2       │ 'dog' │ 2     │
└─────────┴───────┴───────┘
```

Save it as `words.js` and run it.

```sh
ichor words.js
```

## Read the text from a file

Ichor has no file functions, but a module can import a file as text. Put some text in `story.txt` and change the top of the program.

```js,file
import text from './story.txt' with { type: 'text' };

const groups = Object.groupBy(text.trim().split(/\s+/), (word) => word);
```

A file that uses `import` has to run as a module.

```sh
ichor --module words.js
```

## Split it in two

Move the counting into `count.js`.

```js,file
export function count(words) {
  const groups = Object.groupBy(words, (word) => word);

  return Object.entries(groups)
    .map(([word, uses]) => ({ word, count: uses.length }))
    .sort((a, b) => b.count - a.count);
}
```

Import it in `words.js`. Write out the whole path, with `./` at the front and the extension at the end.

```js,file
import { count } from './count.js';
import text from './story.txt' with { type: 'text' };

console.table(count(text.trim().split(/\s+/)).slice(0, 3));
```

[Modules and files](../using/modules.md) covers the rest, including packages from npm.
