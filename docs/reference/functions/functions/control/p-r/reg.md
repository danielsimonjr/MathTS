# reg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/regulators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/regulators.ts)

**Surfaces:** functions export

**Usage**

```ts
reg(sys: LtiModelInput, K: ControlMatrixInput, L: ControlMatrixInput, options: RegulatorOptions = {}): StateSpaceModel
```

**See Also:** [`estim`](../e-h/estim.md) · [`kalman`](../i-k/kalman.md) · [`kalmd`](../i-k/kalmd.md) · [`lqg`](../l-m/lqg.md) · [`lqgreg`](../l-m/lqgreg.md) · [`lqgtrack`](../l-m/lqgtrack.md) · [`lqi`](../l-m/lqi.md) · [`lqrd`](../l-m/lqrd.md)
<!-- END GENERATED -->

Dynamic regulator from a state-feedback gain and an estimator gain.

## Details

- The regulator is `xhat' = (A - B K - L C + L D K) xhat + L y` with `u = -K xhat`.
- Known inputs, if any, precede `y` in the regulator inputs.
- Close the loop with positive feedback.
- `options` selects the sensors, the known inputs and the controls; for a first-order lag the regulator matrix is `-6`.

## Examples

### Basic Examples

```ts
reg(ss([[-1]], [[1]], [[1]], [[0]]), [[2]], [[3]]).A; // => [[-6]]
```

## See Also

[`estimatorRegulator`](../e-h/estimatorRegulator.md), [`lqgreg`](../l-m/lqgreg.md), [`estim`](../e-h/estim.md).
