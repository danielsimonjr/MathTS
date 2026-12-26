import Lean.Data.Json

namespace LeanTranslation

def natSub (x y : Nat) : Nat := x - y
def natDiv (x y : Nat) : Nat := x / y
def natMod (x y : Nat) : Nat := x % y
def intDiv (x y : Int) : Int := x / y
def intMod (x y : Int) : Int := x % y
def intArithmetic (x y : Int) : Int := x * 2 + y - 1
def boolAnd (x y : Bool) : Bool := x && y
def natGuard (x y : Nat) (_h : x < y) : Nat := y - x

def ratDiv (x y : Rat) : Rat := x / y
def ratArithmetic (x y : Rat) : Rat := x * 2 + y - 1
def finAdd (x y : Fin 7) : Fin 7 := x + y
def finSub (x y : Fin 7) : Fin 7 := x - y
def finMul (x y : Fin 9007199254740997) : Fin 9007199254740997 := x * y
def tri : Nat → Nat
  | 0 => 0
  | n + 1 => tri n + (n + 1)
theorem natSwap (x y : Nat) (_h : x < y) : x + y = y + x := Nat.add_comm x y

def clampI (lo hi x : Int) (_h : lo ≤ hi) : Int :=
  if x < lo then lo else if hi < x then hi else x

def natDistance (x y : Nat) : Nat := if x ≤ y then y - x else x - y

def natSafe (x y : Nat) : Nat := if y = 0 then x else x / y

def descending (x y : Int) (_h : y < x) : Int := x - y
def guardedDiv (x y : Int) (_h : y ≠ 0) : Int := x / y

def piecewise (x y : Int) : Bool := if x ≤ y then true else false

def ratWhen (x y : Rat) (n : Nat) : Rat := if n = 0 then x else x / y

def qInt (q : Rat) : Nat → Rat
  | 0 => 0
  | n + 1 => 1 + q * qInt q n

def earlier (x y : Nat) : Bool := if x < y then true else false
def mismatch (x y : Int) : Nat := if x = y then 0 else 1
def natGuarded (x y : Nat) (_h : x ≤ y) : Nat := y - x

theorem qInt_geom (q : Rat) (n : Nat) (hq : q ≠ 1) :
    qInt q n = (q ^ n - 1) / (q - 1) := by
  have h : qInt q n * (q - 1) = q ^ n - 1 := by
    induction n with
    | zero => simp [qInt]; grind
    | succ n ih =>
      rw [qInt, Rat.pow_succ]
      grind
  have hn : q - 1 ≠ 0 := by grind
  rw [← h, Rat.mul_div_cancel hn]

end LeanTranslation

open Lean LeanTranslation

private def row {α : Type} [ToString α] (name : String) (x y result : α) : Json :=
  Json.mkObj [("name", toJson ("LeanTranslation." ++ name)),
    ("args", toJson [toString x, toString y]), ("value", toJson (toString result))]

private def ratRow (name : String) (x y z : Rat) : Json :=
  let pair := fun (r : Rat) => toString r.num ++ "/" ++ toString r.den
  row name (pair x) (pair y) (pair z)

