# BilateralHypergeometricPFQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/bilateral-hypergeometric.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/bilateral-hypergeometric.ts)

**Surfaces:** functions export

**Usage**

```ts
BilateralHypergeometricPFQ(a: readonly number[], b: readonly number[], z: number): number
BilateralHypergeometricPFQ(a: readonly Scalar[], b: readonly Scalar[], z: Scalar): Scalar
BilateralHypergeometricPFQ(a: readonly Scalar[], b: readonly Scalar[], z: Scalar): Scalar
```

<!-- END GENERATED -->

Bilateral hypergeometric series `pHq` summed over all integers.

## Details

- Mathematica `BilateralHypergeometricPFQ` (DLMF 16.4.16). The two-sided sum splits into two one-sided series; on `|z| = 1` the tail is summed from the asymptotic expansion of the terms, with Hurwitz zeta values at `z = 1`.
- Convergence needs `p = q` and `|z| = 1` (`Re(sum b - sum a) > 1` at `z = 1`), or one half must terminate because a parameter is a nonpositive integer.
- A divergent series throws.

## Examples

### Basic Examples

```ts
BilateralHypergeometricPFQ([0.2, 0.3], [1.5, 1.7], 1); // => 1.706549240805943
```

## See Also

[`QHypergeometricPFQ`](../q-r/QHypergeometricPFQ.md).
