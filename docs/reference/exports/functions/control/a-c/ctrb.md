# ctrb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
ctrb(aOrSys: ControlMatrixInput | LtiModelInput, BInput?: ControlMatrixInput): number[][]
```

**See Also:** [`controllabilityMatrix`](controllabilityMatrix.md) · [`damp`](../d/damp.md) · [`dcgain`](../d/dcgain.md) · [`h2Norm`](../e-h/h2Norm.md) · [`hinfNorm`](../e-h/hinfNorm.md) · [`ltiNorm`](../l-m/ltiNorm.md) · [`observabilityMatrix`](../n-o/observabilityMatrix.md) · [`obsv`](../n-o/obsv.md)
<!-- END GENERATED -->

Controllability matrix, the MATLAB name of [`controllabilityMatrix`](controllabilityMatrix.md).

## Details

- `ctrb(A, B)` builds the matrix from the two matrices, and `ctrb(sys)` reads them from a model.
- The matrix holds `[B, A B, A^2 B, ..., A^(n-1) B]` with `n` rows and `n m` columns.
- Full row rank `n` means every state can be reached from the inputs.
- The function returns the same matrix as `controllabilityMatrix`.

## Examples

### Basic Examples

```ts
ctrb(
  [
    [0, 1],
    [-2, -3],
  ],
  [[0], [1]]
); // => [[0,1],[1,-3]]
```

## See Also

[`controllabilityMatrix`](controllabilityMatrix.md), [`obsv`](../n-o/obsv.md), [`place`](../p-r/place.md).
