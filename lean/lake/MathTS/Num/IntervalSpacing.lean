import MathTS.Num.IntervalRounding

namespace MathTS.Num.Interval.Rounding

set_option exponentiation.threshold 1100

def lattice (k : Nat) := Rat.divInt (Int.ofNat (1 <<< k)) (Int.ofNat (1 <<< 1074))

theorem lattice_pos (k : Nat) : 0 < lattice k := by
  rw [lattice, Nat.one_shiftLeft, Nat.one_shiftLeft, Rat.divInt_eq_div, Rat.div_def]
  exact Rat.mul_pos (Rat.natCast_pos.mpr (Nat.pow_pos (by decide)))
    (Rat.inv_pos.mpr (Rat.natCast_pos.mpr (Nat.pow_pos (by decide))))

theorem decode_scaled (m k : Nat) (e : Int)
    (h : e.toNat + 1074 = k + (-e).toNat) :
    Rat.divInt (Int.ofNat (m <<< e.toNat)) (Int.ofNat (1 <<< (-e).toNat)) =
      lattice k * (m : Rat) := by
  have integer : (m : Rat) = Rat.divInt (Int.ofNat m) 1 := by
    exact (Rat.divInt_ofNat (Int.ofNat m) 1 |>.trans (Rat.mkRat_one _)).symm
  rw [integer, lattice, Rat.divInt_mul_divInt, Int.mul_one, Nat.shiftLeft_eq,
    Nat.one_shiftLeft, Nat.one_shiftLeft, Nat.one_shiftLeft]
  apply (Rat.divInt_eq_divInt_iff _ _).mpr
  · simp only [Int.ofNat_eq_natCast, ← Int.natCast_mul, Int.ofNat_inj]
    rw [Nat.mul_assoc, ← Nat.pow_add, h, Nat.pow_add, Nat.mul_comm (2^k) m, Nat.mul_assoc]
  · exact Int.ne_of_gt (Int.natCast_pos.mpr (Nat.pow_pos (by decide)))
  · exact Int.ne_of_gt (Int.natCast_pos.mpr (Nat.pow_pos (by decide)))

theorem decode_magnitude (m k : Nat) (e : Int) (positive : Bool)
    (h : e.toNat + 1074 = k + (-e).toNat) :
    let n := Int.ofNat (m <<< e.toNat)
    magnitude (Rat.divInt (if positive then n else -n) (Int.ofNat (1 <<< (-e).toNat))) =
      lattice k * (m : Rat) := by
  have pos := Rat.mul_nonneg (Rat.le_of_lt (lattice_pos k)) (Rat.natCast_nonneg (a := m))
  dsimp only
  split
  · rw [decode_scaled m k e h]; unfold magnitude; grind
  · rw [← Rat.neg_divInt, decode_scaled m k e h]; unfold magnitude; grind

theorem raw_spacing (p f : Nat) (positive : Bool) :
    let m := if p == 0 then f else f + 2^52
    let e := if p == 0 then -1074 else Int.ofNat p - 1075
    let n := Int.ofNat (m <<< e.toNat)
    Spacing (magnitude (Rat.divInt (if positive then n else -n) (Int.ofNat (1 <<< (-e).toNat))))
      (lattice (Int.ofNat p - 1).toNat) := by
  dsimp only
  rw [decode_magnitude _ (Int.ofNat p - 1).toNat _ _ (by simp only [beq_iff_eq,Int.ofNat_eq_natCast]; split <;> omega)]
  have pos := lattice_pos (Int.ofNat p - 1).toNat
  refine ⟨pos, Rat.mul_nonneg (Rat.le_of_lt pos) Rat.natCast_nonneg, ?_⟩
  by_cases zero : p = 0
  · left; subst p; decide +kernel
  · right
    apply Rat.mul_le_mul_of_nonneg_left _ (Rat.le_of_lt pos)
    have h := Rat.natCast_le_natCast.mpr (show 2^52 ≤ (if p == 0 then f else f + 2^52) by
      simp [zero])
    exact h

/-- The spacing condition follows from the exact bit decoder at every
    finite value, including subnormals and signed zeros. -/
theorem decoded_spacing (z : F) (r : Rat) (hz : toRat z = some r) :
    Spacing (magnitude r) (gap z) := by
  unfold toRat guard at hz
  split at hz
  · have eq := Option.some.inj hz
    rw [← eq]
    exact raw_spacing (z.abs.toBits.toNat / 2^52) (z.abs.toBits.toNat % 2^52) (z.toBits >>> 63 == 0)
  · contradiction

