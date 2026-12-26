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

namespace MathTS.Cert.Prime

/-- Binary powering. The final branch is unreachable for exponents below
    two to the fuel power, and makes the logical specification total. -/
def fastPow (a n : Nat) : Nat → Nat → Nat
  | 0, e => a^e % n
  | k+1, e =>
    if e = 0 then 1 % n
    else
      let v := fastPow a n k (e / 2)
      if e % 2 = 0 then v * v % n else v * v % n * a % n

theorem fastPow_correct (a n k e : Nat) : fastPow a n k e = a^e % n := by
  induction k generalizing e with
  | zero => rfl
  | succ k ih =>
    rw [fastPow]
    split
    · subst e; simp
    · rw [ih]
      split
      · rw [Nat.mod_mul_mod, Nat.mul_mod_mod, ← Nat.pow_add,
            show e/2 + e/2 = e by omega]
      · dsimp only
        rw [← Nat.mul_mod, Nat.mod_mul_mod, ← Nat.pow_add,
            ← Nat.pow_succ, show (e/2 + e/2).succ = e by omega]

theorem prime_in_product (qs : List Nat) (primes : ∀ q ∈ qs, IsPrime q)
    (k : Nat) (hk : 1 < k) (h : k ∣ qs.prod) : ∃ q ∈ qs, q ∣ k := by
  induction qs with
  | nil => simp at h; omega
  | cons q qs ih =>
    have p := primes q (by simp)
    rcases p.2 (k.gcd q) (Nat.gcd_dvd_right _ _) with coprime | eq
    · obtain ⟨r,mem,d⟩ := ih (fun r hr => primes r (by simp [hr]))
        (Nat.Coprime.dvd_of_dvd_mul_left coprime (by simpa using h))
      exact ⟨r, by simp [mem], d⟩
    · exact ⟨q, by simp, eq ▸ Nat.gcd_dvd_left k q⟩

theorem least_period (g n N : Nat) (hN : 0 < N) (h : g^N % n = 1) :
    ∃ r : Nat, 0 < r ∧ g^r % n = 1 ∧ ∀ s, 0 < s → g^s % n = 1 → r ≤ s := by
  induction N using Nat.strongRecOn with
  | ind N ih =>
    by_cases earlier : ∃ s, s < N ∧ 0 < s ∧ g^s % n = 1
    · obtain ⟨s,lt,pos,eq⟩ := earlier
      exact ih s lt pos eq
    · refine ⟨N,hN,h,?_⟩
      intro s hs eq
      exact Nat.le_of_not_lt fun lt => earlier ⟨s,lt,hs,eq⟩

theorem pow_multiple {g n r : Nat} (hn : 1 < n) (h : g^r % n = 1) (k : Nat) :
    g^(r*k) % n = 1 := by
  rw [Nat.pow_mul, Nat.pow_mod, h, Nat.one_pow, Nat.mod_eq_of_lt hn]

theorem order_full (g n : Nat) (hn : 1 < n) (h : g^(n-1) % n = 1)
    (qs : List Nat) (hp : ∀ q ∈ qs, IsPrime q) (prod : qs.prod = n-1)
    (excluded : ∀ q ∈ qs, g^((n-1)/q) % n ≠ 1) :
    ∀ s, 0 < s → g^s % n = 1 → n-1 ≤ s := by
  obtain ⟨r,hr,p,minimal⟩ := least_period g n (n-1) (by omega) h
  have period : r ∣ n-1 := by
    have eq : g^((n-1)%r) % n = 1 := by
      conv at h => lhs; lhs; rhs; rw [← Nat.mod_add_div (n-1) r]
      rw [Nat.pow_add, Nat.mul_mod, pow_multiple hn p, Nat.mul_one, Nat.mod_mod] at h
      exact h
    apply Nat.dvd_of_mod_eq_zero
    have lt := Nat.mod_lt (n-1) hr
    by_cases pos : 0 < (n-1)%r
    · have := minimal _ pos eq; omega
    · omega
  obtain ⟨k,hk⟩ := period
  by_cases big : 1 < k
  · have d : k ∣ qs.prod := ⟨r, by rw [prod,hk,Nat.mul_comm]⟩
    obtain ⟨q,mem,t,eq⟩ := prime_in_product qs hp k big d
    have pos : 0 < q := Nat.lt_trans Nat.zero_lt_one (hp q mem).1
    have red : (n-1) / q = r*t := by
      apply Nat.div_eq_of_eq_mul_left pos
      rw [hk,eq,Nat.mul_assoc,Nat.mul_comm q]
    exact False.elim (excluded q mem (by rw [red,pow_multiple hn p]))
  · have : k = 1 := by
      by_cases z : k = 0
      · rw [z,Nat.mul_zero] at hk; omega
      · omega
    rw [this,Nat.mul_one] at hk
    rw [hk]
    exact minimal

/-- Lucas criterion. The nonzero residues are exhausted by the distinct
    powers of g. Each has an inverse, excluding every proper divisor. -/
