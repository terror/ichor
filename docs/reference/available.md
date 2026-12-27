# What is available

Programs get the whole JavaScript standard library and a few globals from outside it. Nothing else is there.

## The language

Ichor passes every test in [test262](https://github.com/tc39/test262), the test suite of the JavaScript standard. That includes `Intl`, `Temporal` and the old features that browsers keep, such as `with` and `escape`.

test262 also covers features that are still proposals, so some of these may be missing from your browser.

```js
const log = (method, { name }) =>
  function (...args) {
    console.log(name, args);
    return method.apply(this, args);
  };

class Basket {
  accessor items = [];

  @log
  add(...items) {
    this.items = [...this.items, ...items];
  }
}

const basket = new Basket();

basket.add('tea', 'milk');

console.log(Iterator.zip([basket.items, [2, 1]]).toArray());
console.log(Math.sumPrecise([0.1, 0.2, 0.3, 1e20, -1e20]));
console.log(new Uint8Array([104, 105]).toBase64());
```

```output
add [ 'tea', 'milk' ]
[ [ 'tea', 2 ], [ 'milk', 1 ] ]
0.6
aGk=
```

| Area | Newer features that work |
| --- | --- |
| Classes | Decorators, `accessor`, private names, static blocks |
| Clean up | `using`, `await using`, `DisposableStack` |
| Iterators | `map`, `filter`, `take` and the rest, `Iterator.concat`, `Iterator.zip` |
| Collections | `Object.groupBy`, `Set` operations such as `union`, `Map.prototype.getOrInsert` |
| Promises | `Promise.try`, `Promise.withResolvers`, `Array.fromAsync` |
| Regular expressions | `v` flag, lookbehind, inline flags such as `(?i:a)`, `RegExp.escape` |
| Numbers | `Float16Array`, `Math.sumPrecise`, `Math.f16round` |
| Bytes | `toBase64`, `fromHex`, resizable and transferable buffers |
| Modules | Import attributes, `import defer` |
| Other | `ShadowRealm`, `Error.isError`, `JSON.rawJSON`, `Atomics.waitAsync` |

TypeScript and JSX are not JavaScript, and Ichor doesn't read them. Turn them into JavaScript first.

## From outside the standard

| Global | Page |
| --- | --- |
| `console` | [Console](../using/console.md) |
| `setTimeout`, `setInterval`, `clearTimeout`, `clearInterval` | [Timers and promises](../using/timers.md) |
| `queueMicrotask` | [Timers and promises](../using/timers.md) |
| `performance.now` | [Console](../using/console.md) |

## What is missing

| You might look for | Instead |
| --- | --- |
| `fs` | [Import a file](../using/modules.md) as text, bytes or JSON. Write by printing. |
| `require`, `node_modules` | [Bundle the program](../using/modules.md) first. |
| `process.argv`, `process.env` | Import a JSON file with the settings. |
| `process.exit` | Throw an error to end with code 1. |
| `fetch`, `URL`, `TextEncoder`, `crypto`, `structuredClone` | Nothing yet. |
| Workers | Nothing yet. |
| A prompt to type code into | The playground. |

A program can't write files, open connections or start other programs. It can read any file you can, by importing it, so this is not a sandbox for code you don't trust.

## Coming from Node

- A file is a script unless you pass `--module`. The extension and `package.json` don't matter.
- An uncaught error doesn't stop timers and promises that are already waiting. See [Errors](../using/errors.md).
- A module that waits for a promise that never settles ends with code 0. Node ends with 13.
- Timer functions return numbers, not objects.
- The default locale is always `en-US`.

## In the playground

The playground is the same engine, built for WebAssembly. It differs from the command in a few ways.

- It interprets, and never compiles to machine code, so long computations are slower.
- It has one file, so every `import` fails.
- It has only English locale data.
- A program that prints nothing shows the value of its last expression.
