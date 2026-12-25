# poly2lsf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/reflection-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/reflection-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
poly2lsf(a: SignalInput): number[]
```

**See Also:** [`ac2poly`](../a/ac2poly.md) · [`ac2rc`](../a/ac2rc.md) · [`is2rc`](../i-3/is2rc.md) · [`lar2rc`](../l/lar2rc.md) · [`lsf2poly`](../l/lsf2poly.md) · [`poly2ac`](poly2ac.md) · [`poly2rc`](poly2rc.md) · [`rc2ac`](../r-1/rc2ac.md)
<!-- END GENERATED -->

Line spectral frequencies of a prediction polynomial.

## Details

- `poly2lsf(a)` computes the angles of the roots of the sum and the difference polynomial of `a`, which interlace on the unit circle when `a` is minimum phase.
- Every root of `a` must lie inside the unit circle, or the call throws a `RangeError`.
- The result is `p` ascending frequencies in `(0, π)` rad/sample.

## Examples

### Basic Examples

```ts
poly2lsf([1, 0.5]); // => [2.0943951023931957]
```

### Properties & Relations

```ts
lsf2poly(poly2lsf([1, 0.5])); // => [1, 0.5]
```

## See Also

[`lsf2poly`](../l/lsf2poly.md) is the inverse map.
