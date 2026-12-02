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

## Corrected reference calls

A second pass checked each of the 23 unusable references against its native signature. For example, regression fits take the design matrix before the response vector, Fisher's exact test takes one two-by-two table, and a discrete Lyapunov example needs a stable transition matrix. The haversine function takes four scalar coordinates and drops out of the collection inventory. The other 22 now have usable Array references. The classifier compares Gaussian-process predictions and log marginal likelihood and compares logistic coefficients, intercept, probabilities and labels.

The expanded inventory has 187 usable calls. Both runs used `--include-typed --timeout-ms=20000` under concurrent build load. Every call completed within that bound. The reference build used the source from #1914. The development build used the combined matrix changes described above with the expression adapter removed experimentally.

| Result                                     | Reference build | Development build |
| ------------------------------------------ | --------------: | ----------------: |
| Direct call agreed after matrix conversion |              49 |               140 |
| Direct call returned an equivalent Array   |              21 |                33 |
| Direct call threw                          |             103 |                12 |
| Direct result differed in shape or value   |              14 |                 2 |
| Expression name missing                    |             159 |                89 |
| Expression agreed after matrix conversion  |              22 |                92 |
| Expression returned an equivalent Array    |               6 |                 4 |
| Expression differed in shape or value      |               0 |                 2 |

The twelve direct exceptions came from `bsplineFit`, `elasticNet`, `fisherExact`, `gaussianProcessRegression`, `gpRegression`, `halfspaceIntersection`, `interpn`, `lasso`, `logisticRegression`, `ols`, `remez` and `ridge`. The two shape differences are the column vectors already identified for quaternion conversion and wavelet reconstruction.

With the twelve direct exceptions addressed in the development branches, the same 187 fixtures all completed through the native API. Direct calls had 157 matching results, 27 equivalent Arrays and three column-vector results. Expression evaluation had 118 matching results, four equivalent Arrays, three column vectors and 62 missing names. The third column-vector result was `interpn`, which returns one interpolated value per row in a matrix of query points. Its dedicated 3-D affine example checks both interior and boundary queries. All 47 workspace typecheck tasks passed on this combined build. These counts include unmerged changes and apply only to the enumerated fixtures.

## Direct and expression results across all 187 fixtures

The combined development build resolved all 187 public names through both entry points with the expression adapter removed. The Array, matrix and expression calls each completed within the 20-second per-call limit. The audit now supplies Katz centrality's required attenuation parameter and checks column-vector coordinates individually.

| Result on both entry points                                              | Functions |
| ------------------------------------------------------------------------ | --------: |
| Values matched after converting matrix output to an Array for comparison |       172 |
| Flat Array coordinates matched a matrix column in order                  |         9 |
| Both calls returned equivalent Arrays                                    |         6 |

The nine columns came from closeness, harmonic and Katz centrality, graph coloring, DBSCAN, spectral clustering, grid interpolation, quaternion conversion and wavelet reconstruction. The six Array results came from `connectedComponents`, `louvainCommunities`, `maxClique`, `mode`, `tukeyHSD` and `wavedec`. A value comparison alone cannot decide the storage contract for those six. The inventory covers public fixtures with numeric Arrays and scalar arguments. It does not establish parity for signatures with callbacks or options objects. The combined build includes pending pull requests.

### Calls with options objects

Add `--include-options` to include fixtures whose options contain scalar values. The fixtures now pass sample counts positionally, use a fixed seed and pass the GLM design matrix before the response. This adds four functions to the 187-function inventory. In the initial combined build, three direct calls threw and all four expression names were missing. On the sampling development branch, direct and expression calls reproduced the same seeded multivariate normal and Dirichlet draws as the Array calls. Wishart sampling produced the same list of draws with each draw in matrix storage. The Poisson GLM matched the Array fit's coefficients, fitted values, deviance and prediction for a new observation.

Run `bun functions/scripts/audit-matrix-inputs.mjs --check --timeout-ms=20000` after building to verify the combined direct and expression contracts. Check mode includes typed exports and scalar options. It fails on an unexercised eligible fixture, a missing expression name, an exception, a timeout, a value difference or an unexpected plain Array result. On the combined development build, all 191 functions passed. Both entry points produced 175 matching results, nine coordinate-equivalent matrix columns and seven list results.

