# Challenge: item 05-wp7-2669, slice 2 (compat-pow row) — Refs #2669, Refs #1855

Branch `gemini/1855-wp7-2669-s2-compat-pow`, PR #2727, head c07f4895c.

## Audit

- Diff: header note in `compat/src/mathjs-compat-pow.ts`, oracle test, fragment. No forbidden patterns, no
  budget/tolerance edits, no skipped tests, no changed expected values, no closing keywords.
- `bunx vitest run tests/compat-pow-oracle-2669.test.ts`: 2 pass.

## Probes vs mathjs 15.3.0 (Object.is on re/im; error messages compared)

Values {0,-0,1,-1,2,-0.5,1e-300,±Infinity,NaN,1.5,3}, 12^3 = 1,728 cases each:

- `pow(complex, number)`: 0 diffs
- `pow(number, complex)`: 0 diffs
- `evaluate('z^w')` complex scope: 0 diffs
- `pow(matrix 2x2 with complex, 2)`: 0 diffs
- `dotPow([complex], complex)`: 0 diffs
- Mixed: complex^BigNumber, BigNumber(-8)^complex, complex(0)^Fraction: identical.
- Header claims re-checked: core `Complex(0,0).pow(-1)` = (Infinity,0), `^-0.5` = (Infinity,0); differ from mathjs.

## Findings

None. No failing test added (nothing to pin).

## Remaining on #2669

Unchanged from the coder's state: other Part 1 rows, Part 2 (waits on #2682), Part 3 (item 09).

## Reviewer (pass 3)

No findings to fix (none open). Re-audited the diff after merging origin/main (58ffb7e93): no forbidden
patterns, no closing keywords, `tools/test/bundle-budget.json` unchanged. `bun run build`, oracle test (2 pass),
`cd compat && bun run typecheck`, `bun run prepush`: all pass.
