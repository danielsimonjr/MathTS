# QHypergeometricPFQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/q-analogues.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/q-analogues.ts)

**Surfaces:** functions export

**Usage**

```ts
QHypergeometricPFQ(a: readonly number[], b: readonly number[], q: number, z: number): number
QHypergeometricPFQ(a: readonly QArgument[], b: readonly QArgument[], q: QArgument, z: QArgument): number | Complex
QHypergeometricPFQ(a: readonly QArgument[], b: readonly QArgument[], q: QArgument, z: QArgument): number | Complex
```

**See Also:** [`QBinomial`](QBinomial.md) · [`QFactorial`](QFactorial.md) · [`QGamma`](QGamma.md) · [`QPochhammer`](QPochhammer.md) · [`QPolyGamma`](QPolyGamma.md)
<!-- END GENERATED -->

Basic hypergeometric series `rphis(a; b; q; z)`.

## Details

- Wolfram `QHypergeometricPFQ`: `sum_n prod(a_i; q)_n / (prod(b_j; q)_n (q; q)_n) ((-1)^n q^(n(n-1)/2))^(1+s-r) z^n`.
- When the terms cancel, the sum re-runs in exact fixed-point `bigint` arithmetic with enough bits, so the value stays accurate at the limits of double arithmetic.

## Examples

### Basic Examples

```ts
QHypergeometricPFQ([1], [2], 0.5, 0.25); // => 1
```

## See Also

[`HypergeometricPFQRegularized`](../h-1/HypergeometricPFQRegularized.md).
