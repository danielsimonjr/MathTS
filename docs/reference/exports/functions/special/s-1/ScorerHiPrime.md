# ScorerHiPrime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/scorer-weber.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/scorer-weber.ts)

**Surfaces:** functions export

**Usage**

```ts
ScorerHiPrime(z: number): number
ScorerHiPrime(z: Complex): Complex
ScorerHiPrime(z: number | Complex): number | Complex
```

**See Also:** [`ScorerGi`](ScorerGi.md) · [`ScorerGiPrime`](ScorerGiPrime.md) · [`ScorerHi`](ScorerHi.md) · [`WeberE`](../w/WeberE.md)
<!-- END GENERATED -->

Derivative `Hi'(z)` of the Scorer function.

## Details

- Wolfram `ScorerHiPrime`; the derivative of the integral solution of `w'' - z w = 1/pi`, available together with `Hi` from the same quadrature moment.

## Examples

### Basic Examples

```ts
ScorerHiPrime(0); // => 0.29885890490255074
```

## See Also

[`ScorerHi`](ScorerHi.md), [`ScorerGiPrime`](ScorerGiPrime.md).
