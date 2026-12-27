# Command line

```sh
ichor program.js
```

This runs one file as a script until nothing is left to do. `ichor run program.js` does the same.

| Command | What it does |
| --- | --- |
| `ichor FILE` | Runs a script. |
| `ichor --module FILE` | Runs a module, so `import`, `export` and `await` outside a function work. |
| `ichor --no-jit FILE` | Runs without compiling to machine code. |
| `ichor parse FILE` | Prints the syntax tree. Takes `--module` too. |
| `ichor --version` | Prints the version. |
| `ichor --help` | Prints the commands. |

Options go before the file. Ichor doesn't look at the file extension, so `.mjs` alone does not make a file a module.

Arguments after the file are not accepted, and a program can't read its command line or environment.

`--no-jit` makes long computations several times slower. If a program gives a different answer with it, that is a bug in the compiler, and worth [reporting](https://github.com/terror/ichor/issues).

## Output

`console.warn`, `console.error`, failed assertions and uncaught errors go to standard error. Everything else goes to standard output, so you can save one without the other.

```sh
ichor report.js > report.txt
```

## Exit codes

| Code | Meaning |
| --- | --- |
| 0 | The program finished. |
| 1 | The file could not be read, had a syntax error, or left an error or a rejected promise uncaught. |
| 2 | The command was wrong. |

There is no `process.exit`. To end with code 1, throw an error and don't catch it.

## Programs as commands

On macOS and Linux, a first line that starts with `#!` lets you run a file by its name.

```js,file
#!/usr/bin/env -S ichor --module

console.log('hello');
```

```sh
chmod +x hello.js
./hello.js
```

There you can also run what another command prints.

```sh
echo 'console.log(2 ** 64)' | ichor /dev/stdin
```

## Syntax trees

`ichor parse` prints the tree as JSON on one line, in the [ESTree](https://github.com/estree/estree) format that JavaScript tools share. `start` and `end` count UTF-16 units, like string indexes in JavaScript.

```sh
echo 'total * 2' > sum.js
ichor parse sum.js | jq -c '.body[0].expression | [.type, .start, .end]'
```

```text
["BinaryExpression",0,9]
```

If the file has syntax errors, `parse` prints all of them to standard error and ends with code 1. The playground shows the same tree beside your code.