def main : IO Unit := do
  let mut rows := #[]
  for (x,y) in ([(3,5), (0,0), (8,0), (13,3), (9007199254740997,9)] : List (Nat × Nat)) do
    rows := rows.push (row "natSub" x y (natSub x y))
    rows := rows.push (row "natDiv" x y (natDiv x y))
    rows := rows.push (row "natMod" x y (natMod x y))
    if h : x < y then rows := rows.push (row "natGuard" x y (natGuard x y h))
  for (x,y) in ([(7,3), (-7,3), (7,-3), (-7,-3), (-5,0), (0,0),
                 (-9007199254740999,11), (9007199254740997,-4)] : List (Int × Int)) do
    rows := rows.push (row "intDiv" x y (intDiv x y))
    rows := rows.push (row "intMod" x y (intMod x y))
    rows := rows.push (row "intArithmetic" x y (intArithmetic x y))
  for x in [false,true] do
    for y in [false,true] do
      rows := rows.push (row "boolAnd" x y (boolAnd x y))
  for (x,y) in ([(1,0), (0,0), (2/3,5/7), (-7/3,-1/2),
                  (9007199254740997/9, -1/11)] : List (Rat × Rat)) do
    rows := rows.push (ratRow "ratDiv" x y (ratDiv x y))
    rows := rows.push (ratRow "ratArithmetic" x y (ratArithmetic x y))
  for i in [:7] do
    for j in [:7] do
      let x : Fin 7 := Fin.ofNat 7 i
      let y : Fin 7 := Fin.ofNat 7 j
      rows := rows.push (row "finAdd" i j (finAdd x y).val)
      rows := rows.push (row "finSub" i j (finSub x y).val)
  for (i,j) in ([(0,1), (9007199254740996,9007199254740996), (9007199254740993,11)] :
                  List (Fin 9007199254740997 × Fin 9007199254740997)) do
    rows := rows.push (row "finMul" i.val j.val (finMul i j).val)
  for x in [0,1,2,10,100,999] do
    rows := rows.push (Json.mkObj [("name", toJson "LeanTranslation.tri"),
      ("args", toJson [toString x]), ("value", toJson (toString (tri x)))])
  -- The seeded property checker discards inputs outside the theorem's domain.
  let mut seed : Nat := 3046
  let mut checked : Nat := 0
  for _ in [:128] do
    seed := (1664525 * seed + 1013904223) % 4294967296
    let x := seed / 4096
    seed := (1664525 * seed + 1013904223) % 4294967296
    let y := seed / 4096
    if x < y then
      unless x + y == y + x do throw (IO.userError "swap failed")
      checked := checked + 1
  rows := rows.push (row "natSwap" "3046" "128" (toString checked ++ "/" ++ toString (128-checked)))
  let mut rng : Nat := 3046
  let mut pairs : Array (Int × Int) := #[(0,0), (-7,3), (7,-3), (-7,-3),
    (9007199254741001,3), (-9007199254741001,0), (0,9007199254741001)]
  for _ in [:14] do
    rng := (1664525 * rng + 1013904223) % 4294967296
    let x := Int.ofNat (rng % 101) - 50
    rng := (1664525 * rng + 1013904223) % 4294967296
    pairs := pairs.push (x, Int.ofNat (rng % 101) - 50)
  for (x,y) in pairs do
    let n := x.natAbs
    let m := y.natAbs
    rows := rows.push (row "natDistance" n m (natDistance n m))
    rows := rows.push (row "natSafe" n m (natSafe n m))
    rows := rows.push (row "earlier" (toString n) (toString m) (toString (earlier n m)))
    rows := rows.push (row "mismatch" (toString x) (toString y) (toString (mismatch x y)))
    if h : n ≤ m then rows := rows.push (row "natGuarded" n m (natGuarded n m h))
    rows := rows.push (row "piecewise" (toString x) (toString y) (toString (piecewise x y)))
    if h : y < x then rows := rows.push (row "descending" x y (descending x y h))
    if h : y ≠ 0 then rows := rows.push (row "guardedDiv" x y (guardedDiv x y h))
    if h : x ≤ y then
      for z in [x-1,x,y,y+1,0] do
        rows := rows.push (Json.mkObj [("name", toJson "LeanTranslation.clampI"),
          ("args", toJson [toString x, toString y, toString z]),
          ("value", toJson (toString (clampI x y z h)))])
  let frac := fun (r : Rat) => toString r.num ++ "/" ++ toString r.den
  for (x,y) in ([(2/3,-1/7), (1,1), (0,0), (-5/9,0), (9007199254740997/11,1)] : List (Rat × Rat)) do
    for n in [0,1,2,5,12] do
      rows := rows.push (Json.mkObj [("name", toJson "LeanTranslation.ratWhen"),
        ("args", toJson [frac x, frac y, toString n]),
        ("value", toJson (frac (ratWhen x y n)))])
      rows := rows.push (row "qInt" (frac x) (toString n) (frac (qInt x n)))
  IO.println (Json.arr rows).compress
