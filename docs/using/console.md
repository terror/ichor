# Console

`console.log` prints strings as they are and shows everything else as you would write it.

```js
const order = {
  id: 17,
  items: new Map([['tea', 2], ['milk', 1]]),
  paid: null,
  get total() { return 9.5; },
};

console.log('order', order);
console.log([1.5, 'two', 3n, , Symbol('four')], new Date(0));
```

```output
order {
  id: 17,
  items: Map(2) { 'tea' => 2, 'milk' => 1 },
  paid: null,
  total: [Getter]
}
[ 1.5, 'two', 3n, <1 empty item>, Symbol(four) ] 1970-01-01T00:00:00.000Z
```

Printing never calls a getter. Objects are shown four levels deep, with `[Object]` for what lies below, and lists stop after 100 items.

## Placeholders

If the first argument is a string, `%` marks a place for one of the others.

```js
console.log('%s is %d years old, or %i', 'Ada', 36.5, 36.5);
console.log('100%% of %o', { status: 'done' });
```

```output
Ada is 36.5 years old, or 36
100% of { status: 'done' }
```

`%s` takes a string, `%d` and `%f` a number, and `%i` a number without its fraction. `%o`, `%O` and `%j` show any value. `%c` is accepted and does nothing.

## Tables

```js
console.table([
  { city: 'Oslo', high: -2 },
  { city: 'Cairo', high: 21, dry: true },
]);
```

```output
┌─────────┬─────────┬──────┬──────┐
│ (index) │ city    │ high │ dry  │
├─────────┼─────────┼──────┼──────┤
│ 0       │ 'Oslo'  │ -2   │      │
│ 1       │ 'Cairo' │ 21   │ true │
└─────────┴─────────┴──────┴──────┘
```

A row can be an object or an array. A `Map` or `Set` comes out empty, so spread it into an array first.

## Groups

Lines inside a group are indented.

```js
console.group('build');
console.log('parse');
console.group('compile');
console.log('main.js');
console.groupEnd();
console.groupEnd();
console.log('done');
```

```output
build
  parse
  compile
    main.js
done
```

## Counting and checking

```js
for (const word of ['tea', 'milk', 'tea']) console.count(word);

console.assert(1 + 1 === 2, 'not printed');
console.assert(0.1 + 0.2 === 0.3, 'sum is', 0.1 + 0.2);
```

```output
tea: 1
milk: 1
tea: 2
Assertion failed: sum is 0.30000000000000004
```

`console.assert` prints when its first argument is false. It doesn't stop the program or change the exit code.

## Everything else

| Method | What it does |
| --- | --- |
| `info`, `debug` | The same as `log`. |
| `warn`, `error` | The same as `log`, to standard error. |
| `dir` | Shows one value. |
| `trace` | Prints where it was called from. |
| `countReset` | Starts a count again. |
| `time`, `timeLog`, `timeEnd` | Measure in milliseconds between two places. |
| `clear` | Empties the console in the playground. In a terminal it doesn't clear the screen. |

For your own measurements, `performance.now()` gives milliseconds with fractions.
