# arcov

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/ar-estimators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/ar-estimators.ts)

**Surfaces:** functions export

**Usage**

```ts
arcov(x: SignalInput, p: number): LpcResult
```

**See Also:** [`arburg`](arburg.md) · [`armcov`](armcov.md) · [`burg`](../b-1/burg.md) · [`pburg`](../p-1/pburg.md) · [`pcov`](../p-1/pcov.md) · [`pmcov`](../p-1/pmcov.md) · [`pyulear`](../p-2/pyulear.md)
<!-- END GENERATED -->

Autoregressive model by the covariance method.

## Details

- `arcov(x, p)` fits the least-squares forward predictor on the rows `[x[i], x[i-1], …, x[i-p]]` with no assumption about samples outside the signal.
- The order `p` is at most half the signal length.
- The result is `{ a, e }` with `a[0] = 1`; the model can be unstable.

## Examples

### Basic Examples

```ts
const m = arcov([1, 2, 1, 2, 1, 2, 1, 2], 2);
m.a; // => [1, 0, -1]
```

## See Also

[`armcov`](armcov.md) adds the backward errors to the fit, [`arburg`](arburg.md) is stable by construction, and [`pcov`](../p-1/pcov.md) is the spectrum of this model.
