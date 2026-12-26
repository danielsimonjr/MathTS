import Lean

open Lean Meta

namespace MathTS.Extract

abbrev Bindings := List (FVarId × Nat)

private def unsupported (e : Expr) : MetaM Json := do
  return Json.mkObj [("tag", "unsupported"), ("text", toJson (← ppExpr e).pretty)]

/-- Preserve all arguments, including type arguments and instance dictionaries.
    Local variables are matched by their kernel identity, never by display text. -/
private partial def tree (counter : IO.Ref Nat) (e : Expr)
    (scope : Bindings := []) (depth : Nat := 0) (display : Bool := false) : MetaM Json := do
  if depth > 64 then throwError "expression depth limit exceeded"
  match e.consumeMData with
  | .sort .zero => return Json.mkObj [("tag","const"), ("name","Prop")]
  | .const name _ => return Json.mkObj [("tag","const"), ("name",toJson name.toString)]
  | .lit (.natVal n) => return Json.mkObj [("tag","nat"), ("value",toJson (toString n))]
  | .fvar key =>
    let some id := scope.lookup key | throwError "unbound variable"
    return Json.mkObj [("tag","var"), ("id",toJson id)]
  | .forallE name domain body info | .lam name domain body info =>
    let id ← counter.get
    counter.set (id + 1)
    let domainTree ← tree counter domain scope (depth + 1) display
    let bodyTree ← withLocalDecl name info domain fun localVar =>
      tree counter (body.instantiate1 localVar) ((localVar.fvarId!,id) :: scope) (depth + 1) display
    return Json.mkObj [
      ("tag", if e.consumeMData.isForall then "forall" else "lambda"),
      ("name", toJson name.toString), ("id", toJson id),
      ("implicit", toJson (!info.isExplicit)), ("hypothesis", toJson (← isProp domain)),
      ("domain",domainTree), ("body",bodyTree)]
  | .app .. =>
    let fn := e.consumeMData.getAppFn
    let .const name _ := fn | return ← unsupported e
    let args := e.consumeMData.getAppArgs
    let info ← getFunInfoNArgs fn args.size
    if info.paramInfo.size != args.size then return ← unsupported e
    -- The display path cannot supply executable equations. Repeated implicit
    -- instance dictionaries can exceed the whole document budget on their own.
    let mut argTrees : Array Json := #[]
    for arg in args, param in info.paramInfo do
      let child ← if display && !param.binderInfo.isExplicit && arg.isApp then
          unsupported arg
        else
          tree counter arg scope (depth + 1) display
      argTrees := argTrees.push child
    let argTypes ← args.mapM fun arg => do return (← ppExpr (← inferType arg)).pretty
    return Json.mkObj [
      ("tag","app"), ("name",toJson name.toString), ("args",toJson argTrees),
      ("argumentTypes", toJson argTypes),
      ("implicit",toJson (info.paramInfo.map fun p => !p.binderInfo.isExplicit)),
      ("resultType",toJson (← ppExpr (← inferType e)).pretty)]
  | _ => unsupported e

private def kindOf (env : Environment) (c : ConstantInfo) : String :=
  match c with
  | .thmInfo _ => "theorem"
  | .defnInfo _ => "def"
  | .opaqueInfo _ => "opaque"
  | .inductInfo _ => if isStructure env c.name then "structure" else "inductive"
  | _ => "other"

private def computability (env : Environment) (c : ConstantInfo) : String :=
  -- Partial recursion is exposed as an opaque kernel declaration with a
  -- compiler-generated companion. Use its safety field, never the printed body.
  let companion := env.find? (Compiler.mkUnsafeRecName c.name)
  -- Terminating structural definitions also get a partial compiler companion.
  -- Only consult the companion when the kernel declaration itself is opaque.
  if c.isPartial || (c matches .opaqueInfo _) && companion.any (·.isPartial) then "partial"
  else if c.isUnsafe then "unknown"
  else if let .opaqueInfo _ := c then "opaque"
  else if isNoncomputable env c.name then "noncomputable"
  else if let .defnInfo _ := c then "computable"
  else "unknown"

private def equations (counter : IO.Ref Nat) (c : ConstantInfo) (mode : String) :
    MetaM (Option (Array Json) × Option String) := do
  if mode == "partial" || mode == "opaque" then return (none, some mode)
  unless c.isDefinition && !c.isUnsafe do return (none, some "no usable definition")
  let some eqns ← getEqnsFor? c.name | return (none, some "no equation lemmas")
  if eqns.isEmpty then return (none, some "no equation lemmas")
  let trees ← eqns.mapM fun name => do tree counter (← getConstInfo name).type
  return (some trees, none)

