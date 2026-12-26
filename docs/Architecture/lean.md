# Optional Lean 4 integration

The private Lean workspace depends on core, expression and functions.
No workspace requires Lean. The workbook CLI loads it on demand for an experimental Lean export.
The main entry handles trees and strings in the browser. The Node entry locates
an existing installation and executes code. Neither installs tools. We keep
the compiler out of WebAssembly because upstream's WASM job is disabled and
the pinned Linux toolchain alone expands to about 3.3 GB.

## Scope and evidence

The project in `lean/lake` uses core Lean only. The separate weekly and
manual [Mathlib job](../../lean/tools/mathlib-spike/README.md) checks ten real
identities and runs the polynomial reader probe. It keeps neither a
cross-run cache nor a dependency in the core project (#3040). At publication, include the compiled TypeScript,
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

## Numerical comparison with binary64

[Oracle.lean](../../lean/tools/Oracle.lean) is an executable differential reference outside
the theorem inventory. The compiler can replace operations on Lean's ordinary Float
with hardware instructions. This program uses the logical `Float.Model` for binary64
rounding and integer arithmetic for exact decompositions.

For a trusted checkout after `bun run build`, put the pinned Lean installation on PATH.
From the repository root, use a fresh temporary directory for the executable.

```sh
out=$(mktemp -d)
lean -DwarningAsError=true -c "$out/Oracle.c" lean/tools/Oracle.lean
leanc -O1 -o "$out/oracle" "$out/Oracle.c"
node lean/scripts/float-oracle.mjs "$out/oracle" 3035 pr
bun lean/scripts/float-oracle.mjs "$out/oracle" 3035 pr
```

The seed is an unsigned 32-bit integer. Replace `pr` with `weekly` for the larger sample.
CI runs the two engines against the same executable in a network-isolated namespace.
The shared pull-request budget for compilation and both comparisons is 60 seconds.

The first output line is `mathts-f64-v1`. Each input line has an operation followed by
space-separated words of exactly 16 hexadecimal digits in most-significant-digit-first
order. Each request gets one line of output, including malformed requests (`ERR request`).
Each ordinary output word is lowercase. Compare NaNs by class and all other results
by bits, including signed zeros.

| Request                                                       | Result                                                                                                                                                                                           |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `abs x`, `sqrt x`, `add x y`, `sub x y`, `mul x y`, `div x y` | One word. Check each entry of the corresponding compiled AssemblyScript array kernel.                                                                                                            |
| `sum3 x y z`                                                  | One word from (x + y) + z. The driver checks a three-element dot product with all weights one, then requires the regrouped sum to fail.                                                          |
| `cmul a b c d`, `cdiv a b c d`                                | Real and imaginary result words for (a + bi) and (c + di). Division follows the zero, axial, nonfinite, compensated, scaled and robust branches.                                                 |
| `fraction x [cap]`                                            | Reduced signed numerator and positive denominator in decimal, separated by a slash, or `nonfinite`. The optional cap is a positive unsigned hexadecimal integer word, defaulting to one million. |
| `decimal x`                                                   | Shortest decimal value in normalized exponential form or NaN or signed infinity. Compare all digits with BigNumber.fromNumber(x).toExponential().                                                |

The fraction model evaluates continued-fraction convergents with rounded binary64
stopping tests. The decimal model searches up to 17 significant digits and tests
both adjacent decimal grid points against the model, resolving ties to even. It
normalizes negative zero to match BigNumber. The complex division model uses
the exact binary order for scaling. JavaScript's Math.log2 can round across an
integer boundary near powers of two. A mismatch there warrants inspection.

The comparison is specific to the operation order in the implementation. A SIMD
reduction or blocked GEMM needs a model of its own accumulation order, including
any fused operations. This sample gives no claim about those kernels or WebGPU.

## Reviewed models

| TypeScript function                                      | Lean module and statements                                                                                                                                                         | Scope                                                                                                                                        |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `gcdBigInt`                                              | MathTS.Num.Euclid, `loop_eq_gcd`, `gcdBigInt_correct`, `gcdBigInt_safe_branch`                                                                                                     | Both magnitude loops terminate. The number branch assumes exact conversions and JS remainder for nonnegative integers through 2^53.          |
| `Fraction` constructor                                   | MathTS.Num.Fraction, `make_defined_iff`, `normalized`                                                                                                                              | Zero denominators fail. All successful outputs use the positive, reduced Rat representation.                                                 |
| Fraction arithmetic                                      | `add_correct`, `subtract_correct`, `multiply_correct`, `negate_correct`, `inverse_correct`, `divide_correct`, `powNat_correct`, `pow_nonnegative`, `pow_negative`, `zero_pow_zero` | Integer formulas agree with Rat for exact operands. This value model leaves cross-cancellation optimizations to differential testing.        |
| Fraction comparisons and rounding                        | `compare_correct`, `floor_correct`, `ceil_correct`, `trunc_correct`, `round_tie`, `mod_correct`                                                                                    | Zero decimal places, ties toward positive infinity and floor-based modulus.                                                                  |
| `gcdBigInt` fast branch                                  | MathTS.Num.FractionConversion, `Euclid.safe_binary64`                                                                                                                              | Every positive magnitude through 2^53 has a normal binary64 significand and exponent. Zero is exactly representable.                         |
| `Fraction.floor`, `ceil`, `trunc`, `round`, `mod`        | `truncBound_floor`, `truncBound_ceil`, `trunc_tdiv`, `round_correct`, `mod_positive`, `mod_negative`                                                                               | Bigint division truncates toward zero. Rounding is floor of x + 1/2. The remainder is zero or has the divisor's sign and smaller magnitude.  |
| `Fraction.toContinuedFraction`, `fromContinuedFraction`  | `floor_remainder`, `floor_first`, `expand_positive`, `continued_terms`, `rebuild_scaled`, `continued_roundtrip`                                                                    | The first term is the floor and later terms are positive. Rebuilding recovers every rational, including negative inputs.                     |
| `Fraction.fromNumber`                                    | `Conversion.convergents_cap`, `Conversion.candidate_cap`, `normalize_cap`, `fromNumber_cap`, `fromNumber_nonfinite`                                                                | Nonfinite inputs fail. Finite inputs with a cap of at least one produce a denominator at most the cap.                                       |
| `planChunks`                                             | MathTS.Struct.Chunk, `planChunks_balanced_valid`, `planChunks_fixed_valid`, `planChunks_exactly_once`                                                                              | Normalized chunk counts, split points and coverage.                                                                                          |
| `detectCycles`, `topologicalSort`, `getDependentsOfMany` | MathTS.Struct.Workbook, `detectCycles_sound`, `detectCycles_empty_iff`, `topologicalSort_valid`, `getDependentsOfMany_stale`, `getDependentsOfMany_sound`                          | Completed DFS traversals with resolved dependencies. The model abstracts sibling order and duplicate edges and assumes traversal completion. |

The conversion model uses the binary64 tolerance, a 128-step limit and
the same last-accepted convergent rule. The cap proof is independent of
the accuracy of intermediate convergents. It makes no best-approximation
claim. For example, `Fraction.fromNumber(0.4, 3n)` gives 1/2, although
1/3 is closer. The continued-fraction round trip has only one direction
for general term lists. Both `[0, 1, 1]` and `[0, 2]` represent 1/2.

`lean/tools/check-fractions.ts` checks reduced pairs, exceptional inputs,
the gcd threshold, 500 seeded continued-fraction expansions and their
inverses, and finite and nonfinite binary64 conversions.

Review changes to numeric sources against the models before updating
`lean/scripts/model-sources.test.mjs`. For branch cuts and assumptions in the
symbolic layer, see the [simplifier audit](../audit/simplify-rules.md).

## Certificate and model guides

- [Polynomial results](lean-polynomials.md)

- [Checking equational proofs in Lean](lean-equations.md)
- [Rational polynomial ideals](lean-ideals.md)
- [Rational inequality and endpoint evidence](lean-inequalities.md)
- [Integer certificates](lean-integers.md)
- [Interval enclosure checks](lean-interval.md)
- [Stable reductions and Lean](lean-stable.md)

## Structured expressions

Use `toLeanExpression` for scalar comparisons, comparison chains, scalar conditionals, sums of literal lists and rectangular literal arrays. It reports whether the result is a scalar, proposition or matrix. A matrix is an array of rows with shape metadata. This format does not claim matrix algebra laws. Inactive branches guard their denominator obligations so expressions such as `x == 0 ? 0 : 1 / x` do not require an unconditional nonzero hypothesis.

Run `bun lean/tools/check-structured.ts` with the pinned compiler to check elaboration and closed examples. See the [workbook guide](../../workbook/README.md) for the optional CLI. Workbook certificates currently support standalone arithmetic equalities and use a separate scalar exporter.
