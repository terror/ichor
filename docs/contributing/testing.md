# Testing and fuzzing

| Check | Command | What it catches |
| --- | --- | --- |
| Unit tests | `just test` | Mistakes in one part |
| Conformance | `just conformance` | Differences from the standard |
| Conformance, compiled | `just conformance-compiled` | Mistakes in the compilers |
| Conformance, stressed | `just stress built-ins/Map` | Mistakes in the collector |
| Fuzzing | `just fuzz 1 1000` | Modes that disagree with each other |
| Other engines | `just compare calls 1 100` | Shared misreadings of the standard |

The compiled run compiles every function the first time it is called, so that short tests
reach the compilers too.

Run `just lint test` for any change. For a change to the language or a built-in, add
`just conformance`. For a change to a compiler or the collector, add
`just conformance-compiled` and `just fuzz`.

## Conformance

[test262](https://github.com/tc39/test262) is the test suite of the JavaScript
standard. Ichor passes all 54,111 tests at the revision pinned in the `justfile`.
`test262/failures.txt` lists the tests that are expected to fail, and is empty. A test
that passes while listed there also fails the run, so the list can't go stale.

## Modes that must agree

A program has to print the same thing whether it is interpreted or compiled. The
fuzzer writes a random program from a number, the seed, and runs it five ways:

| Mode | What is different |
| --- | --- |
| Interpreted | Nothing is compiled. The others are compared with this one |
| Compiled | Compiles as usual |
| Eager | Compiles code the first time it runs |
| Stressed | Collects garbage all the time |
| Restless | Eager and stressed together |

The same seed always gives the same program. If seed 4217 fails, this shrinks it to
the few lines that matter:

```console
$ ./vendor/ichor-fuzz print 4217
$ ./vendor/ichor-fuzz shrink 4217
```

`shrink` removes lines for as long as the modes still disagree.

## Answers from elsewhere

If every mode has the same bug, comparing them finds nothing. `just fuzz` therefore
also runs:

- `fuzz/laws.js`, which checks results against facts that can be computed another way,
  for example by redoing floating-point arithmetic exactly with bigints
- `fuzz/synthesized.txt`, a list of small programs with their expected results

`just compare` makes the same random calls in Ichor and in another engine. It uses
Node.js by default. Name others at the end of the command:

```console
$ just compare calls 1 100 v8=node jsc=bun
```

`EXPLAINED` in `bin/compare.mjs` lists the differences that have been looked into and are
not bugs in Ichor.

## In CI

Every push to `master` and every pull request runs the conformance suite and 500 fuzzed
programs with compiled code, on macOS, Linux and Windows. The unit tests run on macOS and
Linux. Another job compares benchmark scores with the previous push.

Every night, 20,000 new programs are fuzzed, and results are compared with V8,
JavaScriptCore and SpiderMonkey.
