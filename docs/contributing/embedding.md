# Embedding

A Blood program can run JavaScript with the `ichor` package. **This interface is not
stable.** It serves the programs in this repository and changes when they need it to.
There is no published package, so the practical way to try it is a new package in this
workspace, next to `shell/`.

## The main loop

The engine doesn't print, read files or wait. It runs for a while, then returns and
says what it needs. This is the loop of the `ichor` command, from
`shell/src/run.blood`:

```blood
while true {
  vm.now = offset + elapsed()
  let status = vm.advance_compiled(1_000_000)
  print_lines(mut vm)?
  match status {
    .Running => {}
    .Waiting { delay } => std.sys.Clock.sleep(std.time.Duration { ns: std.f64.ceil(delay * 1000000.0).to_i64() })
    .Loading => load_modules(mut vm)
    .Finished => break
  }
}
```

| Status | What it means |
| --- | --- |
| `Running` | The budget ran out. Call again to continue |
| `Waiting` | Nothing to do for `delay` milliseconds |
| `Loading` | A module is needed. See `take_requests` |
| `Finished` | Nothing left to run |

The budget is roughly a number of calls and loop turns, so an endless loop in a script
can't take over your program.

Around that loop:

1. `ichor.Vm.new()` makes an engine.
2. `vm.start(name, source, module)` parses the program. It returns a `Failure` with a
   message and a position if there is a syntax error.
3. `vm.take_output()` returns what `console` received since the last call.
4. `vm.close()` frees the engine. Blood rejects a program that forgets it.

`vm.advance` is the same as `vm.advance_compiled` without machine code. To compile, set
`vm.compiles`, provide the `ichor.native.Native` layer for `ichor.Machine`, and call
`vm.release_code()` before `vm.close()`.

## Calling out

A script can call functions that your program defines. The call returns a promise at
once, and your program answers when it is ready. This is shortened from a test in
`engine/src/embedding_tests.blood`:

```blood
let vm = Vm.new()
vm.define_host("foo", 1, 0)
let source = "foo('baz').then((bytes) => console.log(bytes))"
assert vm.start("0", source, false) is .None
assert vm.advance(1000) is .Finished
let calls = vm.take_calls()
assert calls[0].arguments[0] is .Text(text) && text == b"baz".to_vec()
vm.complete(calls[0].ticket, .Bytes([3, 4]))
assert vm.advance(1000) is .Finished
assert text_of(vm.take_output()) == "Uint8Array(2) [ 3, 4 ]"
vm.close()
```

`text_of` is a helper of the tests that joins the printed lines.

The last argument of `define_host` is a number of your choice that comes back as
`operation`, so one loop can serve several functions. `refuse_call` rejects the promise.

Note that `Finished` only means the engine has nothing to run. While a call is
unanswered, your program has to remember that and call `advance` again after answering.

Values cross as copies: numbers, strings, bytes, and plain objects down to two levels.
A function crosses as a handle, which `call_function` calls and `release` gives up.

## Larger examples

| Program | What it shows |
| --- | --- |
| `shell/src/run.blood` | Files, modules, timers and machine code |
| `wasm/src/session.blood` | The smallest host, without modules |
| `runtime/src/loop.blood` | Host functions, and callbacks from an HTTP server |
