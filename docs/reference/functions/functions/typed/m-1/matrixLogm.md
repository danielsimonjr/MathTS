# matrixLogm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/matrix-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/matrix-functions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
matrixLogm(...args: unknown[]): DenseMatrix | SparseMatrix | number[][] | BridgeDenseMatrix | BridgeSparseMatrix
```

**See Also:** [`matrixExpm`](matrixExpm.md) · [`matrixSqrtm`](matrixSqrtm.md)
<!-- END GENERATED -->

The principal matrix logarithm `logm(A)` of a square matrix.

## Details

- `matrixLogm(A)` runs the Schur-Padé inverse scaling-and-squaring algorithm (Higham 2008, Algorithm 11.10): the Schur form `T` of `A` is square-rooted repeatedly until it is near the identity, `log(I + X)` is evaluated by Gauss-Legendre quadrature, and the `2^k` scaling is undone before rotating back by `Q`.
- The result is a `DenseMatrix` for every accepted input: a `DenseMatrix`, a `SparseMatrix`, a nested array, or an object with a `toArray` method.
- A real result exists when every eigenvalue has positive real part; a non-square input throws, and an eigenvalue with a non-positive real part reports it.
- `logm(1) = 0` and `expm(logm(A)) = A` hold to near machine precision on the supported inputs.

## Options

- `opts.nearIdentityTol` — 1-norm distance from the identity below which the Padé path runs directly (default `0.25`).

## Examples

### Basic Examples

```ts
matrixLogm([
  [4, 0],
  [0, 9],
]); // => [[1.386294361119891, 0], [0, 2.1972245773362196]]
```

## See Also

[`matrixExpm`](matrixExpm.md) is the inverse map, [`matrixSqrtm`](matrixSqrtm.md) the principal square root, and [`mpower`](../../../matrix/operations/m/mpower.md) the fractional power built on both.
