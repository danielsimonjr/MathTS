import MathTS.Num.IntervalProduct

open MathTS.Num.Interval
open MathTS.Num.Interval.Rounding

-- A missing final increment loses the smallest step at zero. A failed
-- relative shift at one cannot be repaired by the final tiny addition.
example : ¬ Trace 0 0 least 0 (some 0) (some 0) := by decide +kernel
example : ¬ Trace 1 1 unit unit (some 1) (some 1) := by decide +kernel
example : ¬ Rounds zero least := by decide +kernel
example : ¬ Root (Float.Model.ofNat 1) 2 := by decide +kernel

private def word (token : String) : Option F := do
  let n ← token.toNat?
  guard (n < 2^64)
  return Float.Model.ofBits n.toUInt64

private def showBox (box : Box) : Option String := do
  guard (box.lo ≤ box.hi && box.lo < inf && box.hi > -inf)
  return box.lo.toBits.toBitVec.toHex ++ " " ++ box.hi.toBits.toBitVec.toHex

private def check (box : Box) (vs : List Rat) : Option String := do
  guard (vs.all fun v => decide (box.bounds.contains v))
  showBox box

-- The branch before #3064 preserved nonfinite endpoints. The rational
-- projection alone would misread both infinities as missing bounds.
private def oldOutward (lo hi : F) : Box :=
  ⟨if lo.isFinite then stepDown lo else lo, if hi.isFinite then stepUp hi else hi⟩

example : check (oldOutward (largest+largest) (largest+largest)) [limit+limit] = none := by
  decide +kernel
example : check (oldOutward (-largest-largest) (-largest-largest)) [-limit-limit] = none := by
  decide +kernel
example : (check (outward (largest+largest) (largest+largest)) [limit+limit]).isSome := by
  decide +kernel
example : (check (outward (-largest-largest) (-largest-largest)) [-limit-limit]).isSome := by
  decide +kernel

-- The exact sum 1 + 2^-53 lies halfway between 1 and its successor.
-- The retained bit is even, so the first rounding returns 1.
private def tie := Float.Model.ofNat 1 + Float.Model.ofBits 0x3ca0000000000000

example : (outward tie tie).bounds.contains (1 + 1/2^53) := by
  apply encloses
  apply rounds_dyadic (r := 1) (s := unit) (2^53 + 1) 1 _ _ _ _
    ((steps_iff tie 1 (by decide +kernel)).mpr _)
  all_goals decide +kernel

example : (outward (-tie) (-tie)).bounds.contains (-(1 + 1/2^53)) := by
  apply encloses
  apply rounds_dyadic (r := -1) (s := -unit) (2^53 + 1) 1 _ _ _ _
    ((steps_iff (-tie) (-1) (by decide +kernel)).mpr _)
  all_goals decide +kernel

-- The half-least product ties to zero. Its successor rounds to the least
-- positive subnormal. Multiplication stays exact above the normal threshold.
example : (Float.Model.ofBits 0x0008000000000000 * eps).toBits = 0 := by decide +kernel
example : (Float.Model.ofBits 0x0008000000000001 * eps).toBits = 1 := by decide +kernel
example : toRat (largest.abs * eps) = some (magnitude limit * unit) :=
  epsilon_exact largest limit (by decide +kernel) (by decide +kernel)
example : toRat ((-largest).abs * eps) = some (magnitude (-limit) * unit) :=
  epsilon_exact (-largest) (-limit) (by decide +kernel) (by decide +kernel)
example : Steps largest limit := (steps_iff largest limit (by decide +kernel)).mpr (by decide +kernel)
example : Steps (-largest) (-limit) :=
  (steps_iff (-largest) (-limit) (by decide +kernel)).mpr (by decide +kernel)

