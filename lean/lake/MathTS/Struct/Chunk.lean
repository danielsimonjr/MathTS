/- Model of parallel/src/strategies/chunk.ts after option normalization.
   wanted is the requested count capped at n (including overflow to Infinity).
   lower is zero for arrays, the rounded-up minimum for Float64Array.
   For integer 0 ≤ n ≤ 2^53−1, 1 ≤ k ≤ 2^53−1, binary64 floor(n/k)
   and ceil(n/k) agree with integer arithmetic. An integral quotient is exact.
   Otherwise its distance from either integer is at least 1/k, while the
   correctly rounded quotient has absolute error ≤ (n/k)·2^−53 < 1/k.
   Fractional option ratios only select wanted, which is arbitrary here.
   Each chunk is the half-open interval [edge i, edge (i+1)).
   Thus a shared edge is the end of one chunk and the start of the next. -/
namespace MathTS.Struct.Chunk

structure Plan where
  count : Nat
  edge : Nat → Nat

def Plan.length (p : Plan) (i : Nat) := p.edge (i + 1) - p.edge i

def Plan.contains (p : Plan) (i x : Nat) :=
  i < p.count ∧ p.edge i ≤ x ∧ x < p.edge (i + 1)

structure Valid (p : Plan) (n cap : Nat) : Prop where
  bound : p.count ≤ cap
  first : p.edge 0 = 0
  last : p.edge p.count = n
  progress : ∀ i, i < p.count → p.edge i < p.edge (i + 1)

def calculateOptimalChunks (n wanted cap : Nat) :=
  if n = 0 then 0 else max 1 (min n (min wanted cap))

def ceilDiv (n k : Nat) := (n + (k - 1)) / k

def balancedPlan (n k : Nat) : Plan :=
  ⟨k, fun i => i * (n / k) + min i (n % k)⟩

def fixedPlan (n step : Nat) : Plan :=
  ⟨ceilDiv n step, fun i => min (i * step) n⟩

def planChunks (n wanted cap lower : Nat) (balanced : Bool) : Plan :=
  let k := calculateOptimalChunks n wanted cap
  if balanced then balancedPlan n k else fixedPlan n (max lower (ceilDiv n k))

theorem calculateOptimalChunks_bounds {n wanted cap : Nat} (hn : 0 < n) (hc : 0 < cap) :
    let k := calculateOptimalChunks n wanted cap
    0 < k ∧ k ≤ n ∧ k ≤ cap := by
  simp only [calculateOptimalChunks, ite_eq_right (Nat.ne_of_gt hn)]
  omega

theorem planChunks_empty (wanted cap lower : Nat) (balanced : Bool) :
    (planChunks 0 wanted cap lower balanced).count = 0 := by
  cases balanced
  · simp [planChunks, calculateOptimalChunks, fixedPlan, ceilDiv]
    omega
  · rfl

theorem planChunks_ceil {n k j : Nat} (hk : 0 < k) :
    ceilDiv n k ≤ j ↔ n ≤ j * k := by
  rw [ceilDiv, ← Nat.lt_succ_iff, Nat.div_lt_iff_lt_mul hk, Nat.succ_mul]
  omega

theorem planChunks_balanced_step (n k i : Nat) :
    (balancedPlan n k).edge (i + 1) =
    (balancedPlan n k).edge i + n / k + (if i < n % k then 1 else 0) := by
  simp only [balancedPlan, Nat.succ_mul]
  split <;> omega

theorem planChunks_balanced_lengths (n wanted cap lower i j : Nat) :
    let p := planChunks n wanted cap lower true
    p.length i ≤ p.length j + 1 := by
  simp only [planChunks, ite_true, Plan.length, planChunks_balanced_step]
  split <;> split <;> omega

theorem planChunks_balanced_valid {n k cap : Nat}
    (hk : 0 < k) (hkn : k ≤ n) (hkcap : k ≤ cap) : Valid (balancedPlan n k) n cap := by
  refine ⟨hkcap, by simp [balancedPlan], ?_, ?_⟩
  · simp only [balancedPlan, Nat.min_eq_right (Nat.le_of_lt (Nat.mod_lt n hk))]
    exact Nat.div_add_mod n k
  · intro i _
    have h : 1 ≤ n / k := (Nat.le_div_iff_mul_le hk).mpr (by simpa)
    rw [planChunks_balanced_step]
    omega

theorem planChunks_fixed_step (n step i : Nat) :
    (fixedPlan n step).edge (i + 1) = min ((fixedPlan n step).edge i + step) n := by
  simp only [fixedPlan, Nat.succ_mul]
  omega

