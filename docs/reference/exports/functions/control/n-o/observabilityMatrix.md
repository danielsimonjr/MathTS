# observabilityMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
observabilityMatrix(aOrSys: ControlMatrixInput | LtiModelInput, CInput?: ControlMatrixInput): number[][]
```

**See Also:** [`controllabilityMatrix`](../a-c/controllabilityMatrix.md) · [`ctrb`](../a-c/ctrb.md) · [`damp`](../d/damp.md) · [`dcgain`](../d/dcgain.md) · [`h2Norm`](../e-h/h2Norm.md) · [`hinfNorm`](../e-h/hinfNorm.md) · [`ltiNorm`](../l-m/ltiNorm.md) · [`obsv`](obsv.md)
<!-- END GENERATED -->

Observability matrix `[C; C A; ...; C A^(n-1)]`.

## Details

- Accepts an LTI model, or the state matrix `A` with the output matrix `C` as the second argument.
- The matrix has `n p` rows and `n` columns for `n` states and `p` outputs.
- The system is observable exactly when the matrix has full column rank `n`.
- [`obsv`](obsv.md) is the same matrix under the MATLAB name.

## Examples

### Basic Examples

```ts
observabilityMatrix(
  [
    [0, 1],
    [-2, -3],
  ],
  [[1, 0]]
); // => [[1,0],[0,1]]
```

## See Also

[`obsv`](obsv.md), [`controllabilityMatrix`](../a-c/controllabilityMatrix.md), [`kalmanEstimator`](../i-k/kalmanEstimator.md).
