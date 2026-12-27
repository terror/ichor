# From text to machine code

This page follows one program through Ichor. The function adds up the `x` of
every point in a list.

```js
function total(points) {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    sum += points[i].x;
  }
  return sum;
}

const points = [];

for (let i = 0; i < 1000; i++) {
  points.push({ x: i, y: 1 });
}

console.log(total(points));
```

```output
499500
```

## Text to tree

The parser reads the source once and builds a syntax tree. `ichor parse` prints
that tree in [ESTree](https://github.com/estree/estree) form, which many JavaScript
tools share. For the line `sum += points[i].x;`, without the
positions, it is:

```
ExpressionStatement
  AssignmentExpression +=
    Identifier sum
    MemberExpression
      MemberExpression (computed)
        Identifier points
        Identifier i
      Identifier x
```

Inside the engine the tree is one array. Each node takes 24 bytes: its kind, an
operator, some flags, its position, and three numbers that usually are the
indexes of its children. Longer lists of children go in a second array. The code
is in `syntax/src/tree.blood` and `syntax/src/parser.blood`.

## Tree to scopes

Before generating code, Ichor works out which variable each name refers to. This
is what it finds in `total`:

| Scope | Variables |
| --- | --- |
| Function | `points` (parameter), `sum` (let) |
| For | `i` (let) |

The pass also marks each variable that an inner function uses. Such a variable can
outlive the call that made it, so it gets a cell on the heap. Here nothing is
captured, so all three variables live in registers. The playground shows this
table for any program. The code is in `syntax/src/scopes.blood`.

## Tree to bytecode

The bytecode compiler turns each function into a list of 8-byte instructions for
an imaginary machine with numbered registers. Register 0 holds `this`, then come
the parameters, the variables, and scratch space.

Ichor has no option that prints bytecode. The listing below is the loop of
`total`, worked out by hand from the compiler. `points` is in r1, `sum` in r2 and
`i` in r3.

```
 4  GetProperty  r4, r1, "length"
 5  TestLess     r3, r4
 6  Jump         17
 7  Move         r5, r2
 8  GetIndex     r7, r1, r3
 9  GetProperty  r6, r7, "x"
10  Add          r5, r5, r6
11  Move         r2, r5
12  Move         r4, r5
13  ToNumeric    r5, r3
14  Increment    r3, r5
15  Move         r4, r5
16  Jump         4
```

`TestLess` skips the jump after it while `i` is less than the length. The two
moves into r4 are the results of `sum += ...` and `i++`, which nothing reads. The
bytecode compiler makes no effort to remove them, since the last stage does. The
code is in `engine/src/statements.blood` and `engine/src/expressions.blood`.

## Running it

An interpreter runs the bytecode first. It is a loop around one large `match`: read
an instruction, do what it says, go to the next. That starts at once, but every
instruction pays for being looked up.

Code that keeps running is compiled to machine code, in two steps:

1. A quick compiler translates each instruction of the function by itself. This
   removes the cost of looking instructions up.
2. For code that stays busy, Ichor records which types the code really sees, and
   a slower compiler builds a version for exactly those types. In this loop, it
   would find that `i` and `sum` are always integers and that every point has the
   same layout.

A thousand points are enough for the first step and too few for the second, so
`total` never gets there. [Two compilers](tiers.md) has the thresholds.

## The code

| Stage | Where |
| --- | --- |
| Parsing and scopes | `syntax/src` |
| Bytecode | `engine/src/compiler.blood` |
| Interpreter | `engine/src/interpreter.blood` |
| First compiler | `engine/src/baseline.blood` |
| Second compiler | `engine/src/composer.blood`, `jit/src` |
| Built-in functions | The rest of `engine/src` |

The built-in functions, from `Array.prototype.map` to `Temporal`, are written in
Blood as well. No JavaScript runs before yours.
