# WeierstrassHalfPeriodW3

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts)

**Surfaces:** functions export

**Usage**

```ts
WeierstrassHalfPeriodW3(invariants: WeierstrassPair): WeierstrassScalar
WeierstrassHalfPeriodW3(g2: WeierstrassScalar, g3: WeierstrassScalar): WeierstrassScalar
```

**See Also:** [`WeierstrassE1`](WeierstrassE1.md) · [`WeierstrassE2`](WeierstrassE2.md) · [`WeierstrassE3`](WeierstrassE3.md) · [`WeierstrassEta1`](WeierstrassEta1.md) · [`WeierstrassEta2`](WeierstrassEta2.md) · [`WeierstrassEta3`](WeierstrassEta3.md) · [`WeierstrassHalfPeriodW1`](WeierstrassHalfPeriodW1.md) · [`WeierstrassHalfPeriodW2`](WeierstrassHalfPeriodW2.md)
<!-- END GENERATED -->

Third half-period `w3`, with `Im(w3/w1) > 0`.

## Details

- Wolfram `WeierstrassHalfPeriodW3[{g2, g3}]`; for real invariants it is positive imaginary, or `w1/2 + i y` when the discriminant is negative.

## Examples

### Basic Examples

```ts
WeierstrassHalfPeriodW3([1, 0]).im; // => 1.8540746773013717
WeierstrassHalfPeriodW3([1, 0]).re; // => 0
```

## See Also

[`WeierstrassHalfPeriodW1`](WeierstrassHalfPeriodW1.md).
