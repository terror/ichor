# Install

Ichor is one file of about 9 MB. It needs nothing beside it, because the locale, time zone and Unicode data are inside.

On a Mac with Apple silicon, or on Linux, install it with [Homebrew](https://brew.sh).

```sh
brew install terror/tap/ichor
```

Or download it from the [releases page](https://github.com/terror/ichor/releases) and unpack it.

| System | File ends in | Needs |
| --- | --- | --- |
| macOS, Apple silicon | `aarch64-apple-darwin.tar.gz` | |
| Linux, ARM64 | `aarch64-unknown-linux-gnu.tar.gz` | glibc 2.35 |
| Linux, x86-64 | `x86_64-unknown-linux-gnu.tar.gz` | glibc 2.35 and AVX2 |
| Windows, x86-64 | `x86_64-pc-windows-msvc.zip` | AVX2 |

There is no build for Macs with Intel processors.

Check that it runs.

```sh
ichor --version
```

Then write [your first program](first-program.md). If you would rather not install anything, the playground runs most of the same code in your browser. [What is available](../reference/available.md) lists the differences.
