namespace LeanFixture

/-- Truncated subtraction on natural numbers. -/
def natSub (x y : Nat) : Nat := x - y
/-- Exact subtraction on rational numbers. -/
def ratSub (x y : Rat) : Rat := x - y

theorem shadow (x : Nat) (_h : x = 2) (x : Nat) (_h : x = 3) : x = 3 := _h

theorem natDiv : (1 : Nat) / 2 = 0 := by decide
theorem ratDiv : (1 : Rat) / 2 ≠ 0 := by decide +kernel

theorem guarded (x : Rat) (h : x ≠ 0) : x ≠ 0 := h

opaque opaqueValue : Nat := 3

structure Pair where
  left : Nat
  right : Rat

inductive Direction where
  | north
  | south

end LeanFixture
