import MathTS.Num.Stable

/- Finite unshifted reductions. The local error hypothesis is imposed only
   at additions performed in this tree. It is not a claim about overflow. -/
namespace MathTS.Num.Stable

def Tree.depth : Tree → Nat
  | .zero | .input _ => 0
  | .plus a b => max a.depth b.depth + 1

theorem lane_depth (start n j lane : Nat) (hj : j ≤ n) (hl : lane ≤ 8) :
    (block start n j lane).depth ≤
      if lane = 8 then j - (n - n % 8) else (j + 7 - lane) / 8 := by
  induction j with
  | zero => simp [block, Tree.depth]
  | succ j ih =>
    specialize ih (by omega)
    rw [block]
    unfold update
    split at ih <;> repeat' split
    all_goals try simp [Tree.depth]
    all_goals omega

theorem block_depth (start n : Nat) (h : n ≤ 128) :
    (combine (block start n n)).depth ≤ 20 := by
  have lane (i : Nat) (hi : i ≤ 8) : (block start n n i).depth ≤ 16 := by
    have t := lane_depth start n n i (by omega) hi
    split at t <;> omega
  have merge {a b d : Nat} (ha : a ≤ d) (hb : b ≤ d) : max a b + 1 ≤ d + 1 := by omega
  simp only [combine, Tree.depth]
  apply merge
  · repeat' first | exact lane _ (by decide) | apply merge
  · exact Nat.le_trans (lane 8 (by decide)) (by decide)

-- Allow eight units of split imbalance on the larger side.
theorem pairwise_depth (start n k : Nat) (h : n ≤ 112 * 2^k + 16) :
    (pairwiseTree start n).depth ≤ 20 + k := by
  induction k generalizing n start with
  | zero =>
    rw [pairwiseTree, ite_eq_left (by simp at h; omega)]
    exact block_depth start n (by simp at h; omega)
  | succ k ih =>
    rw [pairwiseTree]
    split
    · exact Nat.le_trans (block_depth _ _ (by omega)) (by omega)
    · rw [Tree.depth]
      rw [Nat.pow_succ] at h
      have a := ih start (half n) (by unfold half; omega)
      have b := ih (start + half n) (n - half n) (by unfold half; omega)
      omega

def sliceSum (read : Nat → Rat) (start : Nat) : Nat → Rat
  | 0 => 0
  | j + 1 => sliceSum read start j + read (start+j)

def Tree.total (read : Nat → Rat) (t : Tree) := t.eval 0 (· + ·) read

theorem slice_append (read : Nat → Rat) (start a b : Nat) :
    sliceSum read start a + sliceSum read (start + a) b = sliceSum read start (a+b) := by
  induction b with
  | zero => simp [sliceSum, Rat.add_zero]
  | succ b ih =>
    rw [sliceSum, ← Rat.add_assoc, ih, Nat.add_assoc start, ← Nat.add_assoc a b 1, sliceSum]

theorem total_update (read : Nat → Rat) (s : Lanes) (l i : Nat) (hl : l ≤ 8) :
    (combine (update s l i)).total read = (combine s).total read + read i := by
  have cases : l = 0 ∨ l = 1 ∨ l = 2 ∨ l = 3 ∨ l = 4 ∨
      l = 5 ∨ l = 6 ∨ l = 7 ∨ l = 8 := by omega
  rcases cases with rfl | rfl | rfl | rfl | rfl | rfl | rfl | rfl | rfl
  all_goals simp [Tree.total, combine, update, Tree.eval] <;> grind

theorem block_total (read : Nat → Rat) (start n j : Nat) :
    (combine (block start n j)).total read = sliceSum read start j := by
  induction j with
  | zero => simp [block, combine, Tree.total, Tree.eval, sliceSum, Rat.add_zero]
  | succ j ih =>
    rw [block, total_update _ _ _ _ (by split <;> omega), ih, sliceSum]

theorem pairwise_total (read : Nat → Rat) (start n : Nat) :
    (pairwiseTree start n).total read = sliceSum read start n := by
  induction n using Nat.strongRecOn generalizing start with
  | ind n ih =>
    rw [pairwiseTree]
    split
    · exact block_total read start n n
    · have hs := pairwiseSum_split n (by omega)
      change (pairwiseTree start (half n)).total read +
        (pairwiseTree (start + half n) (n - half n)).total read = _
      rw [ih (half n) hs.2.1, ih (n - half n) (by omega), slice_append, Nat.add_sub_of_le (by omega)]

