import MathTS.Num.Interval

namespace MathTS.Num.Interval.Rounding

/-- Comparison against a single representable candidate. Ties permit either result. -/
def distance (x y : Rat) := if x ≤ y then y - x else x - y

def Near (exactValue result candidate : Rat) :=
  distance exactValue result ≤ distance exactValue candidate

instance (x r c : Rat) : Decidable (Near x r c) := by unfold Near; infer_instance

variable {x r c q d v u : Rat}

theorem nearLower (h : Near x r c) (hc : c ≤ x) : c ≤ r := by
  unfold Near distance at h
  grind

theorem nearUpper (h : Near x r c) (hc : x ≤ c) : r ≤ c := by
  unfold Near distance at h
  grind

theorem bracket (hq : 0 < q) (hl : Near x r (r-q)) (hr : Near x r (r+q)) :
    r-q ≤ x ∧ x ≤ r+q := by
  unfold Near distance at hl hr
  grind

def unit : Rat := 1 / 2^52
def least : Rat := 1 / 2^1074

theorem least_positive : 0 < least := by decide +kernel
theorem unit_positive : 0 < unit := by decide +kernel

/-- Magnitude times the relative multiplier reaches a whole binade step
    for normal values. The smallest binade and subnormals can use the last addition. -/
def Spacing (mag q : Rat) := 0 < q ∧ 0 ≤ mag ∧ (q = least ∨ q * 2^52 ≤ mag)
instance (m q : Rat) : Decidable (Spacing m q) := by unfold Spacing; infer_instance

theorem relative {m : Rat} (hs : Spacing m q) : q = least ∨ q ≤ m * unit := by
  rcases hs.2.2 with h | h
  · exact .inl h
  have k := Rat.mul_le_mul_of_nonneg_right h (Rat.le_of_lt unit_positive)
  rw [Rat.mul_assoc, show (2:Rat)^52 * unit = 1 by decide +kernel, Rat.mul_one] at k
  exact .inr k

/-- Apply the upper step in coordinates oriented toward the chosen endpoint.
    Lower steps use a negated coordinate. A missing value is outward overflow.
    The three primitive operations are separately rounded. -/
def Trace (r m q d : Rat) (shift result : Option Rat) :=
  Near (m * unit) d 0 ∧ Near (m * unit) d q ∧
    ∀ u ∈ result, ∃ v ∈ shift, Near (r+d) v r ∧ Near (r+d) v (r+q) ∧
      Near (v+least) u (r+q)

instance (r m q d : Rat) (s e : Option Rat) : Decidable (Trace r m q d s e) := by
  unfold Trace
  infer_instance

theorem widen {m : Rat} {shift result : Option Rat} (hs : Spacing m q)
    (h : Trace r m q d shift result) : ∀ u ∈ result, r + q ≤ u := by
  intro u hu
  obtain ⟨v, _, hv, hvq, he⟩ := h.2.2 u hu
  apply nearLower he
  rcases relative hs with eq | le
  · have hd := nearLower h.1 (Rat.mul_nonneg hs.2.1 (Rat.le_of_lt unit_positive))
    have k := nearLower hv (by grind)
    grind
  · have hd := nearLower h.2.1 le
    have k := nearLower hvq (by grind)
    have p := least_positive
    grind

def gap (z : F) : Rat :=
  let e := (Int.ofNat (z.abs.toBits.toNat / 2^52) - 1).toNat
  Rat.divInt (Int.ofNat (1 <<< e)) (Int.ofNat (1 <<< 1074))

def magnitude (r : Rat) := if r < 0 then -r else r

/-- All comparisons concern primitive operations, never the exact input of
    the caller. A finite input may overflow only in the outward direction. -/
def Steps (z : F) (r : Rat) :=
  let q := gap z
  let a := z.abs * eps
  let m := magnitude r
  Spacing m q ∧ (lower z < inf ∧ -inf < upper z) ∧
    ∃ d ∈ toRat a, Trace r m q d (toRat (z+a)) (toRat (upper z)) ∧
      Trace (-r) m q d ((toRat (z-a)).map Neg.neg) ((toRat (lower z)).map Neg.neg)

