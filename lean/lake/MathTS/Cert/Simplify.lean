/- Rational specializations of the ordered simplify register in docs/audit.
   Inputs denote defined values. The hypotheses exclude singular divisions.
   Natural powers include exponent zero. Negative powers use explicit inverses. -/
namespace MathTS.Cert.Simplify

private theorem productPower (x y : Rat) (n : Nat) :
    (x*y)^n = x^n*y^n := by
  induction n with
  | zero => simp
  | succ n ih => rw [Rat.pow_succ, ih, Rat.pow_succ x, Rat.pow_succ y]; grind

private theorem sumPower (x : Rat) (m n : Nat) :
    x^(m+n) = x^m*x^n := by
  induction n with
  | zero => simp
  | succ n ih => rw [Nat.add_succ, Rat.pow_succ, ih, Rat.pow_succ x n]; grind

private theorem nestedPower (x : Rat) (m n : Nat) :
    (x^m)^n = x^(m*n) := by
  induction n with
  | zero => simp
  | succ n ih => rw [Rat.pow_succ, ih, Nat.mul_succ, sumPower]

-- n-n1 -> n+-n1
theorem rule3 (x y : Rat) :
    x-y = x+ -y := by
  grind

-- n-n -> 0
theorem rule4 (x : Rat) :
    x-x = 0 := by
  grind

-- -(cl*v) -> v * (-cl)
theorem rule5 (x y : Rat) :
    -(x*y) = y*(-x) := by
  grind

-- -(cl*v) -> (-cl) * v
theorem rule6 (x y : Rat) :
    -(x*y) = (-x)*y := by
  grind

-- -(v*cl) -> v * (-cl)
theorem rule7 (x y : Rat) :
    -(x*y) = x*(-y) := by
  grind

-- -(n1/n2) -> -n1/n2
theorem rule8 (x y : Rat) (_h : y ≠ 0) :
    -(x/y) = (-x)/y := by
  simp only [Rat.div_def]; grind

-- -v -> v * (-1)
theorem rule9 (x : Rat) :
    -x = x*(-1) := by
  grind

-- (n1 + n2)*(-1) -> n1*(-1) + n2*(-1)
theorem rule10 (x y : Rat) :
    (x+y)*(-1) = x*(-1)+y*(-1) := by
  grind

-- n/n1^n2 -> n*n1^-n2
theorem rule11 (x y : Rat) (n : Nat) (_h : y^n ≠ 0) :
    x/y^n = x*(y^n)⁻¹ := by
  rfl

-- n/n1 -> n*n1^-1
theorem rule12 (x y : Rat) (_h : y ≠ 0) :
    x/y = x*y⁻¹ := by
  rfl

-- (n1*n2)^n3 -> n1^n3 * n2^n3
theorem rule13 (x y : Rat) (n : Nat) :
    (x*y)^n = x^n*y^n := by
  exact productPower x y n

-- (n1*n2)^(-1) -> n2^(-1) * n1^(-1)
theorem rule14 (x y : Rat) (_h : x*y ≠ 0) :
    (x*y)⁻¹ = y⁻¹*x⁻¹ := by
  exact Rat.inv_mul_rev x y

-- (n ^ n1) ^ n2 -> n ^ (n1 * n2)
theorem rule15 (x : Rat) (m n : Nat) :
    (x^m)^n = x^(m*n) := by
  exact nestedPower x m n

-- vd * ( vd * n1 + n2) -> vd^2 * n1 + vd * n2
theorem rule16 (x y z : Rat) :
    x*(x*y+z) = x^2*y+x*z := by
  grind

-- vd * (vd^n4 * n1 + n2) -> vd^(1+n4) * n1 + vd * n2
theorem rule17 (x y z : Rat) (n : Nat) :
    x*(x^n*y+z) = x^(1+n)*y+x*z := by
  rw [sumPower]; grind

-- vd^n3 * ( vd * n1 + n2) -> vd^(n3+1) * n1 + vd^n3 * n2
theorem rule18 (x y z : Rat) (m : Nat) :
    x^m*(x*y+z) = x^(m+1)*y+x^m*z := by
  rw [sumPower]; grind

-- vd^n3 * (vd^n4 * n1 + n2) -> vd^(n3+n4) * n1 + vd^n3 * n2
theorem rule19 (x y z : Rat) (m n : Nat) :
    x^m*(x^n*y+z) = x^(m+n)*y+x^m*z := by
  rw [sumPower]; grind

-- n*n -> n^2
theorem rule20 (x : Rat) :
    x*x = x^2 := by
  grind

-- n * n^n1 -> n^(n1+1)
theorem rule21 (x : Rat) (n : Nat) :
    x*x^n = x^(n+1) := by
  rw [sumPower]; grind

-- n^n1 * n^n2 -> n^(n1+n2)
theorem rule22 (x : Rat) (m n : Nat) :
    x^m*x^n = x^(m+n) := by
  rw [sumPower]

-- n+n -> 2*n
theorem rule24 (x : Rat) :
    x+x = 2*x := by
  grind

-- n+-n -> 0
theorem rule25 (x : Rat) :
    x+ -x = 0 := by
  grind

-- vd*n + vd -> vd*(n+1)
theorem rule26 (x y : Rat) :
    x*y+x = x*(y+1) := by
  grind

-- n3*n1 + n3*n2 -> n3*(n1+n2)
theorem rule27 (x y z : Rat) :
    x*y+x*z = x*(y+z) := by
  grind

