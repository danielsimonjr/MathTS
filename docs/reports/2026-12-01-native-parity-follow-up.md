# Native parity follow-up, 1 December 2026

The starting revision is `66700aa`. Tracker #1860 links the original harness and the second audit. Issue counts below come from that audit. Re-run its probes before removing a baseline row.

## Findings and implementation order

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
