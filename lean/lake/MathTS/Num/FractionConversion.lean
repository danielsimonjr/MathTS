import MathTS.Num.Fraction
import MathTS.Num.Euclid
import Init.Data.Float.Model

namespace MathTS.Num.Euclid

/-- Every nonzero magnitude entering the fast branch has a normal binary64
    representation with significand m and unbiased exponent e. -/
theorem safe_binary64 (n : Nat) (hn : n ≠ 0) (h : n ≤ limit) :
    ∃ m e : Nat, 2^52 ≤ m ∧ m < 2^53 ∧ e ≤ 53 ∧ n * 2^52 = m * 2^e := by
  unfold limit at h
  by_cases edge : n = 2^53
  · subst n
    exact ⟨2^52,53,by decide,by decide,by decide,by decide⟩
  have hn' := (Nat.log2_lt (k := 53) hn).mpr (by omega)
  have h₁ := Nat.mul_le_mul_right (2^(52-n.log2)) (Nat.log2_self_le hn)
  have h₂ := Nat.mul_lt_mul_of_pos_right (Nat.lt_log2_self (n := n))
    (Nat.pow_pos (a := 2) (n := 52-n.log2) (by decide))
  rw [← Nat.pow_add, show n.log2+(52-n.log2)=52 by omega] at h₁
  rw [← Nat.pow_add, show n.log2+1+(52-n.log2)=53 by omega] at h₂
  exact ⟨n * 2^(52-n.log2),n.log2,h₁,h₂,by omega,by
    rw [Nat.mul_assoc, ← Nat.pow_add, show 52-n.log2+n.log2=52 by omega]⟩

end MathTS.Num.Euclid

namespace MathTS.Num.Fraction

theorem trunc_tdiv (x : Rat) : trunc x = x.num.tdiv x.den := by
  unfold trunc
  split
  · rename_i hx
    have hn : x.num < 0 := by
      apply Classical.byContradiction; intro h
      have : 0 ≤ x := Rat.num_nonneg.mp (by omega)
      grind
    rw [ceil, floor, Rat.neg_num, Rat.neg_den,
      ← Int.tdiv_eq_ediv_of_nonneg (a := -x.num) (by omega), Int.neg_tdiv, Int.neg_neg]
  · rename_i hx
    exact (Int.tdiv_eq_ediv_of_nonneg (Rat.num_nonneg.mpr (by grind : 0 ≤ x))).symm

theorem round_correct (x : Rat) : round x = (x + 1/2).floor := by
  have lo := Rat.floor_le x
  have hi := Rat.lt_floor_add_one x
  rw [Rat.intCast_add, Rat.intCast_one] at hi
  rw [round, floor_correct]
  split
  · have h : x.floor+1 ≤ (x + 1/2).floor := Rat.le_floor_iff.mpr (by
      rw [Rat.intCast_add, Rat.intCast_one]; grind)
    have h' : (x + 1/2).floor < x.floor+1+1 := Rat.floor_lt_iff.mpr (by
      simp only [Rat.intCast_add, Rat.intCast_one]; grind)
    omega
  · have h : x.floor ≤ (x + 1/2).floor := Rat.le_floor_iff.mpr (by grind)
    have h' : (x + 1/2).floor < x.floor+1 := Rat.floor_lt_iff.mpr (by
      rw [Rat.intCast_add, Rat.intCast_one]; grind)
    omega

/-- The signed JS remainder adjusted twice agrees with Euclidean remainder. -/
theorem floor_remainder (n d : Int) (hd : 0 < d) :
    (n.tmod d + d).tmod d = n % d := by
  have lo := Int.emod_nonneg n (by omega : d ≠ 0)
  have hi := Int.emod_lt_of_pos n hd
  rw [Int.tmod_eq_emod (a := n)]
  have ha : (d.natAbs : Int) = d := by omega
  split
  · rw [Int.tmod_eq_emod, ite_eq_left (Or.inl (by omega)), Int.add_emod_right]
    simp
  · rw [ha, Int.sub_add_cancel, Int.tmod_eq_emod, ite_eq_left (Or.inl lo)]
    simp

/-- Floor-first Euclid expansion. Each new denominator is strictly smaller. -/
def expand (n d : Int) : List Int :=
  if 0 < d then n / d :: expand d (n % d) else []
termination_by d.toNat
decreasing_by
  have := Int.emod_lt_of_pos n (by omega : 0 < d)
  omega

def rebuild : List Int → Int × Int
  | [] => (1,0)
  | a::tail =>
    let (n,d) := rebuild tail
    (a*n+d,n)

def toContinuedFraction (x : Rat) := expand x.num x.den

def fromContinuedFraction (xs : List Int) : Option Rat :=
  if xs.isEmpty then some 0 else make (rebuild xs).1 (rebuild xs).2