theorem abs_le {x z : Rat} (h₁ : x ≤ z) (h₂ : -x ≤ z) : x.abs ≤ z := by
  rcases Rat.le_total (a := 0) (b := x) with h|h
  · rw [Rat.abs_of_nonneg h]; exact h₁
  · rw [Rat.abs_of_nonpos h]; exact h₂

theorem abs_bounds (x : Rat) : x ≤ x.abs ∧ -x ≤ x.abs := by
  rcases Rat.le_total (a := 0) (b := x) with h|h
  · rw [Rat.abs_of_nonneg h]; grind
  · rw [Rat.abs_of_nonpos h]; grind

theorem abs_triangle (x y : Rat) : (x + y).abs ≤ x.abs + y.abs := by
  have a := abs_bounds x
  have b := abs_bounds y
  apply abs_le <;> grind

theorem total_abs (read : Nat → Rat) (t : Tree) :
    (t.total read).abs ≤ t.total (fun i => (read i).abs) := by
  induction t with
  | zero => simp only [Tree.total, Tree.eval, Rat.abs_zero]; exact Rat.le_refl
  | input => exact Rat.le_refl
  | plus a b ha hb =>
    have h := abs_triangle (a.total read) (b.total read)
    simp only [Tree.total, Tree.eval] at *
    grind

-- Work with the scaled error to avoid division at every recursive step.
theorem combine_error (x y a b z m n u k : Rat)
    (hu : 0 ≤ u) (hk : 0 ≤ k) (ok : k + u < 1)
    (hm : x.abs ≤ m) (hn : y.abs ≤ n)
    (ha : (1 - k) * (a - x).abs ≤ k * m)
    (hb : (1 - k) * (b - y).abs ≤ k * n)
    (hz : (z - (a+b)).abs ≤ u * (a+b).abs) :
    (1 - (k+u)) * (z - (x+y)).abs ≤ (k+u) * (m+n) := by
  let s := (a-x).abs + (b-y).abs
  have err : (a+b - (x+y)).abs ≤ s := by
    rw [show a+b - (x+y) = (a-x)+(b-y) by grind]
    exact abs_triangle _ _
  have size : (a+b).abs ≤ (m+n)+s := by
    have t := abs_triangle (x+y) (a+b - (x+y))
    rw [show x+y+(a+b - (x+y)) = a+b by grind] at t
    have r := abs_triangle x y
    grind
  have localBound := Rat.mul_le_mul_of_nonneg_left size hu
  have total : (z - (x+y)).abs ≤ s + u * ((m+n)+s) := by
    have t := abs_triangle (z-(a+b)) (a+b - (x+y))
    rw [show z-(a+b)+(a+b-(x+y)) = z-(x+y) by grind] at t
    grind
  have scaled := Rat.mul_le_mul_of_nonneg_left total (show 0 ≤ 1-(k+u) by grind)
  have slack := Rat.mul_nonneg (show 0 ≤ k + u by grind)
    (Rat.mul_nonneg hu (Rat.le_trans Rat.abs_nonneg size))
  unfold s at *
  grind

variable {α : Type} (zero : α) (add : α → α → α) (read : Nat → α) (val : α → Rat)

/-- At each addition compare the decoded result with the exact sum of the
    two already rounded operands. A caller using binary64 must establish
    finiteness of all nodes and the local error bound for that decoding. -/
def LocalError (u : Rat) : Tree → Prop
  | .zero | .input _ => True
  | .plus a b =>
    let x := a.eval zero add read
    let y := b.eval zero add read
    LocalError u a ∧ LocalError u b ∧
      (val (add x y) - (val x + val y)).abs ≤ u * (val x + val y).abs

