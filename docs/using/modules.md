# Modules and files

Run a file with `--module` to use `import`, `export` and top-level `await`.

```js,file
import { area } from './shapes.js';

console.log(area(3, 4));
```

```sh
ichor --module main.js
```

Paths start with `./`, `../` or `/` and are relative to the file that imports them. The extension is needed. `import './shapes'` fails with `Cannot find module './shapes'`.

A script can load modules too, with `import()`.

```js,file
import('./shapes.js').then(({ area }) => console.log(area(3, 4)));
```

Everything you import runs as a module, whatever its extension. There is no `require`.

## Read files

An import can bring in a file as data. This is the only way for a program to read a file.

```js,file
import config from './config.json' with { type: 'json' };
import notes from './notes.txt' with { type: 'text' };
import logo from './logo.png' with { type: 'bytes' };
```

| Type | You get |
| --- | --- |
| `json` | The parsed value. |
| `text` | A string. |
| `bytes` | A `Uint8Array`. |

The path can be worked out while the program runs.

```js,file
async function read(path) {
  const { default: text } = await import(path, { with: { type: 'text' } });

  return text;
}

const lines = (await read('./log.txt')).split('\n');
```

A file is read once. Importing it again gives the same value, even if the file has changed. A program can't write files. Print to standard output instead and redirect it.

## Load a module late

`import defer` loads a module but runs it only when you first use something from it.

```js,file
import defer * as report from './report.js';

console.log('before');
console.log(report.title);
```

## Where am I

`import.meta.url` is the path of the module, as you gave it. It is a plain path and not a `file:` address.

## Packages

Ichor doesn't look in `node_modules`, so `import { marked } from 'marked'` fails. Bundle the program into one file first. This uses [Bun](https://bun.sh).

```sh
bun add marked
bun build main.js --target=browser --outfile=bundle.js
ichor --module bundle.js
```

This works for packages that need only the JavaScript language. Packages that use Node's modules, the network or the page of a browser will not run.
