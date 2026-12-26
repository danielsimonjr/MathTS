import Init.Data.Float.Model

/- Operation-tree model of core/src/numeric/stable.ts for array slices
   [start, start + n). The source rounds half the length down to a multiple
   of eight for safe integer lengths. The model uses natural indices throughout. -/
namespace MathTS.Num.Stable

inductive Tree where
  | zero
  | input (index : Nat)
  | plus (left right : Tree)

def Tree.count (i : Nat) : Tree → Nat
  | .zero => 0
  | .input k => if i = k then 1 else 0
  | .plus a b => a.count i + b.count i

def Tree.eval {α : Type} (zero : α) (add : α → α → α) (read : Nat → α) : Tree → α
  | .zero => zero
  | .input k => read k
  | .plus a b => add (a.eval zero add read) (b.eval zero add read)

abbrev Lanes := Nat → Tree

def update (lanes : Lanes) (lane index : Nat) : Lanes :=
  fun j => if j = lane then .plus (lanes j) (.input index) else lanes j

def combine (s : Lanes) : Tree :=
  .plus (.plus (.plus (.plus (s 0) (s 1)) (.plus (s 2) (s 3)))
               (.plus (.plus (s 4) (s 5)) (.plus (s 6) (s 7)))) (s 8)

-- The first eight lanes take whole groups. Lane 8 is the sequential tail.
def block (start n : Nat) : Nat → Lanes
  | 0 => fun _ => .zero
  | j + 1 => update (block start n j) (if j < n - n % 8 then j % 8 else 8) (start + j)

def half (n : Nat) := n / 2 - (n / 2) % 8

theorem pairwiseSum_split (n : Nat) (h : 128 < n) :
    0 < half n ∧ half n < n ∧ half n % 8 = 0 := by
  unfold half
  omega

def pairwiseTree (start n : Nat) : Tree :=
  if n ≤ 128 then combine (block start n n)
  else .plus (pairwiseTree start (half n)) (pairwiseTree (start + half n) (n - half n))
termination_by n
decreasing_by all_goals unfold half; omega

theorem pairwiseSum_update (s : Lanes) (lane index i : Nat) (h : lane ≤ 8) :
    (combine (update s lane index)).count i =
      (combine s).count i + (if i = index then 1 else 0) := by
  have cases : lane = 0 ∨ lane = 1 ∨ lane = 2 ∨ lane = 3 ∨ lane = 4 ∨
      lane = 5 ∨ lane = 6 ∨ lane = 7 ∨ lane = 8 := by omega
  rcases cases with rfl | rfl | rfl | rfl | rfl | rfl | rfl | rfl | rfl
  all_goals simp [combine, update, Tree.count] <;> omega

theorem pairwiseSum_block (start n j i : Nat) :
    (combine (block start n j)).count i =
      if start ≤ i ∧ i < start + j then 1 else 0 := by
  induction j with
  | zero => simp [block, combine, Tree.count]
  | succ j ih =>
    rw [block, pairwiseSum_update _ _ _ _ (by split <;> omega), ih]
    split <;> split <;> split <;> omega

theorem pairwiseSum_exactly_once (start n i : Nat) :
    (pairwiseTree start n).count i =
      if start ≤ i ∧ i < start + n then 1 else 0 := by
  induction n using Nat.strongRecOn generalizing start with
  | ind n ih =>
    rw [pairwiseTree]
    split
    · exact pairwiseSum_block start n n i
    · have hs := pairwiseSum_split n (by omega)
      rw [Tree.count, ih (half n) hs.2.1, ih (n - half n) (by omega)]
      split <;> split <;> split <;> omega

variable {α : Type}

def pairwiseSum (zero : α) (add : α → α → α) (read : Nat → α) (start n : Nat) : α :=
  (pairwiseTree start n).eval zero add read

def checkedAdd (add : α → α → α) (a b : Option α) : Option α := do
  return add (← a) (← b)

def pairwiseSumChecked (zero : α) (add : α → α → α) (read : Nat → Option α) (n : Nat) :=
  (pairwiseTree 0 n).eval (some zero) (checkedAdd add) read

theorem pairwiseSumChecked_tree (zero : α) (add : α → α → α) (read : Nat → α) (t : Tree) :
    t.eval (some zero) (checkedAdd add) (fun i => some (read i)) = some (t.eval zero add read) := by
  induction t with
  | zero | input => rfl
  | plus _ _ left right => rw [Tree.eval, left, right]; rfl

