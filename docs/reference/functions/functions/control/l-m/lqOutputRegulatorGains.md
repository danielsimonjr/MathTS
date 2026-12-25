# lqOutputRegulatorGains

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/named-gains.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/named-gains.ts)

**Surfaces:** functions export

**Usage**

```ts
lqOutputRegulatorGains(sys: LtiModelInput, weights: RegulatorWeights): number[][]
```

**See Also:** [`discreteLQEstimatorGains`](../d/discreteLQEstimatorGains.md) · [`discreteLQRegulatorGains`](../d/discreteLQRegulatorGains.md) · [`estimatorGains`](../e-h/estimatorGains.md) · [`estimatorRegulator`](../e-h/estimatorRegulator.md) · [`fullInformationOutputRegulator`](../e-h/fullInformationOutputRegulator.md) · [`lqEstimatorGains`](lqEstimatorGains.md) · [`lqgRegulator`](lqgRegulator.md) · [`stateOutputEstimator`](../s-1/stateOutputEstimator.md)
<!-- END GENERATED -->

State-feedback gain for a cost on the outputs.

## Details

- The cost is `y^T Q y + u^T R u + 2 y^T P u` with `y = C x + D u`, in either time domain.
- `weights` holds `[Q, R]` or `[Q, R, P]`.
- Returns `K` with `u = -K x`.
- [`lqry`](lqry.md) performs the same design under the MATLAB name.

## Examples

### Basic Examples

```ts
Math.round(lqOutputRegulatorGains(ss([[-1]], [[1]], [[1]], [[0]]), [1, 1])[0][0] * 1e6) / 1e6; // => 0.414214
```

## See Also

[`lqry`](lqry.md), [`lqr`](lqr.md), [`lqi`](lqi.md).
