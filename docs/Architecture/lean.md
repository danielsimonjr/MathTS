# Optional Lean 4 integration

The private Lean workspace depends on core, expression and functions.
No workspace requires Lean. A future workbook integration can load it on demand.
The main entry handles trees and strings in the browser. The Node entry locates
an existing installation and executes code. Neither installs tools. We keep
the compiler out of WebAssembly because upstream's WASM job is disabled and
the pinned Linux toolchain alone expands to about 3.3 GB.

## Scope and evidence

The project in `lean/lake` uses core Lean only. A future Mathlib project needs
separate review (#3040). At publication, include the compiled TypeScript,
toolchain pin and `MathTS/Cert` lemmas. Leave CI, model proofs, build products
and the oracle out of the package.

A certificate checks one result under explicit hypotheses. A model proof
establishes a property of a Lean model. A differential test compares sampled
inputs. Generated TypeScript is translated and tested. None of these claims
by itself establishes correctness of the entire MathTS implementation.

The workflow runs Lake replay in a fresh network namespace with read-only
inputs. A separate build treats warnings as errors. The declaration audit
loads modules at private visibility and follows axiom dependencies for every
constant. Only `propext`, `Classical.choice` and `Quot.sound` are allowed.
Review `lean/scripts/theorems.json` with the source. Each row contains the
module, declaration and SHA-256 of its elaborated type representation,
including compiler-generated theorems. To review a changed hash, inspect
the corresponding type with `lake env lean --run ../scripts/Audit.lean MathTS.Cert.Identity`
from the trusted built project, substituting the relevant module.

The workflow, audit, inventory, project configuration and toolchain pin are
trusted review inputs. Keep them independent of generated solutions.
Certificates will additionally require a separately sandboxed comparator
run against a trusted generated challenge and its protected imports (#3029).
A missing sandbox, a timeout or an unchecked statement leaves a claim unverified.

## Semantic choices

| Operation                 | MathTS                                                     | Lean                                 | Translation rule                                                       |
| ------------------------- | ---------------------------------------------------------- | ------------------------------------ | ---------------------------------------------------------------------- |
| Zero division             | Numbers produce Infinity or NaN. Fraction division throws. | Rat returns zero.                    | Require every divisor to be nonzero. Use an explicit helper on import. |
| Natural subtraction       | Signed bigint                                              | Truncates at zero                    | Use a saturating helper on import.                                     |
| NaN                       | Several encodings, unequal to itself                       | Propositional equality is reflexive. | Compare by class.                                                      |
| Decimal 0.1               | Double or exact CAS rational                               | Type dependent                       | Choose interpretation explicitly.                                      |
| Double sin, exp, log, pow | Math library                                               | Opaque                               | State assumptions and avoid proof claims.                              |

## Toolchain changes

Use one version per pull request. Review the upstream archive name, platform
and SHA-256 against release metadata. Update the pin, installer, cache path
and examples together. Verify the downloaded bytes before extraction.
Regenerate the manifest, inspect all changed statements, rerun clean builds,
sandboxed checks including paranoid replay and negative fixtures, then review
the dependency graph. Each additional platform requires its own digest.

## Verification

Adding the optional Lean workspace must preserve the repository's existing
runtime cycle count. Check the dependency graph with
`repo-tools check . --docs=docs/Architecture`. The separate
`bun run check:browser-safety` check ensures that the Lean browser entry
cannot reach the Node process runner.

| Claim               | Value | Source                                                              |
| ------------------- | ----- | ------------------------------------------------------------------- |
| runtimeCircularDeps | 1     | `repo-tools map . --out=<tmp>`, statistics in dependency-graph.json |
