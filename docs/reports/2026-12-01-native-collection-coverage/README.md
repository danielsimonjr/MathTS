# Native collection declaration and fixture coverage

On December 1, 2026, the integrated MathTS candidate exercised **292 public fixtures across 284 exports** with boxed matrix operands. All 292 met their direct and expression contracts. A scan of the declarations and runtime dispatch signatures found **657 unexercised collection positions across 444 exports**, plus 85 positions where the only explicit collection evidence was a typed buffer. These are gaps in this fixture suite. Confirming an implementation defect requires a valid input and an observable difference. [Operand inventory](./collection-operands.tsv) · [Executed fixtures](./fixture-results.tsv)

| Operand classification                                                       | Positions | Distinct exports |
| ---------------------------------------------------------------------------- | --------: | ---------------: |
| Exercised through a shared fixture                                           |       419 |              284 |
| Collection candidate without an executed fixture                             |       657 |              444 |
| Typed-buffer candidate without an executed fixture                           |        85 |               66 |
| Declared collection of domain objects, strings or other specialized elements |        33 |               28 |
| Reviewed shape, index, permutation, kernel buffer or workspace operand       |       114 |               53 |
| Unconstrained input with unknown collection contract                         |       107 |               98 |
| Total                                                                        |     1,415 |              919 |

The same export can appear in several categories. A position counts once per export, including a declared variadic position. For example, a function accepting both a matrix and a dimensions list has two positions. A passing fixture at one position gives no evidence about a different position or every combination of overloads. Other package tests may cover positions for which the shared matrix fixture suite has no example.

## Directly verified gaps

A second integrated build exercised 26 additional statistics exports with valid numeric fixtures. Seven had incorrect direct results or rejected valid boxed inputs. Thirteen matched directly and had no expression binding. Six matched on both routes. The probe records the complete array result and both outcomes. It compares empirical CDF coordinates and evaluates the returned CDF at four query points. [Probe inputs and comparisons](./probe-candidates.mjs) · [Probe observations](./candidate-probes.tsv)

| Observation                                     | Exports                                                                                                                                                                           |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Direct statistic differs                        | `shapiroWilkTest`, `chiSquareTest`                                                                                                                                                |
| Direct boxed call throws                        | `andersonDarlingTest`, `mahalanobis`, `moodMedianTest`, `hotellingT2`, `proportionZTest`                                                                                          |
| Direct matches and expression name is undefined | `gTest`, `powerDivergence`, `runsTest`, `gstd`, `gzscore`, `pmean`, `theilSen`, `siegelSlopes`, `partialCorrelation`, `energyDistance`, `wassersteinDistance`, `signTest`, `ecdf` |
| Direct and expression match                     | `cohensD`, `hedgesG`, `rankBiserial`, `weightedMean`, `weightedQuantile`, `multipleComparison`                                                                                    |

For observed counts `[12, 8]` and expected counts `[10, 10]`, Pearson’s statistic is 0.8 with one degree of freedom. The boxed call returned zero with a nonfinite degree of freedom. On the ten-element sample in the probe, the Shapiro–Wilk statistic changed from 0.9701646113026628 to 1. Both expression calls also threw. The target of this comparison is MathTS’s own array contract. These probes do not establish independent numerical accuracy for each array result.

Six further cases exercise geometric predicates. The boxed calls to `orient2D`, `orient3D` and `inCircle` each returned zero for a strictly positive orientation or interior-circle case. The boxed call to `barycentricCoordinates` returned three nonfinite coordinates, `pointInTriangle` rejected an interior point, and `polygonIsConvex` accepted a concave polygon. All six names were absent from the expression evaluator.

## How the inventory works

The scanner enumerates the public functions barrel with the TypeScript checker, visits every callable overload, follows type aliases, unions, intersections and generic constraints, and inspects only input parameters. It expands tuple rest parameters into their actual positions. It handles numeric nested arrays, readonly arrays and tuples, typed arrays, structural numeric index signatures, nominal matrix classes and matrix-like contracts exposing `toArray` plus dimensions. It also reads the installed function’s typed-dispatch signature table. Function-valued parameters are opaque, so an array used only by a callback or returned by a function cannot introduce a collection operand. An array of callbacks, such as `funm` derivatives, is a domain collection. The report includes source paths and the type or dispatch tokens for review. [Inventory generator](./inventory.mjs)