instance (z : F) (r : Rat) : Decidable (Steps z r) := by
  unfold Steps
  infer_instance

theorem steps {z : F} (h : Steps z r) :
    (∀ l ∈ toRat (lower z), l ≤ r - gap z) ∧ (∀ u ∈ toRat (upper z), r + gap z ≤ u) := by
  obtain ⟨hs, _, d, _, up, down⟩ := h
  refine ⟨?_, widen hs up⟩
  intro l hl
  have k := widen hs down (-l) (by rw [Option.mem_def.mp hl]; rfl)
  grind

def limit : Rat := (2^53 - 1) * 2^971

/-- The initial rounding is compared with the two binade candidates. At the
    outer edge the virtual candidate is 2^1024. Overflow has its own case. -/
def Rounds (z : F) (x : Rat) :=
  if z = inf then limit ≤ x
  else if z = -inf then x ≤ -limit
  else ∃ r ∈ toRat z, Near x r (r-gap z) ∧ Near x r (r+gap z) ∧ Steps z r

instance (z : F) (x : Rat) : Decidable (Rounds z x) := by unfold Rounds; infer_instance

theorem plusOverflow (h : limit ≤ x) : (outward inf inf).bounds.contains x := by
  have b : (outward inf inf).bounds.contains limit := by decide +kernel
  refine ⟨fun l hl => Rat.le_trans (b.1 l hl) h, ?_⟩
  intro u hu
  rw [show (outward inf inf).bounds.hi = none by decide +kernel] at hu
  cases hu

theorem minusOverflow (h : x ≤ -limit) : (outward (-inf) (-inf)).bounds.contains x := by
  have b : (outward (-inf) (-inf)).bounds.contains (-limit) := by decide +kernel
  refine ⟨?_, fun u hu => Rat.le_trans h (b.2 u hu)⟩
  intro l hl
  rw [show (outward (-inf) (-inf)).bounds.lo = none by decide +kernel] at hl
  cases hl

theorem finite {z : F} (hl : Near x r (r-gap z)) (hr : Near x r (r+gap z)) (h : Steps z r) :
    (outward z z).bounds.contains x := by
  have k := bracket h.1.1 hl hr
  exact ⟨fun l hm => Rat.le_trans ((steps h).1 l hm) k.1,
         fun u hm => Rat.le_trans k.2 ((steps h).2 u hm)⟩

theorem encloses {z : F} (h : Rounds z x) : (outward z z).bounds.contains x := by
  unfold Rounds at h
  split at h
  · subst z; exact plusOverflow h
  split at h
  · subst z; exact minusOverflow h
  obtain ⟨r, _, hl, hr, hs⟩ := h
  exact finite hl hr hs

theorem extremes {a b : F} {l u : Rat} (hl : Rounds a l) (hu : Rounds b u)
    (hx : l ≤ x ∧ x ≤ u) : (outward a b).bounds.contains x := by
  have left := encloses hl
  have right := encloses hu
  simp only [outward, Box.bounds, Bounds.contains] at left right ⊢
  exact ⟨fun i hi => Rat.le_trans (left.1 i hi) hx.1,
         fun j hj => Rat.le_trans hx.2 (right.2 j hj)⟩

variable {a b : Box} {l s t y : Rat}

theorem add (hx : l ≤ x ∧ x ≤ r) (hy : s ≤ y ∧ y ≤ t)
    (hl : Rounds (a.lo + b.lo) (l+s)) (hu : Rounds (a.hi + b.hi) (r+t)) :
    (a.add b).bounds.contains (x+y) := extremes hl hu (by grind)

theorem sub (hx : l ≤ x ∧ x ≤ r) (hy : s ≤ y ∧ y ≤ t)
    (hl : Rounds (a.lo - b.hi) (l-t)) (hu : Rounds (a.hi - b.lo) (r-s)) :
    (a.sub b).bounds.contains (x-y) := extremes hl hu (by grind)

