import Mathlib.Analysis.Real.Sqrt
import Mathlib.Analysis.SpecialFunctions.Log.Basic
import Mathlib.Analysis.SpecialFunctions.Pow.Real
import Mathlib.Analysis.Complex.Trigonometric

/- The first ten real-analysis targets in docs/audit/simplify-rules.md.
   These are mathematical statements about reals, without floating-point
   evaluation or a change to any simplifier rule. -/
namespace MathTS.Spike

theorem target01 : Real.log (Real.exp 1) = 1 :=
  Real.log_exp 1

theorem target02 (x : ℝ) : Real.sqrt (x ^ 2) = |x| :=
  Real.sqrt_sq_eq_abs x

theorem target03 (x : ℝ) (hx : 0 ≤ x) : |x| = x :=
  abs_of_nonneg hx

-- Keep the domain of the second square root even though Lean totalizes it.
theorem target04 (x y : ℝ) (hx : 0 ≤ x) (_hy : 0 ≤ y) :
    Real.sqrt (x * y) = Real.sqrt x * Real.sqrt y :=
  Real.sqrt_mul hx y

theorem target05 (x y a : ℝ) (hx : 0 < x) (hy : 0 < y) :
    (x * y) ^ a = x ^ a * y ^ a :=
  Real.mul_rpow hx.le hy.le

theorem target06 (x a b : ℝ) (hx : 0 < x) : (x ^ a) ^ b = x ^ (a * b) :=
  (Real.rpow_mul hx.le a b).symm

theorem target07 (x a b : ℝ) (hx : 0 < x) : x ^ a * x ^ b = x ^ (a + b) :=
  (Real.rpow_add hx a b).symm

theorem target08 (x a : ℝ) (hx : 0 < x) : x ^ (-a) = 1 / x ^ a := by
  rw [Real.rpow_neg hx.le, one_div]

theorem target09 (x : ℝ) : Real.sin x ^ 2 + Real.cos x ^ 2 = 1 :=
  Real.sin_sq_add_cos_sq x

theorem target10 (x : ℝ) : Real.cosh x ^ 2 - Real.sinh x ^ 2 = 1 :=
  Real.cosh_sq_sub_sinh_sq x

end MathTS.Spike
