# lqr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/design.ts)

**Surfaces:** functions export

**Usage**

```ts
lqr(aOrSys: ControlMatrixInput | LtiModelInput, bOrQ: ControlMatrixInput | WeightMatrixInput, qOrR: WeightMatrixInput, rOrN?: WeightMatrixInput, maybeN?: WeightMatrixInput): LqrResult
```

**See Also:** [`dlqr`](../d/dlqr.md) · [`kalmanEstimator`](../i-k/kalmanEstimator.md) · [`place`](../p-r/place.md) · [`placePoles`](../p-r/placePoles.md) · [`place_poles`](../p-r/place_poles.md) · [`stateFeedbackGains`](../s-1/stateFeedbackGains.md)
<!-- END GENERATED -->

Optimal continuous-time linear quadratic regulator.

## Details

- Minimizes `integral (x^T Q x + u^T R u + 2 x^T N u) dt` for `dx/dt = A x + B u`.
- Returns `{ K, S, E }`, where `u = -K x`, `S` solves the continuous algebraic Riccati equation, and `E` holds the closed-loop eigenvalues of `A - B K`.
- The first argument is the state matrix `A` or a continuous model, and `N` is optional.
- For `A = [[0, 1], [-2, -3]]` with unit weights the first gain is about `0.236068`.

## Examples

### Basic Examples

```ts
const r = lqr(
  [
    [0, 1],
    [-2, -3],
  ],
  [[0], [1]],
  [
    [1, 0],
    [0, 1],
  ],
  [[1]]
);
Math.round(r.K[0][0] * 1e6) / 1e6; // => 0.236068
```

## See Also

[`dlqr`](../d/dlqr.md), [`icare`](../i-k/icare.md), [`place`](../p-r/place.md).
