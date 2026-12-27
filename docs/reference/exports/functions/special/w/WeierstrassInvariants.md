# WeierstrassInvariants

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts)

**Surfaces:** functions export

**Usage**

```ts
WeierstrassInvariants(w1OrPair: WeierstrassPair | WeierstrassScalar, w3?: WeierstrassScalar): [WeierstrassScalar, WeierstrassScalar]
```

**See Also:** [`WeierstrassE1`](WeierstrassE1.md) · [`WeierstrassE2`](WeierstrassE2.md) · [`WeierstrassE3`](WeierstrassE3.md) · [`WeierstrassEta1`](WeierstrassEta1.md) · [`WeierstrassEta2`](WeierstrassEta2.md) · [`WeierstrassEta3`](WeierstrassEta3.md) · [`WeierstrassHalfPeriodW1`](WeierstrassHalfPeriodW1.md) · [`WeierstrassHalfPeriodW2`](WeierstrassHalfPeriodW2.md)
<!-- END GENERATED -->

The invariants `[g2, g3]` of a lattice given by its half-periods `[w1, w3]`.

## Details

- Wolfram `WeierstrassInvariants[{w1, w3}]`; the inverse map of `WeierstrassHalfPeriods`. The half-period ratio must not be real.

## Examples

### Basic Examples

```ts
WeierstrassInvariants([WeierstrassHalfPeriodW1([1, 0]), WeierstrassHalfPeriodW3([1, 0])])[0]; // => 1.0000000000000004
```

## See Also

[`WeierstrassHalfPeriods`](WeierstrassHalfPeriods.md).
