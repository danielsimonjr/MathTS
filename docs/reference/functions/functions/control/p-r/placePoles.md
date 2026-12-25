# placePoles

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/design.ts)

**Surfaces:** functions export

**Usage**

```ts
placePoles(AInput: ControlMatrixInput, BInput: ControlMatrixInput, polesInput: readonly ControlComplexInput[], opts: PlacePolesOptions = {}): PlacePolesResult
```

**See Also:** [`dlqr`](../d/dlqr.md) · [`kalmanEstimator`](../i-k/kalmanEstimator.md) · [`lqr`](../l-m/lqr.md) · [`place`](place.md) · [`place_poles`](place_poles.md) · [`stateFeedbackGains`](../s-1/stateFeedbackGains.md)
<!-- END GENERATED -->

Pole placement with the Yang–Tits or KNV0 algorithm, as `scipy.signal.place_poles` does.

## Details

- Returns `{ gainMatrix, computedPoles, requestedPoles, X, rtol, nbIter }`.
- `opts.method` selects `'YT'` (default) or `'KNV0'`, `opts.rtol` the accuracy and `opts.maxiter` the iteration limit.
- A repeated-pole single-input system uses Ackermann's formula.
- Complex poles must appear in conjugate pairs.

## Examples

### Basic Examples

```ts
const r = placePoles(
  [
    [0, 1],
    [-2, -3],
  ],
  [[0], [1]],
  [-4, -5]
);
r.gainMatrix; // => [[18,6]]
```

## See Also

[`place`](place.md), [`place_poles`](place_poles.md), [`stateFeedbackGains`](../s-1/stateFeedbackGains.md).
