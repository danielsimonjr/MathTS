# ac2poly

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/reflection-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/reflection-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
ac2poly(r: SignalInput): LpcResult
```

**See Also:** [`ac2rc`](ac2rc.md) · [`is2rc`](../i-3/is2rc.md) · [`lar2rc`](../l/lar2rc.md) · [`lsf2poly`](../l/lsf2poly.md) · [`poly2ac`](../p-1/poly2ac.md) · [`poly2lsf`](../p-1/poly2lsf.md) · [`poly2rc`](../p-1/poly2rc.md) · [`rc2ac`](../r-1/rc2ac.md)
<!-- END GENERATED -->

Prediction polynomial and error power of an autocorrelation sequence.

## Details

- `ac2poly(r)` solves the Yule–Walker equations of the autocorrelation `r` at the lags `0 … p` by the Levinson–Durbin recursion.
- The result is `{ a, e }`: the prediction-error filter `a` with `a[0] = 1`, and the error power `e` (the prediction-error power).
- The model is stable: every root of `a` lies inside the unit circle.

## Examples

### Basic Examples

```ts
const r = ac2poly([1, 0.5]);
r.a; // => [1, -0.5]
r.e; // => 0.75
```

## See Also

[`poly2ac`](../p-1/poly2ac.md) inverts it, [`ac2rc`](ac2rc.md) gives the reflection coefficients, and [`arburg`](arburg.md) builds the model without an autocorrelation input.
