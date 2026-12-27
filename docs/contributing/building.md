# Building and finding your way

## Tools

You need [Blood](https://github.com/anomalyco/blood) 0.0.19, which builds the engine,
and [just](https://github.com/casey/just) for the tasks below. The engine depends on no
other library. Some checks also use Node.js. The website uses Bun, and its WebAssembly
build needs `wasm-ld`, either on your `PATH` or from a Rust toolchain.

```console
$ git clone https://github.com/terror/ichor
$ cd ichor
$ just build
$ ./vendor/ichor program.js
```

| Command | What it does |
| --- | --- |
| `just build` | Build `vendor/ichor` |
| `just test` | Run the unit tests |
| `just lint` | Check the style |
| `just web` | Build the WebAssembly version and serve this site |

`just` alone lists every task. The [testing page](testing.md) covers the rest of the
checks.

## The packages

| Package | What is in it |
| --- | --- |
| `syntax` | Parser, scopes, and the parser for regular expressions |
| `engine` | Bytecode, interpreter, both compilers, collector, built-in functions |
| `jit` | Graph, register allocation and instruction encoding, for any language |
| `native` | The system calls that make memory runnable |
| `locales` | Locale data for `Intl` |
| `shell` | The `ichor` command |
| `runtime` | An experimental server with `readFile` and `serve` |
| `wasm` | The version the playground runs |
| `fuzz` | The program generator and the comparison of modes |
| `test262` | The runner for the conformance suite |

A Blood package declares which parts of the system it may touch. `syntax`, `engine`
and `jit` declare none, so they can't open a file or read the clock. A program that
uses the engine gives it what it needs, such as the time and the source text.

## Where to start reading

- For a **syntax** change, start at `syntax/src/parser.blood`, then the matching case
  in `engine/src/statements.blood` or `engine/src/expressions.blood`.
- For a **built-in function**, find the file named after it in `engine/src`, such as
  `arrays.blood` or `dates.blood`.
- For **speed**, read [Two compilers](../inside/tiers.md), then `tiers.blood`.
- For a **crash or a wrong result**, first try `--no-jit`. If the problem goes away, it
  is in a compiler.

## Generated files

The Unicode, time zone, calendar and locale tables are generated from published data
by the scripts in `bin/`. Don't edit them. `just generate` makes them again, and CI
fails if the result differs from what is committed.

## License

Contributions are released under the same terms as the project, in `LICENSE`.
