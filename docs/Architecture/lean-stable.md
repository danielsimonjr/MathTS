# Stable reductions and Lean

The model in `lean/lake/MathTS/Num/Stable.lean` names each input by index and
builds the eight-lane addition tree, including the separate tail. It proves
one use of each index in the slice and no use outside it. For numeric inputs,
the checked evaluation returns the same result for any addition operation.
The theorem concerns values. Read order and side effects of array-like
getters are outside the model.

The TypeScript split computes eight times the integer quotient of the
slice length by sixteen. This rounds the half-length down to a multiple of
eight for every nonnegative safe integer length. A signed shift previously
gave a negative split at 2³¹. The regression reaches the first element of
a virtual input without allocating the whole array.

With `Float.Model`, kernel evaluation recovers 1 by Neumaier summation
on `[1e16, 1, -1e16]`. Naive and pairwise summation give zero.
`lean/tools/check-stable.ts` compares TypeScript and Lean bit patterns,
including signed zero. NaNs are compared by class. The seeded samples
exercise tails, block boundaries, shifts, slices, and extreme magnitudes.

## Norm overflow

Let a = 8927481135601791 and b = 1195708571551120. Their squares sum to
(2⁵³−1)². Multiplying both inputs by 2⁹⁷¹ gives an exactly representable
norm of `Number.MAX_VALUE`. The final scaled product rounded to infinity.
The model checks the equality, the overflowing estimate and the corrected
result. When a finite-input estimate reaches the largest finite value or
infinity, core now revisits the inputs as exact integer multiples of 2⁻¹⁰⁷⁴.
Comparing the sum of their squares to the squared overflow midpoint
distinguishes these two outcomes. Other estimates use the original path.
This test resolves the overflow decision at the boundary and does not
establish correctly rounded norms throughout the range.

## Limits of the accuracy claim

For finite unshifted inputs, assume no intermediate overflow and relative
error at most u = 2⁻⁵³ at each addition. With d the maximum depth and
d·u < 1, the absolute error is at most d·u/(1−d·u) times the sum of
absolute values. Each leaf contributes through a product of at most d
rounding factors. The base block contributes at most 20 levels and each
recursive split adds one. Cancellation can make relative error arbitrarily
large. A formal rounding-error proof needs further lemmas about binary64
addition. FloatSpec would require a separate Mathlib project and a toolchain
compatibility review.

Parallel workers use the same lane pattern for each chunk but sum the
partials in a different tree. With two equal chunks,
`[1e16, 0, -1e16, 1]` gives zero after combining partials and one in the
sequential tail. Norm partials also group rounding differently and omit
the raw inputs required for the exact overflow check.

## Verification

Adding the optional Lean workspace must preserve the repository's existing
runtime cycle count. Check the dependency graph with
`repo-tools check . --docs=docs/Architecture`. The separate
`bun run check:browser-safety` check ensures that the Lean browser entry
cannot reach the Node process runner.

| Claim               | Value | Source                                                              |
| ------------------- | ----- | ------------------------------------------------------------------- |
| runtimeCircularDeps | 1     | `repo-tools map . --out=<tmp>`, statistics in dependency-graph.json |
