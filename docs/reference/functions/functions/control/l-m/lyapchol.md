# lyapchol

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/gramians.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/gramians.ts)

**Surfaces:** functions export

**Usage**

```ts
lyapchol(A: ControlMatrixInput, B: ControlMatrixInput, E?: ControlMatrixInput): number[][]
```

**See Also:** [`controllabilityGramian`](../a-c/controllabilityGramian.md) · [`covar`](../a-c/covar.md) · [`dlyapchol`](../d/dlyapchol.md) · [`gram`](../e-h/gram.md) · [`hsvd`](../e-h/hsvd.md) · [`observabilityGramian`](../n-o/observabilityGramian.md)
<!-- END GENERATED -->

Square-root solution of the continuous Lyapunov equation.

## Details

- Returns the upper-triangular `R` with a non-negative diagonal such that `X = R^T R` solves `A X + X A^T + B B^T = 0`, or `A X E^T + E X A^T + B B^T = 0` when `E` is given.
- `X` is never formed (Hammarling's method), so tiny eigenvalues of `X` keep their relative accuracy.
- `A`, or `E^-1 A`, must be stable.
- `A = -0.5` with `B = 2` gives `X = 4`, so `R = 2`.

## Examples

### Basic Examples

```ts
lyapchol([[-0.5]], [[2]]); // => [[2]]
```

## See Also

[`dlyapchol`](../d/dlyapchol.md), [`gram`](../e-h/gram.md), [`covar`](../a-c/covar.md).
