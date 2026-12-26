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

## Connecting the rounding checks to binary64

`MathTS.Num.IntervalSpacing` proves `decoded_spacing` for every `Float.Model`
value that `toRat` accepts. The decoded magnitude is the stored integer
significand times the binade spacing. A normal significand includes the
implicit leading bit. Zeros and subnormals use the least positive spacing.
Consequently the `Spacing` condition in `Steps` follows from decoding alone.

The same module proves an error bound for the first rounding stage in
Lean's `Float.Model.UnpackedFloat.roundWithAccuracy` when the input
significand is exact. `Mantissa.shift_spec` tracks the discarded integer
remainder through any number of right shifts, including the round and
sticky bits. `Mantissa.shiftToExponent_bound` proves that rounding the
shifted significand to nearest with ties to even introduces at most half
an output unit of error. This includes shifts into the subnormal range.

For an exact dyadic input x, `rounds_dyadic` uses the integer significand m,
shift count k and signed output spacing s. Its hypotheses identify x with
m·s/2ᵏ and the decoded result with the rounded significand times s.
The spacing may increase on a carry. If |s| is at most the decoded gap
and the widening steps hold, the theorem supplies `Rounds` for the
operation proofs above. `grid_steps` derives the widening steps from
the same type of evidence for each intermediate operation. Each candidate
must equal the rounded result or lie at least one output unit away.

## The relative widening product

`MathTS.Num.IntervalProduct` proves `epsilon_product` for every finite
binary64 input. It follows the actual `Float.Model` computation of
`abs(z) * 2⁻⁵²` through unpacking, multiplication, nearest-even rounding
and packing. The result is finite and meets both product comparisons
in `Trace`, even when the product underflows to zero. No local rounding
assumption is needed for that multiplication.

For a nonzero input with magnitude m·2ⁱ·2⁻¹⁰⁷⁴, the output spacing is
2ʲ·2⁻¹⁰⁷⁴, with j = max(i−52, 0). The original gap and zero are both
points on this grid. `epsilon_exact` proves exact multiplication when
the input's biased exponent is at least 53. `epsilon_bound` proves a
nonnegative result that reaches at least the original gap whenever that
gap exceeds the least subnormal.

`steps_iff` reduces the finite widening obligation to `Widening`. It
retains endpoint orientation and the two additions in each direction,
including the possibility of overflow. The midpoint and largest-magnitude
fixtures use the reduced obligation. Other operation proofs still need
the connection between the actual arithmetic and the intermediate
significands, exponents and packed results. For division with a non-dyadic
quotient and square root the original local comparisons still apply.
The overflow thresholds, the center-radius residual and engine agreement for
`Math.sqrt` remain assumptions. Enclosure for `exp`, `log` and integer
powers separately assumes their errors fit inside the margins.
ECMAScript supplies no such accuracy bound. MathTS now applies a second
outward step on each side of these library results. The five modeled
operations retain the original one-step path. No theorem about a library
function follows from the extra margin.

For a negative integer exponent the interval must exclude zero. On either
side of zero the function is monotone. Evaluate both endpoint powers
directly and take their minimum and maximum. For example, the reciprocal
strategy would first compute the square of 10⁻²⁰⁰, which rounds to zero.
The input itself excludes zero. Direct evaluation gives an overflowing
positive result that the widening routine encloses with a finite lower
bound and an unbounded upper side.

## Differential checks

Run `bun lean/tools/check-interval.ts` from the repository root with the
pinned Lean compiler and the built library on `LEAN_PATH`. On each pair,
Lean checks the local hypotheses and then independently checks the final
rational corner and squared-root inequalities. TypeScript compares the
binary64 endpoints, center, radius and round-trip results bit for bit.
The cases include signed zeros, subnormal transitions, powers of two,
overflows and seeded boxes. Kernel evaluation also checks concrete
overflow clamps, NaN branches, midpoint ties of both signs, underflow
and square-root examples. A negative fixture reinstates the branch before
#3064. Both `[+∞, +∞]` and `[−∞, −∞]` fail the endpoint orientation
check for sums of finite inputs, while the corrected boxes pass. This
check matters because projecting both endpoints to missing rationals
would lose the sign of infinity.

## Verification

Adding the optional Lean workspace must preserve the repository's existing
runtime cycle count. Check the dependency graph with
`repo-tools check . --docs=docs/Architecture`. The separate
`bun run check:browser-safety` check ensures that the Lean browser entry
cannot reach the Node process runner.

| Claim               | Value | Source                                                              |
| ------------------- | ----- | ------------------------------------------------------------------- |
| runtimeCircularDeps | 1     | `repo-tools map . --out=<tmp>`, statistics in dependency-graph.json |