private theorem zeroTrace : GridTrace 0 0 least 0 (some 0) (some least) := by
  have atZero : OnGrid 0 0 0 := ⟨0,0,least,by decide +kernel⟩
  have another : OnGrid 0 0 least := ⟨0,0,least,by decide +kernel⟩
  have atLeast : OnGrid least least least := ⟨1,0,least,by decide +kernel⟩
  rw [GridTrace, Rat.zero_mul, Rat.add_zero, Rat.zero_add]
  refine ⟨atZero, another, ?_⟩
  intro u hu
  have eq : u = least := Option.some.inj (Option.mem_def.mp hu).symm
  subst u
  exact ⟨0,rfl,atZero,another,by rw [Rat.zero_add]; exact atLeast⟩

private theorem stepsAtZero : Steps zero 0 := by
  apply grid_steps zero 0 0 (by decide +kernel) (by decide +kernel) (by decide +kernel)
  · rw [show magnitude 0 = 0 by decide +kernel, show gap zero = least by decide +kernel,
        show toRat (zero + zero.abs * eps) = some 0 by decide +kernel,
        show toRat (upper zero) = some least by decide +kernel]
    exact zeroTrace
  · rw [show magnitude 0 = 0 by decide +kernel, show gap zero = least by decide +kernel,
        show ((toRat (zero - zero.abs * eps)).map Neg.neg) = some 0 by decide +kernel,
        show ((toRat (lower zero)).map Neg.neg) = some least by decide +kernel,
        show -(0 : Rat) = 0 by decide +kernel]
    exact zeroTrace

-- The least subnormal divided by two ties to zero.
example : (outward zero zero).bounds.contains (least / 2) := by
  apply encloses
  apply rounds_dyadic (r := 0) (s := least) 1 1 _ _ _ _ stepsAtZero
  all_goals decide +kernel

private def request (line : String) : Option String := do
  let [a,b,c,d] ← (line.splitOn " ").mapM word | none
  let [l,r,s,t] ← [a,b,c,d].mapM toRat | none
  guard (l ≤ r ∧ s ≤ t)
  let u : Box := ⟨a,b⟩
  let v : Box := ⟨c,d⟩
  -- Verify the executable hypotheses independently of the final enclosure tests.
  guard (Rounds (a + c) (l+s) ∧ Rounds (b + d) (r+t))
  guard (Rounds (a - d) (l-t) ∧ Rounds (b - c) (r-s))
  guard (Corners (fun m n => if m == zero || n == zero then zero else m*n)
    u v (l*s) (l*t) (r*s) (r*t))
  if t < 0 ∨ 0 < s then
    guard (Corners (fun m n => if n.isFinite then m/n else zero)
      u v (l/s) (l/t) (r/s) (r/t))
  if 0 ≤ l then
    guard (Root a.sqrt l ∧ Root b.sqrt r)
  guard (Center u l r)
  let sum ← check (u.add v) [l+s, r+t]
  let diff ← check (u.sub v) [l-t, r-s]
  let prod ← check (u.mul v) [l*s, l*t, r*s, r*t]
  let quot ← if t < 0 ∨ 0 < s then check (u.div v) [l/s, l/t, r/s, r/t] else some "-"
  let root ← if l < 0 then some "-" else do
    guard (decide (u.sqrt.bounds.enclosesSqrt l) && decide (u.sqrt.bounds.enclosesSqrt r))
    showBox u.sqrt
  let (center,radius) := u.centered
  let mid ← toRat center
  if !radius.isInf then
    let rad ← toRat radius
    guard (mid-l ≤ rad ∧ r-mid ≤ rad)
  let back ← check (fromCenter center radius) [l,r]
  return String.intercalate " " [sum,diff,prod,quot,root,center.toBits.toBitVec.toHex,
    radius.toBits.toBitVec.toHex,back]

def main : IO Unit := do
  let stdin ← IO.getStdin
  repeat
    let line ← stdin.getLine
    if line.isEmpty then break
    let some result := request line.trimAscii.toString |
      throw (IO.userError ("invalid interval or failed exact enclosure for " ++ line))
    IO.println result
