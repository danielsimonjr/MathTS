# lqi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/regulators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/regulators.ts)

**Surfaces:** functions export

**Usage**

```ts
lqi(sys: LtiModelInput, Q: WeightMatrixInput, R: WeightMatrixInput, N?: ControlMatrixInput): LqrResult
```

**See Also:** [`estim`](../e-h/estim.md) · [`kalman`](../i-k/kalman.md) · [`kalmd`](../i-k/kalmd.md) · [`lqg`](lqg.md) · [`lqgreg`](lqgreg.md) · [`lqgtrack`](lqgtrack.md) · [`lqrd`](lqrd.md) · [`lqry`](lqry.md)
<!-- END GENERATED -->

Linear-quadratic regulator with integral action.

## Details

- The state is augmented with the integral `xi` of the tracking error `r - y`, which in discrete time is `xi[n+1] = xi[n] + Ts (r - y)`.
- The control law is `u = -K [x; xi]`, and `Q` has one row and column per state and per output.
- `R` weights the inputs and `N` is an optional cross weight.
- Returns `{ K, S, E }` of the augmented problem.

## Examples

### Basic Examples

```ts
const r = lqi(
  ss([[-1]], [[1]], [[1]], [[0]]),
  [
    [1, 0],
    [0, 1],
  ],
  1
);
r.K[0].length; // => 2
```

## See Also

[`lqgtrack`](lqgtrack.md), [`lqr`](lqr.md), [`lqry`](lqry.md).
