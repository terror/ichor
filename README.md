## ichor

[![test262](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fterror%2Fichor%2Fmaster%2Ftest262%2Fscore.json)](https://github.com/tc39/test262)

**ichor** is a JavaScript engine in Blood.

It passes every test in [test262](https://github.com/tc39/test262), the test
suite of the JavaScript standard, and compiles busy code to machine code on
ARM64 and x86-64. Try it in the [playground](https://terror.github.io/ichor/).

### Installation

Each [release](https://github.com/terror/ichor/releases) has a standalone binary
for macOS on Apple silicon, for Linux on ARM64 and x86-64, and for Windows on
x86-64.

On macOS and Linux, you can install it with [Homebrew](https://brew.sh):

```console
$ brew install terror/tap/ichor
```

You can also build it with [Blood](https://github.com/anomalyco/blood) 0.0.19:

```console
$ git clone https://github.com/terror/ichor
$ cd ichor
$ blood build ichor.shell.main -o ichor
```

### Usage

```console
$ ichor program.js
$ ichor --module program.mjs
```