theorem lucas (g n : Nat) (hn : 1 < n) (h : g^(n-1) % n = 1)
    (qs : List Nat) (hp : ∀ q ∈ qs, IsPrime q) (prod : qs.prod = n-1)
    (excluded : ∀ q ∈ qs, g^((n-1)/q) % n ≠ 1) : IsPrime n := by
  have full := order_full g n hn h qs hp prod excluded
  have inverse (i : Nat) (hi : i < n-1) :
      (g^i % n * g^(n-1-i)) % n = 1 := by
    rw [Nat.mod_mul_mod, ← Nat.pow_add, Nat.add_sub_of_le (by omega), h]
  let xs := (List.range (n-1)).map fun i => g^i % n
  have distinct : xs.Nodup := by
    apply List.pairwise_map.mpr
    apply List.pairwise_lt_range.imp_of_mem
    intro i j hi hj lt eq
    have ii := List.mem_range.mp hi
    have jj := List.mem_range.mp hj
    have same : g^(j-i) % n = 1 := by
      have t := inverse i ii
      rw [eq, Nat.mod_mul_mod, ← Nat.pow_add,
        show j + (n-1-i) = (n-1) + (j-i) by omega,
        Nat.pow_add, Nat.mul_mod, h, Nat.one_mul, Nat.mod_mod] at t
      exact t
    have := full _ (by omega) same
    omega
  have unit (d : Nat) (hd : d ∈ xs) (dvd : d ∣ n) : d = 1 := by
    obtain ⟨i,hi,rfl⟩ := List.mem_map.mp hd
    apply Nat.dvd_one.mp
    have t := inverse i (List.mem_range.mp hi)
    exact t ▸ (Nat.dvd_mod_iff dvd).mpr (Nat.dvd_mul_right _ (g^(n-1-i)))
  refine ⟨hn,?_⟩
  intro d dvd
  by_cases one : d = 1
  · exact .inl one
  right
  apply Classical.byContradiction
  intro ne
  have dn := Nat.le_of_dvd (by omega) dvd
  have pos : d ≠ 0 := by
    intro z
    rw [z,Nat.zero_dvd] at dvd
    omega
  have nd : (d :: 0 :: xs).Nodup := by
    simp only [List.nodup_cons, List.mem_cons, not_or]
    exact ⟨⟨pos, fun e => one (unit _ e dvd)⟩,
      fun e => by
        obtain ⟨i,hi,eq⟩ := List.mem_map.mp e
        have t := inverse i (List.mem_range.mp hi)
        simp [eq] at t, distinct⟩
  have sub : d :: 0 :: xs ⊆ List.range n := by
    intro x hx
    apply List.mem_range.mpr
    simp only [List.mem_cons] at hx
    rcases hx with rfl | rfl | hx
    · omega
    · omega
    · obtain ⟨i,_,rfl⟩ := List.mem_map.mp hx
      exact Nat.mod_lt _ (by omega)
  have impossible := nd.length_le_of_subset sub
  simp [xs] at impossible
  omega

/-- A step supplies the candidate, a base and the complete prime list for
    candidate minus one, with multiplicities. Repeated factors need one test. -/
structure Step where
  candidate : Nat
  base : Nat
  factors : List Nat

def verifyStep (known : List Nat) (s : Step) : Bool :=
  decide (1 < s.candidate ∧ s.candidate < 2^256) &&
  s.factors.prod == s.candidate - 1 &&
  fastPow s.base s.candidate 256 (s.candidate-1) == 1 &&
  s.factors.eraseDups.all fun q =>
    (known.contains q || (decide (q ≤ 131071) && check q)) &&
    decide (fastPow s.base s.candidate 256 ((s.candidate-1)/q) ≠ 1)

theorem step_sound (known : List Nat) (s : Step) (prev : ∀ q ∈ known, IsPrime q)
    (ok : verifyStep known s) : IsPrime s.candidate := by
  simp only [verifyStep, Bool.and_eq_true, Bool.or_eq_true, decide_eq_true_eq,
    beq_iff_eq, List.all_eq_true, List.mem_eraseDups, List.contains_iff_mem,
    fastPow_correct, check_iff] at ok
  apply lucas s.base _ ok.1.1.1.1 ok.1.2 s.factors _ ok.1.1.2
  · exact fun q h => (ok.2 q h).2
  · intro q h
    rcases (ok.2 q h).1 with mem | ⟨_,p⟩
    · exact prev q mem
    · exact p

def chain (target : Nat) : List Nat → List Step → Bool
  | known, [] => known.contains target
  | known, s::ss => verifyStep known s && chain target (s.candidate::known) ss

theorem chain_sound (target : Nat) (known : List Nat) (steps : List Step)
    (prev : ∀ q ∈ known, IsPrime q) (ok : chain target known steps) : IsPrime target := by
  induction steps generalizing known with
  | nil => exact prev target (List.contains_iff_mem.mp ok)
  | cons s ss ih =>
    rw [chain, Bool.and_eq_true] at ok
    apply ih _ _ ok.2
    intro q h
    rcases List.mem_cons.mp h with eq | mem
    · rw [eq]
      exact step_sound known s prev ok.1
    · exact prev q mem

def pratt (n : Int) (steps : List Step) := chain n.toNat [] steps

theorem pratt_sound (n : Int) (steps : List Step) (ok : pratt n steps) : IsPrime n.toNat :=
  chain_sound n.toNat [] steps (by simp) ok

end MathTS.Cert.Prime
