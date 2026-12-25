# armcov

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/ar-estimators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/ar-estimators.ts)

**Surfaces:** functions export

**Usage**

```ts
armcov(x: SignalInput, p: number): LpcResult
```

**See Also:** [`arburg`](arburg.md) · [`arcov`](arcov.md) · [`burg`](../b-1/burg.md) · [`pburg`](../p-1/pburg.md) · [`pcov`](../p-1/pcov.md) · [`pmcov`](../p-1/pmcov.md) · [`pyulear`](../p-2/pyulear.md)
<!-- END GENERATED -->

Autoregressive model by the modified covariance method.

## Details

- `armcov(x, p)` fits the least-squares predictor over the forward and the backward prediction errors; reversed error rows join the covariance rows.
- The order `p` is at most two thirds of the signal length.
- The result is `{ a, e }` with `a[0] = 1`; the model can be unstable.

## Examples

### Basic Examples

```ts
const m = armcov([1, 2, 1, 2, 1, 2, 1, 2], 2);
m.a; // => [1, 0, -1]
```

## See Also

[`arcov`](arcov.md) fits the forward errors alone, and [`pmcov`](../p-1/pmcov.md) is the spectrum of this model.
