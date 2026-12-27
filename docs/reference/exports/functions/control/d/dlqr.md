# dlqr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/design.ts)

**Surfaces:** functions export

**Usage**

```ts
dlqr(aOrSys: ControlMatrixInput | LtiModelInput, bOrQ: ControlMatrixInput | WeightMatrixInput, qOrR: WeightMatrixInput, rOrN?: WeightMatrixInput, maybeN?: WeightMatrixInput): LqrResult
```

**See Also:** [`kalmanEstimator`](../i-k/kalmanEstimator.md) · [`lqr`](../l-m/lqr.md) · [`place`](../p-r/place.md) · [`placePoles`](../p-r/placePoles.md) · [`place_poles`](../p-r/place_poles.md) · [`stateFeedbackGains`](../s-1/stateFeedbackGains.md)
<!-- END GENERATED -->

Optimal discrete-time linear quadratic regulator.

## Details

- Minimizes `sum (x^T Q x + u^T R u + 2 x^T N u)` for `x[k+1] = A x[k] + B u[k]`.
- Returns `{ K, S, E }`, where `u = -K x`, `S` solves the discrete algebraic Riccati equation, and `E` holds the closed-loop eigenvalues of `A - B K`.
- The first argument is the state matrix `A` or a discrete model, and `N` is optional.
- For a double integrator with unit weights the gain is about `0.422082`.

## Examples

### Basic Examples

```ts
const r = dlqr(
  [
    [1, 1],
    [0, 1],
  ],
  [[0], [1]],
  [
    [1, 0],
    [0, 1],
  ],
  [[1]]
);
Math.round(r.K[0][0] * 1e6) / 1e6; // => 0.422082
```

## See Also

[`lqr`](../l-m/lqr.md), [`idare`](../i-k/idare.md), [`place`](../p-r/place.md).
