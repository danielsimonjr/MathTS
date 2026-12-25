# rc2poly

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/reflection-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/reflection-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
rc2poly(k: SignalInput, r0 = 0): LpcResult
```

**See Also:** [`ac2poly`](../a/ac2poly.md) · [`ac2rc`](../a/ac2rc.md) · [`is2rc`](../i-3/is2rc.md) · [`lar2rc`](../l/lar2rc.md) · [`lsf2poly`](../l/lsf2poly.md) · [`poly2ac`](../p-1/poly2ac.md) · [`poly2lsf`](../p-1/poly2lsf.md) · [`poly2rc`](../p-1/poly2rc.md)
<!-- END GENERATED -->

Prediction polynomial of reflection coefficients.

## Details

- `rc2poly(k, r0?)` raises the prediction polynomial through each reflection coefficient and multiplies the error power: `e = r0 · Π (1 - k²)`.
- `r0` is the zero-lag autocorrelation (default 0, which makes `e` 0).
- The result is `{ a, e }` with `a[0] = 1`.

## Examples

### Basic Examples

```ts
const m = rc2poly([0.5], 1);
m.a; // => [1, 0.5]
m.e; // => 0.75
```

## See Also

[`poly2rc`](../p-1/poly2rc.md) is the inverse map and [`rc2ac`](rc2ac.md) gives the autocorrelation.
