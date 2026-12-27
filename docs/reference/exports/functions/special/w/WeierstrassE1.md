# WeierstrassE1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts)

**Surfaces:** functions export

**Usage**

```ts
WeierstrassE1(invariants: WeierstrassPair): WeierstrassScalar
WeierstrassE1(g2: WeierstrassScalar, g3: WeierstrassScalar): WeierstrassScalar
```

**See Also:** [`WeierstrassE2`](WeierstrassE2.md) · [`WeierstrassE3`](WeierstrassE3.md) · [`WeierstrassEta1`](WeierstrassEta1.md) · [`WeierstrassEta2`](WeierstrassEta2.md) · [`WeierstrassEta3`](WeierstrassEta3.md) · [`WeierstrassHalfPeriodW1`](WeierstrassHalfPeriodW1.md) · [`WeierstrassHalfPeriodW2`](WeierstrassHalfPeriodW2.md) · [`WeierstrassHalfPeriodW3`](WeierstrassHalfPeriodW3.md)
<!-- END GENERATED -->

Lattice root `e1 = P(w1)` of the invariants.

## Details

- Wolfram `WeierstrassE1[{g2, g3}]`: the largest root for real invariants with a positive discriminant. The invariants may be given as the pair `[g2, g3]` or as two arguments.

## Examples

### Basic Examples

```ts
WeierstrassE1([1, 0]); // => 0.5
```

### Scope

```ts
WeierstrassE2([1, 0]); // => 0
WeierstrassE3([1, 0]); // => -0.5
```

## See Also

[`WeierstrassHalfPeriodW1`](WeierstrassHalfPeriodW1.md).
