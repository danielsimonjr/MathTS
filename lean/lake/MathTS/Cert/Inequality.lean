namespace MathTS.Cert

theorem sq_nonneg (a : Rat) : 0 ≤ a * a := by
  cases Rat.nonneg_total a with
  | inl h => exact Rat.mul_nonneg h h
  | inr h => simpa [Rat.neg_mul, Rat.mul_neg] using Rat.mul_nonneg h h

theorem weighted (w a : Rat) (hw : 0 ≤ w) : 0 ≤ w * (a * a) :=
  Rat.mul_nonneg hw (sq_nonneg a)

theorem sum_nonneg {x y : Rat} (hx : 0 ≤ x) (hy : 0 ≤ y) : 0 ≤ x+y :=
  Rat.add_nonneg hx hy

theorem strict_shift {p s : Rat} (c : Rat) (hc : 0 < c) (hs : 0 ≤ s)
    (h : p = s + c) : 0 < p := by grind

theorem positive_sum {x y : Rat} (hx : 0 < x) (hy : 0 < y) : 0 < x+y := by grind

end MathTS.Cert

namespace MathTS.Cert.Endpoint

abbrev Poly := List Rat

def coeff (p : Poly) (i : Nat) : Rat := p[i]?.getD 0

def same (p q : Poly) : Bool :=
  (List.range (max p.length q.length)).all fun i => coeff p i == coeff q i

def add (p q : Poly) : Poly :=
  (List.range (max p.length q.length)).map fun i => coeff p i + coeff q i

def mul (p q : Poly) : Poly :=
  (List.range (p.length + q.length - 1)).map fun i =>
    ((List.range (i+1)).map fun j => coeff p j * coeff q (i-j)).sum

def deriv (p : Poly) : Poly :=
  (List.range (p.length - 1)).map fun i => ((i+1 : Nat) : Rat) * coeff p (i+1)

def evaluate (p : Poly) (x : Rat) : Rat := p.foldr (fun a r => a+x*r) 0

/-- The common factor g divides p and p' and is a polynomial combination of both.
    Check for a sign change of q = p/g, or a zero at the included right endpoint. -/
def evidence (p g q d u v : Poly) (a b : Rat) : Bool :=
  let dp := deriv p
  let right := evaluate q b
  !(same p []) && same p (mul g q) && same dp (mul g d) &&
    same g (add (mul u p) (mul v dp)) &&
    decide (a < b ∧ (right = 0 ∨ evaluate q a * right < 0))

end MathTS.Cert.Endpoint