theorem expand_positive (n d : Int) (hd : 0 < d) (hn : d ≤ n) :
    ∀ a ∈ expand n d, 0 < a := by
  rw [expand, ite_eq_left hd]
  intro a ha
  cases List.mem_cons.mp ha with
  | inl h => subst a; exact (Int.le_ediv_iff_mul_le hd).mpr (by omega : 1*d ≤ n)
  | inr h =>
    have hl := Int.emod_lt_of_pos n hd
    by_cases hr : 0 < n % d
    · exact expand_positive d (n%d) hr (by omega) a h
    · rw [expand, ite_eq_right hr] at h
      simp at h
termination_by d.toNat
decreasing_by
  have := Int.emod_lt_of_pos n hd
  omega

theorem continued_terms (x : Rat) :
    (toContinuedFraction x).head? = some x.floor ∧
    ∀ a ∈ (toContinuedFraction x).tail, 0 < a := by
  have hd : 0 < (x.den : Int) := by exact_mod_cast x.den_pos
  rw [toContinuedFraction, expand, ite_eq_left hd]
  refine ⟨by simp [Rat.floor_def], ?_⟩
  rw [List.tail_cons]
  by_cases h : 0 < x.num % x.den
  · exact expand_positive _ _ h (Int.le_of_lt (Int.emod_lt_of_pos _ hd))
  · rw [expand, ite_eq_right h]
    simp

theorem rebuild_scaled (n d : Int) (hd : 0 ≤ d) (hn : 0 < d ∨ 0 < n) :
    ∃ k : Int, 0 < k ∧ n = k * (rebuild (expand n d)).1 ∧
      d = k * (rebuild (expand n d)).2 := by
  rw [expand]
  split
  · rename_i h
    obtain ⟨k,hk,h1,h2⟩ := rebuild_scaled d (n%d) (Int.emod_nonneg n (by omega)) (.inr h)
    refine ⟨k,hk,?_,h1⟩
    simp only [rebuild]
    rw [Int.mul_add, Int.mul_left_comm k, ← h1, ← h2, Int.ediv_mul_add_emod]
  · exact ⟨n,by omega,by simp [rebuild],by simp [rebuild]; omega⟩
termination_by d.toNat
decreasing_by
  have := Int.emod_lt_of_pos n (by omega : 0 < d)
  omega

theorem continued_roundtrip (x : Rat) :
    fromContinuedFraction (toContinuedFraction x) = some x := by
  have hd : 0 < (x.den : Int) := by exact_mod_cast x.den_pos
  obtain ⟨k,hk,h1,h2⟩ := rebuild_scaled x.num x.den (by omega) (.inl hd)
  have nz : (rebuild (expand x.num x.den)).2 ≠ 0 := by
    intro h
    rw [h, Int.mul_zero] at h2
    omega
  have ne : (toContinuedFraction x).isEmpty = false := by
    rw [toContinuedFraction, expand, ite_eq_left hd]; rfl
  rw [fromContinuedFraction, ne, ite_eq_right (by decide), toContinuedFraction, make, ite_eq_right nz]
  congr 1
  rw [← Rat.divInt_mul_left (a := k) (by omega), ← h1, ← h2, Rat.num_divInt_den]

theorem floor_first (n d : Int) (hd : 0 < d) :
    (n - (n.tmod d + d).tmod d).tdiv d = n / d := by
  rw [floor_remainder n d hd, show n - n % d = n / d * d by
    have := Int.ediv_mul_add_emod n d
    omega, Int.mul_tdiv_cancel _ (by omega)]

theorem truncBound_floor (n d : Int) (hd : 0 < d) :
    (if 0 ≤ n ∨ n.tmod d = 0 then n.tdiv d else n.tdiv d - 1) = n / d := by
  have eq : n.tmod d = 0 ↔ d ∣ n := ⟨Int.dvd_of_tmod_eq_zero, Int.tmod_eq_zero_of_dvd⟩
  simp only [eq, Int.tdiv_eq_ediv, Int.sign_eq_one_of_pos hd]
  split <;> simp_all

theorem truncBound_ceil (n d : Int) (hd : 0 < d) :
    (if n ≤ 0 ∨ n.tmod d = 0 then n.tdiv d else n.tdiv d + 1) = -((-n) / d) := by
  have h := truncBound_floor (-n) d hd
  have eq : (-n).tmod d = 0 ↔ n.tmod d = 0 := by
    rw [show (-n).tmod d = 0 ↔ d ∣ -n from ⟨Int.dvd_of_tmod_eq_zero, Int.tmod_eq_zero_of_dvd⟩,
      show n.tmod d = 0 ↔ d ∣ n from ⟨Int.dvd_of_tmod_eq_zero, Int.tmod_eq_zero_of_dvd⟩]
    simp
  simp only [eq, Int.neg_tdiv, Int.neg_nonneg] at h
  split <;> split at h <;> omega

