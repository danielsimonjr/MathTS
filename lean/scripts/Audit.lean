import Lean
open Lean

def main (args : List String) : IO Unit := do
  initSearchPath (← findSysroot)
  let names := args.toArray.map String.toName
  let env ← importModules (names.map fun n => { module := n }) {} (level := .private)
  let audit : CoreM Unit := do
    for name in names do
      let idx := env.header.moduleNames.idxOf name
      if idx >= env.header.moduleData.size then throwError "missing module {name}"
      for c in env.header.moduleData[idx]!.constants do
        for ax in ← collectAxioms c.name do
          unless [`propext, `Classical.choice, `Quot.sound].contains ax do
            throwError "unexpected axiom {ax} in {c.name}"
        if c.isTheorem then
          IO.println (Json.compress (toJson #[name.toString, c.name.toString, reprStr c.type]))
  discard <| audit.toIO {fileName := "Audit", fileMap := default} {env}
