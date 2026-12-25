# discreteLQRegulatorGains

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/named-gains.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/named-gains.ts)

**Surfaces:** functions export

**Usage**

```ts
discreteLQRegulatorGains(sys: LtiModelInput, weights: RegulatorWeights, Ts: number): number[][]
```

**See Also:** [`discreteLQEstimatorGains`](discreteLQEstimatorGains.md) · [`estimatorGains`](../e-h/estimatorGains.md) · [`estimatorRegulator`](../e-h/estimatorRegulator.md) · [`fullInformationOutputRegulator`](../e-h/fullInformationOutputRegulator.md) · [`lqEstimatorGains`](../l-m/lqEstimatorGains.md) · [`lqOutputRegulatorGains`](../l-m/lqOutputRegulatorGains.md) · [`lqgRegulator`](../l-m/lqgRegulator.md) · [`stateOutputEstimator`](../s-1/stateOutputEstimator.md)
<!-- END GENERATED -->

State-feedback gain of the sampled system, for a continuous cost.

## Details

- The plant is continuous and sampled with period `Ts`; the cost is the continuous integral `x^T Q x + u^T R u + 2 x^T P u`.
- `weights` holds `[Q, R]` or `[Q, R, P]`, and a scalar means a multiple of the identity.
- Returns `K` with `u = -K x`.
- [`lqrd`](../l-m/lqrd.md) is the same design under the MATLAB name.

## Examples

### Basic Examples

```ts
const k = discreteLQRegulatorGains(ss([[0]], [[1]], [[1]], [[0]]), [1, 1], 0.1);
k.length; // => 1
```

## See Also

[`lqrd`](../l-m/lqrd.md), [`lqi`](../l-m/lqi.md), [`discreteLQEstimatorGains`](discreteLQEstimatorGains.md).
