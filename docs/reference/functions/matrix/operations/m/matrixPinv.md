# matrixPinv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/svd/pinv.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/svd/pinv.ts)

**Surfaces:** package root

**Usage**

```ts
matrixPinv(A: DecompositionMatrixInput, opts?: PinvOptions): DenseMatrix
```

<!-- END GENERATED -->

The Moore-Penrose pseudoinverse of a matrix as a `DenseMatrix`.

## Details

- `matrixPinv(A)` returns `A⁺` of shape `n × m` for an `m × n` input `A`: the factor [`pinv`](../../../functions/typed/p-1/pinv.md) is the same computation returned as a nested array.
- A singular value `s` is inverted when `s > rcond · max(S)` and set to `0` otherwise, so `rcond` controls the effective rank (default `1e-10`).
- `A` may be a `DenseMatrix`, a `SparseMatrix`, a nested array, a square `Float64Array` or a `{ data, rows, cols }` descriptor. The result satisfies the four Moore-Penrose identities to numerical precision.

## Options

- `opts.rcond` — relative singular-value cutoff (default `1e-10`).

## Examples

### Basic Examples

```ts
matrixPinv([
  [1, 2],
  [3, 4],
]).toArray(); // => [[-1.9999999999999993, 1.000000000000004], [1.4999999999999993, -0.5000000000000028]]
matrixPinv([
  [1, 2],
  [2, 4],
  [3, 6],
]).toArray(); // => [[0.014285714285714287, 0.028571428571428574, 0.04285714285714286], [0.028571428571428574, 0.05714285714285715, 0.08571428571428572]]
```

## See Also

[`pinv`](../../../functions/typed/p-1/pinv.md) is the nested-array form of the same pseudoinverse, and [`lowRankApprox`](../../../functions/typed/l-4/lowRankApprox.md) truncates instead of inverting.
