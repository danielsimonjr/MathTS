# estimatorGains

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/named-gains.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/named-gains.ts)

**Surfaces:** functions export

**Usage**

```ts
estimatorGains(sys: LtiModelInput, poles: readonly ControlComplexInput[], sensors?: readonly number[]): number[][]
```

**See Also:** [`discreteLQEstimatorGains`](../d/discreteLQEstimatorGains.md) · [`discreteLQRegulatorGains`](../d/discreteLQRegulatorGains.md) · [`estimatorRegulator`](estimatorRegulator.md) · [`fullInformationOutputRegulator`](fullInformationOutputRegulator.md) · [`lqEstimatorGains`](../l-m/lqEstimatorGains.md) · [`lqOutputRegulatorGains`](../l-m/lqOutputRegulatorGains.md) · [`lqgRegulator`](../l-m/lqgRegulator.md) · [`stateOutputEstimator`](../s-1/stateOutputEstimator.md)
<!-- END GENERATED -->

Estimator gain by pole placement.

## Details

- Returns `L` such that `A - L C` has the given poles.
- `sensors` lists the zero-based measured outputs and defaults to all of them.
- The plant must be observable through the chosen sensors.
- A double integrator with poles `-1, -2` gives the gain `[[3], [2]]`.

## Examples

### Basic Examples

```ts
estimatorGains(
  ss(
    [
      [0, 1],
      [0, 0],
    ],
    [[0], [1]],
    [[1, 0]],
    [[0]]
  ),
  [-1, -2]
); // => [[3],[2]]
```

## See Also

[`lqEstimatorGains`](../l-m/lqEstimatorGains.md), [`estim`](estim.md), [`place`](../p-r/place.md).
