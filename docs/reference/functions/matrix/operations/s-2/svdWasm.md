# svdWasm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/svd/svd-wasm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/svd/svd-wasm.ts)

**Surfaces:** package root

**Usage**

```ts
function svdWasm(matrix: DecompositionMatrixInput, options?: SVDOptions): Promise<SVDResult>;
```

<!-- END GENERATED -->

The Promise-wrapped thin singular value decomposition.

## Details

- `await svdWasm(A, options?)` resolves to `{ U, S, V, rank }`, truncated to the thin (economy) form: `U` is `m × k`, `V` is `n × k` and `rank` counts the singular values above the rank tolerance, for `k = min(m, n)`.
- The WASM SVD path was retired (it measured slower than the JavaScript kernel), and the wrapper keeps the `async` shape only so existing `await` callers are unaffected.
- The `options` of the SVD kernel apply: `tolerance`, `maxIterations`, `fullMatrices`, `computeUv` and `rankTolerance` (default `1e-10`), which sets the `rank` field.
- `A` may be a `DenseMatrix`, a `SparseMatrix`, a nested array, a square `Float64Array` or a `{ data, rows, cols }` descriptor.

## Examples

### Basic Examples

- `await svdWasm([[4, 0], [0, 9]])` resolves to `U` orthonormal, `S = [9, 4]`, `V` orthonormal and `rank = 2`.

## See Also

[`singularValues`](../../../functions/typed/s-2/singularValues.md) lists the values, and [`pinv`](../../../functions/typed/p-1/pinv.md) inverts them above the rank tolerance.
