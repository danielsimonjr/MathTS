import Init
namespace OutlineFixture

theorem byCases (p : Prop) (h : p ∨ p) : p := by
  cases h with
  | inl hp => exact hp
  | inr hp => exact hp

theorem arithmetic (x y : Nat) (h : x = y) : x + 1 = y + 1 := by
  grind

theorem inductionStep (n : Nat) : 0 + n = n := by
  induction n with
  | zero => rfl
  | succ n ih => exact congrArg Nat.succ ih

theorem termOnly : (1 : Nat) = 1 := rfl

end OutlineFixture

theorem OutlineFixture.named (x y : Nat) (h : x = y) : x = y := by
  have step : x = y := by exact h
  exact step

theorem OutlineFixture.chain (x y z : Nat) (h : x = y) (k : y = z) : x = z := by
  calc
    x = y := by exact h
    _ = z := by exact k

theorem OutlineFixture.mixed (x y z : Nat) (h : x = y) (k : y = z) : x = z := by
  calc
    x = y := h
    _ = z := by exact k

theorem OutlineFixture.swap (p q : Prop) : p ∧ q → q ∧ p := fun h => ⟨h.2, h.1⟩
