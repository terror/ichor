# Values and objects

## Values

A JavaScript variable can hold anything, so the engine needs one format that fits
every value. Ichor uses 64 bits. Most patterns are ordinary floating-point numbers.
A small range of patterns, all of which floating point would read as "not a
number", is set aside for everything else. This is called NaN boxing.

| Top 16 bits | The rest holds |
| --- | --- |
| Below `fff9` | A floating-point number, in all 64 bits |
| `fff9` | A 32-bit integer |
| `fffa` | `undefined`, `null`, `false`, `true`, or a missing element |
| `fffb` | The number of a string |
| `fffc` | The number of a symbol |
| `fffd` | The number of a bigint |
| `fffe` | The number of an object |
| `ffff` | The number of a cell, for a variable shared between functions |

Strings and objects are referred to by their number in a table, where many engines
use a memory address. An object can therefore move its properties without anything
that refers to it having to change.

JavaScript has one number type, but whole numbers that fit in 32 bits are kept as
integers, because integer arithmetic is cheaper. Results that don't fit become
floating point. Negative zero has to stay floating point, because an integer can't
represent it.

```js
console.log(2 ** 31 - 1 + 1);
console.log(7 / 2, 6 / 2);
console.log(Object.is(0 * -1, 0));
```

```output
2147483648
3.5 3
false
```

The code is in `engine/src/value.blood`.

## Strings

A string takes one byte per character when every character fits in one, and two
otherwise. Joining strings into one of 32 characters or more doesn't copy them: the
result remembers its two halves, and is only written out when something needs the
characters. Building a string piece by piece in a loop stays cheap for that reason.

```js
let text = '';

for (let i = 0; i < 100000; i++) {
  text += 'ab';
}

console.log(text.length, text.slice(-4));
```

```output
200000 abab
```

## Hidden classes

An object could be stored as a map from names to values, but programs make many
objects with the same names in the same order. Ichor keeps the list of names once,
in a hidden class, and each object only stores its values and the number of its
class. The source calls a hidden class a shape.

Take `{ x: 1, y: 2 }`. It starts with the empty shape. Adding `x` leads to the shape
"x", and adding `y` to the shape "x, y". Each shape remembers where additions lead,
so the next object built the same way ends with the same shape.

Some habits keep objects on shared shapes:

- Add properties in the same order. `{ x, y }` and `{ y, x }` have different shapes.
- Set every property in the constructor, even if the value comes later.
- Don't `delete` from objects that are used a lot. After a `delete`, the object gets
  a shape of its own.
- Use a `Map` for a large or changing set of keys. Above 512 named properties, an
  object stops sharing its shape.

None of this changes what a program does. The code is in
`engine/src/shapes.blood`.

## Inline caches

Shapes make `point.x` quick. The first time that expression runs, Ichor searches
the shape for `x` and finds, say, slot 0. It writes the shape and the slot down next
to the instruction. Next time, if the object has the same shape, it reads slot 0
without searching.

The same note can say that the property was found on a prototype, which is how
method calls are found quickly. That is only valid while the prototypes involved
stay as they were. Ichor keeps a counter that goes up when such a prototype
changes, and a note from before the change no longer counts.

The compilers build on the same notes. Machine code for `point.x` compares the
object's shape with a constant and then loads from a fixed slot. One place in the
code can handle up to four shapes this way. With more than that, it goes back to
the general path.

The interpreter's version is `GetProperty` in `engine/src/interpreter.blood`.