theorem pairwiseSumChecked_same (zero : α) (add : α → α → α) (read : Nat → α) (n : Nat) :
    pairwiseSumChecked zero add (fun i => some (read i)) n =
      some (pairwiseSum zero add read 0 n) :=
  pairwiseSumChecked_tree zero add read _

structure Operations (α : Type) where
  zero : α
  one : α
  nan : α
  inf : α
  add : α → α → α
  sub : α → α → α
  mul : α → α → α
  div : α → α → α
  abs : α → α
  sqrt : α → α
  isZero : α → Bool
  isNaN : α → Bool
  isInf : α → Bool
  le : α → α → Bool
  lt : α → α → Bool

def neumaierSum (ops : Operations α) (xs : Array α) : α := Id.run do
  let mut sum := ops.zero
  let mut c := ops.zero
  for x in xs do
    let t := ops.add sum x
    let err := if ops.le (ops.abs x) (ops.abs sum)
      then ops.add (ops.sub sum t) x else ops.add (ops.sub x t) sum
    c := ops.add c err
    sum := t
  return ops.add sum c

def norm2 (ops : Operations α) (xs : Array α) : α := Id.run do
  let mut scale := ops.zero
  let mut ssq := ops.one
  let mut nan := false
  for x in xs do
    if ops.isZero x then continue
    if ops.isNaN x then
      nan := true
      continue
    let ax := ops.abs x
    if ops.isInf ax then return ops.inf
    if ops.lt scale ax then
      let r := ops.div scale ax
      ssq := ops.add ops.one (ops.mul (ops.mul ssq r) r)
      scale := ax
    else
      let r := ops.div ax scale
      ssq := ops.add ssq (ops.mul r r)
  if nan then return ops.nan
  return if ops.isZero scale then ops.zero else ops.mul scale (ops.sqrt ssq)

abbrev F := Float.Model

def modelOps : Operations F where
  zero := Float.Model.ofNat 0
  one := Float.Model.ofNat 1
  nan := Float.Model.nan
  inf := Float.Model.inf
  add := (· + ·)
  sub := (· - ·)
  mul := (· * ·)
  div := (· / ·)
  abs := Float.Model.abs
  sqrt := Float.Model.sqrt
  isZero := (· == Float.Model.ofNat 0)
  isNaN := Float.Model.isNaN
  isInf := Float.Model.isInf
  le := fun a b => decide (a ≤ b)
  lt := fun a b => decide (a < b)

def cancellation : Array F := #[Float.Model.ofNat 10000000000000000, modelOps.one,
  -(Float.Model.ofNat 10000000000000000)]

set_option maxHeartbeats 4000000 in
theorem neumaierSum_cancellation :
    (neumaierSum modelOps cancellation).toBits = (Float.Model.ofNat 1).toBits := by
  decide +kernel

set_option maxHeartbeats 4000000 in
theorem pairwiseSum_cancellation :
    (pairwiseSum modelOps.zero modelOps.add (fun i => cancellation[i]!) 0 3).toBits = 0 := by
  decide +kernel

set_option maxHeartbeats 4000000 in
theorem naiveSum_cancellation :
    (cancellation.foldl modelOps.add modelOps.zero).toBits = 0 := by
  decide +kernel

-- Exact magnitude in units of the smallest positive subnormal.
def norm2Units (x : F) : Nat :=
  let bits := x.abs.toBits.toNat
  let exponent := bits / 2^52
  let fraction := bits % 2^52
  if exponent = 0 then fraction else (2^52 + fraction) * 2^(exponent - 1)

def norm2Midpoint : Nat := (2^54 - 1) * 2^2044

def norm2Model (xs : Array F) : F :=
  let estimate := norm2 modelOps xs
  let largest := Float.Model.ofBits 0x7fefffffffffffff
  if largest ≤ estimate && xs.all Float.Model.isFinite then
    let squares := xs.foldl (fun s x => s + norm2Units x ^ 2) 0
    if squares < norm2Midpoint^2 then largest else Float.Model.inf
  else estimate

def norm2Boundary : Array F :=
  #[Float.Model.ofBits 0x7fefb77f2dd3987f, Float.Model.ofBits 0x7fc0fdf662a61640]

theorem norm2Boundary_exact :
    norm2Units norm2Boundary[0]! ^ 2 + norm2Units norm2Boundary[1]! ^ 2 =
      norm2Units (Float.Model.ofBits 0x7fefffffffffffff) ^ 2 := by decide +kernel

set_option maxHeartbeats 4000000 in
theorem norm2Boundary_corrected :
    (norm2 modelOps norm2Boundary).isInf = true ∧
    (norm2Model norm2Boundary).toBits = 0x7fefffffffffffff := by decide +kernel

end MathTS.Num.Stable