-- n3^(-n4)*n1 + n3 * n2 -> n3^(-n4)*(n1 + n3^(n4+1) *n2)
theorem rule28 (x y z : Rat) (m : Nat) (h : x^m ≠ 0) :
    (x^m)⁻¹*y+x*z = (x^m)⁻¹*(y+x^(m+1)*z) := by
  rw [sumPower]; have hc := Rat.inv_mul_cancel _ h; grind

-- n3^(-n4)*n1 + n3^n5 * n2 -> n3^(-n4)*(n1 + n3^(n4+n5)*n2)
theorem rule29 (x y z : Rat) (m n : Nat) (h : x^m ≠ 0) :
    (x^m)⁻¹*y+x^n*z = (x^m)⁻¹*(y+x^(m+n)*z) := by
  rw [sumPower]; have hc := Rat.inv_mul_cancel _ h; grind

-- n*vd + vd -> (n+1)*vd
theorem rule30 (x y : Rat) :
    y*x+x = (y+1)*x := by
  grind

-- vd + n*vd -> (1+n)*vd
theorem rule31 (x y : Rat) :
    x+y*x = (1+y)*x := by
  grind

-- n1*n3 + n2*n3 -> (n1+n2)*n3
theorem rule32 (x y z : Rat) :
    y*x+z*x = (y+z)*x := by
  grind

-- n^n1 * n -> n^(n1+1)
theorem rule33 (x : Rat) (n : Nat) :
    x^n*x = x^(n+1) := by
  rw [sumPower]; grind

-- n1*n3^(-n4) + n2 * n3 -> (n1 + n2*n3^(n4 + 1))*n3^(-n4)
theorem rule34 (x y z : Rat) (m : Nat) (h : x^m ≠ 0) :
    y*(x^m)⁻¹+z*x = (y+z*x^(m+1))*(x^m)⁻¹ := by
  rw [sumPower]; have hc := Rat.inv_mul_cancel _ h; grind

-- n1*n3^(-n4) + n2 * n3^n5 -> (n1 + n2*n3^(n4 + n5))*n3^(-n4)
theorem rule35 (x y z : Rat) (m n : Nat) (h : x^m ≠ 0) :
    y*(x^m)⁻¹+z*x^n = (y+z*x^(m+n))*(x^m)⁻¹ := by
  rw [sumPower]; have hc := Rat.inv_mul_cancel _ h; grind

-- n*cd + cd -> (n+1)*cd
theorem rule36 (x y : Rat) :
    x*y+y = (x+1)*y := by
  grind

-- cd*n + cd -> cd*(n+1)
theorem rule37 (x y : Rat) :
    x*y+x = x*(y+1) := by
  grind

-- cd + cd*n -> cd*(1+n)
theorem rule38 (x y : Rat) :
    x+x*y = x*(1+y) := by
  grind

-- (-n)*n1 -> -(n*n1)
theorem rule40 (x y : Rat) :
    (-x)*y =  -(x*y) := by
  grind

-- n1*(-n) -> -(n1*n)
theorem rule41 (x y : Rat) :
    x*(-y) =  -(x*y) := by
  grind

-- ce+ve -> ve+ce
theorem rule42 (x y : Rat) :
    x+y = y+x := by
  grind

-- vd*cd -> cd*vd
theorem rule43 (x y : Rat) :
    x*y = y*x := by
  grind

-- n+-n1 -> n-n1
theorem rule44 (x y : Rat) :
    x+ -y = x-y := by
  grind

-- n+-(n1) -> n-(n1)
theorem rule45 (x y : Rat) :
    x+ -(y) = x-y := by
  grind

-- n*(n1^-1) -> n/n1
theorem rule46 (x y : Rat) (_h : y ≠ 0) :
    x*y⁻¹ = x/y := by
  rfl

-- n*n1^-n2 -> n/n1^n2
theorem rule47 (x y : Rat) (n : Nat) (_h : y^n ≠ 0) :
    x*(y^n)⁻¹ = x/y^n := by
  rfl

-- n^-1 -> 1/n
theorem rule48 (x : Rat) (_h : x ≠ 0) :
    x⁻¹ = 1/x := by
  simp [Rat.div_def]

-- n^1 -> n
theorem rule49 (x : Rat) :
    x^1 = x := by
  grind

-- n*(n1/n2) -> (n*n1)/n2
theorem rule50 (x y z : Rat) (_h : z ≠ 0) :
    x*(y/z) = (x*y)/z := by
  simp only [Rat.div_def]; grind

-- n-(n1+n2) -> n-n1-n2
theorem rule51 (x y z : Rat) :
    x-(y+z) = x-y-z := by
  grind

-- 1*n -> n
theorem rule52 (x : Rat) :
    1*x = x := by
  grind

-- n1/(n2/n3) -> (n1*n3)/n2
theorem rule53 (x y z : Rat) (_h : z ≠ 0) (_hy : y ≠ 0) :
    x/(y/z) = (x*z)/y := by
  simp only [Rat.div_def, Rat.inv_mul_rev, Rat.inv_inv]; grind

-- n1/(-n2) -> -n1/n2
theorem rule54 (x y : Rat) (_h : y ≠ 0) :
    x/(-y) = (-x)/y := by
  have hc := Rat.mul_inv_cancel y _h
  have hi : (-y)⁻¹ = -(y⁻¹) := Rat.inv_eq_of_mul_eq_one (by grind)
  simp only [Rat.div_def, hi]
  grind

end MathTS.Cert.Simplify
