# Native collection inputs in #1873

At revision `aaf063e`, 145 public functions had a usable numeric-array reference call in this audit. Replacing those arrays with boxed dense matrices caused 91 direct calls to throw and nine to return a different value. Another 15 returned the same value in a JavaScript array. The other 30 matched. Expression evaluation could resolve eight of the 145 names. The original estimate of 119 functions came from a different inventory.

| Function named in #1873 | Direct matrix call | Expression with matrix operands |
| ----------------------- | ------------------ | ------------------------------- |
| connectedComponents     | Array              | Array                           |
| convolve                | Throws             | Array                           |
| cross3D                 | Different value    | Array                           |
| dct                     | Throws             | Array                           |
| distance2D              | Different value    | Match                           |
| lagrangeInterp          | Different value    | Match                           |
| polyFit                 | Throws             | Array                           |
| quickSelect             | Different value    | Match                           |

`connectedComponents` illustrates why return shape needs a function-specific check. A graph can have components of unequal sizes, so the natural result is a list of vertex lists. By comparison, the coefficients of `polyFit` form one vector, and a test can check its storage and orientation.

## Reproduce the inventory

Run `bun run build`, then `bun functions/scripts/audit-matrix-inputs.mjs` from the repository root. The second command prints a tab-separated line for each probed export. It enumerates the native namespace, selects plain functions with a numeric-array fixture, and reuses the fixture for direct calls and expressions. The reference is a direct Array call. Each matrix call receives fresh arguments. The expression receives its matrices through scope variables. The Array reference, direct matrix call and expression call each have a five-second timeout in a replaceable worker. This prevents three individually responsive calls from sharing one deadline.

Of 168 candidate exports, 23 lacked a usable reference result for their chosen fixture. They are recorded as `invalid reference` and excluded from the 145 comparisons. For a function with multiple representative calls, the audit takes the first qualifying fixture. The default inventory covers plain functions. To continue tracking a function after it gains typed dispatch, run `bun functions/scripts/audit-matrix-inputs.mjs --include-typed`. At the same revision this covered 188 exports. The 20 additional fixtures all had usable references, and all 20 expression names resolved. Of their direct calls, 19 matched and one returned an equivalent JavaScript array. The 168 plain-function results were identical in both runs. Functions with callback arguments or no qualifying fixture still need separate coverage.

## Reading the results

- `match` means the result agrees after converting matrices, including matrices in a list of wavelet bands, to their Array representations. Dedicated tests verify concrete matrix storage, orientation and empty dimensions.
- `array` means the Array input and boxed Matrix input both returned equivalent JavaScript arrays. A vector transform, a list of graph components and a list of decomposition records can have different return contracts.
- `different value` and `throws` identify reproducible direct-call candidates for investigation. A numeric array may represent dimensions, a coordinate vector, or a matrix, so its role must be confirmed before changing dispatch.
- `missing name` means the expression evaluator could not resolve the export. Many of these functions are MathTS extensions. This measures agreement between native entry points separately from comparison with mathjs.

For Gaussian KDE the audit compares the fitted bandwidth and densities evaluated at −1, 0 and 1. Each fit creates a fresh evaluation function, so function identity cannot establish agreement.

The baseline exercises boxed dense matrices. Individual function tests cover sparse matrices, matrix-package classes, mixed Array and Matrix operands, and configuration-dependent results.

## Combined native implementation check

The December 1 comparison used identical fixtures on both builds, including one-row query batches for `knnClassify` and `knnRegress`. Of 188 fixtures, 165 produced usable Array references on both builds. Neither build timed out on those calls.

| Result                                     | Baseline | Combined |
| ------------------------------------------ | -------: | -------: |
| Direct call agreed after matrix conversion |       49 |      135 |
| Direct call returned an equivalent Array   |       16 |       28 |
| Direct call threw                          |       89 |        0 |
| Direct result differed in value or shape   |       11 |        2 |
| Expression name missing                    |      137 |       72 |
| Expression agreed after matrix conversion  |       22 |       87 |
| Expression returned an equivalent Array    |        6 |        4 |
| Expression differed in value or shape      |        0 |        2 |

Both remaining differences are output shapes. For `quaternionFromRotationMatrix` and `waverec`, the Matrix result is a column and the Array result is a flat vector. The four numerical entries agreed in each fixture. The expression audit still found 72 unresolved names. The 23 unusable Array references provide no evidence of matrix support.

The combined development build includes native changes from #1905, #1906, #1913, #1915–#1922, #1924–#1926 and the native filter-design branch. It passed 130 integration tests in 27 files and all 47 workspace typecheck tasks. Rebuild the target revision and run the inventory with `--include-typed` to repeat the comparison after the PRs merge.
