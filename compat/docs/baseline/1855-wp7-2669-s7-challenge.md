# #2669 WP7 slice 7 (solvers) — challenge

Branch `gemini/1855-wp7-2669-s7-solvers`, PR #2738, head a24ab2231.

Audit: diff adds a header note, an oracle test and a fragment only; no forbidden patterns, no closing keywords, no budget/tolerance/expected-value change.

Extra probes vs mathjs 15.3.0 (compat instance), all identical:
`lusolve` with a `lup` object, with an `slu` object, sparse with order 0 and 3; Infinity pivot; bigint
matrix and rhs; BigNumber singular `lsolveAll`; singular `usolveAll`; row-vector rhs; sparse column rhs
to dense `lusolve`; 3-arg `lusolve` on dense; Unit and string rhs; boolean entries; singular `lusolve`
error; BigNumber `lusolve`; `lsolve` singular with -0 rhs.

Findings: none (F0). Remaining WP7 Part 1 rows unchanged (multiply, lup/qr, slu, matrix classes, complex, dispatch-order, typed.ts).

## Reviewer (pass 3)

No findings to fix (F0 confirmed). Re-audited diff: no forbidden patterns, only `Refs` lines, budget file unchanged.
After merging origin/main: build 0, compat typecheck 0, solver + linalg 1791 oracle/parity tests 61 pass / 0 fail, `bun run prepush` OK.
