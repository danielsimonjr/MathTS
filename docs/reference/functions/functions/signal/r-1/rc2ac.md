# rc2ac

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/reflection-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/reflection-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
rc2ac(k: SignalInput, r0: number): number[]
```

**See Also:** [`ac2poly`](../a/ac2poly.md) · [`ac2rc`](../a/ac2rc.md) · [`is2rc`](../i-3/is2rc.md) · [`lar2rc`](../l/lar2rc.md) · [`lsf2poly`](../l/lsf2poly.md) · [`poly2ac`](../p-1/poly2ac.md) · [`poly2lsf`](../p-1/poly2lsf.md) · [`poly2rc`](../p-1/poly2rc.md)
<!-- END GENERATED -->

Autocorrelation sequence of reflection coefficients.

## Details

- `rc2ac(k, r0)` steps the reflection coefficients `k` up to the prediction polynomial, then runs the reverse Levinson recursion.
- Each `k` must be below 1 in magnitude, or the call throws a `RangeError`.
- The result is the autocorrelation at the lags `0 … p`.

## Examples

### Basic Examples

```ts
rc2ac([0.5], 1); // => [1, -0.5]
```

## See Also

[`poly2ac`](../p-1/poly2ac.md) takes the polynomial instead, and [`rc2poly`](rc2poly.md) keeps the polynomial form.
