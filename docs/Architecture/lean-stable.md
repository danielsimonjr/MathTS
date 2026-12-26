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

<details>
<summary>Kernel examples using Float directly</summary>

The same generic definitions also work with Lean's `Float`. The following
examples compare raw bits for both sum variants, the compensated sum and
a scaled norm. They use kernel reduction. Save the snippet as `Native.lean`
under `lean/lake` and run `lake env lean -DwarningAsError=true Native.lean`
there after building `MathTS.Num.Stable`.

```lean
import MathTS.Num.Stable
open MathTS.Num.Stable

def fops : Operations Float where
  zero := 0
  one := 1
  nan := Float.ofBits 0x7ff8000000000000
  inf := Float.ofBits 0x7ff0000000000000
  add := (· + ·)
  sub := (· - ·)
  mul := (· * ·)
  div := (· / ·)
  abs := Float.abs
  sqrt := Float.sqrt
  isZero := (· == 0)
  isNaN := Float.isNaN
  isInf := Float.isInf
  le := fun a b => decide (a ≤ b)
  lt := fun a b => decide (a < b)

def xs : Array Float := #[10000000000000000, 1, -10000000000000000]

set_option maxHeartbeats 4000000 in
example : (neumaierSum fops xs).toBits = 0x3ff0000000000000 := by decide +kernel

set_option maxHeartbeats 4000000 in
example : (pairwiseSum fops.zero fops.add (fun i => xs[i]!) 0 3).toBits = 0 := by decide +kernel

set_option maxHeartbeats 4000000 in
example : (norm2 fops #[3,4]).toBits = 0x4014000000000000 := by decide +kernel

set_option maxHeartbeats 4000000 in
example : (pairwiseSumChecked fops.zero fops.add (fun i => some xs[i]!) 3).map Float.toBits =
    some 0 := by decide +kernel
```

</details>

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
large.

The audited module `MathTS.Num.StableError` proves the bound under this
local assumption. `LocalError` compares the decoded result of each executed
addition with the sum of its two already rounded operands. In particular,
exact cancellation requires a decoded zero. The decoder maps the initial
zero to zero. An application to binary64 must supply finite values and
justify that local hypothesis. The experiment below addresses part of that
remaining step.

- `lane_depth` bounds the number of inputs accumulated in each lane. The
  tail has at most seven inputs. `block_depth` counts up to 16 lane additions
  and four more additions to combine the eight lanes and the tail.
- `pairwise_depth` gives depth at most 20 + k for n ≤ 112·2ᵏ + 16. The
  larger recursive slice can exceed half the length by up to eight, so
  subtracting 16 before halving keeps the induction bound valid.
  `pairwise_depth_log` chooses the logarithmic budget and `safe_depth`
  bounds it by 67 for n < 2⁵³.
- `pairwise_total` identifies the exact rational tree evaluation with a sum
  over the original slice. `tree_error` proves (1−d·u)·E ≤ d·u·M, where E
  is absolute error and M sums the absolute input values. `pairwiseSum_error`
  divides by the positive factor. `pairwiseSum_binary64_bound` specializes
  to u = 2⁻⁵³ and discharges the depth condition for safe lengths.

Parallel workers use the same lane pattern for each chunk but sum the
partials in a different tree. With two equal chunks,
`[1e16, 0, -1e16, 1]` gives zero after combining partials and one in the
sequential tail. Norm partials also group rounding differently and omit
the raw inputs required for the exact overflow check.

## Choosing a rounding proof for pairwiseSum

In a two-minute feasibility check for #3037, we spent 86 seconds on the
Lean probes and dependency inspection. The final timings are single wall-clock
measurements on a shared Linux worker with Lean 4.37.1.

**Core Lean.** Start with the exact nonnegative significand `m + r/q`, where
`0 ≤ r < q`. The probe calls the implementation of round-to-nearest-even in
`Float.Model`. It proves an error of at most half a unit in the last place,
including ties. For `m ≥ 2^52` this gives relative error at most `2^-53`.
It also checks that the round and sticky bits encode the same rounding
decision and that shifting right once preserves the classification of the
discarded fraction. Checking the snippet took 2.301 seconds. The axiom
report for the bound and shift used only `propext`, `Classical.choice` and
`Quot.sound`. The residual-bit equivalence used no axioms.

