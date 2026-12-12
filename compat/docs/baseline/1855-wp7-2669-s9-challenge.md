# #1855 item 05 (WP7 #2669) slice 9 challenge: slu

Refs #2669, Refs #1855. Challenger pass on PR #2745 (head 5d512c5).

## Audit

- Diff: header note in `compat/src/mathjs-linalg/products.ts`, new `compat/tests/slu-oracle-2669.test.ts`, changelog fragment.
- No closing keywords, no forbidden patterns, no `.skip(`, no expected-value changes, bundle budget untouched.

## Extra probes (compat vs pinned mathjs 15.3.0, rendered with -0/Infinity/error class+message)

Tall 3x2 sparse, Infinity entry, dense Matrix input, plain Array input, missing threshold,
string order, BigNumber order, bigint entries, empty sparse, -0 pivots, `lusolve` on the slu
result: 11/11 identical.

## Findings

None. No failing test added: no gap found.
