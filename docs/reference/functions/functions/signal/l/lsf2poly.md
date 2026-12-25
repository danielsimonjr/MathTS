# lsf2poly

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/reflection-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/reflection-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
lsf2poly(lsf: SignalInput): number[]
```

**See Also:** [`ac2poly`](../a/ac2poly.md) · [`ac2rc`](../a/ac2rc.md) · [`is2rc`](../i-3/is2rc.md) · [`lar2rc`](lar2rc.md) · [`poly2ac`](../p-1/poly2ac.md) · [`poly2lsf`](../p-1/poly2lsf.md) · [`poly2rc`](../p-1/poly2rc.md) · [`rc2ac`](../r-1/rc2ac.md)
<!-- END GENERATED -->

Prediction polynomial of line spectral frequencies.

## Details

- `lsf2poly(lsf)` multiplies the factor pairs `1 - 2 cos(w) z^-1 + z^-2` and the residual factors into the prediction-error filter `[1, a1, …, ap]` with `a[0] = 1`; it is the inverse of `poly2lsf`.
- The frequencies are in `[0, π]` rad/sample, in any order; a frequency below 0 or above π throws a `RangeError`.
- The sorted frequencies split by index: the first, third, … frequency goes into the sum polynomial and the second, fourth, … into the difference polynomial.

## Examples

### Basic Examples

```ts
lsf2poly(poly2lsf([1, 0.5])); // => [1, 0.5]
```

## See Also

[`poly2lsf`](../p-1/poly2lsf.md) is the forward map.
