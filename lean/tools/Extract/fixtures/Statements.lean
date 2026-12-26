namespace Statements

theorem natHalf : (1 : Nat) / 2 = 0 := by decide
theorem rationalHalf : (1 : Rat) / 2 ≠ 0 := by decide +kernel
theorem naturalTruncate : (2 : Nat) - 5 = 0 := by decide
theorem integerNegative : (2 : Int) - 5 = -3 := by decide
theorem positiveDivisor : (-7 : Int) / 3 = -3 := by decide
theorem negativeDivisor : (7 : Int) / -3 = -2 := by decide
theorem negativeRemainder : (-7 : Int) % -3 = 2 := by decide
theorem zeroDivisor : (4 : Int) / 0 = 0 := by decide
theorem zeroModulus : (4 : Int) % 0 = 4 := by decide
theorem zeroRational : (3 : Rat) / 0 = 0 := by decide +kernel
theorem castNat (x : Nat) : (x : Int) = Int.ofNat x := rfl
theorem castInt (x : Int) : (x : Rat) = (x : Rat) := rfl
theorem reflNat (x : Nat) : x = x := rfl
theorem addRight (x : Nat) : x + 0 = x := Nat.add_zero x
theorem multiplyLeft (x : Nat) : 1 * x = x := Nat.one_mul x
theorem transpose (x y : Nat) : x + y = y + x := Nat.add_comm x y
theorem square (x : Nat) : x ^ 2 = x * x := by simp [Nat.pow_succ]
theorem trans (x y z : Nat) (h : x ≤ y) (k : y < z) : x < z := Nat.lt_of_le_of_lt h k
theorem exchange (x y : Int) (h : x = y) : y = x := h.symm
theorem twoHypotheses (x : Nat) (h : x = 3) (y : Nat) (k : y = 3) : x = y := h.trans k.symm
theorem shadow (n : Nat) (_h : n = 0) (n : Nat) (h : n = 1) : n = 1 := h
theorem depends (x : Nat) (h : x = 0) (k : h = h) : h = h := k
theorem guarded (x : Rat) (h : x ≠ 0) : x ≠ 0 := h
theorem either (p q : Prop) (h : p) : p ∨ q := Or.inl h
theorem both (p q : Prop) (h : p) (k : q) : p ∧ q := ⟨h,k⟩
theorem implies (p : Prop) : p → p := id
theorem equivalent (p : Prop) : p ↔ p := Iff.rfl
theorem negated (p : Prop) (h : ¬p) : ¬p := h
theorem witness (x : Nat) : ∃ y, y = x := ⟨x,rfl⟩
theorem universal : ∀ x : Nat, x = x := fun _ => rfl

end Statements
