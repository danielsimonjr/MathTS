# Lean 4 Integration and New Mathematics Packages: Plan

**Status**

The [workspace at `95043278`](https://github.com/danielsimonjr/MathTS/blob/9504327823a9e37a4c3067334c4110937bfb5469/package.json) has 24 packages. The Lean workspace, checker workflow and five new mathematics packages are still proposed. Three TypeScript fixes from the review have merged (section 8).

**Trackers**

[#3024](https://github.com/danielsimonjr/MathTS/issues/3024) covers Lean integration. [#3049](https://github.com/danielsimonjr/MathTS/issues/3049) covers the mathematics packages, which can proceed without Lean. Coordinate changes to existing package boundaries with [#3094](https://github.com/danielsimonjr/MathTS/issues/3094).

**Review history**

The original code, Lean and mathematics reviews on 2026-12-24 used `9fbed753b` or the preceding release. This revision checks the plan against `95043278` and the linked issues. Section 2 reports the original experiments.

## 1. Goals

1. **Write Lean.** MathTS turns expressions and results into Lean 4 source that Lean can check.
2. **Read Lean.** MathTS turns Lean definitions and theorems into MathTS functions, tests and readable mathematics.
3. **Lean as a package.** Both directions live in a new workspace package, `@danielsimonjr/mathts-lean`.
4. **Use an existing library.** [formal-math-library/quantum-topology](https://github.com/formal-math-library/quantum-topology) is the first large input for goal 2.
5. **New fields.** Add packages for fields of mathematics that MathTS does not cover.
6. **Check MathTS.** Use Lean in CI to test CAS results, numeric kernels and small algorithms.

A TypeScript proof assistant, Lean in WebAssembly and whole-library verification are outside the scope of this plan.

## 2. What was tested

The original review used Lean 4.37.1 on Linux in a scratch folder without Mathlib. These results describe prototypes. The independent replay and isolation checks in section 4.1 still need to run in CI.

| Test                                                                                                                                      | Result                                                                         |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 540 random results of `expand`, `factor`, `simplify`, `PolynomialExtendedGCD`, `PolynomialReduce` and related functions, accepted by Lean | 540/540 in 10 s on 4 cores                                                     |
| A planted wrong factorization, and `x/x = 1` without a condition                                                                          | both rejected                                                                  |
| One sum of squares, one Smith decomposition, one equational proof                                                                         | proved (first and last translated by hand)                                     |
| 200,000 double operations (`+ - * / sqrt`), V8 against Lean's float model                                                                 | 0 mismatches on the sample, comparing NaNs by class                            |
| An `#eval` line in a checked file                                                                                                         | ran and wrote a file: checking a file is code execution                        |
| Three Lean definitions (recursion on ℕ, exact ℚ, conditionals) converted to JavaScript                                                    | same values as Lean on one input each; the result types were given by hand     |
| Three theorem statements converted to LaTeX sentences                                                                                     | correct                                                                        |
| Jones polynomial, written from the library's Lean definition                                                                              | equals the library's proved values for both trefoils and the figure-eight knot |
| A false theorem built with `debug.skipKernelTC`                                                                                           | compiles, with a clean axiom report                                            |
| `Interval` arithmetic against exact rationals                                                                                             | bug found: [#3025](https://github.com/danielsimonjr/MathTS/issues/3025)        |

The review also identified [#3062](https://github.com/danielsimonjr/MathTS/issues/3062) in continued fractions and [#3063](https://github.com/danielsimonjr/MathTS/issues/3063) in chunk planning.

The review did not build Mathlib, run the extractor on the quantum-topology library or turn a proof into an outline.

### Example of the reverse direction

Input:

```lean
def qInt (q : Rat) : Nat → Rat
  | 0 => 0
  | n+1 => 1 + q * qInt q n

theorem qInt_geom (q : Rat) (n : Nat) (h : q ≠ 1) : qInt q n = (q^n - 1) / (q - 1) := by
  induction n with
  | zero => grind [qInt]
  | succ n ih => grind [qInt]
```

Output of the prototype, function (reformatted):

```js
function qInt(q, k) {
  if (k === 0n) return new Fraction(0n);
  if (k >= 1n) {
    const n = k - 1n;
    return new Fraction(1n).add(q.multiply(qInt(q, n)));
  }
}
```

Output of the prototype, text:

> Let $q \in \mathbb{Q}$ and $n \in \mathbb{N}$. Assume $q \neq 1$. Then $\operatorname{qInt}(q, n) = \frac{q^{n} - 1}{q - 1}$.

The example should return `211/81` for `q = 2/3` and `k = 5`. The prototype has a gap. For a negative `k` the function returns `undefined`. Lean's type `Nat` excludes that input, and TypeScript's `bigint` does not, so generated functions need argument checks.

The review found more faults in the prototype: it loses the types of operators, gives two unnamed arguments the same name, and leaves out `partial` definitions without a message. Section 5 and the issues cover these.

## 3. The package `@danielsimonjr/mathts-lean`

```
lean/
  package.json            @danielsimonjr/mathts-lean
  src/
    index.ts              browser-safe entry
    write/                expression -> Lean term, certificates
    read/                 extracted JSON -> functions, LaTeX, text
    node/                 runs a Lean toolchain; entry "./node"
  scripts/                certificate checker, oracle driver
  lake/                   the Lean project
    lean-toolchain        leanprover/lean4:v4.37.1
    lakefile.toml
    lake-manifest.json    pinned dependencies for the sandboxed library check
    MathTS/Cert/          lemmas that certificates use
    MathTS/Num/           models of numeric kernels
    MathTS/Struct/        models of planners and graphs
    Extract/              Lean declarations -> JSON
    Oracle.lean           float oracle
  tests/
```

**Workspace ([#3026](https://github.com/danielsimonjr/MathTS/issues/3026)).** Add `lean` to the [workspace manifest](../../package.json) with dependencies on `core`, `expression` and `functions`. Keep it private until it has usable content. No package requires `lean` at runtime. The workbook CLI may load it as an optional peer for explicit Lean commands ([#3041](https://github.com/danielsimonjr/MathTS/issues/3041)).

**Two entries.** The browser entry converts expression trees and results to Lean source and reads extractor JSON. It needs no Lean installation or Node builtins. After `bun run docs:deps`, check the main entry with `bun run check:browser-safety`. Only the `./node` entry launches processes. Before invoking `lake`, check that the required toolchain is already installed so elan cannot trigger a download. Report a missing version with installation instructions. The scratch Linux download was 661 MB and unpacked to 3.3 GB. Running Lean in WebAssembly is out of scope.

**Build.** Keep `bun run build`, `bun run test` and `bun run prepush` independent of Lean. The explicit `lean:build` and `lean:test` scripts require the pinned toolchain. A dedicated CI job verifies the archive checksum and runs the Lean checks ([#3027](https://github.com/danielsimonjr/MathTS/issues/3027)). Use core Lean for `lean/lake/`. The proposed Mathlib project has a separate decision in [#3040](https://github.com/danielsimonjr/MathTS/issues/3040).

## 4. Writing Lean

1. **Export a term ([#3028](https://github.com/danielsimonjr/MathTS/issues/3028)).** Visit the parsed expression and return a typed Lean term, an ordered variable map and its nonzero conditions. Allow only supported nodes, operators and literals. Generate identifiers such as `x0` and `x1` for symbols, functions and parameters. Never splice input text into Lean source or comments.
2. **Build a certificate ([#3029](https://github.com/danielsimonjr/MathTS/issues/3029)).** Record the version, kind, call, returned value and any witness or proof data. Derive the statement and hypotheses from the call and result. Generate the proof from a fixed template for the kind, using `grind`, `decide +kernel` or explicit steps. Start with polynomial identities ([#3030](https://github.com/danielsimonjr/MathTS/issues/3030)). Later kinds cover inequalities, exact integers and equational proofs ([#3031](https://github.com/danielsimonjr/MathTS/issues/3031) to [#3033](https://github.com/danielsimonjr/MathTS/issues/3033)).
3. **Check the claim.** Apply section 4.1 before reporting a proof. In the proposed API ([#3041](https://github.com/danielsimonjr/MathTS/issues/3041)), `leanCertificate('factor', 'x^4 - 1').source` gives the generated file. Checking it is a separate operation.

The exporter must preserve the meaning of the input.

- Type numerals explicitly, for example `(3 : Rat)`. Without a type constraint Lean can default to `Nat`, where `1/2 = 0` and `3 - 5 = 0`. The [parser](../../expression/src/parsing/parse.ts) converts numeric tokens before constructing a node. Document what exact decimal export requires when that conversion has already rounded the value.
- In version 1, allow division and negative integer powers only over `Rat`. Lean gives `x / 0 = 0` there, while [Fraction.divide](../../core/src/types/fraction/fraction.ts) throws on a zero Fraction divisor. Collect conditions from both sides before cancellation. For example, `x/x = 1` requires `x ≠ 0`. Apply the [definedness decision for proof consumers](../audit/simplify-rules.md#definedness-decision-for-proof-consumers) from #3034.
- For a rational claim with hypotheses, check them together at an exact rational witness. The impossible hypothesis `x - x ≠ 0` would make any conclusion provable. Without a valid witness, report the unresolved assumptions. For an equational proof, show the theory axioms used as explicit hypotheses.

### 4.1 When a proof counts

In the scratch test, a file disabled the kernel check and proved the false statement x² + 1 = (x+1)². It compiled and `#print axioms` listed only the three standard axioms. A file can also print a forged report or stop before the last theorem.

For certificates, generate trusted statements in `Challenge.lean` separately from the proofs in `Solution.lean`. Use `lake comparator` for these files and `lake check` for the library. Require all three checks before reporting success.

1. A separate process replays the proof in the kernel.
2. The proof uses only the permitted global axioms `propext`, `Classical.choice` and `Quot.sound`.
3. Every expected theorem is present and its statement matches the trusted one, including all hypotheses. Read the checker’s result independently of messages printed by the checked file.

Use [Lake’s documented prerequisites](https://github.com/leanprover/lean4/blob/v4.37.1/src/lake/Lake/CLI/Help.lean). Start the comparator with a clean build directory, trusted challenge imports, configuration and dependencies. Keep the trusted inputs read-only to the solution. Commit `lake-manifest.json` for `lake check` and include every proof module in the default build targets. Run as an unprivileged user and isolate untrusted builds from the network and secrets. [#3027](https://github.com/danielsimonjr/MathTS/issues/3027) still needs to verify sandbox support on CI runners. Keep timeouts, unsupported inputs and unproved claims distinct. Report a counterexample only after checking that it satisfies every hypothesis and falsifies the conclusion.

## 5. Reading Lean

Lean's syntax is extensible, so a TypeScript parser cannot read Lean in general. Lean itself must read the file. MathTS then works on the result:

```
Lean project  ->  Extract (runs in Lean)  ->  JSON  ->  mathts-lean  ->  functions, tests, LaTeX, text
```

### 5.1 Extractor ([#3045](https://github.com/danielsimonjr/MathTS/issues/3045))

Load the compiled modules with their extensions. Emit each declaration’s name, kind, documentation, module, source position when available, type, defining equations, axioms and dependencies. Retain implicit arguments, the selected type-class instances and the operand and result types of each operator. Preserve binder identity even when display names coincide. For example, the same subtraction syntax gives zero for `(3 : Nat) - 5` and −2 for `(3 : Rat) - 5`.

Record the schema version separately from the producing Lean version. Build the extractor with the target project’s compiler. Test 4.33.1 for the upstream snapshot in section 6 and 4.37.1 for MathTS. Regenerate fixtures with the matching toolchain. Ordinary TypeScript tests consume committed JSON.

Building a project or loading its modules can execute initialization code. Check the toolchain against approved, installed versions before invoking Lake. Isolate the build and extraction from networks, credentials and writable host files. Treat the JSON as untrusted, validate its schema and limit its size and depth. Preserve unsupported expressions as explicit nodes. Mark proofs that depend on `sorryAx` as unproved. Extractor output alone cannot establish the replay guarantees of section 4.1.

### 5.2 What a Lean declaration can become ([#3046](https://github.com/danielsimonjr/MathTS/issues/3046))

Choose the output from the declaration type, its dependencies and the computational content available to the translator.

| Lean declaration                                                     | MathTS result                                                                                                                                    |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| computable `def` with a data result                                  | a function                                                                                                                                       |
| `def` into `Prop`                                                    | a predicate when a supported, executable decision procedure is available, otherwise text                                                         |
| `def` into `Type`                                                    | a type or text                                                                                                                                   |
| `partial` or `opaque` definition                                     | a typed stub                                                                                                                                     |
| `def` over a type class                                              | a function for a chosen instance                                                                                                                 |
| `noncomputable def` built from finite sums, products and polynomials | a function only if every required operation and instance has a tested implementation                                                             |
| other `noncomputable def`                                            | a typed stub with the definition as text                                                                                                         |
| `theorem f x = g x`                                                  | a proposed rewrite rule for review and a property test, both guarded by all hypotheses                                                           |
| `theorem P x ↔ Q x`, with an executable decision procedure for `Q`   | a predicate that decides `P`                                                                                                                     |
| `theorem ∃ y, R x y`                                                 | a witness function from a computable definition or a search with an executable predicate and a justified stopping condition. Otherwise emit text |
| inequality or bound                                                  | a property test                                                                                                                                  |
| any theorem                                                          | readable text (5.3)                                                                                                                              |

A proof of existence in `Prop` does not by itself provide executable witness data. A bounded search that reaches its limit without a witness must report an inconclusive result.

- Map `Nat` and `Int` to `bigint`, rejecting negative inputs for `Nat`. Natural subtraction saturates at zero. [Lean integer division](https://github.com/leanprover/lean4/blob/v4.37.1/src/Init/Data/Int/DivMod/Basic.lean) gives a nonnegative remainder for nonzero divisors. In particular, `-7 / 3 = -3` and `7 / -3 = -2`. JavaScript bigint division truncates toward zero.
- Map `Rat` to `Fraction`. In translated code, handle a zero rational divisor before calling `Fraction.divide` so the result is exact zero as in Lean. The exporter in section 4 preserves MathTS domain conditions in the opposite direction.
- Validate `0 ≤ i < n` for `Fin n`. No value inhabits `Fin 0`. Use `number` only for safe integers and use exact intermediates such as `bigint` before modular reduction.
- Map `Float` to `number` and structures to interfaces. Mark any supported floating-point translation of real or complex operations as approximate. Leave unsupported operations explicit.

Generate strict TypeScript with argument checks and unique identifiers. Escape strings and prevent source comments or metadata from closing a generated comment. Never evaluate the output inside the translator. Compare generated functions against Lean values in isolated tests. Report the translation as “translated and tested”. A proof about the Lean definition does not automatically cover emitted TypeScript.

### 5.3 Readable output ([#3047](https://github.com/danielsimonjr/MathTS/issues/3047))

| Level | Content                                                                         | How                                                                                   |
| ----- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| 1     | Statement as a sentence, LaTeX, MathML or Markdown                              | fixed rules on the JSON, tried on three statements                                    |
| 2     | Outline of the proof: induction, cases, `calc` chains, named steps, lemmas used | requires a sandboxed second pass over the source to collect Lean info trees. Untested |
| 3     | Free prose                                                                      | not in the package                                                                    |

For level 2, name the tactic used, such as `grind` or `simp`, and the goal it closed. If the corresponding source or elaboration information is unavailable, return the statement without inventing intermediate steps.

Level 3 would need a language model. Text of that kind can be wrong, so it must never be shown as checked. The package keeps to levels 1 and 2.

A notation table gives names their usual symbols (`Finset.sum` as Σ). Preserve unknown names literally. Escape names and comments for each output format. Check every hypothesis by binder ID, including shadowed names. Operations that differ from ordinary mathematics get their own symbol or a note: natural subtraction, integer division, division by zero. Otherwise the true theorem `1/2 = 0` over ℕ would read as "½ = 0".

## 6. The quantum-topology library ([#3048](https://github.com/danielsimonjr/MathTS/issues/3048))

### What the upstream checks establish

The [upstream README at `4934c65`](https://github.com/formal-math-library/quantum-topology/blob/4934c65b02a1a91fbdcd7ddc4a69bfd1e335ccbf/README.md) reports 1,819 proved results in 356,343 Lean files covering knots, braids, 3- and 4-manifolds, quantum groups and tensor categories. Of 421 main topics (“pinnacles”), 380 are fully proved. The library uses Lean and Mathlib 4.33.1. Run the extractor with that project’s toolchain (section 5).

Upstream reports that it built files across many machines and that its axiom checks found only `propext`, `Classical.choice` and `Quot.sound` for the listed proofs. The authors did not build this exact copy in a single run. They report 58 conjectures and about 80 other statements without proofs. Most reviews of definitions used AI. Mathematicians audited parts of the work but have not refereed the proofs. The 44 contradictions concern the library’s formal readings of published claims and conjectures. Whether those readings capture the authors’ intent remains open.

### Jones polynomial pilot

The [pilot in #3048](https://github.com/danielsimonjr/MathTS/issues/3048) reports that a 31-line JavaScript state sum matched both trefoils and the figure-eight knot in [`Jones/Sanity.lean`](https://github.com/formal-math-library/quantum-topology/blob/4934c65b02a1a91fbdcd7ddc4a69bfd1e335ccbf/library/Canon/LinkPoly/Jones/Sanity.lean). A reviewer reported matches for both Hopf orientations. The pilot used hand-entered crossing signs and could not represent crossing-free components. It did not build Mathlib or run the extractor.

Record each oriented diagram, crossing signs, normalization, source declaration and exact exponent–coefficient pairs. With `T = t^(1/2)`, the source gives `-T - T^5` for the Hopf link of writhe +2 and `-T^(-5) - T^(-1)` for writhe −2. [#3053](https://github.com/danielsimonjr/MathTS/issues/3053) must derive signs from the input diagram and handle crossing-free circles.

The Lean wrappers `jones` and `kauffmanBracket` are marked `noncomputable`. Their underlying [`jonesAt`](https://github.com/formal-math-library/quantum-topology/blob/4934c65b02a1a91fbdcd7ddc4a69bfd1e335ccbf/library/Canon/LinkPoly/Jones.lean) and [`bracketAt`](https://github.com/formal-math-library/quantum-topology/blob/4934c65b02a1a91fbdcd7ddc4a69bfd1e335ccbf/library/Canon/LinkPoly/KauffmanBracket.lean) take a unit in a commutative ring. Use these finite sums as specifications with exact Laurent arithmetic from [#3050](https://github.com/danielsimonjr/MathTS/issues/3050). Automatic translation of those generic definitions remains untested.

### Selecting and checking results

1. Map about 50 finite results to proposed MathTS functions. Hand transcription of small fixtures can precede [#3045](https://github.com/danielsimonjr/MathTS/issues/3045). Use a second source such as published knot tables or SageMath for each function. The upstream authors credit Claude with writing the Lean, so another AI reading adds little independent evidence.
2. Follow `proof_file` in `pinnacles/results.csv` and the corresponding check. The statement stubs in `Statements.lean` deliberately use `sorry`. Check dependencies via `pinnacles/files-beneath.csv` and `known_fault` in `pinnacles/definitions.csv`. Flag direct and inherited matches in `audit/known-faults.csv` and the three tables under `pinnacles/` covering disputed claims, definitions under review and openly stated differences. Exclude flagged results by default.
3. Before importing material, review `LICENSE`, `NOTICE` and `ATTRIBUTION.md`. Upstream applies Apache-2.0 to code unless otherwise noted and CC BY 4.0 to non-code text. Record the source commit, changes and applicable notices for each import into MIT-licensed MathTS. The maintainer’s licensing decision remains open. Upstream accepts issues about mismatches and currently declines outside pull requests.
4. Use a manual job or documented local run at a pinned commit. The original plan estimated 5.4 GB for the working tree and 1.4 GB for a shallow `.git`. Measure disk and time with the Mathlib cache and selected builds. Keep the checkout out of submodules and normal CI. Commit only the selected JSON and provenance after review.
5. Use the regular layout and comments as reader inputs. Treat AI-written `english/` as comparison material. For results without a finite computation, assess whether readable pages would be useful under [#3047](https://github.com/danielsimonjr/MathTS/issues/3047).

## 7. New packages for missing fields ([#3049](https://github.com/danielsimonjr/MathTS/issues/3049))

### Evidence

The original review searched about 30 fields across ten packages, including 6,998 value exports from `functions`, then checked source. The [export lock](../../tools/test/export-lock.json) includes constants and objects among those values. The table identifies starting points for each issue’s source audit.

| Field                              | Existing support and remaining gap                                                                                                                                                                                                               |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Knots, links, braids               | [Graph planarity](../../functions/src/graph/parity-1659/planarity.ts) checks a simple undirected graph. Diagram validation also needs the supplied cyclic order, loops and parallel edges.                                                       |
| Lie algebras and quantum algebra   | `QBinomial`, `QFactorial`, `QPochhammer` and [numerical SU(2) coefficients](../../functions/src/special/wave-and-other/angular-momentum.ts) exist. General root systems and Weyl groups remain open.                                             |
| Homology and complexes             | `eulerCharacteristic`, `polyhedronGenus` and `alphaShape` exist. The private [grid prominence helper](../../statistics/src/descriptive-measures/outliers-extrema.ts) uses 0-D persistence. General complexes, homology and barcodes remain open. |
| Tensor categories and fusion       | No general fusion-ring API surfaced. The existing [algebraic number representation](../../functions/src/numbertheory/parity-1662/algebraic-number.ts) gives a starting point for Fibonacci data.                                                 |
| Groups and posets                  | Named and permutation groups exist. Presentations remain open. `moebiusMu` is arithmetic. `transitiveReductionGraph` and `topologicalSort` can support posets.                                                                                   |
| Tableaux and symmetric functions   | `SymmetricPolynomial` and `SymmetricReduction` exist. [`integerPartitionsGen`](../../functions/src/numbertheory/sequences.ts) enumerates shapes for n ≤ 70. `partitions` counts them.                                                            |
| Differential geometry and dynamics | Curve and surface curvature, `leviCivita`, `TensorWedge`, Euclidean `hodgeDual`, fixed points, stability, Julia and Mandelbrot sets exist. Fixed-point Lyapunov exponents leave trajectory analysis open.                                        |
| Game theory and tropical algebra   | The search found no general API for either field. Dijkstra shortest paths provide one related graph operation.                                                                                                                                   |

### First wave

The maintainer approved five package names and their order on 2026-12-24 (section 11). All five remain planned. These are proposed dependencies. None of the packages requires Lean.

| Package                                                                  | First content                                                                                                                                              | Proposed dependencies                     |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| [`mathts-algebra`](https://github.com/danielsimonjr/MathTS/issues/3050)  | Exact Laurent polynomials, cyclotomic numbers, integer modules, presented groups, tableaux, symmetric functions, Hecke and Temperley–Lieb algebras, posets | `core`, `matrix`, `functions`             |
| [`mathts-topology`](https://github.com/danielsimonjr/MathTS/issues/3051) | Simplicial and cubical complexes, homology over ℤ and fields, persistence, triangulated 3-manifolds                                                        | `core`, `matrix`, `geometry`, `algebra`   |
| [`mathts-lie`](https://github.com/danielsimonjr/MathTS/issues/3052)      | Root systems, Weyl groups, weights, characters, tensor products, quantum dimensions                                                                        | `core`, `matrix`, `algebra`               |
| [`mathts-knots`](https://github.com/danielsimonjr/MathTS/issues/3053)    | Diagrams, braids, Kauffman bracket, Jones, Alexander–Conway and HOMFLY-PT polynomials, signature, Khovanov homology                                        | `algebra`, `topology`, `lie`              |
| [`mathts-fusion`](https://github.com/danielsimonjr/MathTS/issues/3054)   | Fusion rings, modular data, Verlinde formula, F- and R-symbols, 3-manifold invariants                                                                      | `algebra`, `topology`, `lie`, `functions` |

Start with algebra. Topology and Lie theory can proceed in parallel on homology over fields and root systems. Integer modules and presentations need algebra, as do tableaux and exact Laurent coefficients. Both algebra and topology can reuse [Smith and Hermite decompositions with basis transformations](../../matrix/src/operations/exact-forms/integer-forms.ts). Knots needs topology for Khovanov homology and Lie theory for quantum invariants. Fusion is in phase 5 and uses topology for triangulations and lens spaces.

### Second wave ([#3055](https://github.com/danielsimonjr/MathTS/issues/3055))

See the [field audit](FIELD_AUDIT.md) for the source comparison, scope decisions and accepted dynamics extension.

Audit differential geometry, algebraic geometry, elliptic curves, modular forms, dynamical systems, coding theory, game theory, tropical algebra, p-adic numbers, matroids, polytopes, Coxeter groups and finite categories. Check existing special cases such as [polynomial Hensel lifting](../../functions/src/typed/factorization/hensel.ts) and the [graph Tutte polynomial](../../functions/src/graph/parity-1660/cycles-polynomials.ts). Recommend an existing module, a new package or deferral for each field. Each additional package needs a separate decision.

### Rules for a new package

- Start with at least ten functions, each with an external test reference.
- Give each implementation one owner as in [#2757](https://github.com/danielsimonjr/MathTS/issues/2757). Keep existing functions in place and allow the new packages to re-export them. Coordinate with the [algebra ownership review](https://github.com/danielsimonjr/MathTS/issues/3126) under [#3094](https://github.com/danielsimonjr/MathTS/issues/3094) before changing `functions/src/algebra/`.
- New packages may depend on `functions`. Keep imports and re-exports in that direction to avoid a cycle. Leave `compat` unchanged.
- Default to exact arithmetic with `bigint`, `Fraction` or integer matrices. Make floating-point variants explicit and opt-in.
- Document and enforce input limits for exponential algorithms. The Jones state sum has 2ⁿ terms for n crossings.

## 8. Checking MathTS with Lean

A _certificate_ proves one result under its stated hypotheses. A _model proof_ establishes a property of a Lean model. A _differential test_ compares the model with TypeScript on the inputs tried. Report each kind of evidence separately.

Three TypeScript fixes from the review have landed. [#3064](https://github.com/danielsimonjr/MathTS/issues/3064) fixed interval overflow ([#3025](https://github.com/danielsimonjr/MathTS/issues/3025)). [#3066](https://github.com/danielsimonjr/MathTS/issues/3066) fixed continued fractions for negative inputs ([#3062](https://github.com/danielsimonjr/MathTS/issues/3062)) and fractional chunk sizes ([#3063](https://github.com/danielsimonjr/MathTS/issues/3063)). Reuse their regression cases in the checks below. The model proofs remain open.

| Work                                                            | Issue                                                        |
| --------------------------------------------------------------- | ------------------------------------------------------------ |
| Certificates for polynomial results                             | [#3030](https://github.com/danielsimonjr/MathTS/issues/3030) |
| Inequalities, sums of squares and `isAlways`                    | [#3031](https://github.com/danielsimonjr/MathTS/issues/3031) |
| Exact integer results                                           | [#3032](https://github.com/danielsimonjr/MathTS/issues/3032) |
| Equational proofs                                               | [#3033](https://github.com/danielsimonjr/MathTS/issues/3033) |
| Audit of the `simplify` rules and their domain conditions       | [#3034](https://github.com/danielsimonjr/MathTS/issues/3034) |
| IEEE 754 oracle for differential tests                          | [#3035](https://github.com/danielsimonjr/MathTS/issues/3035) |
| `Fraction` and `gcdBigInt`                                      | [#3036](https://github.com/danielsimonjr/MathTS/issues/3036) |
| Summation and norm kernels                                      | [#3037](https://github.com/danielsimonjr/MathTS/issues/3037) |
| `Interval` enclosure and rounding assumptions                   | [#3038](https://github.com/danielsimonjr/MathTS/issues/3038) |
| Chunk planner and workbook graph                                | [#3039](https://github.com/danielsimonjr/MathTS/issues/3039) |
| Separate Mathlib project for real analysis, subject to approval | [#3040](https://github.com/danielsimonjr/MathTS/issues/3040) |

The proof checks depend on [#3027](https://github.com/danielsimonjr/MathTS/issues/3027). The numeric comparisons in [#3036](https://github.com/danielsimonjr/MathTS/issues/3036) through [#3038](https://github.com/danielsimonjr/MathTS/issues/3038) share the oracle protocol from [#3035](https://github.com/danielsimonjr/MathTS/issues/3035). The chunk and graph property tests can run without Lean.

Consider Mathlib only after [#3030](https://github.com/danielsimonjr/MathTS/issues/3030) and [#3034](https://github.com/danielsimonjr/MathTS/issues/3034) have demonstrated value in CI, at least ten statements need real numbers and a runner trial has measured the time and cache cost.

## 9. Phases

Start with one polynomial certificate that passes independent checking and a deliberately incorrect factorization that fails. The phase numbers group deliverables. Work can start as soon as its own prerequisites are ready.

| Phase | Work                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Exit check                                                                                                                                                                 |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0     | Workspace and CI ([#3026](https://github.com/danielsimonjr/MathTS/issues/3026), [#3027](https://github.com/danielsimonjr/MathTS/issues/3027))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Ordinary builds work without Lean. The dedicated job accepts a valid proof and rejects `sorry`, a changed statement, a missing theorem and the false proof in section 4.1. |
| 1     | Exporter, certificates and polynomials ([#3028](https://github.com/danielsimonjr/MathTS/issues/3028), [#3029](https://github.com/danielsimonjr/MathTS/issues/3029), [#3030](https://github.com/danielsimonjr/MathTS/issues/3030))                                                                                                                                                                                                                                                                                                                                                                                                                | Check an identity and a wrong result. Refuse a vacuous proof with contradictory side conditions.                                                                           |
| 2     | Extractor, translation and readable output ([#3045](https://github.com/danielsimonjr/MathTS/issues/3045), [#3046](https://github.com/danielsimonjr/MathTS/issues/3046), [#3047](https://github.com/danielsimonjr/MathTS/issues/3047))                                                                                                                                                                                                                                                                                                                                                                                                            | Extract the section 2 example. Check the generated function against Lean, reject negative `Nat` input and preserve the hypothesis in the rendered theorem.                 |
| 3     | Quantum-topology pilot ([#3048](https://github.com/danielsimonjr/MathTS/issues/3048))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Record provenance, licence review, independent comparisons and resource costs. Check the five Jones fixtures with explicit conventions.                                    |
| 4     | Further certificates ([#3031](https://github.com/danielsimonjr/MathTS/issues/3031), [#3032](https://github.com/danielsimonjr/MathTS/issues/3032), [#3033](https://github.com/danielsimonjr/MathTS/issues/3033)), rule audit ([#3034](https://github.com/danielsimonjr/MathTS/issues/3034)), numeric and structural models ([#3035](https://github.com/danielsimonjr/MathTS/issues/3035), [#3036](https://github.com/danielsimonjr/MathTS/issues/3036), [#3037](https://github.com/danielsimonjr/MathTS/issues/3037), [#3038](https://github.com/danielsimonjr/MathTS/issues/3038), [#3039](https://github.com/danielsimonjr/MathTS/issues/3039)) | Meet the individual acceptance criteria and report the three kinds of evidence in section 8 separately.                                                                    |
| 5     | Public API and workbook ([#3041](https://github.com/danielsimonjr/MathTS/issues/3041)), separate Mathlib decision ([#3040](https://github.com/danielsimonjr/MathTS/issues/3040))                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Export without a toolchain. Check proofs only on explicit request. Record a go/no-go decision for Mathlib using the criteria in section 8.                                 |

### Work that can proceed in parallel

- The exporter and CI can start after the workspace exists. The certificate checker needs both. The extractor needs the workspace and CI. Both reader outputs and automated library extraction depend on the extractor.
- The stable API needs the polynomial certificate and both reader outputs. The Mathlib decision depends on the polynomial and rule audits. It does not gate the public API.
- The package work in [#3049](https://github.com/danielsimonjr/MathTS/issues/3049) has its own dependencies in section 7. Phases 3 and 5 are coordination points for library fixtures and fusion, respectively. The second-wave audit can start independently.

## 10. Risks

| Risk                                                   | Response                                                                        |
| ------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Lean files run code when they are checked or built     | isolate builds and module loading without network or secrets (sections 4 and 5) |
| A check passes and proves nothing                      | replay against the trusted statement and run the negative tests in section 4.1  |
| Lean releases often                                    | pin versions, bump one at a time, version the JSON                              |
| A translated function differs from its Lean definition | compare with Lean values and label it “translated and tested”                   |
| A Lean definition differs from the usual meaning       | compare with a source outside the library before release                        |
| Readable text says more than the theorem               | use fixed rules, preserve hypotheses by ID and retain unknown names             |
| Five new packages add release and review work          | one at a time, each with an entry condition                                     |
| Users read "proved" as "MathTS is verified"            | the three kinds of evidence in section 8                                        |

## 11. Decisions needed

1. Should native `isAlways` and `symbolicEqual` require equality everywhere or only where both sides are defined? For `(x^2-1)/(x-1) == x+1`, `isAlways` returns `true` and `symbolicEqual` on the two sides returns `false`. Preserve the mathjs 15.3.0 compatibility surface while resolving [#3034](https://github.com/danielsimonjr/MathTS/issues/3034).
2. Which translated files and fixtures may ship, and how should the Apache-2.0 and CC BY 4.0 terms be handled for each artifact ([#3048](https://github.com/danielsimonjr/MathTS/issues/3048))?
3. Is a separate tool for clearly labelled AI prose desirable ([#3047](https://github.com/danielsimonjr/MathTS/issues/3047))? The package itself covers levels 1 and 2 only.

The maintainer approved the five first-wave names and their order on 2026-12-24 ([#3049](https://github.com/danielsimonjr/MathTS/issues/3049)). Additional packages require a separate decision.

## 12. Sources

- [Lean 4.37.1 release and asset digests](https://github.com/leanprover/lean4/releases/tag/v4.37.1) and [Lake checker requirements](https://github.com/leanprover/lean4/blob/v4.37.1/src/lake/Lake/CLI/Help.lean)
- [quantum-topology library](https://github.com/formal-math-library/quantum-topology)
- [Cedar: executable Lean models tested against production code](https://arxiv.org/abs/2407.01688)
- [Certifying rings of integers: SageMath computes, Lean checks](https://arxiv.org/abs/2409.18030)
- [An interface between Lean and Mathematica](https://arxiv.org/abs/2101.07758)
- [Herald: Mathlib statements and proofs in natural language, with language models](https://arxiv.org/abs/2410.10878)
- [Lean Zulip: ideas about a JavaScript backend](https://leanprover-community.github.io/archive/stream/270676-lean4/topic/Ideas.20about.20a.20JS.20backend.html)
- [FloatSpec](https://github.com/Beneficial-AI-Foundation/FloatSpec) and [flean](https://github.com/minusgix/flean), floating point in Lean 4
