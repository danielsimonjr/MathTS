# WeierstrassPPrime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts)

**Surfaces:** functions export

**Usage**

```ts
WeierstrassPPrime(z: number, invariants: readonly [number, number]): number
WeierstrassPPrime(z: number, g2: number, g3: number): number
WeierstrassPPrime(z: WeierstrassScalar, invariants: WeierstrassPair): WeierstrassScalar
WeierstrassPPrime(z: WeierstrassScalar, g2: WeierstrassScalar, g3: WeierstrassScalar): WeierstrassScalar
```

**See Also:** [`WeierstrassE1`](WeierstrassE1.md) · [`WeierstrassE2`](WeierstrassE2.md) · [`WeierstrassE3`](WeierstrassE3.md) · [`WeierstrassEta1`](WeierstrassEta1.md) · [`WeierstrassEta2`](WeierstrassEta2.md) · [`WeierstrassEta3`](WeierstrassEta3.md) · [`WeierstrassHalfPeriodW1`](WeierstrassHalfPeriodW1.md) · [`WeierstrassHalfPeriodW2`](WeierstrassHalfPeriodW2.md)
<!-- END GENERATED -->

Derivative `P'(z; g2, g3)` of the Weierstrass elliptic function.

## Details

- Wolfram `WeierstrassPPrime`; `P'^2 = 4 P^3 - g2 P - g3`. Real arguments give a number, complex ones a `Complex`.

## Examples

### Basic Examples

```ts
WeierstrassPPrime(1.5, 1, 0); // => -0.4020252970041974
```

## See Also

[`WeierstrassP`](WeierstrassP.md), [`WeierstrassZeta`](WeierstrassZeta.md).
