# poly2rc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/reflection-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/reflection-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
poly2rc(a: SignalInput, e = 0): ReflectionResult
```

**See Also:** [`ac2poly`](../a/ac2poly.md) · [`ac2rc`](../a/ac2rc.md) · [`is2rc`](../i-3/is2rc.md) · [`lar2rc`](../l/lar2rc.md) · [`lsf2poly`](../l/lsf2poly.md) · [`poly2ac`](poly2ac.md) · [`poly2lsf`](poly2lsf.md) · [`rc2ac`](../r-1/rc2ac.md)
<!-- END GENERATED -->

Reflection coefficients of a prediction polynomial.

## Details

- `poly2rc(a, e?)` steps the prediction-error filter `a` down level by level (scaled so that `a[0]` is 1) and returns the reflection coefficients and the zero-lag autocorrelation `r0`.
- `e` is the power of the prediction error (default 0, which makes `r0` 0 as in MATLAB).
- A reflection coefficient of exactly 1 in magnitude on the way down throws a `RangeError`.

## Examples

### Basic Examples

```ts
poly2rc([1, 0.5], 1).k; // => [0.5]
```

## See Also

[`rc2poly`](../r-1/rc2poly.md) is the inverse map, [`ac2rc`](../a/ac2rc.md) reads the coefficients from an autocorrelation, and [`poly2lsf`](poly2lsf.md) is the line-spectral parameter set.