def Corners (op : F → F → F) (a b : Box) (i j k w : Rat) :=
  let p := op a.lo b.lo
  let q' := op a.lo b.hi
  let u' := op a.hi b.lo
  let v' := op a.hi b.hi
  Rounds (min (min p q') (min u' v')) (min (min i j) (min k w)) ∧
  Rounds (max (max p q') (max u' v')) (max (max i j) (max k w))

instance (op : F → F → F) (a b : Box) (i j k w : Rat) :
    Decidable (Corners op a b i j k w) := by unfold Corners; infer_instance

private theorem within {i j k w x : Rat} (hx : x = i ∨ x = j ∨ x = k ∨ x = w) :
    min (min i j) (min k w) ≤ x ∧ x ≤ max (max i j) (max k w) := by
  simp only [Rat.min_def, Rat.max_def]
  grind

theorem four {op : F → F → F} {i j k w : Rat} (h : Corners op a b i j k w) :
    let out := (corners op a b).bounds
    out.contains i ∧ out.contains j ∧ out.contains k ∧ out.contains w := by
  refine ⟨extremes h.1 h.2 ?_, extremes h.1 h.2 ?_, extremes h.1 h.2 ?_, extremes h.1 h.2 ?_⟩
  all_goals apply within; simp

theorem mul (hx : l ≤ x ∧ x ≤ r) (hy : s ≤ y ∧ y ≤ t)
    (h : Corners (fun m n => if m == zero || n == zero then zero else m*n)
      a b (l*s) (l*t) (r*s) (r*t)) : (a.mul b).bounds.contains (x*y) := by
  obtain ⟨ls, lt, rs, rt⟩ := four h
  exact Interval.mul hx hy ls lt rs rt

theorem div (hx : l ≤ x ∧ x ≤ r) (hy : s ≤ y ∧ y ≤ t) (hz : t < 0 ∨ 0 < s)
    (h : Corners (fun m n => if n.isFinite then m/n else zero)
      a b (l/s) (l/t) (r/s) (r/t)) : (a.div b).bounds.contains (x/y) := by
  obtain ⟨ls, lt, rs, rt⟩ := four h
  exact Interval.div hx hy hz ls lt rs rt

/-- Nearest square root, stated using the squared midpoints of the
    neighboring candidates. The left test is vacuous at zero. -/
def Root (z : F) (x : Rat) :=
  ∃ r ∈ toRat z, 0 ≤ r ∧ Steps z r ∧
    (r - gap z / 2 ≤ 0 ∨ (r - gap z / 2)*(r - gap z / 2) ≤ x) ∧
    x ≤ (r + gap z / 2)*(r + gap z / 2)

instance (z : F) (x : Rat) : Decidable (Root z x) := by unfold Root; infer_instance

theorem square (hx : 0 ≤ x) (h : x ≤ y) : x*x ≤ y*y :=
  Rat.le_trans (Rat.mul_le_mul_of_nonneg_right h hx)
    (by rw [Rat.mul_comm y x]; exact Rat.mul_le_mul_of_nonneg_right h (Rat.le_trans hx h))

theorem midpoint (hq : 0 < q) : 0 ≤ q/2 ∧ q/2 ≤ q := by
  grind

theorem root {z : F} (h : Root z x) : (outward z z).bounds.enclosesSqrt x := by
  obtain ⟨r, _, hr, hs, hl, hu⟩ := h
  have half := midpoint hs.1.1
  constructor
  · intro i hi
    have k := (steps hs).1 i hi
    by_cases hn : i ≤ 0
    · exact .inl hn
    right
    exact Rat.le_trans (square (show 0 ≤ i by grind) (show i ≤ r-gap z/2 by grind)) (by grind)
  · intro j hj
    have k := (steps hs).2 j hj
    exact ⟨by grind, Rat.le_trans hu (square (by grind) (by grind))⟩

theorem sqrt (hx : l ≤ x ∧ x ≤ r) (hl : Root a.lo.sqrt l) (hr : Root a.hi.sqrt r) :
    a.sqrt.bounds.enclosesSqrt x := by
  have left := root hl
  have right := root hr
  simp only [Box.sqrt, outward, Box.bounds, Bounds.enclosesSqrt] at left right ⊢
  exact ⟨fun i hi => (left.1 i hi).imp_right (fun h => Rat.le_trans h hx.1),
         fun j hj => ⟨(right.2 j hj).1, Rat.le_trans hx.2 (right.2 j hj).2⟩⟩

/-- Error-free subtraction residual in the same operation order as radiusTo. -/
def residual (center endpoint : F) :=
  let diff := center - endpoint
  let w := diff - center
  center - (diff - w) - (endpoint + w)

/-- For a finite radius, assume the TwoSum identity, sign preservation of the
    rounded difference and agreement with the branch in radiusTo. Only the
    short branch needs a relative widening. -/
def Radius (center endpoint : F) (exactDiff : Rat) :=
  let diff := center - endpoint
  ∃ rounded ∈ toRat diff, ∃ err ∈ toRat (residual center endpoint),
    exactDiff = rounded + err ∧
    (if rounded ≥ 0 then exactDiff ≥ 0 else exactDiff ≤ 0) ∧
    (if (rounded ≥ 0 ∧ err > 0) ∨ (rounded < 0 ∧ err < 0) then
      Rounds diff.abs (magnitude exactDiff) ∧
      toRat (radiusTo center endpoint) = toRat (upper diff.abs)
    else toRat (radiusTo center endpoint) = some (magnitude rounded))

instance (center endpoint : F) (x : Rat) : Decidable (Radius center endpoint x) := by
  unfold Radius
  infer_instance

theorem radius {center endpoint : F} (h : Radius center endpoint x)
    (hu : u ∈ toRat (radiusTo center endpoint)) : -u ≤ x ∧ x ≤ u := by
  obtain ⟨d, _, err, _, he, hs, branch⟩ := h
  have hm : magnitude x ≤ u := by
    split at branch
    · rw [branch.2] at hu
      exact (encloses branch.1).2 u hu
    · rw [branch] at hu
      have hu' := Option.mem_def.mp hu
      simp only [Option.some.injEq] at hu'
      unfold magnitude at *
      grind
  unfold magnitude at hm
  grind

/-- Compare the decoded maximum with both candidate radii, preserving the
    underlying dependency on the executable center calculation. -/
def Center (a : Box) (l r : Rat) :=
  let c := a.centered.1
  let w := a.centered.2
  w = inf ∨
    ∃ m ∈ toRat c, ∃ rad ∈ toRat w,
      Radius c a.lo (m-l) ∧ Radius c a.hi (m-r) ∧
      (∃ p ∈ toRat (radiusTo c a.lo), ∃ q' ∈ toRat (radiusTo c a.hi), rad = max p q') ∧
      (if w == zero then rad = 0 else
        w.isInf = false ∧ Rounds (c-w) (m-rad) ∧ Rounds (c+w) (m+rad))

instance (a : Box) (l r : Rat) : Decidable (Center a l r) := by unfold Center; infer_instance

theorem centered (h : Center a l r) (hx : l ≤ x ∧ x ≤ r) :
    (fromCenter a.centered.1 a.centered.2).bounds.contains x := by
  unfold Center at h
  dsimp only at h
  rcases h with hi | ⟨m, hm, rad, _, hl, hr, ⟨p, hp, q', hq, hw⟩, branch⟩
  · rw [hi]
    have all : (fromCenter a.centered.1 inf).bounds = ⟨none,none⟩ := by
      unfold fromCenter
      rw [ite_eq_right (by decide +kernel), ite_eq_left (by decide +kernel)]
      rfl
    rw [all]
    simp [Bounds.contains]
  have hh := (radius hl hp).2
  have kk := (radius hr hq).1
  rw [Rat.max_def] at hw
  have enclosed := Interval.centered hx m rad (by grind) (by grind)
  unfold fromCenter
  split at branch
  · rename_i hz
    rw [ite_eq_left hz]
    have eq : m = x := by grind
    subst x
    unfold Box.bounds Bounds.contains
    simp [Option.mem_def.mp hm]
  · rename_i hz
    rw [ite_eq_right hz, ite_eq_right (by simp [branch.1])]
    exact extremes branch.2.1 branch.2.2 enclosed

end MathTS.Num.Interval.Rounding
