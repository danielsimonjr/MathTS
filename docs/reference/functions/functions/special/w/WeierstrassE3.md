# WeierstrassE3

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts)

**Surfaces:** functions export

**Usage**

```ts
WeierstrassE3(invariants: WeierstrassPair): WeierstrassScalar
WeierstrassE3(g2: WeierstrassScalar, g3: WeierstrassScalar): WeierstrassScalar
```

**See Also:** [`WeierstrassE1`](WeierstrassE1.md) · [`WeierstrassE2`](WeierstrassE2.md) · [`WeierstrassEta1`](WeierstrassEta1.md) · [`WeierstrassEta2`](WeierstrassEta2.md) · [`WeierstrassEta3`](WeierstrassEta3.md) · [`WeierstrassHalfPeriodW1`](WeierstrassHalfPeriodW1.md) · [`WeierstrassHalfPeriodW2`](WeierstrassHalfPeriodW2.md) · [`WeierstrassHalfPeriodW3`](WeierstrassHalfPeriodW3.md)
<!-- END GENERATED -->

Lattice root `e3 = P(w3)`.

## Details

- Wolfram `WeierstrassE3[{g2, g3}]`, the smallest root for real invariants with a positive discriminant.

## Examples

### Basic Examples

```ts
WeierstrassE3([1, 0]); // => -0.5
```

## See Also

[`WeierstrassE1`](WeierstrassE1.md).