The scanner joins observed fixture indices to the arguments actually boxed by the existing matrix audit, including the explicitly supported spectrum record. For each exercised position, the table records the direct and expression verdicts. Of 292 executed fixtures, 273 produced ordinary matches, nine produced column vectors, eight returned documented lists, and two returned signals. All classifications agreed across the two call routes. This snapshot used the default boxed matrix storage. Native dense and sparse classes, mixed storage, other typed-array constructors, and unexecuted overload combinations need separate evidence.

A bare `any`, `unknown` or unconstrained generic does not declare a matrix contract. Opaque record fields are outside the scan unless a fixture exposes their collection role. A declaration that accepts only a typed buffer can describe a low-level kernel. Some numeric arrays represent dimensions or internal workspaces. Allocation-free geometry kernels use flat storage with caller-specified offsets and writable output buffers. The generator identifies reviewed examples of those roles. Remaining collection candidates need function-specific review before a matrix example becomes a parity requirement. The CLI includes public aliases as separate export names.

## Reproduction

Build the candidate first. Run the strict audit on that checkout with Bun, then run the scanner against its tab-separated output. Pass an absolute path to a TypeScript 6.0.3 package directory that provides the JavaScript checker API. The scanner reads it directly and makes no change to workspace dependencies. This example assumes the report directory and candidate have been assigned to the indicated shell variables.

```sh
cd "$candidate"
bun run build
bun functions/scripts/audit-matrix-inputs.mjs --check --timeout-ms=45000 > fixture-results.tsv
bun "$report/inventory.mjs" "$candidate" fixture-results.tsv "$compiler" > collection-operands.tsv
node "$report/probe-candidates.mjs" "$statistics_candidate" > candidate-probes.tsv
```

The fixture inventory used local integration tree `9af20be43c0b0b62d3bc8e4d1346b572d805b9d8`. Its fixture source SHA-256 was `220613ff76bd013ff4adc74da8f9ce73b3a7f90475a86294466925739796c41b` and its matrix audit SHA-256 was `8f1254d902aa568b9e93adb1d415acfd219bd8f0ac1a14384df79a043bb35075`. The separate statistics probes used the later wave-two build whose functions entry point SHA-256 was `e7455c6d2e1a5726382687c106b54baf9f322b0a42bc0efb09ea2eb86fa7965a`. These snapshots combine in-flight changes for [issue #1873](https://github.com/danielsimonjr/MathTS/issues/1873). Repeating the commands on a later revision will reflect its fixtures and implementations.

## Current operand-contract evidence

The declaration inventory can incorporate cases executed by the collection contract test. Set `NATIVE_COLLECTION_MANIFEST` to an explicit output path when running the test, then pass `--manifest=<path>` to the inventory. A manifest record is emitted after each case completes and records the substituted positions, attempted representations, expression eligibility, and observed differences. An observed case is evidence that the position was exercised, not a claim that every representation passed. Inspect the test result and its differences ledger for the outcome. Default test runs write no manifest.

Use `--mathjs` to restrict rows to names that are callable exports of the installed MathJS oracle. This filter does not imply identical signatures or that a fixture gap is a defect. The original three-argument inventory invocation continues to report all native names.

```bash
cd functions
NATIVE_COLLECTION_MANIFEST=/tmp/collection-manifest.jsonl bunx vitest run tests/collection-contract-1873.test.ts --maxWorkers=1
cd ..
bun docs/reports/2026-12-01-native-collection-coverage/inventory.mjs "$candidate" fixture-results.tsv "$compiler" --manifest=/tmp/collection-manifest.jsonl --mathjs
```

On clean main `c1160472`, the legacy fixture audit contained 399 calls. The contract test emitted 537 case/operand observations. With the MathJS filter the declaration inventory contained 351 positions across 254 names: 212 had contract observations, 14 were exercised only by the legacy audit, 50 had a fixture gap, 66 had an unknown contract, eight were domain operands, and one was a typed-buffer gap. These counts are a snapshot, not a measure of missing functionality.

A focused direct and expression check found a genuine gap in `corr`: mixed Array/boxed-matrix vectors throw regardless of which operand is boxed, although Array/Array and matrix/matrix return `1` for `[1,2,3]` and `[2,4,6]`. MathJS 15.3.0 returns `1` in all four combinations and SciPy 1.17.0 `pearsonr` gives `0.9999999999999998`. This mixed-operand case is a candidate for a focused repair. The observed MathJS cases for matrix-valued `quantileSeq` probabilities, the second `kron` operand, `sylvester`'s third operand, `lyap`'s second operand, `sqrtm`, and `diff` matched the native values in the sampled calls; an inventory gap by itself warrants a fixture review, not a defect claim.
