# Lean function reference

**`extractLean` and `extractLeanProofs` run outside code.** Review the input and use
an isolated machine before granting consent. Reading a saved extraction and
generating theorem source require neither Lean nor permission to execute code.

## Private 0.1.x contract

Within this private workspace, patch releases preserve the call forms,
result fields and meanings below for the supported inputs. A breaking change
requires a new minor version. Callers should accept extra fields. Exact
formatting, factor order, generated identifiers, diagnostic messages and
whether a particular proof finishes within its budget can change. Regenerate
proposals after an upgrade. Do not treat generated text as a wire format.

The compatible subset covers rational polynomial identities with integer
literals (`factor` and `expand`), their single-claim checker, and schema-v1
statement reading. Other certificate families, low-level exporters, definition
translation, live extraction, batch checking and workbook commands are
experimental. The [guide](../api/lean.md) walks through both directions.

### leanCertificate(operation, input)

Import from `@danielsimonjr/mathts-lean`. Pass `'factor'` or `'expand'` and a
MathTS polynomial string of at most 4096 characters. Use integer coefficients,
variables, sums, differences, products and nonnegative integer literal powers.
The parser, symbolic operation and exporter must all accept the expression.
Unsupported terms and resource limit violations throw.

The result carries `operation`, `input`, the symbolic result string `result`,
the theorem `name`, its `statement` and Lean `source`, a list of `hypotheses`
and a `variables` array mapping each MathTS `name` to its `lean` binder.
The claim says the input minus the result equals zero over Rat. It makes no
claim about canonical form or irreducibility. Source generation alone supplies
no verification status.

### checkLean(proposal)

Import from `@danielsimonjr/mathts-lean/node`. Pass the proposal returned by
`leanCertificate`. The checker recomputes the result and theorem and runs
an isolated comparator. Use the returned `statement` and `hypotheses` when
displaying the result. The promise resolves with these fields and a `status`.

- `proved` requires matching the expected statement, checking permitted axioms
  and successful kernel replay.
- `not proved` and `timed out` leave the claim unresolved. Neither establishes
  a counterexample.

A mismatched result, source or statement, or a missing toolchain can reject
the promise. Treat exceptions as unverified. The checker needs Linux,
bubblewrap and `LEAN_SYSROOT` pointing to a trusted Lean 4.37.1 installation.

### readLean(json)

Import from `@danielsimonjr/mathts-lean`. Supply a JSON string containing
a schema-v1 extraction. The reader validates the schema, binder scope,
resource limits and axiom policy before returning `names: string[]` and
`toText(name: string): string`. Pass the full declaration name. Invalid input
and unknown names throw. Rendered statements are for inspection. No imported
proof is replayed.

## Experimental reader operations

- `readLean(json, { repository, commit, license }).toTypeScript(name)` emits
  source for a supported definition. Provide all three provenance strings
  and review the output before use. Omitting provenance disables translation.
- `extractLean({ source, module, decl, allowExternalCode: true, dependencies? })`
  from the Node subpath executes external code. Supply a reviewed source
  directory, a module basename without `.lean` and the full declaration name.
  The promise resolves to validated extraction data. Serialize it with
  `JSON.stringify` for `readLean`.

## Proof rendering

These experimental functions run without Lean in the package root.

- `renderLeanProof(json, name, format, { depth }?)` accepts proof event JSON
  or a schema-v1 extraction, the full theorem name and `'mathml'` or `'latex'`.
  It returns `name`, `format`, `content`, `status`, `stepCount`, `collapsed`
  and `outlineReason`. Only visible tactics count as steps. An elaborated term
  can be present when the reason says no tactics were recorded. Missing names,
  definitions, malformed documents and unapproved axioms are rejected.
- `parseLeanProofs(json, { depth, decl }?)` validates a Lean 4.37.1 event file.
  An optional comma-separated `decl` requires the same names in the same order.
  Each record has a name, statement, optional term, status, format, outline
  and reason for any absent outline. Source strings are untrusted.

Both calls accept a display depth of 1 to 12, default 4. The reader checks
all events, including hidden branches. A document can contain up to 2 MiB,
eight theorem records and 256 events nested up to 32 levels. A rendered table
is limited to 4,096 rows and a budget of 4,194,304 UTF-16 units for its rows.

The renderer typesets standard operators and binders from Lean's printed
goals. It retains unfamiliar syntax as text and keeps ambiguous arithmetic
such as division in infix form. The declaration-only path uses the typed
statement renderer and its arithmetic notes. A printed `no goals` describes an
elaboration event. The status of source events remains `unchecked`.

The Node subpath exports `extractLeanProofs({ source, module, decl, allowExternalCode: true })`.
It runs a reviewed standalone module in the [isolated extractor](../../lean/tools/Extract/README.md)
and resolves to a validated JSON **string** with all event depths. Pass this
string directly to either function above. The [guide](../api/lean.md#render-a-proof)
shows both live extraction and offline rendering.

## Package checks

The public export lock excludes private packages. The consumer entry policy
marks `/node` as Node-only. After building the Lean workspace and dependencies,
run `node --test lean/scripts/check-private-consumer.mjs` on Linux. It packs
the private workspace, links local dependencies in a temporary directory,
checks browser declarations without Node types, and compiles and runs a strict
Node consumer. Its failure cases deliberately run without a Lean toolchain.
The separate Lean workflow exercises actual replay.
