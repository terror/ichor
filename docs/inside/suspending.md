# Generators, promises and timers

## Stopping halfway

A generator stops at `yield` and continues later, with its variables intact:

```js
function* steps() {
  const name = yield 'What is your name?';
  const place = yield `Where do you live, ${name}?`;
  return `${name} lives in ${place}.`;
}

const talk = steps();

console.log(talk.next().value);
console.log(talk.next('Ada').value);
console.log(talk.next('London').value);
```

```output
What is your name?
Where do you live, Ada?
Ada lives in London.
```

A running function has a frame: its registers, and the instruction it is at. The
frames of JavaScript functions are in an array that belongs to the engine. To
suspend a function, Ichor copies the frame's registers to a separate record and
removes the frame. To continue, it copies them back on top of whatever is running
now. In the source these are `park` and `unpark`, in `engine/src/coroutines.blood`.

A suspended function takes up only its registers, so a program can have many:

```js
function* count() {
  let i = 0;
  while (true) yield i++;
}

const counters = Array.from({ length: 100000 }, count);

let sum = 0;

for (const counter of counters) {
  counter.next();
  sum += counter.next().value;
}

console.log(sum);
```

```output
100000
```

## Await

`await` is the same operation. Ichor suspends the function and leaves a note on the
promise to continue it. When the promise settles, that note becomes a job.

## What runs next

Ichor takes the first of these that exists:

1. The function that is running
2. The oldest promise job
3. Reports of rejected promises that nothing handled
4. Modules waiting to be loaded
5. The next timer that is due

If only a future timer is left, the engine says how long to wait. If nothing is
left, the program ends.

```js
async function fetchTotal() {
  console.log('2: runs at once, up to the first await');
  await null;
  console.log('4: a promise job, after the script');
}

console.log('1: the script starts');
setTimeout(() => console.log('5: a timer, after every job'), 0);
fetchTotal();
console.log('3: the script ends');
```

```output
1: the script starts
2: runs at once, up to the first await
3: the script ends
4: a promise job, after the script
5: a timer, after every job
```

The loop is `Vm.advance_compiled` in `engine/src/host.blood`.

## Deep recursion

There can be 10,000 frames at once. One more throws an error that a program can
catch:

```js
function depth(n) {
  try {
    return depth(n + 1);
  } catch (error) {
    return [n, error.name, error.message];
  }
}

const [n, name, message] = depth(1);

console.log(n, name, message);
```

```output
9999 RangeError Maximum call stack size exceeded
```

The script itself is the other frame.
