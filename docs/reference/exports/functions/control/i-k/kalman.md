# kalman

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/regulators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/regulators.ts)

**Surfaces:** functions export

**Usage**

```ts
kalman(sys: LtiModelInput, Qn: WeightMatrixInput, Rn: WeightMatrixInput, Nn?: ControlMatrixInput, options: KalmanOptions = {}): KalmanDesignResult
```

**See Also:** [`estim`](../e-h/estim.md) · [`kalmd`](kalmd.md) · [`lqg`](../l-m/lqg.md) · [`lqgreg`](../l-m/lqgreg.md) · [`lqgtrack`](../l-m/lqgtrack.md) · [`lqi`](../l-m/lqi.md) · [`lqrd`](../l-m/lqrd.md) · [`lqry`](../l-m/lqry.md)
<!-- END GENERATED -->

Kalman estimator for a plant with process and measurement noise.

## Details

- The plant is `x' = A x + B u + G w` with `y = C x + D u + H w + v`, and `Qn`, `Rn`, `Nn` are the covariances of `w`, `v` and their cross term.
- The plant inputs hold the known inputs `u` and the noise inputs `w`; by default the last `size(Qn)` inputs are noise, and `known` selects others.
- Returns `{ kest, L, P }`, plus `Mx`, `Z` and `My` in discrete time; `kest` maps `[u; y]` to `[yhat; xhat]`.
- `Rn` may be a scalar, which means that multiple of the identity.

## Examples

### Basic Examples

```ts
const p = ss([[-1]], [[1, 1]], [[1]], [[0, 0]]);
Math.round(kalman(p, [[1]], [[1]]).L[0][0] * 1e6) / 1e6; // => 0.414214
```

## See Also

[`kalmd`](kalmd.md), [`lqEstimatorGains`](../l-m/lqEstimatorGains.md), [`estim`](../e-h/estim.md), [`lqg`](../l-m/lqg.md).
