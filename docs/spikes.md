# Spikes

Measured on an Apple Silicon Mac with Blood 0.0.19 and `clang -O3 -mcpu=native`.

## Dispatch loop

Does a 50-instruction loop with NaN-boxed values run near a C version's speed?

**Yes.** Both versions use 8-byte instructions and one flat `match` or `switch`. The C version has no bounds checks.

| Program | Blood | C |
| --- | --- | --- |
| Integer arithmetic | 2.19 ns per instruction | 1.94 ns |
| Property read and write through an inline cache | 1.77 ns | 1.75 ns |

## Arena checks

How much do bounds checks on `u32` handles cost, and which can Blood prove away?

**At most 13%, and it proves away none of them in the loop.** The table above is the upper bound, since it compares checked Blood with unchecked C. `blood profile --static` still finds 148 checks in the 50-instruction loop. The hottest data doesn't need to move beside the frame.

## Flat syntax tree

Can one arena hold every node type without wasting space?

**Yes.** A 24-byte node holds a kind, an operator, flags, a span and three operands. Longer child lists go in a second buffer. Over 975,266 acorn nodes from eight libraries (8.2 MB of source), 99.9% fit in three operands. The total is 35% larger than perfectly packed nodes, or about 3.1 bytes per source byte.

## Compile time

Does a very large `match` function still build quickly?

**Yes.** A release build with a 1,500-arm `match` takes 2.9 seconds, against 1.4 seconds for 500 arms.
