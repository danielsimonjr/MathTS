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

On December 1, the same 188 fixtures ran against a local build combining the native matrix changes. Both builds had the same 23 invalid reference calls. The table compares the 165 usable calls. The combined column records a development build while its PRs were under review.

| Result                                     | Baseline | Combined |
| ------------------------------------------ | -------: | -------: |
| Direct call agreed after matrix conversion |       49 |      111 |
| Direct call returned an equivalent Array   |       16 |       29 |
| Direct call threw                          |       91 |       20 |
| Direct result differed in value or shape   |        9 |        5 |
| Expression name missing                    |      137 |      100 |
| Expression agreed after matrix conversion  |       22 |       62 |
| Expression returned an equivalent Array    |        6 |        2 |
| Expression differed in value or shape      |        0 |        1 |

All eight examples named in #1873 agreed with their Array reference through both entry points. The five direct differences were `kdTreeRadius`, `nnls`, `peakWidths`, `quaternionFromRotationMatrix`, and `segmentSegmentClosest`. The quaternion conversion accounts for the expression difference. Its documented matrix result is a four-entry column, and its Array result is a flat vector. A dedicated test checks the column's values and storage. The other four need investigation.

The build combined `e8cb640` with the native source changes from #1905 (`27b94ee`), #1906 (`b9fad5c`), #1913 (`232c9a2`), #1915 (`c782577`), #1916 (`b331dde`), #1917 (`4af8417`), #1918 (`9cd9731`), #1919 (`6a7ba55`) and #1920 (`335c26b`). All 110 tests in the issue-specific and native parity suites passed, as did all 47 workspace typecheck tasks. To repeat the comparison after integration, build the new revision and run the inventory with `--include-typed`.

The original `knnClassify` and `knnRegress` reference fixtures passed a flat point as a batch of query rows. Their Array results had no documented interpretation. The fixtures now pass a one-row batch. The historical counts above describe the original fixtures, and comparisons after the correction should run both builds with the corrected inputs.
