# WeierstrassEta1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts)

**Surfaces:** functions export

**Usage**

```ts
WeierstrassEta1(invariants: WeierstrassPair): WeierstrassScalar
WeierstrassEta1(g2: WeierstrassScalar, g3: WeierstrassScalar): WeierstrassScalar
```

**See Also:** [`WeierstrassE1`](WeierstrassE1.md) · [`WeierstrassE2`](WeierstrassE2.md) · [`WeierstrassE3`](WeierstrassE3.md) · [`WeierstrassEta2`](WeierstrassEta2.md) · [`WeierstrassEta3`](WeierstrassEta3.md) · [`WeierstrassHalfPeriodW1`](WeierstrassHalfPeriodW1.md) · [`WeierstrassHalfPeriodW2`](WeierstrassHalfPeriodW2.md) · [`WeierstrassHalfPeriodW3`](WeierstrassHalfPeriodW3.md)
<!-- END GENERATED -->

`eta1 = zeta(w1)`, the quasi-period of the first half-period.

## Details

- Wolfram `WeierstrassEta1[{g2, g3}]`. `eta1 + eta2 + eta3 = 0`, and Legendre's relation is `eta1 w3 - eta3 w1 = i pi/2`.

## Examples

### Basic Examples

```ts
WeierstrassEta1([1, 0]); // => 0.4236065423969896
```

### Properties and Relations

```ts
WeierstrassEta2([1, 0]).re; // => -0.4236065423969896
```

## See Also

[`WeierstrassHalfPeriodW1`](WeierstrassHalfPeriodW1.md).
