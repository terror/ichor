# Documentation

How to run JavaScript with Ichor, what your programs can use, and how the engine works. Examples with a Try it button also run in the browser.

## Start

- [Install](start/install.md): Download the binary and check that it runs.
- [Your first program](start/first-program.md): Count the words in a file, then split the program in two.

## Using Ichor

- [Command line](using/command-line.md): Options, output, exit codes and the syntax tree.
- [Modules and files](using/modules.md): Import code, read files, and bundle packages.
- [Console](using/console.md): Print values, tables, groups and timings.
- [Timers and promises](using/timers.md): What runs when, and when a program ends.
- [Errors](using/errors.md): Read a trace, and handle what goes wrong.
- [Dates and languages](using/dates.md): Time zones, `Temporal` and `Intl`.
- [What is available](reference/available.md): The language, the globals, and what is missing.

## Inside Ichor

- [From text to machine code](inside/overview.md): One small program, followed through every stage.
- [Values and objects](inside/objects.md): How numbers, strings and objects are stored, and what makes `point.x` fast.
- [Two compilers](inside/tiers.md): When code is compiled, what the compilers assume, and what happens when they are wrong.
- [Garbage collection](inside/memory.md): The nursery, the full collection, and how each avoids long pauses.
- [Generators, promises and timers](inside/suspending.md): How a function stops halfway and carries on later.
- [Regular expressions](inside/regexps.md): The backtracking matcher, its machine code and its limits.

## Working on Ichor

- [Building and finding your way](contributing/building.md): The tools, the packages, and where to start reading.
- [Testing and fuzzing](contributing/testing.md): Six kinds of check, and which one to run.
- [Embedding](contributing/embedding.md): Run JavaScript from a Blood program. The interface is unstable.
- [Early measurements](spikes.md): The experiments behind the instruction format and the syntax tree.
