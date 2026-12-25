# pinv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/svd-derived.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/svd-derived.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
pinv(args_0: number): number
pinv(args_0: Complex): Complex
pinv(args_0: BigNumber): BigNumber
pinv(args_0: Fraction): Fraction
pinv(...args: unknown[]): unknown
```

**See Also:** [`cond`](../c-3/cond.md) · [`lowRankApprox`](../l-4/lowRankApprox.md) · [`norm2`](../n-1/norm2.md) · [`normFro`](../n-1/normFro.md) · [`singularValues`](../s-2/singularValues.md)
<!-- END GENERATED -->

The Moore-Penrose pseudoinverse of a matrix as a nested array.

## Details

- `pinv(A)` returns `A⁺` of shape `n × m` for an `m × n` input `A`, computed from the full singular value decomposition.
- A singular value `s` is inverted when `s > rankTolerance · max(S)` and set to `0` otherwise (default `rankTolerance` `1e-10`).
- `A` may be a `DenseMatrix`, a `SparseMatrix`, a nested array, a square `Float64Array` or a `{ data, rows, cols }` descriptor. [`matrixPinv`](../../../matrix/operations/m/matrixPinv.md) is the same computation returned as a `DenseMatrix`.

## Options

- `options.rankTolerance` — relative singular-value cutoff (default `1e-10`).
- `options.tolerance`, `options.maxIterations` — SVD convergence options, passed through to the decomposition.

## Examples

### Basic Examples

```ts
pinv([
  [1, 2],
  [3, 4],
]); // => [[-1.9999999999999993, 1.000000000000004], [1.4999999999999993, -0.5000000000000028]]
```

## See Also

[`matrixPinv`](../../../matrix/operations/m/matrixPinv.md) is the `DenseMatrix` form, and [`svdWasm`](../../../matrix/operations/s-2/svdWasm.md) is the wrapper the tensor and linalg packages call.
