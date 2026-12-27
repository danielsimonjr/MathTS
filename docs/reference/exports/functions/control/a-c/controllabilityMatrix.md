# controllabilityMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
controllabilityMatrix(aOrSys: ControlMatrixInput | LtiModelInput, BInput?: ControlMatrixInput): number[][]
```

**See Also:** [`ctrb`](ctrb.md) · [`damp`](../d/damp.md) · [`dcgain`](../d/dcgain.md) · [`h2Norm`](../e-h/h2Norm.md) · [`hinfNorm`](../e-h/hinfNorm.md) · [`ltiNorm`](../l-m/ltiNorm.md) · [`observabilityMatrix`](../n-o/observabilityMatrix.md) · [`obsv`](../n-o/obsv.md)
<!-- END GENERATED -->

Controllability matrix `[B, A B, ..., A^(n-1) B]`.

## Details

- Accepts an LTI model, or the state matrix `A` with the input matrix `B` as the second argument.
- The matrix has `n` rows and `n m` columns for `n` states and `m` inputs.
- The system is controllable exactly when the matrix has full row rank `n`.
- [`ctrb`](ctrb.md) is the same matrix under the MATLAB name.

## Examples

### Basic Examples

```ts
controllabilityMatrix(
  [
    [0, 1],
    [-2, -3],
  ],
  [[0], [1]]
); // => [[0,1],[1,-3]]
```

## See Also

[`ctrb`](ctrb.md), [`observabilityMatrix`](../n-o/observabilityMatrix.md), [`lqr`](../l-m/lqr.md).