private def declaration (counter : IO.Ref Nat) (name : Name) (inspect display : Bool) : MetaM Json := do
  let env ← getEnv
  let c ← getConstInfo name
  let moduleName := (env.getModuleIdxFor? name).map fun i => env.header.moduleNames[i.toNat]!.toString
  let position := (← findDeclarationRanges? name).map fun r =>
    Json.mkObj [("line", toJson r.selectionRange.pos.line), ("column", toJson r.selectionRange.pos.column)]
  let doc ← findDocString? env name
  let axioms ← collectAxioms name
  let forbidden := axioms.filter fun a => ![`propext,`Classical.choice,`Quot.sound].contains a
  unless inspect || forbidden.isEmpty do throwError "unapproved axioms for {name}: {forbidden}"
  let status := if forbidden.contains `sorryAx then "unproved"
    else if forbidden.isEmpty then "unchecked" else "unverified"
  let mode := computability env c
  if display && !c.isTheorem then throwError "display mode requires a theorem"
  let typeTree ← tree counter c.type [] 0 display
  let (eqs, reason) ← equations counter c mode
  let fields := if isStructure env name then getStructureFields env name else #[]
  let ctors := match c with | .inductInfo d => d.ctors | _ => []
  let deps := c.getUsedConstantsAsSet.toArray.qsort Name.lt
  return Json.mkObj [
    ("name", toJson name.toString), ("kind", toJson (kindOf env c)), ("module",toJson moduleName),
    ("doc", toJson doc), ("position", toJson position), ("isInstance",toJson (← isInstance name)),
    ("computability",toJson mode), ("type",typeTree), ("equations",toJson eqs),
    ("equationReason",toJson reason), ("fields",toJson (fields.map Name.toString)),
    ("constructors",toJson (ctors.map Name.toString)), ("axioms",toJson (axioms.map Name.toString)),
    ("dependencies",toJson (deps.map Name.toString)), ("status",toJson status)]

/-- Follow same-module dependencies in stable breadth-first order. Imported
    libraries are boundaries of the standalone module mode. -/
private def closure (moduleName : Name) (names stops : List Name) : MetaM (List Name) := do
  let env ← getEnv
  let mut work := names.toArray
  let mut index := 0
  while index < work.size do
    let current := work[index]!
    index := index + 1
    if stops.contains current then continue
    let c ← getConstInfo current
    for dep in c.getUsedConstantsAsSet.toArray.qsort Name.lt do
      let some idx := env.getModuleIdxFor? dep | continue
      if env.header.moduleNames[idx.toNat]! == moduleName && !work.contains dep then
        if work.size >= 256 then throwError "dependency count limit exceeded"
        work := work.push dep
  return work.toList

def extract (moduleName : Name) (requested : List Name) (inspect : Bool)
    (follow : Bool) (stops : List Name) (display : Bool) : MetaM Json := do
  if requested.length > 256 then throwError "declaration count limit exceeded"
  let names ← if follow then closure moduleName requested stops else pure requested
  let counter ← IO.mkRef 0
  let result ← names.mapM fun name => declaration counter name inspect display
  return Json.mkObj [("schemaVersion",toJson 1), ("leanVersion",toJson Lean.versionString),
    ("declarations", toJson result)]

end MathTS.Extract

unsafe def main (args : List String) : IO Unit := do
  let [modName, requested, mode, follow, stop] := args | throw (IO.userError "expected module, names and mode")
  initSearchPath (← findSysroot)
  enableInitializersExecution
  let env ← importModules #[{module := modName.toName}] {} (loadExts := true) (level := .private)
  let names := (requested.splitOn ",").map String.toName
  let stops := if stop.isEmpty then [] else (stop.splitOn ",").map String.toName
  let job := MathTS.Extract.extract modName.toName names (mode == "inspect") (follow == "yes") stops (mode == "display")
  let (data, _, _) ← job.toIO
    { fileName := "Extract", fileMap := default } { env }
  let text := if mode == "display" then data.compress else data.pretty
  if text.utf8ByteSize > 2097152 then throw (IO.userError "output size limit")
  IO.println text
