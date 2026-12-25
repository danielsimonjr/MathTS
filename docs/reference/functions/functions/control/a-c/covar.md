# covar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/gramians.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/gramians.ts)

**Surfaces:** functions export

**Usage**

```ts
covar(sys: LtiModelInput, W: number | ControlMatrixInput): CovarianceResult
```

**See Also:** [`controllabilityGramian`](controllabilityGramian.md) · [`dlyapchol`](../d/dlyapchol.md) · [`gram`](../e-h/gram.md) · [`hsvd`](../e-h/hsvd.md) · [`lyapchol`](../l-m/lyapchol.md) · [`observabilityGramian`](../n-o/observabilityGramian.md)
<!-- END GENERATED -->

Output and state covariance for a white-noise input.

## Details

- `W` is the intensity of the input in continuous time, or its covariance in discrete time; a scalar means that multiple of the identity.
- Returns `{ P, Q }`, the output covariance and the state covariance.
- In continuous time an output with direct noise feedthrough has infinite variance, so its entry of `P` is infinite.
- A unit gain on a first-order pole at `-1` with unit intensity gives `P = 2` and `Q = 0.5`.

## Examples

### Basic Examples

```ts
const r = covar(ss([[-1]], [[1]], [[2]], [[0]]), 1);
r.P; // => [[2]]
r.Q; // => [[0.5]]
```

## See Also

[`gram`](../e-h/gram.md), [`lyapchol`](../l-m/lyapchol.md), [`kalman`](../i-k/kalman.md).
