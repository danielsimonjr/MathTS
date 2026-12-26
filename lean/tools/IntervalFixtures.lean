import MathTS.Num.Interval

open MathTS.Num.Interval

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

private def request (line : String) : Option String := do
  let [a,b,c,d] ← (line.splitOn " ").mapM word | none
  let [l,r,s,t] ← [a,b,c,d].mapM toRat | none
  guard (l ≤ r ∧ s ≤ t)
  let u : Box := ⟨a,b⟩
  let v : Box := ⟨c,d⟩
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