**FloatSpec.** At [revision 158263e](https://github.com/Beneficial-AI-Foundation/FloatSpec/tree/158263e983ec3925e02b10f5b312498bf414e0f1),
[`FLT_plus_error_N_ex`](https://github.com/Beneficial-AI-Foundation/FloatSpec/blob/158263e983ec3925e02b10f5b312498bf414e0f1/FloatSpec/src/Prop/Plus_error.lean#L734)
already states a relative bound for the nearest-rounded sum of two values
in its real-number format. Its `lean-toolchain` and `lakefile.lean` pin Lean,
Mathlib and CSLib to `v4.34.0-rc2`. In the dependency-free environment,
`import FloatSpec.src.Prop.Plus_error` stopped at module lookup in 1.021 seconds.
This measures only the missing dependency. We did not build FloatSpec or
establish whether it compiles after a toolchain upgrade. Even after a port,
using this lemma requires relating its real-valued rounding operation to
`Float.Model.add`, including ties, gradual underflow and the finite range.

**Decision.** Continue with core Lean for this reduction. Keep any FloatSpec
port in the separate Mathlib experiment (#3040). The next proof needs to
connect exponent alignment, repeated shifts, normalization and packing to
the one-step bound. Sums too small to be normal require a separate argument
using exact integer multiples of the smallest subnormal. The snippet is
an experiment outside the audited theorem inventory. Once the local
hypothesis is established for complete binary64 additions, the audited
tree theorem supplies the final bound.

<details>
<summary>Reproduce the core probe with lean -DwarningAsError=true Probe.lean</summary>

```lean
import Init.Data.Float.Model
open Float.Model.UnpackedFloat

def dist (a b : Nat) := a - b + (b - a)

def classify (r q : Nat) : Accuracy :=
  if r = 0 then .exact
  else if 2 * r < q then .inexact .lt
  else if 2 * r = q then .inexact .eq
  else .inexact .gt

theorem halfUnit (m r q : Nat) (h : r < q) :
    let y := Accuracy.roundToNearestEven m (classify r q)
    2 * dist (y * q) (m * q + r) ≤ q := by
  simp only [classify]
  repeat' split
  all_goals simp only [Accuracy.roundToNearestEven, Nat.add_mul, Nat.one_mul, dist]
  all_goals
    first | omega | (have he : m % 2 = 0 ∨ m % 2 = 1 := by omega
                     rcases he with he | he <;> simp only [he, Nat.zero_mul, Nat.one_mul] <;> omega)

theorem normalized (m r q : Nat) (h : r < q) (hi : 2^52 ≤ m) :
    let y := Accuracy.roundToNearestEven m (classify r q)
    2^53 * dist (y * q) (m * q + r) ≤ m * q + r := by
  have bound := Nat.mul_le_mul_left (2^52) (halfUnit m r q h)
  have low := Nat.mul_le_mul_right q hi
  omega
#print axioms normalized

theorem residualBits (m : Nat) (a : Accuracy) :
    (ExtendedMantissa.ofMantissaAndAccuracy m a).roundedMantissa =
      Accuracy.roundToNearestEven m a := by
  cases a with
  | exact => rfl
  | inexact o => cases o <;> rfl
#print axioms residualBits

theorem shiftOne (m r q : Nat) (h : r < q) :
    (ExtendedMantissa.ofMantissaAndAccuracy m (classify r q)).shiftRightOne.accuracy =
      classify ((m % 2) * q + r) (2 * q) := by
  have hp : m % 2 = 0 ∨ m % 2 = 1 := by omega
  rcases hp with hp | hp <;>
    simp only [hp, Nat.one_mul, Nat.zero_mul, Nat.zero_add, classify]
  all_goals repeat' split
  all_goals first | omega | simp [ExtendedMantissa.shiftRightOne, ExtendedMantissa.accuracy,
    ExtendedMantissa.ofMantissaAndAccuracy, hp]
#print axioms shiftOne
```

</details>

## Verification

Adding the optional Lean workspace must preserve the repository's existing
runtime cycle count. Check the dependency graph with
`repo-tools check . --docs=docs/Architecture`. The separate
`bun run check:browser-safety` check ensures that the Lean browser entry
cannot reach the Node process runner.

| Claim               | Value | Source                                                              |
| ------------------- | ----- | ------------------------------------------------------------------- |
| runtimeCircularDeps | 1     | `repo-tools map . --out=<tmp>`, statistics in dependency-graph.json |
