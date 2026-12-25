# arburg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/ar-estimators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/ar-estimators.ts)

**Surfaces:** functions export

**Usage**

```ts
arburg(x: SignalInput, p: number): ArModel
```

**See Also:** [`arcov`](arcov.md) · [`armcov`](armcov.md) · [`burg`](../b-1/burg.md) · [`pburg`](../p-1/pburg.md) · [`pcov`](../p-1/pcov.md) · [`pmcov`](../p-1/pmcov.md) · [`pyulear`](../p-2/pyulear.md)
<!-- END GENERATED -->

Autoregressive model by Burg's method.

## Details

- `arburg(x, p)` minimizes the sum of the forward and the backward prediction errors under the Levinson recursion, so the model is stable.
- The order `p` must be below the signal length.
- The result is `{ a, e, k }` with `a[0] = 1`: the prediction-error filter, the error power, and the reflection coefficients.

## Examples

### Basic Examples

```ts
const m = arburg([1, 2, 1, 2, 1, 2, 1, 2], 2);
m.a; // => [1, 0, -1]
m.k; // => [-0.8, -1]
```

## See Also

[`arcov`](arcov.md) and [`armcov`](armcov.md) fit the covariance methods, [`burg`](../b-1/burg.md) gives the filter alone, and [`pburg`](../p-1/pburg.md) is the spectrum of this model.
