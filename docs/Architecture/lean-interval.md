# Interval enclosure checks

`MathTS.Num.Interval` models widening, overflow clamping and NaN handling
in binary64 using `Float.Model`. It decodes finite values to exact signed
rationals. Infinite lower and upper bounds are unbounded on the relevant
side. The fixture runner rejects invalid endpoints before accepting a row.

For finite inputs the following are separate checks.

- Lean proves that enclosing the exact endpoint sums and differences, or
  the four corner products and quotients, encloses every rational result
  for inputs in the box. Division requires the divisor to exclude zero.
  Square root uses inequalities on squared bounds, so no rational square
  root is assumed. The center-radius lemma requires a radius at least as
  large as both distances from the computed midpoint.
- Kernel evaluation checks individual overflow, underflow and square-root
  examples. It also checks both overflow clamps and the NaN branches.
- Run `bun lean/tools/check-interval.ts` from the repository root with the
  pinned Lean compiler and the built library on `LEAN_PATH`. Lean checks
  the rational endpoint conditions on each input and returns the binary64
  results to compare with TypeScript. The cases include signed zeros,
  subnormal transitions, powers of two, overflows and seeded boxes.
  Each left operand is converted to center-radius form and back.

This leaves a general proof that the rounded operations followed by widening
always enclose each exact endpoint. Engine agreement on square root and the
accuracy of `exp`, `log` and integer powers are separate assumptions.

## Verification

Adding the optional Lean workspace must preserve the repository's existing
runtime cycle count. Check the dependency graph with
`repo-tools check . --docs=docs/Architecture`. The separate
`bun run check:browser-safety` check ensures that the Lean browser entry
cannot reach the Node process runner.

| Claim               | Value | Source                                                              |
| ------------------- | ----- | ------------------------------------------------------------------- |
| runtimeCircularDeps | 1     | `repo-tools map . --out=<tmp>`, statistics in dependency-graph.json |
