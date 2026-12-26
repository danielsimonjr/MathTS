/- Value-level model of the exact fraction overloads in core/src/types/fraction.
   Rat.divInt normalizes each output. The models describe the integer formulas
   before cross-cancellation; the optimized intermediate representation is
   outside these claims. -/
namespace MathTS.Num.Fraction

def make (n d : Int) : Option Rat := if d = 0 then none else some (Rat.divInt n d)

theorem make_defined_iff (n d : Int) : (make n d).isSome ↔ d ≠ 0 := by
  simp [make]

theorem normalized (x : Rat) : 0 < x.den ∧ x.num.natAbs.Coprime x.den :=
  ⟨x.den_pos, x.reduced⟩

def add (x y : Rat) :=
  Rat.divInt (x.num * y.den + y.num * x.den) (x.den * (y.den : Int))

def subtract (x y : Rat) :=
  Rat.divInt (x.num * y.den - y.num * x.den) (x.den * (y.den : Int))

def multiply (x y : Rat) := Rat.divInt (x.num * y.num) (x.den * (y.den : Int))

def negate (x : Rat) := Rat.divInt (-x.num) x.den

def inverse (x : Rat) := make x.den x.num

def divide (x y : Rat) := (inverse y).map (multiply x)

def powNat (x : Rat) (n : Nat) := Rat.divInt (x.num ^ n) ((x.den : Int) ^ n)

def pow (x : Rat) : Int → Option Rat
  | .ofNat n => some (powNat x n)
  | .negSucc n => (inverse x).map (fun y => powNat y (n + 1))

theorem add_correct (x y : Rat) : add x y = x + y := by
  unfold add
  rw [← Rat.divInt_add_divInt _ _ (by exact_mod_cast x.den_nz) (by exact_mod_cast y.den_nz),
      Rat.num_divInt_den, Rat.num_divInt_den]

theorem subtract_correct (x y : Rat) : subtract x y = x - y := by
  unfold subtract
  rw [← Rat.divInt_sub_divInt _ _ (by exact_mod_cast x.den_nz) (by exact_mod_cast y.den_nz),
      Rat.num_divInt_den, Rat.num_divInt_den]

theorem multiply_correct (x y : Rat) : multiply x y = x * y := by
  unfold multiply
  rw [← Rat.divInt_mul_divInt, Rat.num_divInt_den, Rat.num_divInt_den]

theorem negate_correct (x : Rat) : negate x = -x := by
  rw [negate, ← Rat.neg_divInt, Rat.num_divInt_den]

theorem inverse_correct (x : Rat) : inverse x = if x = 0 then none else some x⁻¹ := by
  rw [inverse, make, ← Rat.inv_divInt, Rat.num_divInt_den]
  simp only [Rat.num_eq_zero]

theorem divide_correct (x y : Rat) : divide x y = if y = 0 then none else some (x / y) := by
  rw [divide, inverse_correct]
  split <;> simp [multiply_correct, Rat.div_def]

theorem powNat_correct (x : Rat) (n : Nat) : powNat x n = x ^ n := by
  induction n with
  | zero => simp [powNat]; rfl
  | succ n ih =>
    unfold powNat at *
    rw [Int.pow_succ, Int.pow_succ, ← Rat.divInt_mul_divInt, ih, Rat.num_divInt_den, Rat.pow_succ]

theorem pow_nonnegative (x : Rat) (n : Nat) : pow x (.ofNat n) = some (x ^ n) := by
  simp [pow, powNat_correct]

theorem pow_negative (x : Rat) (n : Nat) :
    pow x (.negSucc n) = if x = 0 then none else some (x⁻¹ ^ (n+1)) := by
  rw [pow, inverse_correct]
  split <;> simp [powNat_correct]

theorem zero_pow_zero : pow 0 0 = some 1 := by decide

def compare (x y : Rat) : Int :=
  let diff := x.num * y.den - y.num * x.den
  if diff < 0 then -1 else if diff > 0 then 1 else 0

theorem compare_correct (x y : Rat) :
    compare x y = if x < y then -1 else if y < x then 1 else 0 := by
  simp only [compare, Rat.lt_iff x y, Rat.lt_iff y x]
  repeat' split
  all_goals omega

def floor (x : Rat) : Int := x.num / x.den
def ceil (x : Rat) : Int := -floor (-x)
def trunc (x : Rat) : Int := if x < 0 then ceil x else floor x
def round (x : Rat) : Int := if 1/2 ≤ x - (floor x : Rat) then floor x + 1 else floor x

theorem floor_correct (x : Rat) : floor x = x.floor := (Rat.floor_def x).symm
theorem ceil_correct (x : Rat) : ceil x = x.ceil := by
  rw [ceil, floor_correct, Rat.ceil_eq_neg_floor_neg]

theorem trunc_correct (x : Rat) :
    trunc x = if x < 0 then x.ceil else x.floor := by
  simp only [trunc, floor_correct, ceil_correct]

theorem round_tie (x : Rat) (h : x - (x.floor : Rat) = 1/2) :
    round x = x.floor + 1 := by
  simp [round, floor_correct, h]

def mod (x y : Rat) := (divide x y).map fun q => subtract x (multiply y (floor q))

theorem mod_correct (x y : Rat) :
    mod x y = if y = 0 then none else some (x - y * ((x/y).floor : Rat)) := by
  rw [mod, divide_correct]
  split <;> simp [subtract_correct, multiply_correct, floor_correct]

end MathTS.Num.Fraction
