# Timers and promises

A program is one thread. The script runs first, then everything that promises are waiting to do, then timers.

```js
setTimeout(() => console.log('timer'), 0);
Promise.resolve().then(() => console.log('promise'));
queueMicrotask(() => console.log('microtask'));

console.log('script');
```

```output
script
promise
microtask
timer
```

After each timer, promises get their turn again. A long loop holds everything up, because nothing interrupts a function that is running.

## Timers

`setTimeout`, `setInterval`, `clearTimeout` and `clearInterval` work as in a browser. They give you a number, and arguments after the delay are passed on.

```js
let left = 3;

const timer = setInterval((word) => {
  console.log(word, left);
  left -= 1;

  if (left === 0) clearInterval(timer);
}, 50, 'left:');
```

```output
left: 3
left: 2
left: 1
```

The shortest delay is 1 millisecond, so `0` and `1` mean the same. The callback has to be a function, and a string of code throws.

## Wait for something

There is no built-in sleep. It takes one line.

```js
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function brew(drink, ms) {
  await sleep(ms);
  console.log(drink, 'is ready');
  return drink;
}

async function main() {
  const drinks = await Promise.all([brew('coffee', 60), brew('tea', 20)]);
  console.log(drinks);
}

main();
```

```output
tea is ready
coffee is ready
[ 'coffee', 'tea' ]
```

Both waits run at once. In a module you can `await` without the `main` function.

## When a program ends

Ichor stops when there is no code to run and no timer left. A promise that never settles doesn't keep it going. A module that waits for one ends there, without an error and with code 0.
