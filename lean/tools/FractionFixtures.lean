import MathTS.Num.FractionConversion

open MathTS.Num.Fraction

private def showRat (r : Option Rat) :=
  match r with
  | none => "error"
  | some x => toString x.num ++ "/" ++ toString x.den

private def request (line : String) : Option String := do
  match line.splitOn " " with
  | ["cf", n, d] =>
    let x ← make (← n.toInt?) (← d.toInt?)
    let terms := toContinuedFraction x
    return String.intercalate "," (terms.map toString) ++ " " ++ showRat (fromContinuedFraction terms)
  | ["float", bits, cap] =>
    let word ← bits.toNat?
    guard (word < 2^64)
    return showRat (fromNumber (Float.Model.ofBits word.toUInt64) (← cap.toNat?))
  | _ => none

def main : IO Unit := do
  let stdin ← IO.getStdin
  repeat
    let line ← stdin.getLine
    if line.isEmpty then break
    let some result := request line.trimAscii.toString |
      throw (IO.userError "invalid fraction fixture")
    IO.println result
