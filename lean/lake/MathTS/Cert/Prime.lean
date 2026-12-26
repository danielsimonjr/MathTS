namespace MathTS.Cert.Prime

/-- Natural primality, applied to the nonnegative part of an integer. -/
def IsPrime (n : Nat) : Prop := 2 ≤ n ∧ ∀ d : Nat, d ∣ n → d = 1 ∨ d = n

def check (n : Nat) : Bool :=
  decide (2 ≤ n) && (List.range (n.sqrt+1)).all fun d => decide (d < 2 ∨ ¬ d ∣ n)

theorem check_iff (n : Nat) : check n ↔ IsPrime n := by
  simp only [check, Bool.and_eq_true, decide_eq_true_eq, List.all_eq_true, List.mem_range, IsPrime]
  constructor
  · rintro ⟨hn,h⟩
    refine ⟨hn,?_⟩
    intro d hd
    have lower (a : Nat) (ha : 2 ≤ a) (dvd : a ∣ n) : n.sqrt+1 ≤ a := by
      by_cases hlt : a < n.sqrt+1
      · have := h a hlt
        omega
      · omega
    by_cases d1 : d = 1
    · exact .inl d1
    right
    obtain ⟨k,hk⟩ := hd
    have d2 : 2 ≤ d := by
      by_cases h0 : d = 0
      · simp [h0] at hk; omega
      · omega
    by_cases k1 : k = 1
    · simpa [k1] using hk.symm
    have k2 : 2 ≤ k := by
      by_cases h0 : k = 0
      · simp [h0] at hk; omega
      · omega
    have hd' := lower d d2 ⟨k,hk⟩
    have hk' := lower k k2 ⟨d, by rw [Nat.mul_comm]; exact hk⟩
    have bound := Nat.mul_le_mul hd' hk'
    rw [← hk] at bound
    exact False.elim (Nat.not_le_of_lt (Nat.lt_succ_sqrt n) bound)
  · rintro ⟨hn,h⟩
    refine ⟨hn,?_⟩
    intro d hd
    by_cases small : d < 2
    · exact .inl small
    right
    intro dvd
    have eq : d = n := (h d dvd).resolve_left (by omega)
    have bound := Nat.mul_le_mul (show 2 ≤ n.sqrt by omega) (show n ≤ n.sqrt by omega)
    have := Nat.sqrt_le n
    omega

/-- A negative result above one requires a concrete proper divisor. -/
def answer (n : Int) (result : Bool) (d : Nat) : Bool :=
  if result then check n.toNat
  else decide (n < 2 ∨ (1 < d ∧ d < n.toNat ∧ d ∣ n.toNat))

theorem answer_sound (n : Int) (result : Bool) (d : Nat) (ok : answer n result d) :
    (result = true ↔ IsPrime n.toNat) := by
  cases result with
  | true =>
    have hp := (check_iff n.toNat).mp ok
    simp [hp]
  | false =>
    simp only [answer, Bool.false_eq_true, ↓reduceIte, decide_eq_true_eq] at ok
    simp only [Bool.false_eq_true, false_iff]
    rintro ⟨hn,h⟩
    rcases ok with lt | ⟨_,_,dvd⟩
    · omega
    · have := h d dvd
      omega

abbrev Factors := List (Int × Nat)

def product (xs : Factors) : Int := (xs.map fun (p,e) => p^e).prod

def ordered : Int → Factors → Bool
  | _, [] => true
  | prev, (p,e)::rest => decide (prev < p ∧ 0 < e) && check p.toNat && ordered p rest

theorem ordered_sound (prev : Int) (xs : Factors) (h : ordered prev xs) :
    ∀ p e, (p,e) ∈ xs → prev < p ∧ 0 < e ∧ IsPrime p.toNat := by
  induction xs generalizing prev with
  | nil => simp
  | cons pair tail ih =>
    obtain ⟨p,e⟩ := pair
    simp only [ordered, Bool.and_eq_true, decide_eq_true_eq, check_iff] at h
    intro q k m
    cases List.mem_cons.mp m with
    | inl eq =>
      cases eq
      exact ⟨h.1.1.1,h.1.1.2,h.1.2⟩
    | inr mem =>
      have t := ih p h.2 q k mem
      exact ⟨Int.lt_trans h.1.1.1 t.1,t.2⟩

def factorization (n : Int) (xs : Factors) : Bool :=
  product xs == n &&
    if n.natAbs ≤ 1 then xs == [(n,1)]
    else if n < 0 then xs.head? == some (-1,1) && ordered 1 xs.tail
    else ordered 1 xs

theorem factorization_sound (n : Int) (xs : Factors) (ok : factorization n xs) :
    product xs = n ∧
    (if n.natAbs ≤ 1 then xs = [(n,1)]
     else if n < 0 then xs.head? = some (-1,1) ∧ ordered 1 xs.tail
     else ordered 1 xs) := by
  unfold factorization at ok
  by_cases h : n.natAbs ≤ 1
  · simpa only [h, ite_true, Bool.and_eq_true, beq_iff_eq] using ok
  · by_cases hn : n < 0 <;> simpa only [h, hn, ite_true, ite_false, Bool.and_eq_true, beq_iff_eq] using ok

end MathTS.Cert.Prime
