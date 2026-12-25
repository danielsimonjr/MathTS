# dlyapchol

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/gramians.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/gramians.ts)

**Surfaces:** functions export

**Usage**

```ts
dlyapchol(A: ControlMatrixInput, B: ControlMatrixInput, E?: ControlMatrixInput): number[][]
```

**See Also:** [`controllabilityGramian`](../a-c/controllabilityGramian.md) · [`covar`](../a-c/covar.md) · [`gram`](../e-h/gram.md) · [`hsvd`](../e-h/hsvd.md) · [`lyapchol`](../l-m/lyapchol.md) · [`observabilityGramian`](../n-o/observabilityGramian.md)
<!-- END GENERATED -->

Square-root solution of the discrete Lyapunov equation.

## Details

- Returns the upper-triangular `R` with a non-negative diagonal such that `X = R^T R` solves `A X A^T - X + B B^T = 0`, or `A X A^T - E X E^T + B B^T = 0` when `E` is given.
- `X` is never formed, so tiny eigenvalues keep their relative accuracy.
- The spectral radius of `A` must be below one.
- A scalar equation `0.36 X - X + 0.64 = 0` gives `X = 1`, so `R = 1`.

## Examples

### Basic Examples

```ts
dlyapchol([[0.6]], [[0.8]]); // => [[1]]
```

## See Also

[`lyapchol`](../l-m/lyapchol.md), [`gram`](../e-h/gram.md), [`covar`](../a-c/covar.md).
