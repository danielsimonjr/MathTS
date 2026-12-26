# WeierstrassInvariantG3

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/weierstrass-lattice.ts)

**Surfaces:** functions export

**Usage**

```ts
WeierstrassInvariantG3(w1OrPair: WeierstrassPair | WeierstrassScalar, w3?: WeierstrassScalar): WeierstrassScalar
```

**See Also:** [`WeierstrassE1`](WeierstrassE1.md) · [`WeierstrassE2`](WeierstrassE2.md) · [`WeierstrassE3`](WeierstrassE3.md) · [`WeierstrassEta1`](WeierstrassEta1.md) · [`WeierstrassEta2`](WeierstrassEta2.md) · [`WeierstrassEta3`](WeierstrassEta3.md) · [`WeierstrassHalfPeriodW1`](WeierstrassHalfPeriodW1.md) · [`WeierstrassHalfPeriodW2`](WeierstrassHalfPeriodW2.md)
<!-- END GENERATED -->

The invariant `g3` of the lattice with half-periods `w1` and `w3`.

## Details

- Wolfram `WeierstrassInvariantG3[{w1, w3}]`.

## Examples

### Basic Examples

```ts
WeierstrassInvariantG3([1.8540746773013717, new Complex(0, 1.8540746773013717)]); // => -4.865778909958339e-17
```

## See Also

[`WeierstrassInvariants`](WeierstrassInvariants.md).
