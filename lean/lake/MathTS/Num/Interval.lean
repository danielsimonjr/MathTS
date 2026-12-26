import Init.Data.Float.Model
import Init.Data.Rat.Lemmas
import Init.Grind

namespace MathTS.Num.Interval

abbrev F := Float.Model

/-- Decode finite binary64 values exactly, including both zeros and subnormals. -/
def toRat (x : F) : Option Rat := do
  guard x.isFinite
  let bits := x.abs.toBits.toNat
  let fraction := bits % 2^52
  let exponent := bits / 2^52
  let m := if exponent == 0 then fraction else fraction + 2^52
  let e := if exponent == 0 then -1074 else Int.ofNat exponent - 1075
  let n := Int.ofNat (m <<< e.toNat)
  return Rat.divInt (if x.toBits >>> 63 == 0 then n else -n) (Int.ofNat (1 <<< (-e).toNat))

def eps := Float.Model.ofBits 0x3cb0000000000000
def tiny := Float.Model.ofBits 1
def largest := Float.Model.ofBits 0x7fefffffffffffff
def inf := Float.Model.ofBits 0x7ff0000000000000
def zero := Float.Model.ofBits 0

def stepDown (x : F) := x - x.abs * eps - tiny
def stepUp (x : F) := x + x.abs * eps + tiny

def lower (x : F) := if x.isNaN then -inf else stepDown (min x largest)
def upper (x : F) := if x.isNaN then inf else stepUp (max x (-largest))

theorem lowerOverflow : (lower inf).toBits = (stepDown largest).toBits := by decide +kernel
theorem upperOverflow : (upper (-inf)).toBits = (stepUp (-largest)).toBits := by decide +kernel
theorem lowerNaN (x : F) (h : x.isNaN) : lower x = -inf := by simp [lower, h]
theorem upperNaN (x : F) (h : x.isNaN) : upper x = inf := by simp [upper, h]

/-- Each missing rational endpoint denotes an unbounded side. -/
structure Bounds where
  lo : Option Rat
  hi : Option Rat

def Bounds.contains (b : Bounds) (x : Rat) : Prop :=
  (∀ l ∈ b.lo, l ≤ x) ∧ (∀ u ∈ b.hi, x ≤ u)

theorem between {b : Bounds} {l x u : Rat}
    (hl : b.contains l) (hu : b.contains u) (hx : l ≤ x ∧ x ≤ u) : b.contains x :=
  ⟨fun a ha => Rat.le_trans (hl.1 a ha) hx.1, fun a ha => Rat.le_trans hx.2 (hu.2 a ha)⟩

variable {b : Bounds} {l r s t x y : Rat}

/-- Endpoint enclosure suffices for every rational input pair in the box. -/
theorem add (hx : l ≤ x ∧ x ≤ r) (hy : s ≤ y ∧ y ≤ t)
    (h : b.contains (l+s) ∧ b.contains (r+t)) : b.contains (x+y) :=
  between h.1 h.2 (by grind)

theorem sub (hx : l ≤ x ∧ x ≤ r) (hy : s ≤ y ∧ y ≤ t)
    (h : b.contains (l-t) ∧ b.contains (r-s)) : b.contains (x-y) :=
  between h.1 h.2 (by grind)

private theorem scale (hx : l ≤ x ∧ x ≤ r)
    (hl : b.contains (l*y)) (hr : b.contains (r*y)) : b.contains (x*y) := by
  cases Rat.le_total (a := 0) (b := y) with
  | inl pos => exact between hl hr ⟨Rat.mul_le_mul_of_nonneg_right hx.1 pos,
      Rat.mul_le_mul_of_nonneg_right hx.2 pos⟩
  | inr neg =>
    have h : 0 ≤ -y := by grind
    have h₁ := Rat.mul_le_mul_of_nonneg_right hx.1 h
    have h₂ := Rat.mul_le_mul_of_nonneg_right hx.2 h
    rw [Rat.mul_neg, Rat.mul_neg] at h₁ h₂
    exact between hr hl ⟨Rat.neg_le_neg_iff.mp h₂, Rat.neg_le_neg_iff.mp h₁⟩

theorem mul (hx : l ≤ x ∧ x ≤ r) (hy : s ≤ y ∧ y ≤ t)
    (ls : b.contains (l*s)) (lt : b.contains (l*t))
    (rs : b.contains (r*s)) (rt : b.contains (r*t)) : b.contains (x*y) := by
  rw [Rat.mul_comm]
  exact scale hy (by rw [Rat.mul_comm]; exact scale hx ls rs)
    (by rw [Rat.mul_comm]; exact scale hx lt rt)

