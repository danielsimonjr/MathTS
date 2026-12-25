# poly2ac

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/reflection-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/reflection-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
poly2ac(a: SignalInput, e: number): number[]
```

**See Also:** [`ac2poly`](../a/ac2poly.md) · [`ac2rc`](../a/ac2rc.md) · [`is2rc`](../i-3/is2rc.md) · [`lar2rc`](../l/lar2rc.md) · [`lsf2poly`](../l/lsf2poly.md) · [`poly2lsf`](poly2lsf.md) · [`poly2rc`](poly2rc.md) · [`rc2ac`](../r-1/rc2ac.md)
<!-- END GENERATED -->

Autocorrelation sequence of a prediction polynomial.

## Details

- `poly2ac(a, e)` runs the reverse Levinson recursion on the prediction-error filter `a` (scaled to `a[0] = 1`) with the error power `e`.
- The result is the autocorrelation at the lags `0 … p`; `e` must be a finite number.

## Examples

### Basic Examples

```ts
poly2ac([1, 0.5], 1); // => [4 / 3, -2 / 3]
```

## See Also

[`ac2poly`](../a/ac2poly.md) is the forward map and [`rc2ac`](../r-1/rc2ac.md) reads the autocorrelation from reflection coefficients.
