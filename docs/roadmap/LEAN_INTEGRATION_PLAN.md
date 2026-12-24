# Lean 4 Integration and New Mathematics Packages: Plan

**Status:** plan only. Nothing here is implemented.
**Tracking issue:** [#3024](https://github.com/danielsimonjr/MathTS/issues/3024) (Lean) and [#3049](https://github.com/danielsimonjr/MathTS/issues/3049) (new packages).
**Date:** 2026-12-24. Facts about the code were checked on `main` at `9fbed753b` or the release commit before it.

## 1. Goals

1. **Write Lean.** MathTS turns expressions and results into Lean 4 source that Lean can check.
2. **Read Lean.** MathTS turns Lean definitions and theorems into MathTS functions, tests and readable mathematics.
3. **Lean as a package.** Both directions live in a new workspace package, `@danielsimonjr/mathts-lean`.
4. **Use an existing library.** [formal-math-library/quantum-topology](https://github.com/formal-math-library/quantum-topology) is the first large input for goal 2.
5. **New fields.** Add packages for fields of mathematics that MathTS does not cover.
6. **Check MathTS.** Use Lean in CI to test CAS results, numeric kernels and small algorithms.

Not goals: a proof assistant in TypeScript, Lean compiled to WebAssembly, or a proof that MathTS as a whole is correct.

## 2. What was tested

All tests used Lean 4.37.1 on Linux in a scratch folder. Mathlib was not used.

| Test                                                                                                                                         | Result                                                                         |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 540 random results of `expand`, `factor`, `simplify`, `PolynomialExtendedGCD`, `PolynomialReduce` and related functions, exported and proved | 540/540 in 10 s on 4 cores                                                     |
| A planted wrong factorization, and `x/x = 1` without a condition                                                                             | both rejected                                                                  |
| One sum of squares, one Smith decomposition, one equational proof                                                                            | proved (first and last translated by hand)                                     |
| 200,000 double operations (`+ - * / sqrt`), V8 against Lean's float model                                                                    | 0 mismatches                                                                   |
| An `#eval` line in a checked file                                                                                                            | ran and wrote a file: checking a file is code execution                        |
| Three Lean definitions (recursion on ℕ, exact ℚ, conditionals) converted to JavaScript                                                       | same values as Lean on one input each                                          |
| Three theorem statements converted to LaTeX sentences                                                                                        | correct                                                                        |
| Jones polynomial, written from the library's Lean definition                                                                                 | equals the library's proved values for both trefoils and the figure-eight knot |
| `Interval` arithmetic against exact rationals                                                                                                | bug found: [#3025](https://github.com/danielsimonjr/MathTS/issues/3025)        |

Not tested: building anything with Mathlib, running an extractor on the quantum-topology library, and turning a _proof_ (not a statement) into text.

### Example of the reverse direction

Input:

```lean
def qInt (q : Rat) : Nat → Rat
  | 0 => 0
  | n+1 => 1 + q * qInt q n

theorem qInt_geom (q : Rat) (n : Nat) (h : q ≠ 1) : qInt q n = (q^n - 1) / (q - 1)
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

The prototype also shows a gap: for a negative `k` the function returns `undefined`. Lean's type `Nat` excludes that input, and TypeScript's `bigint` does not, so generated functions need argument checks.

## 3. The package `@danielsimonjr/mathts-lean`

```
lean/
  package.json            @danielsimonjr/mathts-lean
  src/
    index.ts              browser-safe entry
    write/                expression -> Lean term, certificates
    read/                 extracted JSON -> functions, LaTeX, text
    node/                 runs a Lean toolchain; entry "./node"
  lake/                   the Lean project
    lean-toolchain        leanprover/lean4:v4.37.1
    lakefile.toml
    MathTS/Cert/          lemmas that certificates use
    MathTS/Num/           models of numeric kernels
    MathTS/Struct/        models of planners and graphs
    Extract/              Lean declarations -> JSON
    Oracle.lean           float oracle
  tests/
```

**Dependencies.** `lean` depends on `core`, `expression` and `functions`. No package depends on `lean`, so there is no cycle.

**Two entries.** The main entry is pure TypeScript on strings and JSON. It runs in a browser and needs no Lean. The `./node` entry starts processes and needs a toolchain that the user installed. MathTS never downloads one: the archive is 661 MB and unpacks to 3.3 GB.

**Build.** `bun run build` and `bun run test` must pass without Lean. A separate CI job runs the Lean parts ([#3027](https://github.com/danielsimonjr/MathTS/issues/3027)).

**No Lean in WebAssembly.** The WebAssembly job in Lean's own CI is commented out.

## 4. Writing Lean

```
MathTS expression or result  ->  Lean term  ->  theorem + proof  ->  Lean checks it
```

- **Exporter ([#3028](https://github.com/danielsimonjr/MathTS/issues/3028)).** A visitor over the expression tree. It returns the Lean term, the variable map and the terms that must be non-zero.
- **Certificates ([#3029](https://github.com/danielsimonjr/MathTS/issues/3029), [#3030](https://github.com/danielsimonjr/MathTS/issues/3030) to [#3033](https://github.com/danielsimonjr/MathTS/issues/3033)).** For a result such as a factorization, the statement is built from the arguments and the returned value. The proof is a tactic (`grind`, `decide +kernel`) or an explicit chain of steps.
- **Public API ([#3041](https://github.com/danielsimonjr/MathTS/issues/3041)).** `leanCertificate('factor', 'x^4 - 1')` returns a complete Lean file.

Rules:

1. Lean source comes only from the parsed tree, never from input text. Variables are renamed (`x0`, `x1`), because Lean runs code while it reads a file.
2. Lean defines `x / 0 = 0`. Every divisor adds a hypothesis `d ≠ 0`, also when it cancels.
3. A proof counts only if its axioms are among `propext`, `Classical.choice` and `Quot.sound`. This excludes `sorry` and `native_decide`.
4. "Lean could not prove it" is reported apart from "it is wrong".

## 5. Reading Lean

Lean's syntax is extensible, so a TypeScript parser cannot read Lean in general. Lean itself must read the file. MathTS then works on the result:

```
Lean project  ->  Extract (runs in Lean)  ->  JSON  ->  mathts-lean  ->  functions, tests, LaTeX, text
```

### 5.1 Extractor ([#3045](https://github.com/danielsimonjr/MathTS/issues/3045))

A Lean program that loads compiled modules and writes, for each chosen declaration: name, kind, doc comment, type, defining equations, axioms, source position and dependencies.

Compiled Lean modules belong to one Lean version. The extractor therefore runs with the toolchain of the project it reads. The quantum-topology library uses Lean 4.33.1, and this plan pins 4.37.1, so the extractor source must compile on both. The JSON format has its own version number.

### 5.2 What a Lean declaration can become ([#3046](https://github.com/danielsimonjr/MathTS/issues/3046))

A theorem is a statement with a proof. It is not a program, so "convert a proof to a function" means different things for different theorems:

| Lean declaration                                                     | MathTS result                                                                                          |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| computable `def`                                                     | a function                                                                                             |
| `noncomputable def` built from finite sums, products and polynomials | a function, through a table that maps Mathlib operations to MathTS                                     |
| other `noncomputable def`                                            | a typed stub with the definition as text; a person writes the function                                 |
| `theorem f x = g x`                                                  | a rewrite rule and a property test; `g` may also replace `f` when it is faster                         |
| `theorem P x ↔ Q x`, with `Q` decidable                              | a predicate that decides `P`                                                                           |
| `theorem ∃ y, R x y`                                                 | a function only if the witness comes from a computable `def`; a proof by `Classical.choice` gives none |
| inequality or bound                                                  | a property test                                                                                        |
| any theorem                                                          | readable text (5.3)                                                                                    |

Types map as follows: `Nat` and `Int` to `bigint`, `Rat` to `Fraction`, `Fin n` to a checked `number`, `Float` to `number`, structures to interfaces. `Real` and `Complex` have no exact counterpart. A function that uses them becomes a floating-point version and is marked as an approximation.

Generated code follows the rules of the repository: strict types, argument checks, no `eval`. Every generated function gets a test that compares it with values that Lean computed or proved.

What such a function guarantees: the Lean definition has the proved properties. The translation is tested, not proved.

### 5.3 Readable output ([#3047](https://github.com/danielsimonjr/MathTS/issues/3047))

| Level | Content                                                                         | How                                                     |
| ----- | ------------------------------------------------------------------------------- | ------------------------------------------------------- |
| 1     | Statement as a sentence, LaTeX, MathML or Markdown                              | fixed rules on the JSON; prototype works                |
| 2     | Outline of the proof: induction, cases, `calc` chains, named steps, lemmas used | needs Lean's record of the proof script; not prototyped |
| 3     | Free prose                                                                      | not in the package                                      |

Level 2 is limited by the source. A step closed by `grind` or `simp` shows as "by algebra" or "by simplification", with the statement it proves. It cannot be expanded into a human argument, because the source has none.

Level 3 would need a language model. Text of that kind can be wrong, so it must never be shown as checked. The package keeps to levels 1 and 2.

A notation table gives names their usual symbols (`Finset.sum` as Σ). An unknown name is printed as a name, never guessed.

## 6. The quantum-topology library ([#3048](https://github.com/danielsimonjr/MathTS/issues/3048))

### What it is

A Lean 4 library on knots, 3- and 4-manifolds, quantum groups and tensor categories. Its README reports 1,819 proved results, grouped under 421 main results, in 356,343 Lean files. It uses Lean 4.33.1 and Mathlib 4.33.1.

### How far to trust it

The library is open about its limits, and MathTS must repeat them:

- Lean checked the proofs, and each listed result uses only the three standard axioms. The README adds that this exact copy was not built in one run.
- Whether a definition means what the literature means was mostly judged by AI. No mathematician has refereed the proofs.
- 58 conjectures are stated without proof. Files named `Statements.lean` end in `sorry` on purpose; the proofs have the suffix `_proved`.
- `audit/known-faults.csv` and `pinnacles/claims-lean-contradicts.csv` list known faults and disputed claims.

### How MathTS uses it

1. **As a specification** for new functions. `LinkPoly.jones` is a finite state sum that can be implemented directly.
2. **As test data.** Its `Sanity.lean` files prove concrete values, such as the Jones polynomials of small knots.
3. **As input for the reader** (section 5): regular layout, doc comments, and a table of all results in `pinnacles/results.csv`.
4. **As a benchmark for readable output.** `english/` holds AI-written English for the same declarations, to compare with.

Many of its headline definitions are `noncomputable` in Lean because Mathlib's polynomials are. `kauffmanBracket` and `jones` are examples. Plain code extraction fails on them; the mapping table in 5.2 or a hand-written version is needed.

Much of the library is about objects that have no finite computation, such as the cobordism hypothesis. Those results can become readable reference pages, not functions.

### Practical points

- The checkout is about 5.4 GB. It is never a submodule and never part of normal CI. A manual job extracts a chosen list of results at a pinned commit and commits the small JSON.
- Licences: the Lean code is Apache-2.0 and the text is CC BY 4.0; MathTS is MIT. Translated files keep the notice and name the source commit. Check this before the first import.
- The project does not accept pull requests. A suspected wrong definition goes into an issue there.
- The README says that Claude wrote the Lean, so a second AI reading of the same text is not independent evidence. Test new functions against other sources too, such as published knot tables.

## 7. New packages for missing fields ([#3049](https://github.com/danielsimonjr/MathTS/issues/3049))

### Evidence

I searched the exported names of ten packages, 6,998 of them in `functions`, for about 30 fields. This finds gaps by name only. Each package issue starts with a proper check.

| Field                                            | Found in MathTS                                                                   |
| ------------------------------------------------ | --------------------------------------------------------------------------------- |
| Knots, links, braids                             | nothing                                                                           |
| Lie algebras, root systems                       | nothing                                                                           |
| Homology, simplicial complexes                   | nothing (`eulerCharacteristic` exists)                                            |
| Tensor categories, fusion rules                  | nothing                                                                           |
| Posets, Möbius functions                         | nothing                                                                           |
| Young tableaux, Schur functions                  | nothing                                                                           |
| Differential geometry                            | `hodgeDual`, `TensorWedge` only                                                   |
| Groups                                           | named groups and permutation groups; no groups given by generators and relations  |
| Quantum algebra                                  | `QBinomial`, `QFactorial`, `QPochhammer`, `clebschGordan`, `wigner3j`, `wigner6j` |
| Game theory, tropical algebra, dynamical systems | nothing                                                                           |

### First wave

These five fields appear in the quantum-topology library, and their basic objects are finite, so functions are possible.

| Package                                                                          | First content                                                                                     | Depends on                   |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------- |
| `mathts-algebra` ([#3050](https://github.com/danielsimonjr/MathTS/issues/3050))  | exact Laurent polynomials, groups by presentation, tableaux and symmetric functions, posets       | `core`, `matrix`             |
| `mathts-topology` ([#3051](https://github.com/danielsimonjr/MathTS/issues/3051)) | simplicial and cubical complexes, homology over ℤ and fields, persistent homology                 | `core`, `matrix`, `algebra`  |
| `mathts-lie` ([#3052](https://github.com/danielsimonjr/MathTS/issues/3052))      | root systems, Weyl groups, weights, characters, tensor products, quantum dimensions               | `core`, `matrix`, `algebra`  |
| `mathts-knots` ([#3053](https://github.com/danielsimonjr/MathTS/issues/3053))    | diagrams, braids, Kauffman, Jones, Alexander and HOMFLY polynomials, signature, Khovanov homology | `algebra`, `topology`, `lie` |
| `mathts-fusion` ([#3054](https://github.com/danielsimonjr/MathTS/issues/3054))   | fusion rings, modular data, Verlinde formula, F- and R-symbols, simple 3-manifold invariants      | `algebra`, `lie`             |

Order: `algebra`, then `topology` and `lie`, then `knots` and `fusion`.

### Second wave ([#3055](https://github.com/danielsimonjr/MathTS/issues/3055))

Candidates that need an audit first: differential geometry, algebraic geometry and elliptic-curve arithmetic, dynamical systems, coding theory, game theory, tropical algebra. Some have partial support in `functions`, so a new package may be the wrong answer for them.

### Rules for a new package

- It starts only with at least ten functions that have an external reference for tests.
- New implementations live in the new package. Existing functions stay where they are; the new package may re-export them. Issue #2757 removed duplicated homes, and this plan must not bring them back.
- `functions` does not re-export the new packages. That keeps its bundle size and its name list stable.
- Exact arithmetic (`bigint`, `Fraction`, integer matrices) is the default. Floating point is opt-in and named so.
- Exponential algorithms state a size limit and throw above it. The Jones state sum has 2ⁿ terms for n crossings.
- compat does not change: mathjs has none of these fields.

## 8. Checking MathTS with Lean

| Work                                            | Issue                                                        |
| ----------------------------------------------- | ------------------------------------------------------------ |
| Fix `Interval` on overflow (does not need Lean) | [#3025](https://github.com/danielsimonjr/MathTS/issues/3025) |
| Certificates for polynomial results             | [#3030](https://github.com/danielsimonjr/MathTS/issues/3030) |
| Inequalities, sums of squares, `isAlways`       | [#3031](https://github.com/danielsimonjr/MathTS/issues/3031) |
| Exact integer results                           | [#3032](https://github.com/danielsimonjr/MathTS/issues/3032) |
| Equational proofs                               | [#3033](https://github.com/danielsimonjr/MathTS/issues/3033) |
| Audit of the `simplify` rules                   | [#3034](https://github.com/danielsimonjr/MathTS/issues/3034) |
| IEEE 754 oracle                                 | [#3035](https://github.com/danielsimonjr/MathTS/issues/3035) |
| `Fraction` and `gcdBigInt`                      | [#3036](https://github.com/danielsimonjr/MathTS/issues/3036) |
| Summation and norm kernels                      | [#3037](https://github.com/danielsimonjr/MathTS/issues/3037) |
| `Interval` enclosure                            | [#3038](https://github.com/danielsimonjr/MathTS/issues/3038) |
| Chunk planner and workbook graph                | [#3039](https://github.com/danielsimonjr/MathTS/issues/3039) |
| Mathlib project for real analysis               | [#3040](https://github.com/danielsimonjr/MathTS/issues/3040) |

Three kinds of evidence stay separate in all documentation: a _certificate_ proves one result; a _model proof_ is about a Lean model, not about the TypeScript; a _differential test_ links the two on the inputs tried.

## 9. Phases

| Phase | Content                                                    | Issues                                                                                                                                                                                                                                                                                                                                                                                 | Exit check                                |
| ----- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| 0     | package, decision record, CI                               | [#3026](https://github.com/danielsimonjr/MathTS/issues/3026), [#3027](https://github.com/danielsimonjr/MathTS/issues/3027)                                                                                                                                                                                                                                                             | a file with `sorry` fails CI              |
| 1     | write Lean: exporter, certificates, first kinds            | [#3028](https://github.com/danielsimonjr/MathTS/issues/3028), [#3029](https://github.com/danielsimonjr/MathTS/issues/3029), [#3030](https://github.com/danielsimonjr/MathTS/issues/3030)                                                                                                                                                                                               | a wrong factorization is rejected         |
| 2     | read Lean: extractor, statements as text, simple functions | [#3045](https://github.com/danielsimonjr/MathTS/issues/3045), [#3046](https://github.com/danielsimonjr/MathTS/issues/3046), [#3047](https://github.com/danielsimonjr/MathTS/issues/3047)                                                                                                                                                                                               | the example in section 2 runs end to end  |
| 3     | first new packages, with library values as tests           | [#3048](https://github.com/danielsimonjr/MathTS/issues/3048), [#3050](https://github.com/danielsimonjr/MathTS/issues/3050) to [#3053](https://github.com/danielsimonjr/MathTS/issues/3053)                                                                                                                                                                                             | Jones polynomials match the proved values |
| 4     | more certificates, rule audit, numeric models              | [#3031](https://github.com/danielsimonjr/MathTS/issues/3031) to [#3033](https://github.com/danielsimonjr/MathTS/issues/3033), [#3034](https://github.com/danielsimonjr/MathTS/issues/3034), [#3035](https://github.com/danielsimonjr/MathTS/issues/3035) to [#3038](https://github.com/danielsimonjr/MathTS/issues/3038), [#3039](https://github.com/danielsimonjr/MathTS/issues/3039) | per issue                                 |
| 5     | stable public API, `mathts-fusion`, second wave, Mathlib   | [#3041](https://github.com/danielsimonjr/MathTS/issues/3041), [#3054](https://github.com/danielsimonjr/MathTS/issues/3054), [#3055](https://github.com/danielsimonjr/MathTS/issues/3055), [#3040](https://github.com/danielsimonjr/MathTS/issues/3040)                                                                                                                                 | per issue                                 |

`mathts-algebra`, `mathts-topology` and `mathts-lie` do not need Lean and can start at any time. [#3025](https://github.com/danielsimonjr/MathTS/issues/3025) can be fixed now.

**Smallest useful slice:** phases 0 and 1, then level-1 text and `def` conversion from phase 2.

## 10. Risks

| Risk                                                   | Response                                                                     |
| ------------------------------------------------------ | ---------------------------------------------------------------------------- |
| Lean files run code when they are checked or built     | build outside sources only in a sandbox without secrets; rule 1 in section 4 |
| Lean releases often                                    | pin versions, bump one at a time, version the JSON                           |
| A translated function differs from its Lean definition | tests against Lean values; the wording "translated, tested"                  |
| A Lean definition differs from the usual meaning       | compare with a source outside the library before release                     |
| Readable text says more than the theorem               | fixed rules only; print all hypotheses; never guess a name                   |
| Five new packages add release and review work          | one at a time, each with an entry condition                                  |
| Users read "proved" as "MathTS is verified"            | the three kinds of evidence in section 8                                     |

## 11. Decisions needed

1. Are the package names and the first-wave order right?
2. Should `isAlways("x/x == 1")` be `true`? It is today, although `x/x` is undefined at 0 ([#3034](https://github.com/danielsimonjr/MathTS/issues/3034)).
3. May files translated from the library keep an Apache-2.0 notice inside this MIT repository?
4. Is readable output at levels 1 and 2 enough, or is AI-written prose wanted as a separate, clearly marked tool?

## 12. Sources

- [Lean 4](https://github.com/leanprover/lean4)
- [quantum-topology library](https://github.com/formal-math-library/quantum-topology)
- [Cedar: executable Lean models tested against production code](https://arxiv.org/abs/2407.01688)
- [Certifying rings of integers: SageMath computes, Lean checks](https://arxiv.org/abs/2409.18030)
- [An interface between Lean and Mathematica](https://arxiv.org/abs/2101.07758)
- [Herald: Mathlib statements and proofs in natural language, with language models](https://arxiv.org/abs/2410.10878)
- [Lean Zulip: ideas about a JavaScript backend](https://leanprover-community.github.io/archive/stream/270676-lean4/topic/Ideas.20about.20a.20JS.20backend.html)
- [FloatSpec](https://github.com/Beneficial-AI-Foundation/FloatSpec) and [flean](https://github.com/minusgix/flean), floating point in Lean 4
