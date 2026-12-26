# signm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/composite/linalg-extra2.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/composite/linalg-extra2.ts)

**Surfaces:** functions export

**Usage**

```ts
signm(AInput: NativeMatrixInput<number[][]>, opts: { tol?: number; maxIter?: number } = {}): number[][]
```

**See Also:** [`choleskyDowndate`](choleskyDowndate.md) · [`choleskyUpdate`](choleskyUpdate.md) · [`fractionalMatrixPower`](fractionalMatrixPower.md) · [`subspaceAngles`](subspaceAngles.md)
<!-- END GENERATED -->

Matrix sign function by the determinant-scaled Newton iteration.

## Details

- Iterates `X ← (μX + (μX)⁻¹)/2` with `μ = |det X|^(−1/n)`, returning the `n × n` sign matrix.
- `tol` (default `1e-12`) and `maxIter` (default `100`) control convergence.
- Throws a `RangeError` when an iterate is singular.

## Examples

### Basic Examples

```ts
signm([
  [2, 0],
  [0, 3],
]); // => [[1, 0], [0, 1]]
```

## See Also

[`fractionalMatrixPower`](fractionalMatrixPower.md), [`subspaceAngles`](subspaceAngles.md), and [`matrixSqrtm`](../../typed/m-1/matrixSqrtm.md).