The same combined revision also passed the 74 fixtures with two-dimensional numeric tables using three further input representations. Run check mode with `--table-storage=boxed-sparse`, `--table-storage=native-dense` or `--table-storage=native-sparse`. Each representation produced 60 matching results, nine coordinate-equivalent columns and five list results through both entry points. One-dimensional arguments retain their rank during these checks because sparse matrices are two-dimensional.

A constructor and storage-type check for homogeneous table operands exposed one additional difference that value comparison missed. Multiplying two matrix-package dense matrices returned a boxed dense matrix. Passing both operands directly to the selected native numeric backend preserved the result's class as well as its values and dimensions. With that development change, all 74 table fixtures passed the strengthened check in each of the three additional input representations.

### Calls with callbacks

Workers load callable arguments from the public fixture table by export name and fixture index. Each call receives fresh copies of mutable inputs. The completed callback development build includes the corrected sampled-gradient and complex matrix-function fixtures, and the native root-solving, differentiation, optimization, graph-search and integration changes.

On that build, `--check --timeout-ms=20000` exercised 203 public functions. The direct and expression runs each produced 187 matching results, nine coordinate columns and seven domain-specific lists. The 77 table fixtures passed separately in boxed sparse, native dense and native sparse storage. These counts describe one qualifying fixture per export. Dedicated regression tests cover additional shapes, overloads and callback options.

## Core arithmetic, trigonometric and bitwise tables

The shared fixture registry includes 58 additional two-dimensional numerical calls to functions also exported by mathjs. The scalar and binary arithmetic values are checked independently in `core-collection-mathjs-1873.test.ts`. For unary operations whose mathjs API requires explicit mapping, the reference applies the mathjs scalar function to each entry. The matrix inventory then compares the resulting MathTS Array and matrix behavior through both public entry points.

These cases exposed six representation-specific defects. Bitwise NOT on a native sparse matrix exceeded the audit deadline because its element mapper recursed on the whole operand. The expression transforms for bitwise AND and OR treated a matrix-package operand as a scalar. Direct and expression calls to factorial lost the native dense or sparse class. Subtraction and modulus on two native dense operands returned a boxed matrix. The regression suite checks both the entries and the class, including factorial at implicit zero entries.

For a boxed sparse matrix of boolean results, the sparse representation can return numeric zero for an implicit false entry. For example, both MathTS and mathjs return `[[true, 0], [true, true]]` for the integer predicate on sparse `[[0, 0.5], [1, 2]]`. Dense results retain the boolean false. The predicate oracle checks the two sparse APIs in the same representation.

On the combined adapter-removal candidate, the added table cases brought the default inventory from 312 to 370 fixtures. All 370 passed through direct calls and expressions. Each additional representation (boxed sparse, native dense and native sparse) passed all 150 table fixtures. The separate declaration inventory tracks public overloads still lacking an executable case.

Sparse validation also needs to preserve rank. An ordinary vector of length three and a sparse matrix of size 1×3 have distinct contracts. Against the installed mathjs version, both implementations rejected a sparse row in `dot` and returned 16 for sparse columns containing [1, 2, 3] and [2, 1, 4]. For `cumsum`, both returned [[1, 2, 3]] on the row and [[1], [3], [6]] on the column. Both also rejected sparse matrices in `flatten`, whose result would need one-dimensional sparse storage. These shape-specific outcomes are distinct from a failure on equal-rank operands.

### Typed samples and inverse spectra

The inventory converts top-level Float64Array fixtures to ordinary Arrays for the reference call, then constructs matrices for the direct and expression calls. For inverse Fourier transforms it retains the input record and boxes the real and imaginary components separately. The inverse transforms return time-domain sample Arrays.

The combined development build exercised 215 functions. Direct and expression calls each produced 197 matches, nine equivalent coordinate columns, seven domain-specific lists and two reconstructed signals. All 78 table fixtures passed separately in boxed sparse, native dense and native sparse storage. The real FFT test checks both odd and even signal lengths. The inverse STFT test reconstructs overlapping frames and checks that unequal frame dimensions raise an error.
