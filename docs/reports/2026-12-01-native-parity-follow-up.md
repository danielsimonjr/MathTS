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
