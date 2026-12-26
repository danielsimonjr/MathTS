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

end LeanTranslation

open Lean LeanTranslation

private def row {α : Type} [ToString α] (name : String) (x y result : α) : Json :=
  Json.mkObj [("name", toJson ("LeanTranslation." ++ name)),
    ("args", toJson [toString x, toString y]), ("value", toJson (toString result))]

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
  IO.println (Json.arr rows).compress
