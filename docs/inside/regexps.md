# Regular expressions

A pattern is a small program. Ichor compiles `/a+b/` to steps such as "match this
character", "try this way first" and "remember this position", and runs them against
the text.

Where a pattern allows a choice, the matcher takes one way and puts the other on a
list. When it gets stuck, it returns to the last entry on the list and tries that.
This is backtracking. JavaScript's rules about which match wins are defined in terms
of it, and back-references need it.

## Making it quick

- Ichor works out which characters a match can start with, and skips ahead to the
  next one.
- A simple repeat, such as `a+` or `[0-9]*`, is one step that takes the whole run of
  characters.
- A pattern that compiled code uses more than twice becomes machine code itself.
  Patterns with the `u` or `v` flag, and very large ones, are always interpreted.

## Runaway patterns

Some patterns have an enormous number of ways to fail. Here each `a` can belong to
the inner or the outer repeat, and every combination has to be tried before the
answer is no:

```js
const pattern = /^(a+)+$/;

try {
  console.log(pattern.test('a'.repeat(40) + 'b'));
} catch (error) {
  console.log(error.name, error.message);
}
```

```output
Error Regular expression took too many steps
```

The interpreted matcher gives up after 200 million steps from one starting position.
The standard has no such limit, so other engines may keep going here. Machine code
allows a trillion steps, so a pattern that has already been compiled can run for
minutes or longer before it gives up.

The fix is to write the pattern without the nested repeat: `/^a+$/` matches the same
strings.

The code is in `engine/src/matcher.blood` (steps and matching) and
`engine/src/searcher.blood` (machine code).
