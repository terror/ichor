# Errors

An error that nothing catches is printed with a trace, and Ichor ends with code 1.

```js
function readPort(settings) {
  if (!Number.isInteger(settings.port)) {
    throw new TypeError(`bad port: ${settings.port}`);
  }

  return settings.port;
}

console.log(readPort({ port: 8080 }));
console.log(readPort({ port: '80' }));
```

```output
8080
Uncaught TypeError: bad port: 80
    at readPort (3:11)
    at 10:13
```

The newest call comes first, with the line and column. A place in another module has its file name in front. A place without one is in the file you ran.

After an `await`, the trace starts at the function that carried on. It leaves out the functions waiting for it.

## The rest of the program still runs

An uncaught error ends the script, but not the timers and promises it has started. Node stops at once, and Ichor doesn't.

```js
setTimeout(() => console.log('the timer still fires'), 10);

throw new Error('stop');
```

```output
Uncaught Error: stop
    at 3:7
the timer still fires
```

## Rejected promises

A rejected promise counts as uncaught if it has no handler by the time all promises have had their turn. A `catch` that is added later, from a timer, is too late.

```js
async function load(name) {
  throw new Error(`no ${name}`);
}

load('settings').catch((error) => console.log('caught', error.message));
load('user');
```

```output
caught no settings
Uncaught Error: no user
    at load (2:9)
    at 6:1
```

## Causes

The trace leaves out `error.cause` and the list in an `AggregateError`. Print them yourself.

```js
function* causes(error) {
  for (; error; error = error.cause) yield error;
}

try {
  try {
    JSON.parse('{"port": 80,}');
  } catch (cause) {
    throw new Error('bad settings', { cause });
  }
} catch (error) {
  for (const { name, message } of causes(error)) console.log(`${name}: ${message}`);
}
```

```output
Error: bad settings
SyntaxError: Unexpected token '}' in JSON at position 12
```

## Clean up

`using` calls `Symbol.dispose` when the block ends, whether it ends normally or with an error.

```js
function open(name) {
  console.log('open', name);

  return { name, [Symbol.dispose]: () => console.log('close', name) };
}

try {
  using file = open('log');
  throw new Error(`cannot write to ${file.name}`);
} catch (error) {
  console.log(error.message);
}
```

```output
open log
close log
cannot write to log
```

## Syntax errors

A file with a syntax error doesn't run at all.

```text
main.js:19: unexpected `;`
```

The number is the position in the file, counted in bytes from 0. It is not a line number. The playground underlines the place instead.

If the mistake is in a module that you import, the message doesn't name the file. Run `ichor parse --module` on each file to find it.