theorem planChunks_termination {n k : Nat} (hn : 0 < n) (hk : 0 < k) (lower : Nat) :
    let step := max lower (ceilDiv n k)
    0 < step ∧ ∀ current, current < n → n - min (current + step) n < n - current := by
  have h : ¬ceilDiv n k ≤ 0 := by rw [planChunks_ceil hk, Nat.zero_mul]; omega
  dsimp
  constructor
  · omega
  · intro current hcurrent
    omega

theorem planChunks_fixed_valid {n k cap : Nat}
    (hn : 0 < n) (hk : 0 < k) (hkcap : k ≤ cap) (lower : Nat) :
    Valid (fixedPlan n (max lower (ceilDiv n k))) n cap := by
  let step := max lower (ceilDiv n k)
  have hs : 0 < step := (planChunks_termination hn hk lower).1
  have hcover : n ≤ step * k := (planChunks_ceil hk).mp (Nat.le_max_right _ _)
  have hlast : n ≤ ceilDiv n step * step := (planChunks_ceil hs).mp (Nat.le_refl _)
  refine ⟨?_, by simp [fixedPlan], Nat.min_eq_right hlast, ?_⟩
  · exact Nat.le_trans ((planChunks_ceil hs).mpr (by rw [Nat.mul_comm]; exact hcover)) hkcap
  · intro i hi
    have hstart : ¬n ≤ i * step := fun h => (Nat.not_le_of_lt hi) ((planChunks_ceil hs).mpr h)
    rw [planChunks_fixed_step]
    change min (i * step) n < min (min (i * step) n + step) n
    omega

theorem planChunks_valid (n wanted cap lower : Nat) (balanced : Bool) (hc : 0 < cap) :
    Valid (planChunks n wanted cap lower balanced) n cap := by
  by_cases hn : n = 0
  · subst n
    have h := planChunks_empty wanted cap lower balanced
    have start : (planChunks 0 wanted cap lower balanced).edge 0 = 0 := by
      cases balanced <;> simp [planChunks, balancedPlan, fixedPlan]
    exact ⟨by omega, start, by rw [h]; exact start, by intro i hi; omega⟩
  · obtain ⟨hk, hkn, hkcap⟩ := calculateOptimalChunks_bounds (wanted := wanted) (Nat.pos_of_ne_zero hn) hc
    cases balanced
    · exact planChunks_fixed_valid (Nat.pos_of_ne_zero hn) hk hkcap lower
    · exact planChunks_balanced_valid hk hkn hkcap

theorem planChunks_order {p : Plan} {n cap i j : Nat} (v : Valid p n cap)
    (hij : i ≤ j) (hj : j ≤ p.count) : p.edge i ≤ p.edge j := by
  induction j with
  | zero => have : i = 0 := by omega
            subst i
            exact Nat.le_refl _
  | succ j ih =>
    by_cases h : i = j + 1
    · subst i
      exact Nat.le_refl _
    · exact Nat.le_trans (ih (by omega) (by omega)) (Nat.le_of_lt (v.progress j (by omega)))

theorem planChunks_in_range {p : Plan} {n cap i x : Nat} (v : Valid p n cap)
    (h : p.contains i x) : x < n := by
  have upper := planChunks_order (i := i+1) (j := p.count) v h.1 (Nat.le_refl _)
  rw [v.last] at upper
  exact Nat.lt_of_lt_of_le h.2.2 upper

theorem planChunks_exactly_once (n wanted cap lower x : Nat) (balanced : Bool)
    (hc : 0 < cap) (hx : x < n) :
    let p := planChunks n wanted cap lower balanced
    ∃ i, p.contains i x ∧ ∀ j, p.contains j x → j = i := by
  let p := planChunks n wanted cap lower balanced
  have v : Valid p n cap := planChunks_valid n wanted cap lower balanced hc
  have cover (m : Nat) (hm : m ≤ p.count) (h : x < p.edge m) : ∃ i, p.contains i x := by
    induction m with
    | zero => rw [v.first] at h; omega
    | succ j ih =>
      by_cases hprev : x < p.edge j
      · exact ih (by omega) hprev
      · exact ⟨j, by omega, by omega, h⟩
  obtain ⟨i, hi⟩ := cover p.count (Nat.le_refl _) (by rw [v.last]; exact hx)
  refine ⟨i, hi, ?_⟩
  intro j hj
  change p.contains j x at hj
  unfold Plan.contains at hi hj
  by_cases h : i < j
  · have := planChunks_order (i := i+1) (j := j) v (by omega) (by omega)
    omega
  by_cases h' : j < i
  · have := planChunks_order (i := j+1) (j := i) v (by omega) (by omega)
    omega
  omega

end MathTS.Struct.Chunk