private theorem reciprocal (h : s ≤ t) (hz : t < 0 ∨ 0 < s) : t⁻¹ ≤ s⁻¹ := by
  have hs : s ≠ 0 := by grind
  have ht : t ≠ 0 := by grind
  have hp : 0 < s*t := by
    cases hz with
    | inl hn =>
      have hn' := Rat.mul_pos (a := -s) (b := -t) (by grind) (by grind)
      simpa [Rat.neg_mul, Rat.mul_neg] using hn'
    | inr hp => exact Rat.mul_pos hp (by grind)
  apply Rat.le_of_mul_le_mul_left _ hp
  rw [Rat.mul_assoc, Rat.mul_inv_cancel _ ht, Rat.mul_comm s t,
    Rat.mul_assoc, Rat.mul_inv_cancel _ hs, Rat.mul_one, Rat.mul_one]
  exact h

theorem div (hx : l ≤ x ∧ x ≤ r) (hy : s ≤ y ∧ y ≤ t) (hz : t < 0 ∨ 0 < s)
    (ls : b.contains (l/s)) (lt : b.contains (l/t))
    (rs : b.contains (r/s)) (rt : b.contains (r/t)) : b.contains (x/y) :=
  mul hx ⟨reciprocal hy.2 (by grind), reciprocal hy.1 (by grind)⟩ lt ls rt rs

def Bounds.enclosesSqrt (out : Bounds) (x : Rat) : Prop :=
  (∀ a ∈ out.lo, a ≤ 0 ∨ a*a ≤ x) ∧ (∀ a ∈ out.hi, 0 ≤ a ∧ x ≤ a*a)

theorem sqrt (hx : l ≤ x ∧ x ≤ r) (hl : b.enclosesSqrt l)
    (hr : b.enclosesSqrt r) : b.enclosesSqrt x :=
  ⟨fun a ha => (hl.1 a ha).imp_right (fun h => Rat.le_trans h hx.1),
   fun a ha => ⟨(hr.2 a ha).1, Rat.le_trans hx.2 (hr.2 a ha).2⟩⟩

instance (out : Bounds) (v : Rat) : Decidable (out.contains v) := by
  unfold Bounds.contains
  infer_instance

instance (out : Bounds) (v : Rat) : Decidable (out.enclosesSqrt v) := by
  unfold Bounds.enclosesSqrt
  infer_instance

structure Box where
  lo : F
  hi : F

def Box.bounds (a : Box) : Bounds := ⟨toRat a.lo, toRat a.hi⟩
def outward (a b : F) : Box := ⟨lower a, upper b⟩
def Box.add (a d : Box) := outward (a.lo + d.lo) (a.hi + d.hi)
def Box.sub (a d : Box) := outward (a.lo - d.hi) (a.hi - d.lo)
def Box.sqrt (a : Box) := outward a.lo.sqrt a.hi.sqrt

def corners (op : F → F → F) (a d : Box) :=
  let p := op a.lo d.lo
  let q := op a.lo d.hi
  let u := op a.hi d.lo
  let v := op a.hi d.hi
  outward (min (min p q) (min u v)) (max (max p q) (max u v))

def Box.mul := corners fun a d => if a == zero || d == zero then zero else a*d
def Box.div := corners fun a d => if d.isFinite then a/d else zero

def radiusTo (c e : F) :=
  let d := c - e
  let w := d - c
  let err := c - (d - w) - (e + w)
  let short := if d ≥ zero then err > zero else err < zero
  if short then stepUp d.abs else d.abs

def Box.centered (a : Box) : F × F :=
  let two := Float.Model.ofNat 2
  let c := a.lo / two + a.hi / two
  (c, max (radiusTo c a.lo) (radiusTo c a.hi))

def fromCenter (c radius : F) : Box :=
  if radius == zero then ⟨c,c⟩ else if radius.isInf then ⟨-inf,inf⟩
  else outward (c - radius) (c + radius)

theorem centered (hx : l ≤ x ∧ x ≤ r) (c radius : Rat)
    (hl : c-l ≤ radius) (hr : r-c ≤ radius) : c-radius ≤ x ∧ x ≤ c+radius := by grind

theorem overflowEnclosed :
    (outward (largest + largest) (largest + largest)).bounds.contains
      (2 * ((2:Rat)^53 - 1) * 2^971) := by decide +kernel

theorem tinyEnclosed :
    (outward (tiny / Float.Model.ofNat 2) (tiny / Float.Model.ofNat 2)).bounds.contains
      ((1:Rat) / 2^1075) := by decide +kernel

theorem sqrtEnclosed :
    (Box.sqrt ⟨Float.Model.ofNat 2, Float.Model.ofNat 2⟩).bounds.enclosesSqrt 2 := by
  decide +kernel

end MathTS.Num.Interval
