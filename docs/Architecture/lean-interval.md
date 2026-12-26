# Interval enclosure checks

`MathTS.Num.Interval` models widening, overflow clamping and NaN handling
in binary64 using `Float.Model`. It decodes finite values to exact signed
rationals. Infinite lower and upper bounds are unbounded on the relevant
side. The fixture runner rejects invalid endpoints before accepting a row.

## What the proofs require

`MathTS.Num.IntervalRounding` proves conditional enclosure for finite
binary64 input boxes. The definitions below are executable hypotheses.
They state local rounding, representation and branch conditions. They
can be checked without comparing the final enclosure to the exact result.

- `Rounds` compares the rounded value to two candidates, one binade
  spacing on either side. The spacing is the distance between adjacent
  values in the same exponent range. At a power of two the candidate
  toward zero can be two representable steps away. At the largest finite
  magnitude the outward candidate is the virtual value of magnitude
  2^1024. Ties may go either way. Positive or negative overflow requires
  an exact magnitude at least as large as the largest finite double.
- `Steps` and `Trace` compare the rounded product with zero and one
  spacing, the rounded shift with its starting point and its candidate,
  and the last addition with that candidate. For normal magnitudes the
  relative shift reaches a whole spacing. For subnormals and zero, the
  last addition of the least positive double suffices. Negating the
  coordinate gives the same argument for the lower endpoint. The model
  permits overflow of either shift in the outward direction.
- `add` and `sub` apply this argument at both extremes. `mul` and `div`
  assume the selected extreme results meet the comparisons for the
  exact extrema of all four corners. The rational lifting proof covers
  every sign combination and requires the divisor to exclude zero.
- `Root` checks the square-root result against squared rounding midpoints,
  so the proof needs no representation of an irrational root. `sqrt`
  proves that any positive lower bound squares to at most the input and
  any finite upper bound is nonnegative and squares to at least the input.
- `Center` covers the round trip through center-radius form. For finite
  radii it requires the TwoSum subtraction residual to be exact, the
  rounded difference to preserve sign, and the branch and maximum to
  agree with their rational counterparts. A short radius gets the same
  widening proof. An infinite radius returns the whole real line.

These results do not establish the hypotheses universally for
`Float.Model` or JavaScript. In particular, agreement of `Math.sqrt`
with correctly rounded square root remains an engine assumption. Enclosure
for `exp`, `log` and integer powers separately assumes their errors fit
inside the margins. ECMAScript supplies no such accuracy bound.

## Differential checks

Run `bun lean/tools/check-interval.ts` from the repository root with the
pinned Lean compiler and the built library on `LEAN_PATH`. On each pair,
Lean checks the local hypotheses and then independently checks the final
rational corner and squared-root inequalities. TypeScript compares the
binary64 endpoints, center, radius and round-trip results bit for bit.
The cases include signed zeros, subnormal transitions, powers of two,
overflows and seeded boxes. Kernel evaluation also checks concrete
overflow clamps, NaN branches, underflow and square-root examples.

## Verification

Adding the optional Lean workspace must preserve the repository's existing
runtime cycle count. Check the dependency graph with
`repo-tools check . --docs=docs/Architecture`. The separate
`bun run check:browser-safety` check ensures that the Lean browser entry
cannot reach the Node process runner.

| Claim               | Value | Source                                                              |
| ------------------- | ----- | ------------------------------------------------------------------- |
| runtimeCircularDeps | 1     | `repo-tools map . --out=<tmp>`, statistics in dependency-graph.json |
