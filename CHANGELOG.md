# Changelog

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
- Provide binaries for macOS on Apple silicon and for Linux on ARM64 and x86-64

### Known limits

- The x86-64 build only interprets, so it is several times slower than the
  others on long computations
- Programs get the standard library, `console`, timers and `queueMicrotask`,
  but no `fetch`, file access or other host APIs yet
- Embedding Ichor in other programs has no stable interface yet
