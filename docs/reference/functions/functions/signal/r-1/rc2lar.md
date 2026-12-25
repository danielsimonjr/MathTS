# rc2lar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/reflection-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/reflection-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
rc2lar(k: SignalInput): number[]
```

**See Also:** [`ac2poly`](../a/ac2poly.md) · [`ac2rc`](../a/ac2rc.md) · [`is2rc`](../i-3/is2rc.md) · [`lar2rc`](../l/lar2rc.md) · [`lsf2poly`](../l/lsf2poly.md) · [`poly2ac`](../p-1/poly2ac.md) · [`poly2lsf`](../p-1/poly2lsf.md) · [`poly2rc`](../p-1/poly2rc.md)
<!-- END GENERATED -->

Log-area ratios of reflection coefficients.

## Details

- `rc2lar(k)` maps each reflection coefficient to `log((1 + k) / (1 - k))`.
- Every coefficient must be below 1 in magnitude, or the call throws a `RangeError`.

## Examples

### Basic Examples

```ts
rc2lar([0.5]); // => [1.0986122886681096]
```

## See Also

[`lar2rc`](../l/lar2rc.md) is the inverse map, and [`is2rc`](../i-3/is2rc.md) maps the inverse-sine parameter set.
