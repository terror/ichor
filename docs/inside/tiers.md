# Two compilers

Compiling takes time, and most code runs too rarely to earn it back. Ichor
interprets everything at first, then compiles the functions that keep running, and
later compiles the busiest of those again with more care.

| | Starts quickly | Runs quickly | Used for |
| --- | --- | --- | --- |
| Interpreter | Yes | No | Everything, at first |
| Baseline compiler | Fairly | Fairly | Functions that run for a while |
| Optimizing compiler | No | Yes | The busiest functions |

`ichor --no-jit` turns both compilers off. The playground always interprets, since
the compilers only write ARM64 and x86-64 code.

## The baseline compiler

A function that isn't compiled runs 100 instructions at a time. On its fourth turn
Ichor compiles it. The baseline compiler goes through the bytecode in order and
writes machine code for each instruction. It keeps every JavaScript value where the
interpreter keeps it, so either one can take over from the other at any
instruction. A loop that has been running since the start of the program switches
in the middle.

When an instruction meets something rare, its machine code hands that one
instruction to the interpreter and carries on after it.

The code is in `engine/src/baseline.blood`.

## Watching

Machine code runs on a ration of 1,500 units. A call costs one, and so does each
turn of a loop. When the ration runs out, the function that is running at that
moment gets a mark. This finds the busy functions without counting anything per
function.

At three marks, Ichor watches. It goes back to the interpreter for 3,000
instructions and writes down what it sees at each one:

- whether numbers were integers or floating point
- which shapes the objects had
- which functions were called

## The optimizing compiler

The second compiler takes those notes as true. It turns the function into a graph
in which every value has one definition and every use points to it. In that form:

- Checks and loads that were already done are dropped.
- Numbers stay in machine registers as plain integers or floating point, without
  being boxed.
- Small functions, getters and setters are copied into their caller, so the call
  disappears. If a call reaches up to four different functions, each gets a branch.
- Registers are assigned across the whole function.

The first versions leave out code that has never run. If execution gets there, it goes back to the
interpreter, as described below.

The part that knows JavaScript is `engine/src/composer.blood`. The graph and the
register allocator are in `jit/src` and know nothing about JavaScript. If the graph
can't express a function, an older generator in `engine/src/optimizer.blood` handles
it. Functions above 8,000 instructions stay with the baseline compiler, and so do
generators and async functions.

## Being wrong

The notes describe the past. This program adds up integers until the sum no longer
fits in 32 bits. The second call ends by adding a string.

```js
function sum(values) {
  let total = 0;

  for (let i = 0; i < values.length; i++) {
    total += values[i];
  }

  return total;
}

const values = Array.from({ length: 100000 }, (_, index) => index);

console.log(sum(values));

values[99999] = '!';

console.log(sum(values));
```

```output
4999950000
4999850001!
```

Optimized code checks each assumption before it relies on it. When a check fails:

1. The code writes its values back to where the interpreter expects them.
2. The interpreter continues from the same instruction.
3. The next 300 instructions are watched, so the new type is written down.

After 24 failures the optimized code is thrown away and Ichor watches the function
again. The new version then allows for what the old one got wrong. The number of
failures allowed doubles after every 8 versions, and after 40 versions Ichor stops
trying, so a function whose types never settle can't keep the compiler busy
forever.

## Facts that hold everywhere

Some assumptions aren't checked where they are used. Optimized code can rely on a
method still being on its prototype, or on a global variable never being assigned
again. For each such fact, Ichor records which functions depend on it. Changing the
prototype or the variable throws away the optimized code of those functions, and no
other.

The thresholds are at the top of `engine/src/tiers.blood` and
`engine/src/machine.blood`.

## Machine code

Both compilers write ARM64 instructions. On x86-64, a further pass translates them,
following the calling convention of either Linux or Windows. All machine code goes
into one 64 MiB area. Memory in it is never writable and runnable at the same time,
except that macOS decides this per thread with its own switch.

The operating system's side of this is in `native/src/machine.blood`. Everything
else in the engine works without it.
