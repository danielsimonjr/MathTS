# place_poles

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/design.ts)

**Surfaces:** functions export

**Usage**

```ts
place_poles(AInput: ControlMatrixInput, BInput: ControlMatrixInput, polesInput: readonly ControlComplexInput[], opts?: PlacePolesOptions): PlacePolesResult
```

**See Also:** [`dlqr`](../d/dlqr.md) · [`kalmanEstimator`](../i-k/kalmanEstimator.md) · [`lqr`](../l-m/lqr.md) · [`place`](place.md) · [`placePoles`](placePoles.md) · [`stateFeedbackGains`](../s-1/stateFeedbackGains.md)
<!-- END GENERATED -->

The SciPy-named alias of [`placePoles`](placePoles.md).

## Details

- Accepts the same arguments and returns the same result object, because it is the same function.
- The result carries the gain matrix, the computed and requested poles, and the iteration count.

## Examples

### Basic Examples

```ts
place_poles(
  [
    [0, 1],
    [-2, -3],
  ],
  [[0], [1]],
  [-4, -5]
).gainMatrix; // => [[18,6]]
```

## See Also

[`placePoles`](placePoles.md), [`place`](place.md).
