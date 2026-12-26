namespace LeanFixture

partial def partialValue (n : Nat) : Nat := partialValue (n + 1)

noncomputable def chosen : Nat := Classical.choice (inferInstance : Nonempty Nat)

def select : Nat → Nat
  | 0 => 7
  | n => n

theorem dependent (x : Nat) (h : x = 0) (h₂ : h = h) : h = h := h₂

def useSelect (x : Nat) : Nat := select x

end LeanFixture
