# lqry

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/regulators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/regulators.ts)

**Surfaces:** functions export

**Usage**

```ts
lqry(sys: LtiModelInput, Qy: WeightMatrixInput, R: WeightMatrixInput, N?: ControlMatrixInput): LqrResult
```

**See Also:** [`estim`](../e-h/estim.md) · [`kalman`](../i-k/kalman.md) · [`kalmd`](../i-k/kalmd.md) · [`lqg`](lqg.md) · [`lqgreg`](lqgreg.md) · [`lqgtrack`](lqgtrack.md) · [`lqi`](lqi.md) · [`lqrd`](lqrd.md)
<!-- END GENERATED -->

Linear-quadratic regulator with weights on the outputs.

## Details

- Minimizes the integral, or the sum in discrete time, of `y^T Qy y + u^T R u + 2 y^T N u` with `y = C x + D u`.
- `Qy` has one row and column per output and `R` one per input; a scalar means a multiple of the identity.
- Returns `{ K, S, E }` with `u = -K x`.
- A first-order lag with unit weights gives a gain of about `0.414214`.

## Examples

### Basic Examples

```ts
Math.round(lqry(ss([[-1]], [[1]], [[1]], [[0]]), 1, 1).K[0][0] * 1e6) / 1e6; // => 0.414214
```

## See Also

[`lqOutputRegulatorGains`](lqOutputRegulatorGains.md), [`lqr`](lqr.md), [`lqi`](lqi.md).
