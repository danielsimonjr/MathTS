# lqrd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/regulators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/regulators.ts)

**Surfaces:** functions export

**Usage**

```ts
lqrd(A: ControlMatrixInput, B: ControlMatrixInput, Q: WeightMatrixInput, R: WeightMatrixInput, Ts: number, N?: ControlMatrixInput): LqrResult
```

**See Also:** [`estim`](../e-h/estim.md) · [`kalman`](../i-k/kalman.md) · [`kalmd`](../i-k/kalmd.md) · [`lqg`](lqg.md) · [`lqgreg`](lqgreg.md) · [`lqgtrack`](lqgtrack.md) · [`lqi`](lqi.md) · [`lqry`](lqry.md)
<!-- END GENERATED -->

Discrete regulator designed from a continuous cost.

## Details

- Designs `u[k] = -K x[k]` for the zero-order-hold plant, so the continuous cost `x^T Q x + u^T R u + 2 x^T N u` is minimal.
- The equivalent discrete weights come from Van Loan's matrix exponential.
- `Ts` is the sample time in seconds and `N` an optional cross weight.
- Returns `{ K, S, E }`, with `E` the discrete-time closed-loop poles.

## Examples

### Basic Examples

```ts
const r = lqrd(
  [
    [0, 1],
    [0, 0],
  ],
  [[0], [1]],
  [
    [1, 0],
    [0, 1],
  ],
  1,
  0.1
);
r.K[0].length; // => 2
```

## See Also

[`discreteLQRegulatorGains`](../d/discreteLQRegulatorGains.md), [`dlqr`](../d/dlqr.md), [`lqr`](lqr.md).
