# 1855 item 04 (#2682) slice 20 — challenge

Refs #2682, Refs #1855. PR #2740.

Audit of `git diff origin/main...HEAD`: removes `factory_compatBridge.setUnion` / `compatSetUnion` and the `boxedOnly` flag of `binaryMatrixSet` (only the compat variant set it). No forbidden patterns, no closing keywords, no budget, tolerance or test-expectation changes, no skipped tests.

- `git grep` over `compat/src` and `functions/src`: no remaining consumer of the bridge member; compat `setUnion` resolves to `namedSetUnion` (mathjs port).
- Probes against pinned mathjs 15.3.0 (Array and Matrix inputs, multiset `[1,2,2]∪[2,3]`, nested `[[1,2]]`, empty operand, `[1,3]∪[2,1]`): compat output identical to mathjs in every case, including the Matrix result type. Native `setUnion` keeps its own order (`left, intersection, right`) unchanged by this PR.

## Findings

None. No failing test added.

## Reviewer (pass 3)

No findings to fix. Re-checked after merging `origin/main`: `git grep` finds no `compatSetUnion` or bridge `setUnion` reader; budget, tolerances and tests unchanged; commit messages carry only Refs lines.
