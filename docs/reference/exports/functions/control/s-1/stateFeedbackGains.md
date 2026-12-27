# stateFeedbackGains

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/design.ts)

**Surfaces:** functions export

**Usage**

```ts
stateFeedbackGains(sysOrA: LtiModelInput | ControlMatrixInput, polesOrB: readonly ControlComplexInput[] | ControlMatrixInput, maybePoles?: readonly ControlComplexInput[]): number[][]
```

**See Also:** [`dlqr`](../d/dlqr.md) · [`kalmanEstimator`](../i-k/kalmanEstimator.md) · [`lqr`](../l-m/lqr.md) · [`place`](../p-r/place.md) · [`placePoles`](../p-r/placePoles.md) · [`place_poles`](../p-r/place_poles.md)
<!-- END GENERATED -->

State-feedback pole-placement gains under the Mathematica name.

## Details

- `stateFeedbackGains(sys, poles)` reads the model, and `stateFeedbackGains(A, B, poles)` takes the two matrices.
- Returns `K` with `eig(A - B K) = poles`, so feedback is `u = -K x`.
- The value matches [`place`](../p-r/place.md) for the same inputs.

## Examples

### Basic Examples

```ts
stateFeedbackGains(
  [
    [0, 1],
    [-2, -3],
  ],
  [[0], [1]],
  [-4, -5]
); // => [[18,6]]
```

## See Also

[`place`](../p-r/place.md), [`placePoles`](../p-r/placePoles.md), [`lqr`](../l-m/lqr.md).
