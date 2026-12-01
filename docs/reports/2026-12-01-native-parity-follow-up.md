# Native parity follow-up, 1 December 2026

The starting revision is `66700aa`. Tracker #1860 links the original harness and the second audit. Issue counts below come from that audit. Re-run its probes before removing a baseline row.

## Native API decisions and verification

MathTS uses mathjs as a behavioral reference. The checks exercise the native functions entry and expression evaluator. Native types, algorithms and interfaces can provide the same capability. The work is confined to the native packages.

| Capability                        | Native route and evidence                                                                                                                                                                                                                                                                                                                                                            |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Chain an imported function        | `chain(value).pipe(fn, ...args)` forwards the accumulator to the imported function. The export-enumeration test and bundle gates shipped in [#1886](https://github.com/danielsimonjr/MathTS/pull/1886).                                                                                                                                                                              |
| Small dense matrix arithmetic     | Dense addition and scalar multiplication have Matrix/Array ratio gates of 1.5. The gates shipped in [#1888](https://github.com/danielsimonjr/MathTS/pull/1888). Programmatic support across the scientific functions remains tracked in [#1873](https://github.com/danielsimonjr/MathTS/issues/1873).                                                                                |
| Print a Fraction-valued Unit      | The native Unit retains its fractional magnitude through addition, conversion and display. The regression shipped in [#1883](https://github.com/danielsimonjr/MathTS/pull/1883).                                                                                                                                                                                                     |
| Bigint result types               | Integer operations preserve bigint, exact quotients can be Fraction, and real approximations use BigNumber. The [decision record](2026-12-01-bigint-result-types.md) reviews 103 cases at the starting revision. After #1885, 67 cases still had a review flag at `81a0d18`. [#1896](https://github.com/danielsimonjr/MathTS/pull/1896) classifies 49 as intentional and 18 as gaps. |
| Display expression decompositions | `format(evaluate(expr))` displays named factors and permutations for `lup`, `qr` and `slu`. [#1890](https://github.com/danielsimonjr/MathTS/pull/1890) tests that route and documents the default JavaScript string conversion.                                                                                                                                                      |
| Verify rich matrix operations     | Check rational solutions and BigNumber values beyond binary64 precision. For Schur factors, check both orthogonality and reconstruction, the zero pattern below the diagonal blocks, and eigenvalues where known. Work is tracked in [#1875](https://github.com/danielsimonjr/MathTS/issues/1875).                                                                                   |

## Initial findings and implementation order at `66700aa`

1. **Fraction-valued Unit (#1869).** The built native functions entry prints `unit(fraction(1,2), 'm')` as `1/2 m`. Adding the value to itself prints `1 m`, converting it to centimetres prints `50 cm`, and expression construction prints the same half metre. Cover these public entry points. The instance JSON key is a separate open row.
2. **Numeric configuration (#1875).** Reuse the exact-integer decisions in #1864. For bigint configuration, prefer a bigint for exact integer operations, a Fraction for exact rational division and a BigNumber for decimal approximation. Apply that proposed rule to each operation's contract before assigning any of the 95 review verdicts. Exercise angles, dimensions, matrix operations and typed scalar results separately. Validate values as well as result types.
3. **Strings and formatting (#1876).** Test valid numeric strings and rejected text through both the barrel and evaluator under each number configuration. Use a shared typed conversion. Exercise Complex components and BigNumber against the same precision and exponent threshold cases. Test each new BigNumber capability against exact decimal strings.
4. **Matrix inputs (#1873).** Separate scalar results (distance, selection) from collection results (transforms, convolution). Exercise both public entry points with equivalent Array and Matrix inputs before removing the evaluator adapter. Compare warm medians for dense add and scalar multiply with the same array operations. The issue sets the ratio at 1.5.
5. **Chains (#1866).** Try the issue's explicit function argument route with barrel-only functions such as ptp. Test argument forwarding, result chaining and error propagation. Compare the one-name import and evaluate bundles before merging.
6. **Termination probes.** Each call below ran in a separate Bun process against the built functions entry, with a four-second process timeout. All returned. These results cover only the argument positions shown. Obtain the original argument tuples or extend bounded probes across positions before classifying the reports as hangs.

| Call                         | Result                     |
| ---------------------------- | -------------------------- |
| coulombFG([1,2],1,2)         | Object with NaN components |
| noncentralFCDF([1,2],3,10,4) | NaN                        |
| lerchPhi([1,2],2,1)          | NaN                        |
| polylog(2,[1,2])             | NaN                        |
| coulombG([1,2],1,2)          | NaN                        |

Draft PR #1882 owns evaluator changes and the options, syntax and docs-example baseline updates. Coordinate edits to those paths after it lands. PR #1547 owns release aggregation. Keep native changes independent of both.

## Large-array termination probes (#1894)

The original robustness sweep included a 2,000-element array. At `e92df8f`, using `a = Array.from({ length: 2000 }, (_, i) => i)`, each of `coulombFG(a, 1, 2)` and `coulombG(a, 1, 2)` exceeded a 12-second process deadline. Both call the same continued fractions. Their iteration limit bounds loop count, while each iteration can repeatedly convert the array to a string.

Replacing each argument of `lerchPhi(0.5, 2, 1)` separately with the same array returned NaN in about 7–8 seconds per call on the test machine. The corresponding array probes for `noncentralFCDF` and `polylog` completed within their deadline, including omitted-argument, ragged, and 2,000-element cases. The exact input for the reported noncentral F stall remains unknown.

The #1894 regression covers all three positions of the two Coulomb functions and the Lerch function. Each rejects the array before entering its iterative kernel. The scalar oracle suite continues to check finite numeric results.

## Noncentral F and polylogarithm scalar inputs

The timeout probe completed for both functions on the tested inputs. A separate check found a numerical error caused by JavaScript coercion. At revision `e8cb640`, `noncentralFCDF(1, 3, 10, 4)` returned `0.2070405321714428`, while wrapping the numerator degrees of freedom in `[3]` returned approximately `9.84606e-8`. The mixture computes `dfn + 2 * j`, so an array could trigger string concatenation. In `polylog`, a one-element array could be accepted as a scalar and a longer array could run the series to its term limit with a NaN result. Both functions now check every scalar argument before arithmetic or iteration. Tests cover ordinary arrays, typed arrays, native matrix values, and the scalar reference cases.

## Combined numeric verification for #1875 and #1876

A December 1 development build combined the native changes for number configurations, dimensions, matrix operations, formatting and BigNumber methods. The reproduction used mathjs 15.3.0 and the native parity fixtures in `functions/tests/native-parity`. The implementation includes #1884, #1889, #1890–#1893, #1896–#1897, #1899, #1901–#1903, #1907–#1912 and #1928–#1929. Several of those PRs were still in CI when measured.

| Suite                        | Stored comparison rows | Rows classified as a gap | Bigint rows still marked needs-review |
| ---------------------------- | ---------------------: | -----------------------: | ------------------------------------: |
| Numeric configuration sweep  |                     99 |                        0 |                                     0 |
| Documentation examples       |                    773 |                        0 |                                     0 |
| Formatting and other options |                     32 |                        0 |                                     0 |
| Class behavior               |                     69 |                        9 |                                     0 |

The stored rows include intentional result-type and representation differences. The nine remaining class gaps concern eight Complex static members and the Matrix row-access convention. The sweep measures documented fixtures and its comparisons normalize some values. The focused native runs checked 256 function tests and 55 core tests. At 40 decimal digits, `atan2(2,2)/pi` under bigint configuration returned `0.25`. The QR test reconstructed a matrix containing integers larger than 2⁵³, and a separate numerical check verified the rectangular example's diagonal magnitudes.

After regenerating the combined baselines, all 29 native parity checks in 11 files passed on a normal run. Integrating all branches made two documentation-example patterns stale: the old comparison/unary-plus pattern and the mixed bigint/constants pattern. The combined verification removed both. The exact real/imaginary-part signature verdict removals come from #1897. Repeat the ordinary suite on the merged revision before closing either issue.

A subsequent combined build included the eight native Complex constants and compared row matrices through the documented native `rowList()` accessor. All nine earlier class gaps cleared. The class comparison recorded 3,563 matching cases and 60 other outcomes, including the documented Complex magnitude coercion. All 29 native parity checks in 11 files passed on the normal verification run. These results describe the combined development build while the constituent changes are in review.

The combined build with decimal diagonal padding, counted matrix sampling and the documented magnitude-coercion verdict passed all 29 native parity gates in a normal run. Five comparison suites contained zero entries labelled `gap` or `needs-review`. They retained 99 numeric-configuration rows, 48 other configuration rows, 765 documentation-example rows, 60 class-behavior rows and 31 options rows. These counts cover stored comparisons, including intentional native differences. They do not establish that every exported signature or every possible input has been tested.

A joint numeric and matrix integration run passed the 29 native parity checks and all 47 workspace typecheck tasks. Its collection audit exercised 217 fixtures through both the public functions and the expression evaluator. All 80 table fixtures also passed separately in boxed sparse, native dense and native sparse storage. These results were measured on a local integration checkout while the individual pull requests were in review.

The full native functions suite on the joint numeric and matrix checkout passed 14,956 tests across 799 files. This run included the expression unit renderer, matrix sampling and sparse elementwise operations.

At main revision `6321c2e`, direct calls to the built native entry produced `1230` for `format(bignumber('1234.5678'), 3)`, `1.23 - 2.35i` for fixed two-place formatting of `complex(1.23456, -2.34567)`, and `1/2 m` for `unit(fraction(1, 2), 'm').toString()`. The 29 baseline checks passed on that revision. Numeric-string addition still raised a type error there. The integrated numeric-string branch passed its 161 focused tests and all 29 baseline checks against that main revision.

The matrix audit in #1968 now exercises every eligible fixture for each function. Adding odd-length forward and inverse frequency shifts alongside the even-length cases yielded 219 fixtures across 217 functions on the joint checkout. All 219 passed through both direct calls and expressions. Each of the three separate storage runs passed all 80 table fixtures.

## Collection coverage and expression adapter removal (#1873)

The acceptance test has two independent dimensions. Each eligible public collection overload needs a representative input, and each input needs a mathematical reference result through both the programmatic and expression APIs. A passing fixture count measures the second dimension for the cases already registered.

At main revision `c345284`, the strict runner exercised 191 functions. Of these, 130 passed the direct-call contract and 78 passed both entry points. A combined development checkout for draft #1958 passed 219 fixtures across 217 functions, including all 80 table fixtures in boxed sparse, native dense and native sparse form. An independent review then found public functions without applicable fixture entries. Comparing equivalent arrays and matrices before and after adapter removal exposed the following cases.

| Function                        | Reference result or contract                                                                         | Observed matrix behavior on the adapter-removal candidate |
| ------------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| minSelect and maxSelect         | Selecting two elements from [7, 2, 5] yields [2, 5] and [7, 5], respectively                         | Both returned an empty result                             |
| mutualInformation               | Identical balanced binary samples have mutual information ln(2)                                      | Returned zero                                             |
| trapz                           | The audited sample has integral 7.5                                                                  | Returned zero                                             |
| autoCorrelation and unwrapPhase | The array input provides a finite reference vector                                                   | Matrix inputs threw                                       |
| leastSquares                    | A full-rank 3-by-2 system with a length-three response gives coefficients [2, 3] in the audited case | Returned NaN coefficients                                 |
| griddata                        | Four scattered samples on a two-by-two grid reproduce [[0, 1], [2, 3]]                               | Returned an empty array                                   |

PR #1972 covers selection and correlation, and #1973 covers mutual information. Track each additional fix and its regression fixture in #1873. Before marking #1958 ready, reconcile the declared collection overloads with the executable cases, record why any overload is excluded, and rerun the integrated checks after the native dependencies merge. Functions accepting callbacks, returning records, or returning scalars need cases that verify their individual contracts.