theorem tree_error (hz : val zero = 0) (u : Rat) (hu : 0 ≤ u)
    (t : Tree) (d : Nat) (hd : t.depth ≤ d) (ok : (d : Rat)*u < 1)
    (rounding : LocalError zero add read val u t) :
    (1 - (d : Rat)*u) * (val (t.eval zero add read) - t.total (val ∘ read)).abs ≤
      (d : Rat)*u * t.total (fun i => (val (read i)).abs) := by
  induction t generalizing d with
  | zero =>
    simp only [Tree.eval, Tree.total, hz, Rat.sub_self, Rat.abs_zero, Rat.mul_zero]
    exact Rat.le_refl
  | input i =>
    simp only [Tree.eval, Tree.total, Function.comp_apply, Rat.sub_self, Rat.abs_zero, Rat.mul_zero]
    exact Rat.mul_nonneg (Rat.mul_nonneg Rat.natCast_nonneg hu) Rat.abs_nonneg
  | plus a b ha hb =>
    rw [Tree.depth] at hd
    cases d with
    | zero => omega
    | succ d =>
      have step : ((d+1 : Nat) : Rat) * u = (d : Rat) * u + u := by
        rw [Rat.natCast_add, show ((1 : Nat) : Rat) = 1 by rfl, Rat.add_mul, Rat.one_mul]
      rw [step] at ok ⊢
      have smaller : (d : Rat)*u < 1 := by grind
      exact combine_error _ _ _ _ _ _ _ _ _ hu (Rat.mul_nonneg Rat.natCast_nonneg hu) ok
        (total_abs (val ∘ read) a) (total_abs (val ∘ read) b)
        (ha d (by omega) smaller rounding.1) (hb d (by omega) smaller rounding.2.1) rounding.2.2

/-- The forward absolute error of the actual pairwise tree for any valid
    depth budget. There is no lower bound assumption on the exact sum. -/
theorem pairwiseSum_error (hz : val zero = 0) (u : Rat) (hu : 0 ≤ u)
    (start n d : Nat) (hd : (pairwiseTree start n).depth ≤ d)
    (ok : (d : Rat)*u < 1) (rounding : LocalError zero add read val u (pairwiseTree start n)) :
    (val (pairwiseSum zero add read start n) - sliceSum (val ∘ read) start n).abs ≤
      ((d : Rat)*u / (1-(d : Rat)*u)) * sliceSum (fun i => (val (read i)).abs) start n := by
  have h := tree_error zero add read val hz u hu _ d hd ok rounding
  rw [pairwise_total, pairwise_total] at h
  have hp : 0 < 1 - (d : Rat)*u := by grind
  apply Rat.le_of_mul_le_mul_right _ hp
  rw [Rat.mul_assoc, Rat.mul_comm (sliceSum _ _ _), ← Rat.mul_assoc, Rat.div_mul_cancel (by grind)]
  unfold pairwiseSum
  rw [Rat.mul_comm]
  exact h

/-- Ceiling log of the block budget after allowing for split imbalance. -/
def depthBudget (n : Nat) : Nat :=
  20 + if n ≤ 128 then 0 else ((n-17)/112).log2 + 1

theorem pairwise_depth_log (start n : Nat) :
    (pairwiseTree start n).depth ≤ depthBudget n := by
  unfold depthBudget
  apply pairwise_depth
  split
  · simp; omega
  · have h := Nat.lt_log2_self (n := (n-17)/112)
    omega

theorem safe_depth (n : Nat) (h : n < 2^53) : depthBudget n ≤ 67 := by
  unfold depthBudget
  split
  · decide
  · have hl : ((n-17)/112).log2 < 47 :=
      (Nat.log2_lt (by omega)).mpr (by omega)
    omega

def unitRoundoff : Rat := 1 / 2^53

/-- Every safe JavaScript array length satisfies the denominator condition
    with binary64 unit roundoff. Inputs and intermediate values must be finite
    with local rounding as stated in LocalError. -/
theorem pairwiseSum_binary64_bound (hz : val zero = 0)
    (start n : Nat) (h : n < 2^53)
    (rounding : LocalError zero add read val unitRoundoff (pairwiseTree start n)) :
    let r := (depthBudget n : Rat) * unitRoundoff
    (val (pairwiseSum zero add read start n) - sliceSum (val ∘ read) start n).abs ≤
      r / (1-r) * sliceSum (fun i => (val (read i)).abs) start n := by
  have hu : 0 ≤ unitRoundoff := by decide +kernel
  have hd := Rat.natCast_le_natCast.mpr (safe_depth n h)
  have scaled := Rat.mul_le_mul_of_nonneg_right hd hu
  have hi : ((67 : Nat) : Rat) * unitRoundoff < 1 := by decide +kernel
  exact pairwiseSum_error zero add read val hz unitRoundoff hu start n (depthBudget n)
    (pairwise_depth_log start n) (by grind) rounding

end MathTS.Num.Stable
