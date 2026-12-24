# Changelog

## Unreleased

### Changed

- Compile hot functions through a new optimizing compiler, which assigns
  registers across whole functions
- Call getters and setters directly from compiled code, and inline small ones
- Inline calls that reach up to four different functions
- Inline functions that pass their arguments on with `apply`
- Treat global variables that are never reassigned as constants in compiled code
- Give every object from a constructor the same hidden class from the first one
  on
- Allocate young objects from a nursery, so that those that die young cost
  nothing to free

### Fixed

- Throw when a default parameter of an arrow function without braces reads a
  later parameter

## [0.2.0](https://github.com/terror/ichor/releases/tag/0.2.0) - 2026-12-23

Machine code now runs on every platform with a binary. The Linux and Windows
builds for x86-64 only interpreted before.

### Added

- Compile busy functions and regular expressions to machine code on x86-64, on
  Linux and Windows

### Changed

- Changing a prototype discards only the machine code that depends on it
- Objects with up to 512 named properties share their layout, up from 64

### Fixed

- Write numbers in other bases with the fewest digits that read back as the same
  number, and read them exactly with `parseInt`
- Allow `let` as a name in a destructured `catch` parameter outside strict mode
- Correct `Intl` number and date patterns, plural categories, digit symbols and
  collation where they differed from CLDR

### Known limits

- The x86-64 builds need a processor with AVX2
- On Windows, local time follows the `TZ` environment variable or a fixed offset,
  without daylight saving time

## [0.1.0](https://github.com/terror/ichor/releases/tag/0.1.0) - 2026-12-23

The first release. Ichor is a JavaScript engine written in Blood, built-in
functions included.

### Added

- Pass all 54,111 tests of test262 at revision `3bdf15a`, `Intl` and `Temporal`
  included
- Run scripts and modules with `ichor PATH` and `ichor --module PATH`
- Print the ESTree syntax tree of a program with `ichor parse PATH`
- Compile busy functions and regular expressions to machine code on ARM64, on
  macOS and Linux, with `--no-jit` to turn it off
- Carry locale, time zone and Unicode data in the binary, which is about 9 MB
  and needs no other files
- Provide binaries for macOS on Apple silicon, for Linux on ARM64 and x86-64,
  and for Windows on x86-64

### Known limits

- The x86-64 builds only interpret, so they are several times slower than the
  ARM64 builds on long computations, and they need a processor with AVX2
- On Windows, local time follows the `TZ` environment variable or a fixed offset,
  without daylight saving time
- Programs get the standard library, `console`, timers and `queueMicrotask`,
  but no `fetch`, file access or other host APIs yet
- Embedding Ichor in other programs has no stable interface yet
