# WeierstrassEta3

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts)

**Surfaces:** functions export

**Usage**

```ts
WeierstrassEta3(invariants: WeierstrassPair): WeierstrassScalar
WeierstrassEta3(g2: WeierstrassScalar, g3: WeierstrassScalar): WeierstrassScalar
```

**See Also:** [`WeierstrassE1`](WeierstrassE1.md) · [`WeierstrassE2`](WeierstrassE2.md) · [`WeierstrassE3`](WeierstrassE3.md) · [`WeierstrassEta1`](WeierstrassEta1.md) · [`WeierstrassEta2`](WeierstrassEta2.md) · [`WeierstrassHalfPeriodW1`](WeierstrassHalfPeriodW1.md) · [`WeierstrassHalfPeriodW2`](WeierstrassHalfPeriodW2.md) · [`WeierstrassHalfPeriodW3`](WeierstrassHalfPeriodW3.md)
<!-- END GENERATED -->

`eta3 = zeta(w3)`.

## Details

- Wolfram `WeierstrassEta3[{g2, g3}]`.

## Examples

### Basic Examples

```ts
WeierstrassEta3([1, 0]).re; // => 0
WeierstrassEta3([1, 0]).im; // => -0.4236065423969896
```

## See Also

[`WeierstrassEta1`](WeierstrassEta1.md).
