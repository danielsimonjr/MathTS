namespace MathTS.Cert.IntegerMatrix

abbrev Matrix := List (List Int)

def shape (a : Matrix) (m n : Nat) : Bool :=
  a.length == m && a.all fun row => row.length == n

def width (a : Matrix) := (a[0]?.getD []).length

-- The surrounding shape checks guarantee that every accessed cell exists.
def entry (a : Matrix) (i j : Nat) : Int :=
  ((a[i]?.getD [])[j]?).getD 0

def product (a b : Matrix) (n : Nat) : Matrix :=
  a.map fun row => (List.range n).map fun j =>
    ((List.range row.length).map fun k => (row[k]?.getD 0) * entry b k j).sum

def identity (n : Nat) : Matrix :=
  (List.range n).map fun i => (List.range n).map fun j => if i == j then 1 else 0

def unimodular (u inv : Matrix) (n : Nat) : Bool :=
  shape u n n && shape inv n n &&
    product u inv n == identity n && product inv u n == identity n

def diagonal (s : Matrix) : List Int :=
  (List.range (min s.length (width s))).map fun i => entry s i i

def smithForm (s : Matrix) : Bool :=
  (List.range s.length).all fun i => (List.range (width s)).all fun j =>
    let x := entry s i j
    if i != j then x == 0
    else decide (0 ≤ x) && (i == 0 || decide (entry s (i-1) (i-1) ∣ x))

def smith (a u s v ui vi : Matrix) : Bool :=
  let m := a.length
  let n := width a
  shape a m n && shape s m n && unimodular u ui m && unimodular v vi n &&
    product (product u a n) v n == s && smithForm s

def normal (a u s v ui vi d : Matrix) (invariants : List Int) : Bool :=
  smith a u s v ui vi && s == d && diagonal d == invariants

def pivot (a : Matrix) (i : Nat) := (a[i]?.getD []).findIdx (· != 0)

def hermiteForm (r : Matrix) : Bool :=
  (List.range r.length).all fun i =>
    let j := pivot r i
    let p := entry r i j
    j == width r || (decide (0 < p) && (List.range i).all fun k =>
      pivot r k < j && decide (0 ≤ entry r k j ∧ entry r k j < p))

def hermite (a u r ui : Matrix) : Bool :=
  let m := a.length
  let n := width a
  shape a m n && shape r m n && unimodular u ui m &&
    product u a n == r && hermiteForm r

def bezout (a b g x y : Int) : Bool :=
  decide (x*a + y*b = g ∧ 0 ≤ g ∧ g ∣ a ∧ g ∣ b)

theorem bezout_correct (a b g x y : Int) (h : bezout a b g x y) :
    x*a + y*b = g ∧ 0 ≤ g ∧ g ∣ a ∧ g ∣ b := of_decide_eq_true h

end MathTS.Cert.IntegerMatrix
