# WeierstrassHalfPeriodW1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts)

**Surfaces:** functions export

**Usage**

```ts
WeierstrassHalfPeriodW1(invariants: WeierstrassPair): WeierstrassScalar
WeierstrassHalfPeriodW1(g2: WeierstrassScalar, g3: WeierstrassScalar): WeierstrassScalar
```

**See Also:** [`WeierstrassE1`](WeierstrassE1.md) · [`WeierstrassE2`](WeierstrassE2.md) · [`WeierstrassE3`](WeierstrassE3.md) · [`WeierstrassEta1`](WeierstrassEta1.md) · [`WeierstrassEta2`](WeierstrassEta2.md) · [`WeierstrassEta3`](WeierstrassEta3.md) · [`WeierstrassHalfPeriodW2`](WeierstrassHalfPeriodW2.md) · [`WeierstrassHalfPeriodW3`](WeierstrassHalfPeriodW3.md)
<!-- END GENERATED -->

First half-period `w1` of the lattice.

## Details

- Wolfram `WeierstrassHalfPeriodW1[{g2, g3}]`; for real invariants the positive real half-period (`Infinity` when `P` has no real period).

## Examples

### Basic Examples

```ts
WeierstrassHalfPeriodW1([1, 0]); // => 1.8540746773013717
```

## See Also

[`WeierstrassE1`](WeierstrassE1.md), [`WeierstrassHalfPeriods`](WeierstrassHalfPeriods.md).
