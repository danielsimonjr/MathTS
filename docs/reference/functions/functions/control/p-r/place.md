# place

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/design.ts)

**Surfaces:** functions export

**Usage**

```ts
place(aOrSys: ControlMatrixInput | LtiModelInput, bOrPoles: ControlMatrixInput | readonly ControlComplexInput[], maybePoles?: readonly ControlComplexInput[]): number[][]
```

**See Also:** [`dlqr`](../d/dlqr.md) · [`kalmanEstimator`](../i-k/kalmanEstimator.md) · [`lqr`](../l-m/lqr.md) · [`placePoles`](placePoles.md) · [`place_poles`](place_poles.md) · [`stateFeedbackGains`](../s-1/stateFeedbackGains.md)
<!-- END GENERATED -->

State-feedback gain that places the closed-loop poles.

## Details

- `place(A, B, poles)` returns `K` with `eig(A - B K) = poles`, and `place(sys, poles)` reads `A` and `B` from a model.
- `K` has `m` rows and `n` columns, so feedback is `u = -K x`.
- Complex poles must appear in conjugate pairs.
- For `A = [[0, 1], [-2, -3]]` and poles `-4, -5` the gain is `[[18, 6]]`.

## Examples

### Basic Examples

```ts
place(
  [
    [0, 1],
    [-2, -3],
  ],
  [[0], [1]],
  [-4, -5]
); // => [[18,6]]
```

## See Also

[`placePoles`](placePoles.md), [`stateFeedbackGains`](../s-1/stateFeedbackGains.md), [`lqr`](../l-m/lqr.md).
