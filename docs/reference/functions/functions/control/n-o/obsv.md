# obsv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
obsv(aOrSys: ControlMatrixInput | LtiModelInput, CInput?: ControlMatrixInput): number[][]
```

**See Also:** [`controllabilityMatrix`](../a-c/controllabilityMatrix.md) · [`ctrb`](../a-c/ctrb.md) · [`damp`](../d/damp.md) · [`dcgain`](../d/dcgain.md) · [`h2Norm`](../e-h/h2Norm.md) · [`hinfNorm`](../e-h/hinfNorm.md) · [`ltiNorm`](../l-m/ltiNorm.md) · [`observabilityMatrix`](observabilityMatrix.md)
<!-- END GENERATED -->

Observability matrix, the MATLAB name of [`observabilityMatrix`](observabilityMatrix.md).

## Details

- `obsv(A, C)` builds the matrix from the two matrices, and `obsv(sys)` reads them from a model.
- The matrix holds `[C; C A; C A^2; ...; C A^(n-1)]` with `n p` rows and `n` columns.
- Full column rank `n` means every state can be reconstructed from the outputs.
- The function returns the same matrix as `observabilityMatrix`.

## Examples

### Basic Examples

```ts
obsv(
  [
    [0, 1],
    [-2, -3],
  ],
  [[1, 0]]
); // => [[1,0],[0,1]]
```

## See Also

[`observabilityMatrix`](observabilityMatrix.md), [`ctrb`](../a-c/ctrb.md), [`kalmanEstimator`](../i-k/kalmanEstimator.md).