theorem mod_positive (x y : Rat) (hy : 0 < y) :
    ∃ r, mod x y = some r ∧ 0 ≤ r ∧ r < y := by
  have hn : y ≠ 0 := by grind
  rw [mod_correct, ite_eq_right hn]
  refine ⟨_,rfl,?_⟩
  have lo := Rat.mul_le_mul_of_nonneg_left (Rat.floor_le (x/y)) (Rat.le_of_lt hy)
  have hi := Rat.mul_lt_mul_of_pos_left (Rat.lt_floor_add_one (x/y)) hy
  rw [Rat.mul_comm y (x/y), Rat.div_mul_cancel hn] at lo hi
  rw [Rat.intCast_add, Rat.intCast_one, Rat.mul_add, Rat.mul_one] at hi
  grind

theorem mod_negative (x y : Rat) (hy : y < 0) :
    ∃ r, mod x y = some r ∧ y < r ∧ r ≤ 0 := by
  have hn : y ≠ 0 := by grind
  have hp : 0 < -y := by grind
  rw [mod_correct, ite_eq_right hn]
  refine ⟨_,rfl,?_⟩
  have lo := Rat.mul_le_mul_of_nonneg_left (Rat.floor_le (x/y)) (Rat.le_of_lt hp)
  have hi := Rat.mul_lt_mul_of_pos_left (Rat.lt_floor_add_one (x/y)) hp
  rw [Rat.neg_mul, Rat.neg_mul, Rat.mul_comm y (x/y), Rat.div_mul_cancel hn] at lo hi
  rw [Rat.intCast_add, Rat.intCast_one, Rat.mul_add, Rat.mul_one] at hi
  grind

namespace Conversion

abbrev F := Float.Model
def one := Float.Model.ofNat 1
def eps := Float.Model.ofBits 0x3cb0000000000000

/-- Exact magnitude as a dyadic numerator and denominator for finite inputs. -/
def ratio (x : F) : Nat × Nat :=
  let bits := x.abs.toBits.toNat
  let fraction := bits % 2^52
  let exponent := bits / 2^52
  let m := if exponent == 0 then fraction else fraction + 2^52
  let e := if exponent == 0 then -1074 else Int.ofNat exponent - 1075
  (m <<< e.toNat, 1 <<< (-e).toNat)

def convergents (x : F) (cap : Nat) : Nat → F → Nat → Nat → Nat → Nat → Nat × Nat
  | 0, _, h, _, k, _ => (h,k)
  | fuel+1, b, h, prevH, k, prevK =>
    let (p,q) := ratio b
    let a := p/q
    let nextH := a*h + prevH
    let nextK := a*k + prevK
    if nextK > cap then (h,k) else
      let err := (x - Float.Model.ofNat nextH / Float.Model.ofNat nextK).abs
      let rest := b - Float.Model.ofNat a
      if err ≤ eps * max one x || rest ≤ Float.Model.ofNat 0 then (nextH,nextK)
      else convergents x cap fuel (one / rest) nextH h nextK k

theorem convergents_cap (x : F) (cap fuel : Nat) (b : F) (h ph k pk : Nat) (hk : k ≤ cap) :
    (convergents x cap fuel b h ph k pk).2 ≤ cap := by
  induction fuel generalizing b h ph k pk with
  | zero => exact hk
  | succ fuel ih =>
    simp only [convergents]
    split
    · exact hk
    · split
      · simp only; omega
      · apply ih; omega

def candidate (x : F) (cap : Nat) : Nat × Nat :=
  let (p,q) := ratio x
  if p % q == 0 then (p/q,1)
  else
    let (h,k) := convergents x.abs cap 128 x.abs 1 0 0 1
    if k == 0 then ((2*p+q)/(2*q),1) else (h,k)

theorem candidate_cap (x : F) (cap : Nat) (hc : 1 ≤ cap) : (candidate x cap).2 ≤ cap := by
  have hk := convergents_cap x.abs cap 128 x.abs 1 0 0 1 (Nat.zero_le _)
  unfold candidate
  simp only
  split
  · exact hc
  · split
    · exact hc
    · exact hk

end Conversion

def fromNumber (x : Float.Model) (cap : Nat) : Option Rat :=
  if x.isFinite then
    let (h,k) := Conversion.candidate x cap
    some (Rat.divInt (if x.toBits >>> 63 == 0 then (h : Int) else -(h : Int)) k)
  else none

theorem normalize_cap (n : Int) (k cap : Nat) (hk : k ≤ cap) (hc : 1 ≤ cap) :
    (Rat.divInt n k).den ≤ cap := by
  rw [Rat.den_divInt]
  split
  · exact hc
  · exact Nat.le_trans (Nat.div_le_self _ _) hk

theorem fromNumber_cap (x : Float.Model) (cap : Nat) (hx : x.isFinite) (hc : 1 ≤ cap) :
    ∃ r, fromNumber x cap = some r ∧ r.den ≤ cap := by
  rw [fromNumber, ite_eq_left hx]
  refine ⟨_,rfl,?_⟩
  exact normalize_cap _ _ cap (Conversion.candidate_cap x cap hc) hc

theorem fromNumber_nonfinite (x : Float.Model) (cap : Nat) (h : ¬x.isFinite) :
    fromNumber x cap = none := by rw [fromNumber, ite_eq_right h]

end MathTS.Num.Fraction
