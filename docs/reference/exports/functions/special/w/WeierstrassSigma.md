# WeierstrassSigma

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts)

**Surfaces:** functions export

**Usage**

```ts
WeierstrassSigma(z: number, invariants: readonly [number, number]): number
WeierstrassSigma(z: number, g2: number, g3: number): number
WeierstrassSigma(z: WeierstrassScalar, invariants: WeierstrassPair): WeierstrassScalar
WeierstrassSigma(z: WeierstrassScalar, g2: WeierstrassScalar, g3: WeierstrassScalar): WeierstrassScalar
```

**See Also:** [`WeierstrassE1`](WeierstrassE1.md) · [`WeierstrassE2`](WeierstrassE2.md) · [`WeierstrassE3`](WeierstrassE3.md) · [`WeierstrassEta1`](WeierstrassEta1.md) · [`WeierstrassEta2`](WeierstrassEta2.md) · [`WeierstrassEta3`](WeierstrassEta3.md) · [`WeierstrassHalfPeriodW1`](WeierstrassHalfPeriodW1.md) · [`WeierstrassHalfPeriodW2`](WeierstrassHalfPeriodW2.md)
<!-- END GENERATED -->

Weierstrass sigma function `sigma(z; g2, g3)`.

## Details

- Wolfram `WeierstrassSigma`: the entire function with `sigma'/sigma = zeta` and `sigma(z) = z + O(z^5)`; its zeros are the lattice points.

## Examples

### Basic Examples

```ts
WeierstrassSigma(0.5, 1, 0); // => 0.4998697795566857
```

## See Also

[`WeierstrassZeta`](WeierstrassZeta.md).