namespace Mantissa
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

theorem residualBits (m : Nat) (a : Accuracy) :
    (ExtendedMantissa.ofMantissaAndAccuracy m a).roundedMantissa =
      Accuracy.roundToNearestEven m a := by
  cases a with
  | exact => rfl
  | inexact o => cases o <;> rfl

theorem shiftOne (m r q : Nat) (h : r < q) :
    (ExtendedMantissa.ofMantissaAndAccuracy m (classify r q)).shiftRightOne.accuracy =
      classify ((m % 2) * q + r) (2 * q) := by
  have hp : m % 2 = 0 ∨ m % 2 = 1 := by omega
  rcases hp with hp | hp <;>
    simp only [hp, Nat.one_mul, Nat.zero_mul, Nat.zero_add, classify]
  all_goals repeat' split
  all_goals first | omega | simp [ExtendedMantissa.shiftRightOne, ExtendedMantissa.accuracy,
    ExtendedMantissa.ofMantissaAndAccuracy, hp]

theorem recover (em : ExtendedMantissa) :
    ExtendedMantissa.ofMantissaAndAccuracy em.mantissa em.accuracy = em := by
  obtain ⟨m,b,c⟩ := em
  cases b <;> cases c <;> rfl

theorem recover_base (m : Nat) (a : Accuracy) :
    (ExtendedMantissa.ofMantissaAndAccuracy m a).mantissa = m := by
  cases a with
  | exact => rfl
  | inexact o => cases o <;> rfl

def shifted (m k : Nat) :=
  ExtendedMantissa.ofMantissaAndAccuracy m .exact >>> k

theorem shift_spec (m k : Nat) :
    ∃ t r : Nat, r < 2^k ∧ m = t * 2^k + r ∧
      shifted m k = ExtendedMantissa.ofMantissaAndAccuracy t (classify r (2^k)) := by
  induction k with
  | zero => exact ⟨m,0,by decide,by simp,rfl⟩
  | succ k ih =>
    obtain ⟨t,r,hr,eq,em⟩ := ih
    refine ⟨t/2,t%2*2^k+r,?_,?_,?_⟩
    · rw [Nat.pow_succ]
      have h : t%2 = 0 ∨ t%2 = 1 := by omega
      rcases h with h|h <;> rw [h] <;> simp <;> omega
    · rw [eq, Nat.pow_succ, Nat.mul_comm (2^k), ← Nat.mul_assoc, ← Nat.add_assoc,
          ← Nat.add_mul, show t/2*2 + t%2 = t by omega]
    · have step : shifted m (k+1) = (shifted m k).shiftRightOne := by rfl
      rw [step, em, ← recover (ExtendedMantissa.ofMantissaAndAccuracy t (classify r (2^k))).shiftRightOne,
          shiftOne t r _ hr, Nat.pow_succ, Nat.mul_comm (2^k)]
      simp only [ExtendedMantissa.shiftRightOne, recover_base]

theorem shift_bound (m k : Nat) :
    2 * dist ((shifted m k).roundedMantissa * 2^k) m ≤ 2^k := by
  obtain ⟨t,r,hr,eq,em⟩ := shift_spec m k
  rw [em, residualBits, eq]
  exact halfUnit t r _ hr

/-- Error in the actual first rounding step of roundWithAccuracy when the
    aligned input significand is exact. This includes shifts into subnormals. -/
theorem shiftToExponent_bound (m : Nat) (e target : Int) :
    let q := 2 ^ (target-e).toNat
    let em := (shiftToExponent m e .exact target).1
    2 * dist (em.roundedMantissa * q) m ≤ q :=
  shift_bound _ _

theorem transfer (a m q s x r : Rat) (pos : 0 < q)
    (hx : x*q = m*s) (hr : r = a*s)
    (lo : 2*(a*q) ≤ 2*m + q) (hi : 2*m ≤ 2*(a*q) + q) :
    2 * (x-r) ≤ magnitude s ∧ 2 * (r-x) ≤ magnitude s := by
  have ms : 0 ≤ magnitude s := by unfold magnitude; grind
  have l := Rat.mul_le_mul_of_nonneg_right lo ms
  have u := Rat.mul_le_mul_of_nonneg_right hi ms
  have hrq := congrArg (· * q) hr
  constructor <;> apply Rat.le_of_mul_le_mul_right _ pos <;>
    by_cases hs : s < 0 <;> simp only [magnitude, hs, ite_true, ite_false] at l u ⊢ <;> grind

