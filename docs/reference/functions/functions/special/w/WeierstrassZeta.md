# WeierstrassZeta

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts)

**Surfaces:** functions export

**Usage**

```ts
WeierstrassZeta(z: number, invariants: readonly [number, number]): number
WeierstrassZeta(z: number, g2: number, g3: number): number
WeierstrassZeta(z: WeierstrassScalar, invariants: WeierstrassPair): WeierstrassScalar
WeierstrassZeta(z: WeierstrassScalar, g2: WeierstrassScalar, g3: WeierstrassScalar): WeierstrassScalar
```

**See Also:** [`WeierstrassE1`](WeierstrassE1.md) · [`WeierstrassE2`](WeierstrassE2.md) · [`WeierstrassE3`](WeierstrassE3.md) · [`WeierstrassEta1`](WeierstrassEta1.md) · [`WeierstrassEta2`](WeierstrassEta2.md) · [`WeierstrassEta3`](WeierstrassEta3.md) · [`WeierstrassHalfPeriodW1`](WeierstrassHalfPeriodW1.md) · [`WeierstrassHalfPeriodW2`](WeierstrassHalfPeriodW2.md)
<!-- END GENERATED -->

Weierstrass zeta function `zeta(z; g2, g3)`.

## Details

- Wolfram `WeierstrassZeta`: `zeta' = -P` and `zeta(z) = 1/z + O(z^3)`. Quasi-periodic: `zeta(z + 2 w_i) = zeta(z) + 2 eta_i`. `z = 0` gives `Infinity`, the limit from the right.

## Examples

### Basic Examples

```ts
WeierstrassZeta(1.5, 1, 0); // => 0.6083308063263997
```

## See Also

[`WeierstrassP`](WeierstrassP.md), [`WeierstrassSigma`](WeierstrassSigma.md).
