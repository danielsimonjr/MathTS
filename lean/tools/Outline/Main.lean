import Lean
open Lean Elab

/- A source-level view only. Compiled theorems do not preserve these tactic events. -/
private def outline (tree : InfoTree) (target : Name) (count : IO.Ref Nat) : IO (List Json) := do
  let result ← tree.visitM (postNode := fun ctx info _ (xs : List (Option (List Json))) => do
    let children := (xs.filterMap id).flatten
    let .ofTacticInfo t := info | return children
    unless ctx.parentDecl? == some target do return children
    let some range := t.stx.getRange? true | return children
    let kind := t.stx.getKind.toString
    unless kind == "Lean.calcTactic" || (kind.startsWith "Lean.Parser.Tactic." &&
      !kind.startsWith "Lean.Parser.Tactic.tacticSeq") do return children
    let n ← count.get
    if n >= 256 then throw (IO.userError "tactic count limit")
    count.set (n+1)
    let text := range.start.extract ctx.fileMap.source range.stop
    let before ← ({ctx with mctx := t.mctxBefore} : ContextInfo).ppGoals t.goalsBefore
    let after ← ({ctx with mctx := t.mctxAfter} : ContextInfo).ppGoals t.goalsAfter
    return [Json.mkObj [("tactic",toJson text), ("line",toJson (ctx.fileMap.toPosition range.start).line),
      ("kind", toJson kind), ("before", toJson before.pretty.trimAscii.toString),
      ("after",toJson after.pretty.trimAscii.toString), ("children",toJson children)]])
  return result.getD []

private def inspectTheorem (state : Command.State) (target : Name) (count : IO.Ref Nat) : IO Json := do
  let env := state.env
  let some (.thmInfo thm) := env.find? target | throw (IO.userError "expected a theorem")
  if (env.getModuleIdxFor? target).isSome then throw (IO.userError "expected a local theorem")
  let audit : MetaM String := do
    for ax in ← collectAxioms target do
      unless [`propext,`Classical.choice,`Quot.sound].contains ax do
        throwError "unapproved axioms for {target}"
    return (← Meta.ppExpr (← getConstInfo target).type).pretty
  let (statement,_,_) ← audit.toIO {fileName := "Outline", fileMap := default} {env}
  let mut steps := #[]
  for tree in state.infoState.trees do
    steps := steps ++ (← outline tree target count).toArray
  let row := [("name",toJson target.toString),("statement", toJson statement),
    ("steps",Json.arr steps)]
  if !steps.isEmpty then return Json.mkObj row
  -- Term proofs have no tactic events. Show Lean's elaborated expression
  -- without attributing invented tactic steps or source locations to it.
  let pretty : MetaM String := withOptions (fun o => o.setBool `pp.proofs true) do
    return (← Meta.ppExpr thm.value).pretty
  let (term, _, _) ← pretty.toIO {fileName := "Outline", fileMap := default} {env}
  return Json.mkObj (("term", toJson term) :: row)

unsafe def main (args : List String) : IO Unit := do
  let [modName, decl] := args | throw (IO.userError "expected module and declaration")
  initSearchPath (← findSysroot)
  enableInitializersExecution
  let fileName := modName ++ ".lean"
  let input := Parser.mkInputContext (← IO.FS.readFile fileName) fileName
  let (header, parserState, messages) ← Parser.parseHeader input
  let opts := Elab.async.set {} false
  let (env, messages) ← processHeader header opts messages input (mainModule := modName.toName)
  let state ← IO.processCommands input parserState (Command.mkState env messages opts)
  if state.commandState.messages.hasErrors then throw (IO.userError "source did not elaborate")
  let count ← IO.mkRef 0
  let rows ← (decl.splitOn ",").mapM fun name => inspectTheorem state.commandState name.toName count
  let text := (Json.mkObj [("leanVersion",toJson Lean.versionString), ("rows", toJson rows)]).compress
  if text.utf8ByteSize > 2097152 then throw (IO.userError "output size limit")
  IO.println text
