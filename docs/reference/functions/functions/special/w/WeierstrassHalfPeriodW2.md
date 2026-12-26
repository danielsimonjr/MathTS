# WeierstrassHalfPeriodW2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts)

**Surfaces:** functions export

**Usage**

```ts
WeierstrassHalfPeriodW2(invariants: WeierstrassPair): WeierstrassScalar
WeierstrassHalfPeriodW2(g2: WeierstrassScalar, g3: WeierstrassScalar): WeierstrassScalar
```

**See Also:** [`WeierstrassE1`](WeierstrassE1.md) · [`WeierstrassE2`](WeierstrassE2.md) · [`WeierstrassE3`](WeierstrassE3.md) · [`WeierstrassEta1`](WeierstrassEta1.md) · [`WeierstrassEta2`](WeierstrassEta2.md) · [`WeierstrassEta3`](WeierstrassEta3.md) · [`WeierstrassHalfPeriodW1`](WeierstrassHalfPeriodW1.md) · [`WeierstrassHalfPeriodW3`](WeierstrassHalfPeriodW3.md)
<!-- END GENERATED -->

Second half-period `w2 = -w1 - w3`.

## Details

- Wolfram `WeierstrassHalfPeriodW2[{g2, g3}]`.

## Examples

### Basic Examples

```ts
WeierstrassHalfPeriodW2([1, 0]).re; // => -1.8540746773013717
WeierstrassHalfPeriodW2([1, 0]).im; // => -1.8540746773013717
```

## See Also

[`WeierstrassHalfPeriodW1`](WeierstrassHalfPeriodW1.md).
