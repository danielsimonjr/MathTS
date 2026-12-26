/- Model of core/src/types/bigint-gcd.ts. The remainder operation on
   nonnegative integers is the interface to either runtime branch. -/
namespace MathTS.Num.Euclid

def loop (x y : Nat) : Nat :=
  if _h : y = 0 then x else loop y (x % y)
termination_by y
decreasing_by exact Nat.mod_lt x (Nat.pos_of_ne_zero _h)

theorem loop_eq_gcd (x y : Nat) : loop x y = x.gcd y := by
  rw [loop]
  split
  · subst y
    exact (Nat.gcd_zero_right x).symm
  · rw [loop_eq_gcd y (x % y), Nat.gcd_comm y (x % y), ← Nat.gcd_rec,
        Nat.gcd_comm y x]
termination_by y
decreasing_by exact Nat.mod_lt x (by omega)

def gcdBigInt (a b : Int) := loop a.natAbs b.natAbs

theorem gcdBigInt_correct (a b : Int) : gcdBigInt a b = Int.gcd a b :=
  loop_eq_gcd a.natAbs b.natAbs

def limit : Nat := 2 ^ 53

/- The floating branch assumes that conversions preserve [0, 2^53]
   and JS remainder has the exact integer result on this range. The
   proof shows these preconditions are preserved at every iteration. -/
def ExactRemainder (rem : Nat → Nat → Nat) : Prop :=
  ∀ x y, x ≤ limit → y ≤ limit → 0 < y → rem x y = x % y

def boundedLoop (rem : Nat → Nat → Nat) (exactRem : ExactRemainder rem)
    (x y : Nat) (hx : x ≤ limit) (hy : y ≤ limit) : Nat :=
  if h : y = 0 then x
  else
    have decreases : rem x y < y := by
      rw [exactRem x y hx hy (by omega)]
      exact Nat.mod_lt x (by omega)
    boundedLoop rem exactRem y (rem x y) hy (by omega)
termination_by y
decreasing_by assumption

theorem gcdBigInt_safe_branch (rem : Nat → Nat → Nat) (exactRem : ExactRemainder rem)
    (x y : Nat) (hx : x ≤ limit) (hy : y ≤ limit) :
    boundedLoop rem exactRem x y hx hy = loop x y := by
  rw [boundedLoop, loop]
  split
  · simp_all
  · rename_i h
    rw [gcdBigInt_safe_branch rem exactRem y (rem x y) hy _, exactRem x y hx hy (by omega)]
termination_by y
decreasing_by
  rw [exactRem x y hx hy (by omega)]
  exact Nat.mod_lt x (by omega)

end MathTS.Num.Euclid
