# rc2is

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/reflection-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/reflection-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
rc2is(k: SignalInput): number[]
```

**See Also:** [`ac2poly`](../a/ac2poly.md) · [`ac2rc`](../a/ac2rc.md) · [`is2rc`](../i-3/is2rc.md) · [`lar2rc`](../l/lar2rc.md) · [`lsf2poly`](../l/lsf2poly.md) · [`poly2ac`](../p-1/poly2ac.md) · [`poly2lsf`](../p-1/poly2lsf.md) · [`poly2rc`](../p-1/poly2rc.md)
<!-- END GENERATED -->

Inverse sine parameters of reflection coefficients.

## Details

- `rc2is(k)` maps each reflection coefficient to `(2 / π) asin(k)`.
- Every coefficient must be below 1 in magnitude, or the call throws a `RangeError`.

## Examples

### Basic Examples

```ts
rc2is([0.5]); // => [1 / 3]
```

## See Also

[`is2rc`](../i-3/is2rc.md) is the inverse map, and [`lar2rc`](../l/lar2rc.md) maps the log-area-ratio parameter set.