theorem scaled (m k : Nat) (s x r : Rat)
    (hx : x * ((2^k : Nat) : Rat) = (m : Rat) * s)
    (hr : r = ((shifted m k).roundedMantissa : Rat) * s) :
    2 * (x-r) ≤ magnitude s ∧ 2 * (r-x) ≤ magnitude s := by
  let a := (shifted m k).roundedMantissa
  let q := 2^k
  have h : 2 * dist (a*q) m ≤ q := shift_bound m k
  unfold dist at h
  have lo := Rat.natCast_le_natCast.mpr (show 2*(a*q) ≤ 2*m + q by omega)
  have hi := Rat.natCast_le_natCast.mpr (show 2*m ≤ 2*(a*q) + q by omega)
  simp only [Rat.natCast_mul, Rat.natCast_add] at lo hi
  have pos : 0 < (q : Rat) := Rat.natCast_pos.mpr (Nat.pow_pos (by decide))
  change x * (q : Rat) = _ at hx
  change r = (a : Rat)*s at hr
  exact transfer _ _ _ _ _ _ pos hx hr lo hi

end Mantissa

/-- A signed grid for a dyadic operation. The exact input to rounding is
    m units divided by 2^k, and s is the signed size of one output unit.
    The candidate can equal the result or be at least one unit away. -/
def OnGrid (x r c : Rat) : Prop :=
  ∃ (m k : Nat) (s : Rat), x * ((2^k : Nat) : Rat) = (m : Rat) * s ∧
    r = ((Mantissa.shifted m k).roundedMantissa : Rat) * s ∧
    (c = r ∨ r + magnitude s ≤ c ∨ c ≤ r - magnitude s)

theorem grid_near {x r c : Rat} (h : OnGrid x r c) : Near x r c := by
  obtain ⟨m,k,s,hx,hr,hc⟩ := h
  have he := Mantissa.scaled m k s x r hx hr
  unfold Near distance
  grind

/-- Evidence on the three intermediate dyadic operations in one orientation.
    Missing results correspond to overflow. -/
def GridTrace (r m q d : Rat) (shift result : Option Rat) :=
  OnGrid (m * unit) d 0 ∧ OnGrid (m * unit) d q ∧
    ∀ u ∈ result, ∃ v ∈ shift, OnGrid (r+d) v r ∧ OnGrid (r+d) v (r+q) ∧
      OnGrid (v+least) u (r+q)

theorem grid_trace {r m q d : Rat} {s e : Option Rat} (h : GridTrace r m q d s e) :
    Trace r m q d s e := by
  refine ⟨grid_near h.1,grid_near h.2.1,?_⟩
  intro u hu
  obtain ⟨v,hv,a,b,c⟩ := h.2.2 u hu
  exact ⟨v,hv,grid_near a,grid_near b,grid_near c⟩

/-- Local shift witnesses and decoded intermediates suffice for the same
    enclosure theorem used by the rational interval operations. -/
theorem grid_steps (z : F) (r d : Rat) (hz : toRat z = some r)
    (hs : lower z < inf ∧ -inf < upper z)
    (hd : toRat (z.abs * eps) = some d)
    (hu : GridTrace r (magnitude r) (gap z) d (toRat (z + z.abs * eps)) (toRat (upper z)))
    (hl : GridTrace (-r) (magnitude r) (gap z) d
      ((toRat (z - z.abs * eps)).map Neg.neg) ((toRat (lower z)).map Neg.neg)) :
    Steps z r :=
  ⟨decoded_spacing z r hz,hs,d,hd,grid_trace hu,grid_trace hl⟩

/-- Initial dyadic rounding may carry to a new binade, with a larger gap.
    For non-dyadic quotients the original local comparisons still apply. -/
theorem rounds_dyadic {z : F} {x r s : Rat} (m k : Nat) (hz : toRat z = some r)
    (hx : x * ((2^k : Nat) : Rat) = (m : Rat) * s)
    (hr : r = ((Mantissa.shifted m k).roundedMantissa : Rat) * s)
    (hg : magnitude s ≤ gap z) (hs : Steps z r) :
    Rounds z x := by
  unfold Rounds
  split
  · subst z
    rw [show toRat inf = none by decide +kernel] at hz
    contradiction
  split
  · subst z
    rw [show toRat (-inf) = none by decide +kernel] at hz
    contradiction
  refine ⟨r,hz,?_,?_,hs⟩
  · exact grid_near ⟨m,k,s,hx,hr,.inr (.inr (by grind))⟩
  · exact grid_near ⟨m,k,s,hx,hr,.inr (.inl (by grind))⟩

end MathTS.Num.Interval.Rounding
