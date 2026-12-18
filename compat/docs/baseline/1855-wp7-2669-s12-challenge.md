# #2669 WP7 slice 12 (distance) — challenger pass

Refs #2669, Refs #1855. Branch `gemini/1855-wp7-2669-s12-distance`, PR #2756.

## Probes (compat vs pinned mathjs 15.3.0, 2026-12-12)

27 extra cases beyond the PR's sweep, compared by value, `toString`, constructor and
`Object.is(-0)`, or by error class and message: BigNumber points (2D, 3D mixed, precision
`0.1`/`0.3`), BigNumber point-to-line, point-to-plane and pairwise lists, Fraction, Complex,
bigint, boolean and string coordinates, dense and sparse Matrix points, mismatched lengths,
4D points, nested arrays, all-`-0` points, 3D object form, bad object keys, no arguments,
point-to-line 2D/3D and object form, plane, 1- and 3-point pairwise lists, and
`evaluate('distance([0,0],[3,4])')`.

Result: 0 differences.

## Audit

- Diff touches only a header note, a new oracle test and a changelog fragment; no expected
  value, tolerance, budget or skip changed.
- No forbidden pattern in added lines; no closing keyword in title, body or commits.
- CI on 397543d60: all pass.

## Findings

None. The "differs by design" verdict for the `distance` port is supported: the native
differences pinned in `distance-oracle-2669.test.ts` are real, and compat matches mathjs.

## Reviewer pass (pass 3)

No findings to fix (challenger reported none). Re-audit: no forbidden pattern in added
lines, no closing keyword, `tools/test/bundle-budget.json` unchanged. `bun run build`,
`distance-oracle-2669.test.ts` (27 pass), compat typecheck and `bun run prepush` all pass.
