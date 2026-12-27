# lqgreg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/regulators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/regulators.ts)

**Surfaces:** functions export

**Usage**

```ts
lqgreg(kest: LtiModelInput, K: ControlMatrixInput): StateSpaceModel
```

**See Also:** [`estim`](../e-h/estim.md) · [`kalman`](../i-k/kalman.md) · [`kalmd`](../i-k/kalmd.md) · [`lqg`](lqg.md) · [`lqgtrack`](lqgtrack.md) · [`lqi`](lqi.md) · [`lqrd`](lqrd.md) · [`lqry`](lqry.md)
<!-- END GENERATED -->

LQG regulator from a Kalman estimator and a state-feedback gain.

## Details

- The estimator takes `[u; y]` and its last outputs are the state estimates.
- `K` is the state-feedback gain, and the regulator maps `y` to `u = -K xhat`.
- Close the loop with positive feedback.
- The estimator must expose one control input, or the call throws.

## Examples

### Basic Examples

```ts
const p = ss([[-1]], [[1, 1]], [[1]], [[0, 0]]);
const kest = kalman(p, [[1]], [[1]]).kest;
lqgreg(kest, [[1]]).outputs; // => 1
```

## See Also

[`lqg`](lqg.md), [`lqgtrack`](lqgtrack.md), [`reg`](../p-r/reg.md).
