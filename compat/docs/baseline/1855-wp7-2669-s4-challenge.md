# #1855 item 05 (WP7 #2669) slice 4 challenge: partitionSelect

Refs #2669, Refs #1855. Challenger pass on PR #2731 (head c68faa5a8).

## Audit

- Diff: header comment in `compat/src/partition-select-core.ts`, oracle test, changelog fragment. No code change, no budget/tolerance/expected-value edits, no forbidden patterns, no closing keywords.

## Probes (compat dist vs pinned mathjs 15.3.0, same seeded `Math.random` per call)

22 inputs: -0/0 ties, NaN at k=0 and k=last, 'asc'/'desc'/custom comparator, invalid order string, k out of range / non-integer / BigNumber / string, empty and nested arrays, DenseMatrix, SparseMatrix, BigNumber, Fraction, Complex, string, bigint, Unit, ±Infinity.
Compared result (format + `Object.is(-0)`), mutated input, error class and message: 0 diffs.
Unseeded runs differ in the in-place order only because the pivot comes from `Math.random` (same in mathjs), not a defect.

## Findings

None. Port stays (differs by design: native does not partition in place) — claim confirmed.
