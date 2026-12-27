# MathTS Lean

Live extraction compiles and runs outside code. Grant consent only for
reviewed inputs in an isolated environment.

This package stays private. The [0.1.x function reference](../docs/reference/lean.md)
defines the patch-compatible certificate, checker and reader subset. The [API guide](../docs/api/lean.md)
describes term generation. See the [architecture decision](../docs/Architecture/lean.md)
for the evidence required to call a result verified.

The normal package build and tests use no Lean binaries. For a trusted local
checkout, install the release listed in `lake/lean-toolchain` yourself using
`elan toolchain install leanprover/lean4:v4.37.1`. Alternatively export
`LEAN_SYSROOT` pointing to a previously unpacked release. From the repository root:

- `bun run lean:build` builds core Lean modules with warnings fatal.
- `bun run lean:test` runs Lake's sandboxed checker on Linux with bubblewrap.
- `LEAN_SYSROOT=/path/to/lean-4.37.1-linux node lean/scripts/check.mjs`
  runs CI replay and declaration inventory checks on Linux.

## Result certificates

On Linux with bubblewrap and the pinned installation, run
`bun lean/scripts/check-certificates.mjs batch.json` from the repository root.
Set `LEAN_SYSROOT` to the installation. The checker accepts an array of data,
generates both modules from that data and checks their statements and proofs
with Lake. Never supply a Lean project or proof text as a certificate.

```json
[
  {
    "version": 1,
    "kind": "polynomial-identity",
    "call": { "fn": "casFactor", "args": ["x^2-1"], "result": "(x-1)*(x+1)" },
    "witness": {}
  }
]
```

The claim is equality of the parsed expressions over Rat wherever defined.
A certificate alone cannot establish that the result originated in a specific
binary, that a factorization is irreducible or that an expansion is canonical.
The seeded corpus in `lean/scripts/polynomials.mjs` records actual MathTS results.
For division or negative powers, supply one assignment satisfying all required
nonzero conditions, e.g. `{"x":"1/2"}`. Use encodeValue for literal strings starting
with a tilde. The CLI returns nonzero on any unresolved or failed item. A failed
proof can reflect a tactic limit. The reported rational counterexample, if found,
shows exactly where equality fails.

The chunk comparison (`bun lean/tools/check-chunk-model.ts`) requires lean on
PATH. The model proves contiguous nonempty coverage after normalization.
The comparison samples TypeScript option handling and materialization.

## Read declarations

Use the [standalone extractor](tools/Extract/README.md) to inspect a local
core Lean module. Rebuild the examples on Linux with the pinned toolchain.
The reader validates the version, binder scope and resource limits before
rendering. Inspection mode retains unapproved axiom dependencies for
diagnostics. Do not treat imported metadata as evidence of kernel replay.

```ts
import { parseLeanExtraction, renderLeanStatement } from '@danielsimonjr/mathts-lean';

const { declarations } = parseLeanExtraction(json);
for (const decl of declarations) {
  const { statement, notes, status } = renderLeanStatement(decl, 'markdown');
  console.log(statement, notes, status);
}
```

The statement renderer provides Markdown, LaTeX and MathML. See the separate [quantum topology
catalogue](tools/quantum/README.md) for proposed comparisons and source
licences. This catalogue is independent of the fixture checks.

## Display a Lean proof

Use `renderLeanProof` with saved proof events to show the theorem, tactics,
local hypotheses and goals, or a directly written proof term. Run this example
from the repository root after building the workspace.

```ts
import { readFileSync } from 'node:fs';
import { renderLeanProof } from '@danielsimonjr/mathts-lean';

const json = readFileSync('lean/tools/Outline/events.json', 'utf8');
const name = 'OutlineFixture.byCases';
const mathML = renderLeanProof(json, name, 'mathml');
const latex = renderLeanProof(json, name, 'latex');
console.log(mathML.stepCount, latex.stepCount); // 3 3
```

Use `.content` for the rendered document or fragment. Rendering saved data
never runs Lean and never certifies a proof. To collect events from a reviewed
Lean file, see the [proof rendering guide](../docs/api/lean.md#render-a-proof)
and [command-line examples](tools/Outline/README.md).

## Translate definitions

`translateLeanDefinitions(json, { repository, commit, license })` returns
TypeScript source and a map of exported names. Review the source before
using it. The library never evaluates generated code. The 25 fixture functions
are **translated and tested** against 416 results computed by Lean.
These comparisons establish agreement only on the sampled inputs.

- Nat and Int use bigint, with saturating Nat subtraction, Euclidean Int
  division and Lean's zero-divisor conventions. Boolean conjunction is supported.
- Nat and Int hypotheses can compare parameters and nonnegative literals
  using `<`, `≤`, `=` or `≠`. A failed hypothesis throws before evaluation.
  Ordinary `if` expressions support the first three relations with standard
  decision procedures. Only the selected arm executes. For example, `clampI`
  checks that the bounds are ordered before choosing a bound or the input.
  Dependent conditionals and custom decision procedures are unsupported.
- Rat uses `Fraction` from `@danielsimonjr/mathts-core` for addition,
  subtraction, multiplication and division. Generated division returns
  zero at a zero divisor. Direct `Fraction.divide` still throws there.
- Fin with a literal bound uses bigint, rejects inputs outside the
  half-open interval from zero to that bound, and reduces sums, differences
  and products exactly. The guard for Fin 0 rejects every input.
- For recursion over Nat, the extractor must supply a zero equation and
  a successor equation. Calls in the successor step must use the immediate
  predecessor. The supported signatures are `Nat → Nat` and `Rat → Nat → Rat`.
  The latter must preserve the rational parameter at every step. For example,
  `qInt` sums the first five powers starting at exponent zero for input
  `(2/3, 5)`, giving exactly `211/81`. The translation uses a loop with one accumulator. Runtime
  grows with the input and the cost of each arithmetic step.

For an extraction containing only Nat equality theorems, pass `'tests'`
as the third argument to generate property checks. Each exported check
draws 128 samples from seed 3046, discards those violating supported
Nat comparisons, and returns the checked and
discarded counts. It throws on a mismatch or an entirely discarded sample.
The guarded commutativity fixture checks 65 inputs and discards 63 in
both Lean and TypeScript. These samples give no general proof. No rewrite
rules are installed. Unsupported types, equations and instances stop
translation.
