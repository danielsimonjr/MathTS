# lqg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/regulators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/regulators.ts)

**Surfaces:** functions export

**Usage**

```ts
lqg(sys: LtiModelInput, QXU: ControlMatrixInput, QWV: ControlMatrixInput, options: LqgOptions = {}): StateSpaceModel
```

**See Also:** [`estim`](../e-h/estim.md) · [`kalman`](../i-k/kalman.md) · [`kalmd`](../i-k/kalmd.md) · [`lqgreg`](lqgreg.md) · [`lqgtrack`](lqgtrack.md) · [`lqi`](lqi.md) · [`lqrd`](lqrd.md) · [`lqry`](lqry.md)
<!-- END GENERATED -->

Linear-quadratic-Gaussian design.

## Details

- The plant is `x' = A x + B u + w` with `y = C x + D u + v`, and the noise covariance of `[w; v]` is `QWV`.
- `QXU` weights `[x; u]` as a whole.
- `options.QI` adds integral action through [`lqgtrack`](lqgtrack.md); without it the design regulates `y` to zero through [`lqgreg`](lqgreg.md).
- Close the loop with positive feedback, and note that a discrete-time design uses the current estimator.

## Examples

### Basic Examples

```ts
const c = lqg(
  ss([[-1]], [[1]], [[1]], [[0]]),
  [
    [1, 0],
    [0, 1],
  ],
  [
    [1, 0],
    [0, 1],
  ]
);
c.inputs; // => 1
```

## See Also

[`lqgreg`](lqgreg.md), [`lqgtrack`](lqgtrack.md), [`kalman`](../i-k/kalman.md), [`lqgRegulator`](lqgRegulator.md).
