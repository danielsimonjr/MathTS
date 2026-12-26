import Cache.Hashing
open Cache Cache.IO Cache.Hashing

/- Resolve only the selected imports. The network-free unpack pass sees a
   read-only directory containing the reviewed, revision-specific keys. -/
def main (args : List String) : IO Unit := CacheM.run do
  let mode :: requested := args | throw (IO.userError "expected operation and modules")
  let roots ← parseArgs ("get" :: requested)
  let memo ← getHashMemo roots
  let hashes ← memo.filterByRootModules roots.keys
  match mode with
  | "keys" =>
    for (_, hash) in hashes.toList do
      IO.println hash.asLTar
  | "unpack" => unpackCache hashes false
  | _ => throw (IO.userError "unknown operation")
