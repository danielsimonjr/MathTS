import MathTS.Struct.Chunk

open MathTS.Struct.Chunk

-- One numeric request per line. No user input is parsed as Lean source.
def main : IO Unit := do
  let stdin ← IO.getStdin
  repeat
    let line ← stdin.getLine
    if line.isEmpty then break
    let [some n, some wanted, some cap, some lower, some mode] :=
      (line.trimAscii.toString.splitOn " ").map String.toNat?
      | throw (IO.userError "Expected n wanted cap lower mode")
    let p := planChunks n wanted cap lower (mode == 1)
    IO.println (String.intercalate " " ((List.range (p.count + 1)).map fun i => toString (p.edge i)))
