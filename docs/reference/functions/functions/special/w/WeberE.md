# WeberE

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/scorer-weber.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/scorer-weber.ts)

**Surfaces:** functions export

**Usage**

```ts
WeberE(v: number, z: number): number
WeberE(v: number, z: Complex): Complex
WeberE(v: number, z: number | Complex): number | Complex
```

**See Also:** [`ScorerGi`](../s-1/ScorerGi.md) · [`ScorerGiPrime`](../s-1/ScorerGiPrime.md) · [`ScorerHi`](../s-1/ScorerHi.md) · [`ScorerHiPrime`](../s-1/ScorerHiPrime.md)
<!-- END GENERATED -->

Weber function `E_v(z) = (1/pi) integral_0^pi sin(v t - z sin t) dt`.

## Details

- Wolfram `WeberE[v, z]`, DLMF section 11.10, by composite Gauss-Legendre quadrature with a fixed number of nodes per oscillation. For an integer `v` this is `E_n(z) = -H_n(z) + (some Y terms)`, and `E_0(z) = -H_0(z)`, the negative Struve function.
- The error is about `1e-16 * max(1, |v|)` absolute (times `exp(|Im z|)` for complex `z`), so the relative error grows near a zero of the function.
- The three-argument associated Weber function is not supported. `|v| + |z|` above 10,000,000 throws.

## Examples

### Basic Examples

```ts
WeberE(0, 1); // => -0.568656627048288
WeberE(0.5, 1); // => 0.09950754264004302
```

## See Also

[`AngerJ`](../a/AngerJ.md), [`itstruve0`](../i-2/itstruve0.md).
