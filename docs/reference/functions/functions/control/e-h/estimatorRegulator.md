# estimatorRegulator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/named-gains.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/named-gains.ts)

**Surfaces:** functions export

**Usage**

```ts
estimatorRegulator(sys: LtiModelInput, gains: readonly [ControlMatrixInput, ControlMatrixInput], options: RegulatorOptions = {}): RegulatorDesign
```

**See Also:** [`discreteLQEstimatorGains`](../d/discreteLQEstimatorGains.md) · [`discreteLQRegulatorGains`](../d/discreteLQRegulatorGains.md) · [`estimatorGains`](estimatorGains.md) · [`fullInformationOutputRegulator`](fullInformationOutputRegulator.md) · [`lqEstimatorGains`](../l-m/lqEstimatorGains.md) · [`lqOutputRegulatorGains`](../l-m/lqOutputRegulatorGains.md) · [`lqgRegulator`](../l-m/lqgRegulator.md) · [`stateOutputEstimator`](../s-1/stateOutputEstimator.md)
<!-- END GENERATED -->

Output-feedback regulator from an estimator gain and a state-feedback gain.

## Details

- `gains` holds `[L, K]`: the estimator gain and the feedback gain.
- Returns `{ regulator, closedLoopSystem, closedLoopPoles, estimatorGains, regulatorGains }`.
- The closed-loop poles are those of `A - B K` and `A - L C` together.
- `options` selects the sensors, the known inputs and the controls.

## Examples

### Basic Examples

```ts
const r = estimatorRegulator(ss([[-1]], [[1]], [[1]], [[0]]), [[[2]], [[3]]]);
r.closedLoopPoles.length; // => 2
```

## See Also

[`reg`](../p-r/reg.md), [`estim`](estim.md), [`lqgRegulator`](../l-m/lqgRegulator.md).
