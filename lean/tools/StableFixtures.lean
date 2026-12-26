import MathTS.Num.Stable

open MathTS.Num.Stable

private def bits (x : F) : String :=
  if x.isNaN then "NaN" else x.toBits.toBitVec.toHex

private def word (token : String) : Option F := do
  let n ← token.toNat?
  guard (n < 2^64)
  return Float.Model.ofBits n.toUInt64

private def request (line : String) : Option String := do
  let s :: e :: shiftBits :: data := line.splitOn " " | none
  let start ← s.toNat?
  let stop ← e.toNat?
  let shift ← word shiftBits
  let xs := (← data.mapM word).toArray
  guard (start ≤ stop && stop ≤ xs.size && xs.size ≤ 10000)
  let read := fun (i : Nat) => xs[i]!
  let shifted := if modelOps.isZero shift then read else fun i => read i - shift
  let full := pairwiseSum modelOps.zero modelOps.add read 0 xs.size
  let checked ← pairwiseSumChecked modelOps.zero modelOps.add (fun i => some (read i)) xs.size
  let part := pairwiseSum modelOps.zero modelOps.add shifted start (stop - start)
  return String.intercalate " " ([full, checked, part, neumaierSum modelOps xs, norm2Model xs].map bits)

def main : IO Unit := do
  let stdin ← IO.getStdin
  repeat
    let line ← stdin.getLine
    if line.isEmpty then break
    let some result := request line.trimAscii.toString | throw (IO.userError "invalid stable fixture")
    IO.println result
