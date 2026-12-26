# WeierstrassHalfPeriods

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts)

**Surfaces:** functions export

**Usage**

```ts
WeierstrassHalfPeriods(g2OrPair: WeierstrassPair | WeierstrassScalar, g3?: WeierstrassScalar): [WeierstrassScalar, WeierstrassScalar]
```

**See Also:** [`WeierstrassE1`](WeierstrassE1.md) · [`WeierstrassE2`](WeierstrassE2.md) · [`WeierstrassE3`](WeierstrassE3.md) · [`WeierstrassEta1`](WeierstrassEta1.md) · [`WeierstrassEta2`](WeierstrassEta2.md) · [`WeierstrassEta3`](WeierstrassEta3.md) · [`WeierstrassHalfPeriodW1`](WeierstrassHalfPeriodW1.md) · [`WeierstrassHalfPeriodW2`](WeierstrassHalfPeriodW2.md)
<!-- END GENERATED -->

The pair of half-periods `[w1, w3]` of the lattice.

## Details

- Wolfram `WeierstrassHalfPeriods[{g2, g3}]`. The poles of `P(z; g2, g3)` sit at `2 m w1 + 2 n w3`.

## Examples

### Basic Examples

```ts
WeierstrassHalfPeriods(1, 0)[0]; // => 1.8540746773013717
WeierstrassHalfPeriods(1, 0)[1].im; // => 1.8540746773013717
```

## See Also

[`WeierstrassInvariantG2`](WeierstrassInvariantG2.md).
